# Uzhavu Plant Disease Diagnosis — PyTorch + FastAPI Inference Server

This service runs the four trained Tomato-Village CNN checkpoints from the standalone research project (`/Users/sai/Tomato`) for Uzhavu's `/plant-diagnosis` screen.

## Included Checkpoints (`./checkpoints/`)

| Model ID | Architecture | Test Accuracy | Macro F1 | Checkpoint File |
|---|---|---:|---:|---|
| `efficientnet_b0` | EfficientNet-B0 | 93.06% | 0.9005 | `efficientnet_b0_best.pth` |
| `mobilenet_v3_large` | MobileNetV3-Large | 92.41% | 0.9073 | `mobilenet_v3_large_best.pth` |
| `resnet18` | ResNet18 | 91.54% | 0.8915 | `resnet18_best.pth` |
| `densenet121` | DenseNet121 | 90.67% | 0.8853 | `densenet121_best.pth` |

## Local Setup & Run

Using the existing Python ML virtual environment (`/Users/sai/Space/venv`) or a fresh venv:

```bash
cd server/plant_diagnosis
# Option A: existing Space venv with PyTorch + MPS + FastAPI + OpenCV installed
/Users/sai/Space/venv/bin/python main.py

# Option B: new virtual environment
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --host 0.0.0.0 --port 8000
```

Verify the server:

```bash
curl http://localhost:8000/health
curl http://localhost:8000/models
```

## Connecting from Expo / Physical Device

Set `EXPO_PUBLIC_PLANT_DIAGNOSIS_URL` in the root `.env` file:

- **iOS Simulator / Expo Web:** `http://localhost:8000`
- **Android Emulator:** `http://10.0.2.2:8000`
- **Physical Phone (Expo Go on same Wi-Fi):** `http://<YOUR_MAC_LAN_IP>:8000` (find via `ipconfig getifaddr en0`)
- **Production Deployment:** `https://your-deployed-inference-api.example.com`

You can also change the endpoint directly inside Uzhavu's `/plant-diagnosis` Backend Status panel when testing on a physical device.

## Production Deployment (Docker / Cloud)

```bash
cd server/plant_diagnosis
docker build -t uzhavu-plant-diagnosis .
docker run -p 8000:8000 \
  -e ALLOWED_ORIGINS="https://your-app-domain.com" \
  -e PLANT_DIAGNOSIS_API_KEY="your-secret-key" \
  uzhavu-plant-diagnosis
```

Environment variables supported by `main.py`:

| Variable | Default | Description |
|---|---|---|
| `PLANT_DIAGNOSIS_PORT` | `8000` | Server port |
| `PLANT_DIAGNOSIS_CHECKPOINTS_DIR` | `./checkpoints` | Directory containing the 4 `*_best.pth` files |
| `PLANT_DIAGNOSIS_MAX_UPLOAD_MB` | `10` | Maximum allowed image upload size in MB |
| `ALLOWED_ORIGINS` | `*` | Comma-separated CORS origins |
| `PLANT_DIAGNOSIS_API_KEY` | *(unset)* | Optional `X-API-Key` header enforcement |
