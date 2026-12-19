"""
FastAPI PyTorch Inference & Grad-CAM Explainable AI Backend for Uzhavu.

Ported directly from `/Users/sai/Tomato/server.py` preserving:
- Exact 4 trained PyTorch checkpoints (EfficientNet-B0, MobileNetV3-Large, ResNet18, DenseNet121)
- Exact Tomato-Village 8-class mapping and ImageNet preprocessing
  (Resize(256) -> CenterCrop(224) -> ToTensor -> Normalize)
- Exact majority-vote 4-model ensemble consensus logic
- Genuine PyTorch forward/backward hook Grad-CAM heatmaps & aligned overlays
"""

from contextlib import asynccontextmanager
import base64
import io
import os
from pathlib import Path
import threading
import time
from typing import Any, Dict, List, Optional

import cv2
from fastapi import Depends, FastAPI, File, Header, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware
import numpy as np
from PIL import Image, ImageOps
import torch
import torch.nn as nn
from torchvision import transforms

from models import get_model


def get_device() -> torch.device:
    """Detects optimal available compute hardware: CUDA GPU, Apple Silicon MPS, or CPU."""
    if torch.cuda.is_available():
        return torch.device("cuda")
    if hasattr(torch.backends, "mps") and torch.backends.mps.is_available():
        return torch.device("mps")
    return torch.device("cpu")


def resolve_checkpoints_dir() -> Path:
    """Resolves checkpoint directory from env, local folder, or original Tomato repo."""
    env_dir = os.environ.get("PLANT_DIAGNOSIS_CHECKPOINTS_DIR", "").strip()
    if env_dir:
        return Path(env_dir).expanduser().resolve()

    local_dir = Path(__file__).resolve().parent / "checkpoints"
    if local_dir.exists() and any(local_dir.glob("*.pth")):
        return local_dir

    fallback_tomato = Path("/Users/sai/Tomato/checkpoints")
    if fallback_tomato.exists():
        return fallback_tomato

    return local_dir


BASE_DIR = Path(__file__).resolve().parent
CHECKPOINTS_DIR = resolve_checkpoints_dir()
MAX_UPLOAD_BYTES = int(os.environ.get("PLANT_DIAGNOSIS_MAX_UPLOAD_MB", "10")) * 1024 * 1024
API_KEY_SECRET = os.environ.get("PLANT_DIAGNOSIS_API_KEY", "").strip()

device = get_device()
MODELS: Dict[str, nn.Module] = {}
MODEL_LOCKS: Dict[str, threading.Lock] = {}

# Exact class mapping matching dataset.py ImageFolder alphabetical order:
# ['Early_blight', 'Healthy', 'Late_blight', 'Leaf Miner',
#  'Magnesium Deficiency', 'Nitrogen Deficiency', 'Pottassium Deficiency', 'Spotted Wilt Virus']
CLASS_MAP = [
    {"id": "early_blight", "name": "Early Blight", "type": "fungal"},
    {"id": "healthy", "name": "Healthy", "type": "healthy"},
    {"id": "late_blight", "name": "Late Blight", "type": "fungal"},
    {"id": "leaf_miner", "name": "Leaf Miner", "type": "insect"},
    {"id": "magnesium_deficiency", "name": "Magnesium Deficiency", "type": "deficiency"},
    {"id": "nitrogen_deficiency", "name": "Nitrogen Deficiency", "type": "deficiency"},
    {"id": "potassium_deficiency", "name": "Potassium Deficiency", "type": "deficiency"},
    {"id": "spotted_wilt_virus", "name": "Spotted Wilt Virus", "type": "viral"},
]

IMAGENET_MEAN = [0.485, 0.456, 0.406]
IMAGENET_STD = [0.229, 0.224, 0.225]

# Spatial alignment transform matching exact crop seen by the CNN
spatial_crop_transform = transforms.Compose([
    transforms.Resize(256),
    transforms.CenterCrop(224),
])

val_test_transform = transforms.Compose([
    transforms.Resize(256),
    transforms.CenterCrop(224),
    transforms.ToTensor(),
    transforms.Normalize(mean=IMAGENET_MEAN, std=IMAGENET_STD),
])

