"""English Text-to-Speech (TTS) using Kokoro-82M ONNX (`kokoro-onnx`)."""

from __future__ import annotations

import logging
import shutil
import threading
import urllib.request
from pathlib import Path
from typing import List, Optional, Tuple

import numpy as np

from .audio_utils import waveform_to_wav_bytes
from .config import KOKORO_MODEL_PATH, KOKORO_VOICES_PATH, get_kokoro_voice

logger = logging.getLogger(__name__)

KOKORO_MODEL_URL = (
    "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.int8.onnx"
)
KOKORO_VOICES_URL = (
    "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin"
)

MALE_ENGLISH_VOICES = ("am_michael", "am_adam", "am_fenrir", "am_eric", "bm_george", "bm_daniel", "bm_lewis")


def _download_if_missing(url: str, dest: Path) -> None:
    if dest.exists() and dest.stat().st_size > 0:
        return
    dest.parent.mkdir(parents=True, exist_ok=True)
    logger.info("Downloading %s -> %s", url, dest)
    tmp = dest.with_suffix(dest.suffix + ".part")
    with urllib.request.urlopen(url) as resp, tmp.open("wb") as out:
        shutil.copyfileobj(resp, out)
    tmp.replace(dest)


class KokoroEnglishTTS:
    """Fast local 24 kHz English male TTS wrapper around `kokoro_onnx.Kokoro`."""

    def __init__(
        self,
        model_path: Path = KOKORO_MODEL_PATH,
        voices_path: Path = KOKORO_VOICES_PATH,
        default_voice: Optional[str] = None,
    ) -> None:
        self.model_path = Path(model_path)
        self.voices_path = Path(voices_path)
        self.default_voice = default_voice or get_kokoro_voice()
        self.sample_rate = 24000
        self._lock = threading.Lock()
        self._kokoro = None

    @property
    def is_loaded(self) -> bool:
        return self._kokoro is not None

    @property
    def available_voices(self) -> List[str]:
        if self._kokoro is None:
            return list(MALE_ENGLISH_VOICES)
        return sorted(str(k) for k in self._kokoro.voices.keys())

    def load(self) -> None:
        """Download (if missing) and load Kokoro-82M INT8 ONNX into memory."""
        with self._lock:
            if self._kokoro is not None:
                return
            from kokoro_onnx import Kokoro

            _download_if_missing(KOKORO_MODEL_URL, self.model_path)
            _download_if_missing(KOKORO_VOICES_URL, self.voices_path)
            logger.info("Loading Kokoro English TTS (%s, voice=%s)...", self.model_path.name, self.default_voice)
            self._kokoro = Kokoro(str(self.model_path), str(self.voices_path))
            logger.info("Kokoro English TTS loaded.")

    def _resolve_voice(self, voice: Optional[str]) -> str:
        requested = (voice or self.default_voice).strip()
        if requested.lower() in ("male", "default", ""):
            return self.default_voice
        return requested

    def synthesize(self, text: str, voice: Optional[str] = None, speed: float = 1.0) -> Tuple[np.ndarray, int]:
        """Synthesize English text into a 24 kHz float32 waveform."""
        clean = (text or "").strip()
        if not clean:
            raise ValueError("Input text must not be empty.")
        if self._kokoro is None:
            self.load()
        voice_name = self._resolve_voice(voice)
        with self._lock:
            samples, sr = self._kokoro.create(clean, voice=voice_name, speed=speed, lang="en-us")
        self.sample_rate = int(sr)
        return np.asarray(samples, dtype=np.float32).reshape(-1), int(sr)

    def synthesize_wav_bytes(self, text: str, voice: Optional[str] = None) -> bytes:
        """Synthesize English text directly into 16-bit PCM WAV bytes."""
        wav, sr = self.synthesize(text, voice=voice)
        return waveform_to_wav_bytes(wav, sample_rate=sr)
