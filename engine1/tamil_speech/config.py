"""Configuration paths and runtime defaults for Tamil STT & TTS."""

from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent


def _load_dotenv(dotenv_path: Path) -> None:
    """Populate `os.environ` from a local `.env` file without overriding set vars."""
    if not dotenv_path.exists():
        return
    for raw_line in dotenv_path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        key = key.strip()
        value = value.strip().strip('"').strip("'")
        if key and key not in os.environ:
            os.environ[key] = value


_load_dotenv(BASE_DIR / ".env")

MODELS_DIR = Path(os.environ.get("TAMIL_MODELS_DIR", str(BASE_DIR / "models")))
WHISPER_HUB_ID = "vasista22/whisper-tamil-large-v2"
# The hub repo only ships `pytorch_model.bin`, which transformers refuses to torch.load on torch < 2.6
# (and TTS pins torch < 2.6). scripts/download_models.py converts it to fp16 safetensors here.
WHISPER_LOCAL_DIR = MODELS_DIR / "whisper-tamil-large-v2"
WHISPER_MODEL_ID = os.environ.get("TAMIL_STT_MODEL") or (
    str(WHISPER_LOCAL_DIR) if (WHISPER_LOCAL_DIR / "model.safetensors").exists() else WHISPER_HUB_ID
)
COHERE_API_URL = os.environ.get("COHERE_API_URL", "https://api.cohere.com/v2/chat")
COHERE_DEFAULT_MODEL = "command-a-plus-05-2026"


def get_cohere_api_key() -> str:
    """Return the configured Cohere API key (re-reading `.env` if needed)."""
    if not os.environ.get("COHERE_API_KEY"):
        _load_dotenv(BASE_DIR / ".env")
    return os.environ.get("COHERE_API_KEY", "").strip()


def get_cohere_model() -> str:
    """Return the configured Cohere model name."""
    if not os.environ.get("COHERE_MODEL"):
        _load_dotenv(BASE_DIR / ".env")
    return os.environ.get("COHERE_MODEL", COHERE_DEFAULT_MODEL).strip() or COHERE_DEFAULT_MODEL


@dataclass(frozen=True)
class IndicTTSPaths:
    """Resolved file paths for AI4Bharat Indic-TTS Tamil FastPitch + HiFi-GAN."""

    root: Path
    model_path: Path
    config_path: Path
    speakers_file: Path | None
    vocoder_path: Path
    vocoder_config_path: Path


def resolve_tamil_tts_paths(models_dir: Path | None = None) -> IndicTTSPaths:
    """Locate the extracted Indic-TTS Tamil (`ta`) FastPitch and HiFi-GAN files."""
    base = Path(models_dir) if models_dir else MODELS_DIR
    candidates = [
        base / "ta",
        base / "v1" / "ta",
        base,
    ]
    for root in candidates:
        fp_dir = root / "fastpitch"
        hg_dir = root / "hifigan"
        model_path = fp_dir / "best_model.pth"
        vocoder_path = hg_dir / "best_model.pth"
        if model_path.exists() and vocoder_path.exists():
            # Some releases put config.json inside fastpitch/, others at ta/config.json
            fp_config = fp_dir / "config.json"
            if not fp_config.exists():
                fp_config = root / "config.json"
            speakers = fp_dir / "speakers.pth"
            if not speakers.exists():
                speakers_alt = root / "speakers.pth"
                speakers = speakers_alt if speakers_alt.exists() else None
            hg_config = hg_dir / "config.json"
            return IndicTTSPaths(
                root=root,
                model_path=model_path,
                config_path=fp_config,
                speakers_file=speakers,
                vocoder_path=vocoder_path,
                vocoder_config_path=hg_config,
            )

    raise FileNotFoundError(
        f"Indic-TTS Tamil checkpoints not found under '{base}'. "
        "Run `python scripts/download_models.py` to download and extract `ta.zip`."
    )