# Architecture registry & evaluated Tomato-Village test benchmarks
MODEL_REGISTRY: Dict[str, Dict[str, Any]] = {
    "efficientnet_b0": {
        "id": "efficientnet_b0",
        "name": "EfficientNet-B0",
        "filename": "efficientnet_b0_best.pth",
        "accuracy": 93.06,
        "macroF1": 0.9005,
        "latencyBenchmarkMs": 3.45,
        "params": "4.02M",
        "sizeMB": 15.33,
        "keyStrength": "Highest overall classification accuracy (93.06%) and most compact size (15.33 MB).",
        "targetLayer": lambda m: m.features[-1],
    },
    "mobilenet_v3_large": {
        "id": "mobilenet_v3_large",
        "name": "MobileNetV3-Large",
        "filename": "mobilenet_v3_large_best.pth",
        "accuracy": 92.41,
        "macroF1": 0.9073,
        "latencyBenchmarkMs": 1.98,
        "params": "4.21M",
        "sizeMB": 16.07,
        "keyStrength": "Highest Macro F1 (90.73%) and superior multi-class balanced sensitivity via SE attention.",
        "targetLayer": lambda m: m.features[-1],
    },
    "resnet18": {
        "id": "resnet18",
        "name": "ResNet18",
        "filename": "resnet18_best.pth",
        "accuracy": 91.54,
        "macroF1": 0.8915,
        "latencyBenchmarkMs": 1.30,
        "params": "11.18M",
        "sizeMB": 42.65,
        "keyStrength": "Fastest inference latency (1.30 ms) with residual skip connections, ideal for low-latency deployment.",
        "targetLayer": lambda m: m.layer4,
    },
    "densenet121": {
        "id": "densenet121",
        "name": "DenseNet121",
        "filename": "densenet121_best.pth",
        "accuracy": 90.67,
        "macroF1": 0.8853,
        "latencyBenchmarkMs": 7.88,
        "params": "6.96M",
        "sizeMB": 26.56,
        "keyStrength": "Maximal feature reuse across dense connectivity blocks with competitive representations.",
        "targetLayer": lambda m: m.features.denseblock4,
    },
}


def load_all_models() -> None:
    """Loads and caches all 4 trained checkpoints into GPU/MPS/CPU memory."""
    print(f"Initializing Uzhavu PyTorch model registry on device '{device}'...")
    print(f"Checkpoints directory: {CHECKPOINTS_DIR}")

    for model_key, meta in MODEL_REGISTRY.items():
        ckpt_path = CHECKPOINTS_DIR / meta["filename"]
        MODEL_LOCKS[model_key] = threading.Lock()
        try:
            if not ckpt_path.exists():
                raise FileNotFoundError(f"Checkpoint file not found at {ckpt_path}")

            model_inst, _ = get_model(
                model_name=model_key,
                num_classes=len(CLASS_MAP),
                pretrained=False,
                freeze_backbone_flag=False,
            )
            checkpoint = torch.load(str(ckpt_path), map_location=device, weights_only=False)
            state_dict = checkpoint["state_dict"] if "state_dict" in checkpoint else checkpoint
            model_inst.load_state_dict(state_dict)
            model_inst.to(device)
            model_inst.eval()
            MODELS[model_key] = model_inst
            print(f"  ✓ {meta['name']} loaded from {ckpt_path}")
        except Exception as exc:
            print(f"  ✗ Failed to load {model_key}: {exc}")


@asynccontextmanager
async def lifespan(_app: FastAPI):
    load_all_models()
    yield
    MODELS.clear()


app = FastAPI(
    title="Uzhavu Tomato Leaf Disease Classification & Explainable AI API",
    description="FastAPI backend serving 4 trained PyTorch CNN checkpoints with ensemble voting and Grad-CAM.",
    version="2.1.0",
    lifespan=lifespan,
)

raw_origins = os.environ.get("ALLOWED_ORIGINS", "*").strip()
allowed_origins = [o.strip() for o in raw_origins.split(",") if o.strip()] if raw_origins != "*" else ["*"]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=False if allowed_origins == ["*"] else True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)


