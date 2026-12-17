#!/usr/bin/env python3
"""Download and extract Indic-TTS Tamil (`ta`) and pre-cache Whisper Tamil STT."""

from __future__ import annotations

import argparse
import shutil
import urllib.request
import zipfile
from pathlib import Path

from tamil_speech.config import MODELS_DIR, WHISPER_MODEL_ID, resolve_tamil_tts_paths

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


def download_whisper_stt(model_id: str = WHISPER_MODEL_ID) -> None:
    from transformers import AutoModelForSpeechSeq2Seq, AutoProcessor

    print(f"[STT] Downloading/caching Hugging Face model '{model_id}'...")
    AutoProcessor.from_pretrained(model_id)
    AutoModelForSpeechSeq2Seq.from_pretrained(model_id)
    print(f"[STT] Cached '{model_id}'.")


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
        download_whisper_stt()


if __name__ == "__main__":
    main()
