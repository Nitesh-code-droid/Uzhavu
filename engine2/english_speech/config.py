"""Configuration and environment helpers for English STT, Cohere LLM, and Kokoro TTS."""

from __future__ import annotations

import os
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

MODELS_DIR = Path(os.environ.get("ENGLISH_MODELS_DIR", str(BASE_DIR / "models")))
KOKORO_MODEL_PATH = Path(os.environ.get("KOKORO_MODEL_PATH", str(MODELS_DIR / "kokoro-v1.0.int8.onnx")))
KOKORO_VOICES_PATH = Path(os.environ.get("KOKORO_VOICES_PATH", str(MODELS_DIR / "voices-v1.0.bin")))
KOKORO_DEFAULT_VOICE = "am_michael"

COHERE_CHAT_URL = os.environ.get("COHERE_API_URL", "https://api.cohere.com/v2/chat")
COHERE_STT_URL = os.environ.get("COHERE_STT_URL", "https://api.cohere.com/v2/audio/transcriptions")
COHERE_DEFAULT_MODEL = "command-a-plus-05-2026"
COHERE_DEFAULT_STT_MODEL = "cohere-transcribe-03-2026"


def get_cohere_api_key() -> str:
    """Return the configured Cohere API key."""
    if not os.environ.get("COHERE_API_KEY"):
        _load_dotenv(BASE_DIR / ".env")
    return os.environ.get("COHERE_API_KEY", "").strip()


def get_cohere_model() -> str:
    """Return the configured Cohere chat model ID."""
    if not os.environ.get("COHERE_MODEL"):
        _load_dotenv(BASE_DIR / ".env")
    return os.environ.get("COHERE_MODEL", COHERE_DEFAULT_MODEL).strip() or COHERE_DEFAULT_MODEL


def get_cohere_stt_model() -> str:
    """Return the configured Cohere Transcribe model ID."""
    if not os.environ.get("COHERE_STT_MODEL"):
        _load_dotenv(BASE_DIR / ".env")
    return os.environ.get("COHERE_STT_MODEL", COHERE_DEFAULT_STT_MODEL).strip() or COHERE_DEFAULT_STT_MODEL


def get_kokoro_voice() -> str:
    """Return the configured Kokoro male English voice."""
    if not os.environ.get("KOKORO_VOICE"):
        _load_dotenv(BASE_DIR / ".env")
    return os.environ.get("KOKORO_VOICE", KOKORO_DEFAULT_VOICE).strip() or KOKORO_DEFAULT_VOICE