def verify_api_key(x_api_key: Optional[str] = Header(default=None, alias="X-API-Key")) -> None:
    """Enforces optional server-side API key authentication when configured."""
    if API_KEY_SECRET and x_api_key != API_KEY_SECRET:
        raise HTTPException(status_code=401, detail="Invalid or missing X-API-Key.")


def _encode_pil_jpeg_b64(pil_img: Image.Image, quality: int = 90) -> str:
    buf = io.BytesIO()
    pil_img.save(buf, format="JPEG", quality=quality)
    b64_str = base64.b64encode(buf.getvalue()).decode("utf-8")
    return f"data:image/jpeg;base64,{b64_str}"


async def parse_and_validate_image(file: UploadFile) -> Image.Image:
    """Validates uploaded file type, size limit, EXIF orientation, and RGB decoding."""
    if file.content_type and not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="Uploaded file must be an image.")

    contents = await file.read()
    if not contents:
        raise HTTPException(status_code=400, detail="Uploaded image file is empty.")
    if len(contents) > MAX_UPLOAD_BYTES:
        raise HTTPException(
            status_code=413,
            detail=f"Image exceeds maximum upload size of {MAX_UPLOAD_BYTES // (1024 * 1024)} MB.",
        )

    try:
        with Image.open(io.BytesIO(contents)) as probe:
            probe.verify()
        image = Image.open(io.BytesIO(contents))
        image = ImageOps.exif_transpose(image).convert("RGB")
        return image
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Invalid image file: {exc}") from exc


def generate_gradcam(model_key: str, image_pil: Image.Image, pred_idx: int) -> Dict[str, str]:
    """
    Generates Grad-CAM attention artifacts using forward & backward hooks on the
    architecture's target convolutional block:
    - gradcamOverlayBase64: 55% aligned 224x224 leaf + 45% JET heatmap
    - gradcamHeatmapBase64: pure 224x224 JET heatmap (for adjustable opacity slider)
    - gradcamInputBase64: exact 224x224 Resize(256)+CenterCrop(224) input leaf
    """
    model = MODELS.get(model_key)
    target_getter = MODEL_REGISTRY.get(model_key, {}).get("targetLayer")
    if model is None or not target_getter:
        return {"overlay": "", "heatmap": "", "input": ""}

    lock = MODEL_LOCKS.get(model_key) or threading.Lock()
    with lock:
        activations: List[torch.Tensor] = []
        gradients: List[torch.Tensor] = []

        def forward_hook(_module, _inp, out):
            activations.append(out)

        def backward_hook(_module, _grad_in, grad_out):
            gradients.append(grad_out[0])

        target_module = target_getter(model)
        f_handle = target_module.register_forward_hook(forward_hook)
        b_handle = target_module.register_full_backward_hook(backward_hook)

        try:
            aligned_pil = spatial_crop_transform(image_pil)
            img_np = np.array(aligned_pil)

            tensor = val_test_transform(image_pil).unsqueeze(0).to(device)
            tensor.requires_grad_(True)

            output = model(tensor)
            score = output[0, pred_idx]
            model.zero_grad()
            score.backward()

            if not activations or not gradients:
                return {"overlay": "", "heatmap": "", "input": ""}

            act = activations[0].detach()   # [1, C, H, W]
            grad = gradients[0].detach()    # [1, C, H, W]

            weights = torch.mean(grad, dim=[2, 3], keepdim=True)
            cam = torch.sum(weights * act, dim=1, keepdim=True)
            cam = torch.relu(cam).squeeze().cpu().numpy()

            cam_min, cam_max = float(cam.min()), float(cam.max())
            cam = (cam - cam_min) / (cam_max - cam_min + 1e-8)

            cam_resized = cv2.resize(cam, (224, 224))
            heatmap_bgr = cv2.applyColorMap(np.uint8(255 * cam_resized), cv2.COLORMAP_JET)
            heatmap_rgb = cv2.cvtColor(heatmap_bgr, cv2.COLOR_BGR2RGB)

            overlay_np = np.uint8(0.55 * img_np + 0.45 * heatmap_rgb)

            return {
                "overlay": _encode_pil_jpeg_b64(Image.fromarray(overlay_np), quality=90),
                "heatmap": _encode_pil_jpeg_b64(Image.fromarray(heatmap_rgb), quality=90),
                "input": _encode_pil_jpeg_b64(aligned_pil, quality=92),
            }
        except Exception as exc:
            print(f"Grad-CAM generation error on {model_key}: {exc}")
            return {"overlay": "", "heatmap": "", "input": ""}
        finally:
            f_handle.remove()
            b_handle.remove()
            model.zero_grad()


