#!/usr/bin/env python3
"""Download and extract Indic-TTS Tamil (`ta`) and pre-cache Whisper Tamil STT."""

from __future__ import annotations

import argparse
import shutil
import urllib.request
import zipfile
from pathlib import Path

from tamil_speech.config import MODELS_DIR, WHISPER_HUB_ID, WHISPER_LOCAL_DIR, resolve_tamil_tts_paths

INDIC_TTS_TA_URL = "https://github.com/AI4Bharat/Indic-TTS/releases/download/v1-checkpoints-release/ta.zip"


def download_tamil_tts(models_dir: Path, force: bool = False) -> Path:
    models_dir.mkdir(parents=True, exist_ok=True)
    if not force:
        try:
            paths = resolve_tamil_tts_paths(models_dir)
            print(f"[TTS] Found existing checkpoints at {paths.root}")
            return paths.root
        except FileNotFoundError:
            pass

    zip_path = models_dir / "ta.zip"
    if force or not zip_path.exists() or zip_path.stat().st_size == 0:
        print(f"[TTS] Downloading {INDIC_TTS_TA_URL} -> {zip_path}")
        with urllib.request.urlopen(INDIC_TTS_TA_URL) as resp, zip_path.open("wb") as out:
            shutil.copyfileobj(resp, out)

    print(f"[TTS] Extracting {zip_path} -> {models_dir}")
    with zipfile.ZipFile(zip_path, "r") as zf:
        zf.extractall(models_dir)

    paths = resolve_tamil_tts_paths(models_dir)
    print(f"[TTS] Ready at {paths.root}")
    return paths.root


def download_whisper_stt(out_dir: Path = WHISPER_LOCAL_DIR, force: bool = False) -> None:
    """Fetch the Whisper Tamil checkpoint and save it as fp16 safetensors in `out_dir`.

    The hub repo only has `pytorch_model.bin`; transformers will not torch.load that on torch < 2.6,
    so load it ourselves (weights only, memory-mapped) and write fp16 safetensors tensor by tensor,
    without building the model: peak RAM stays near the fp16 size (~3 GB).
    """
    import torch
    from huggingface_hub import snapshot_download
    from safetensors.torch import save_file

    if (out_dir / "model.safetensors").exists() and not force:
        print(f"[STT] Found converted model at {out_dir}")
        return

    print(f"[STT] Downloading '{WHISPER_HUB_ID}'...")
    snap = Path(snapshot_download(WHISPER_HUB_ID, allow_patterns=["*.json", "*.txt", "pytorch_model.bin"]))

    print(f"[STT] Converting to fp16 safetensors -> {out_dir}")
    state = torch.load(snap / "pytorch_model.bin", map_location="cpu", weights_only=True, mmap=True)
    # proj_out is tied to the decoder embeddings; transformers re-ties it on load.
    fp16 = {
        k: (v.half() if v.is_floating_point() else v).contiguous()
        for k, v in state.items()
        if k != "proj_out.weight"
    }
    del state
    out_dir.mkdir(parents=True, exist_ok=True)
    save_file(fp16, str(out_dir / "model.safetensors"), metadata={"format": "pt"})
    for f in snap.iterdir():
        if f.suffix in {".json", ".txt"}:
            shutil.copyfile(f, out_dir / f.name)
    print(f"[STT] Ready at {out_dir}")


def main() -> None:
    parser = argparse.ArgumentParser(description="Download Tamil STT and TTS models.")
    parser.add_argument("--models-dir", type=Path, default=MODELS_DIR, help="Directory for TTS checkpoints.")
    parser.add_argument("--skip-tts", action="store_true", help="Skip downloading Indic-TTS Tamil checkpoints.")
    parser.add_argument("--skip-stt", action="store_true", help="Skip caching Whisper Tamil STT model.")
    parser.add_argument("--force", action="store_true", help="Re-download TTS zip even if present.")
    args = parser.parse_args()

    if not args.skip_tts:
        download_tamil_tts(args.models_dir, force=args.force)
    if not args.skip_stt:
        download_whisper_stt(force=args.force)


if __name__ == "__main__":
    main()