def run_inference_single(model_key: str, image_pil: Image.Image) -> Dict[str, Any]:
    """Runs a single forward pass on the given model and formats softmax probabilities."""
    model = MODELS.get(model_key)
    if model is None:
        raise HTTPException(status_code=503, detail=f"Model '{model_key}' is not loaded.")

    meta = MODEL_REGISTRY.get(model_key, {})
    tensor = val_test_transform(image_pil).unsqueeze(0).to(device)

    lock = MODEL_LOCKS.get(model_key) or threading.Lock()
    with lock:
        start_time = time.perf_counter()
        with torch.no_grad():
            outputs = model(tensor)
            probs_tensor = torch.softmax(outputs, dim=1).squeeze(0)
        if device.type == "mps" and hasattr(torch.mps, "synchronize"):
            torch.mps.synchronize()
        elif device.type == "cuda":
            torch.cuda.synchronize()
        end_time = time.perf_counter()

    latency_ms = (end_time - start_time) * 1000.0
    probs_list = probs_tensor.cpu().numpy().tolist()
    pred_index = int(torch.argmax(probs_tensor).item())
    confidence = float(probs_list[pred_index] * 100.0)
    predicted_category = CLASS_MAP[pred_index]

    formatted_probabilities: List[Dict[str, Any]] = []
    for idx, prob_val in enumerate(probs_list):
        formatted_probabilities.append({
            "classId": CLASS_MAP[idx]["id"],
            "className": CLASS_MAP[idx]["name"],
            "probability": float(round(prob_val * 100.0, 2)),
            "type": CLASS_MAP[idx]["type"],
        })
    formatted_probabilities.sort(key=lambda x: x["probability"], reverse=True)

    return {
        "modelId": model_key,
        "modelName": meta.get("name", model_key),
        "predIndex": pred_index,
        "classId": predicted_category["id"],
        "className": predicted_category["name"],
        "confidence": float(round(confidence, 1)),
        "probabilities": formatted_probabilities,
        "latencyMs": float(round(latency_ms, 2)),
        "isMock": False,
    }


@app.get("/")
def read_root():
    return {
        "status": "online",
        "service": "Uzhavu Tomato Leaf Disease Classification & Explainable AI API",
        "device": str(device),
        "modelsLoaded": list(MODELS.keys()),
        "endpoints": ["POST /predict", "POST /predict-all", "GET /models", "GET /health"],
    }


@app.get("/health")
def health_check():
    return {
        "status": "ok" if len(MODELS) == len(MODEL_REGISTRY) else "degraded",
        "device": str(device),
        "models_loaded_count": len(MODELS),
        "expected_models_count": len(MODEL_REGISTRY),
        "models": list(MODELS.keys()),
    }


@app.get("/models")
def get_model_benchmarks():
    """Returns details and evaluated test benchmarks for all 4 supported architectures."""
    return [
        {
            "id": k,
            "name": v["name"],
            "accuracy": v["accuracy"],
            "macroF1": v["macroF1"],
            "latencyMs": v["latencyBenchmarkMs"],
            "params": v["params"],
            "sizeMB": v["sizeMB"],
            "keyStrength": v["keyStrength"],
            "isLoaded": k in MODELS,
        }
        for k, v in MODEL_REGISTRY.items()
    ]


@app.post("/predict", dependencies=[Depends(verify_api_key)])
async def predict(
    file: UploadFile = File(...),
    model: str = Query(default="efficientnet_b0", description="Model architecture ID"),
):
    """Single-model inference endpoint with genuine Grad-CAM explainability artifacts."""
    if model not in MODEL_REGISTRY:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported model '{model}'. Choose from {list(MODEL_REGISTRY.keys())}",
        )

    image = await parse_and_validate_image(file)
    result = run_inference_single(model, image)
    gradcam = generate_gradcam(model, image, result["predIndex"])

    result["gradcamOverlayBase64"] = gradcam["overlay"]
    result["gradcamHeatmapBase64"] = gradcam["heatmap"]
    result["gradcamInputBase64"] = gradcam["input"]
    result["device"] = str(device)
    del result["predIndex"]
    return result


@app.post("/predict-all", dependencies=[Depends(verify_api_key)])
async def predict_all_models(file: UploadFile = File(...)):
    """
    Runs all 4 trained research architectures on the leaf simultaneously,
    preserving the exact majority-vote consensus implementation from server.py.
    """
    image = await parse_and_validate_image(file)

    model_results = []
    class_votes: Dict[str, int] = {}
    total_latency = 0.0

    for model_key in ["efficientnet_b0", "mobilenet_v3_large", "resnet18", "densenet121"]:
        if model_key in MODELS:
            res = run_inference_single(model_key, image)
            model_results.append({
                "modelId": res["modelId"],
                "modelName": res["modelName"],
                "classId": res["classId"],
                "className": res["className"],
                "confidence": res["confidence"],
                "latencyMs": res["latencyMs"],
                "probabilities": res["probabilities"],
            })
            class_votes[res["className"]] = class_votes.get(res["className"], 0) + 1
            total_latency += res["latencyMs"]

    if not model_results:
        raise HTTPException(status_code=503, detail="No models loaded.")

    # Exact consensus voting from original server.py
    consensus_class = max(class_votes, key=class_votes.get)
    agreement_count = class_votes[consensus_class]
    agreeing_confidences = [
        m["confidence"] for m in model_results if m["className"] == consensus_class
    ]
    avg_confidence = float(round(sum(agreeing_confidences) / len(agreeing_confidences), 1))

    fastest = min(model_results, key=lambda x: x["latencyMs"])
    highest_conf = max(model_results, key=lambda x: x["confidence"])

    # Compute mean 8-class probability distribution across loaded models
    class_prob_sums: Dict[str, float] = {c["name"]: 0.0 for c in CLASS_MAP}
    for m_res in model_results:
        for p in m_res["probabilities"]:
            class_prob_sums[p["className"]] += float(p["probability"])
    consensus_probabilities = [
        {
            "classId": c["id"],
            "className": c["name"],
            "probability": float(round(class_prob_sums[c["name"]] / len(model_results), 2)),
            "type": c["type"],
        }
        for c in CLASS_MAP
    ]
    consensus_probabilities.sort(key=lambda x: x["probability"], reverse=True)

    consensus_cat = next(c for c in CLASS_MAP if c["name"] == consensus_class)
    primary_pred_idx = CLASS_MAP.index(consensus_cat)
    gradcam_model_id = "efficientnet_b0" if "efficientnet_b0" in MODELS else model_results[0]["modelId"]
    primary_gradcam = generate_gradcam(gradcam_model_id, image, primary_pred_idx)

    return {
        "models": model_results,
        "consensus": {
            "consensusClassId": consensus_cat["id"],
            "consensusClassName": consensus_class,
            "agreementCount": agreement_count,
            "totalModels": len(model_results),
            "agreementRatio": f"{agreement_count}/{len(model_results)}",
            "averageConfidence": avg_confidence,
            "fastestModel": fastest["modelName"],
            "fastestLatencyMs": fastest["latencyMs"],
            "highestConfidenceModel": highest_conf["modelName"],
            "highestConfidence": highest_conf["confidence"],
            "totalLatencyMs": float(round(total_latency, 2)),
        },
        "consensusProbabilities": consensus_probabilities,
        "gradcamModelId": gradcam_model_id,
        "gradcamOverlayBase64": primary_gradcam["overlay"],
        "gradcamHeatmapBase64": primary_gradcam["heatmap"],
        "gradcamInputBase64": primary_gradcam["input"],
        "device": str(device),
    }


if __name__ == "__main__":
    import uvicorn

    port = int(os.environ.get("PLANT_DIAGNOSIS_PORT", "8000"))
    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=False)
