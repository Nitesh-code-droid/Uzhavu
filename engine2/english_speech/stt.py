"""English Speech-to-Text (STT) using Cohere Transcribe (`cohere-transcribe-03-2026`)."""

from __future__ import annotations

import time
from dataclasses import dataclass
from typing import Optional

import requests

from .audio_utils import AudioInput, audio_to_wav_16k_bytes
from .config import COHERE_STT_URL, get_cohere_api_key, get_cohere_stt_model


@dataclass(frozen=True)
class TranscriptionResult:
    """Result returned by `CohereTranscribeSTT`."""

    text: str
    language: str
    duration_seconds: float
    elapsed_seconds: float
    device: str


class CohereTranscribeSTT:
    """Speech-to-Text client calling Cohere Transcribe (`cohere-transcribe-03-2026`)."""

    def __init__(
        self,
        api_key: Optional[str] = None,
        model_id: Optional[str] = None,
        api_url: str = COHERE_STT_URL,
        timeout_seconds: float = 45.0,
    ) -> None:
        self._explicit_api_key = api_key
        self._explicit_model = model_id
        self.api_url = api_url
        self.timeout_seconds = timeout_seconds

    @property
    def api_key(self) -> str:
        return (self._explicit_api_key if self._explicit_api_key is not None else get_cohere_api_key()).strip()

    @property
    def model_id(self) -> str:
        return (self._explicit_model if self._explicit_model is not None else get_cohere_stt_model()).strip()

    @property
    def is_loaded(self) -> bool:
        return bool(self.api_key)

    @property
    def device(self) -> str:
        return "cohere-api"

    def load(self) -> None:
        """Validate configuration for Cohere Transcribe API."""
        if not self.api_key:
            raise RuntimeError("COHERE_API_KEY is not configured for Cohere Transcribe.")

    def transcribe(self, audio: AudioInput, language: str = "en") -> TranscriptionResult:
        """Decode any audio input to 16 kHz WAV and transcribe via Cohere Transcribe."""
        if not self.api_key:
            raise RuntimeError("COHERE_API_KEY is not configured.")

        wav_bytes, duration_s = audio_to_wav_16k_bytes(audio)
        if duration_s <= 0.0:
            return TranscriptionResult(
                text="",
                language=language,
                duration_seconds=0.0,
                elapsed_seconds=0.0,
                device=self.device,
            )

        start = time.perf_counter()
        try:
            response = requests.post(
                self.api_url,
                headers={"Authorization": f"Bearer {self.api_key}"},
                data={"model": self.model_id, "language": language},
                files={"file": ("audio.wav", wav_bytes, "audio/wav")},
                timeout=self.timeout_seconds,
            )
        except requests.RequestException as exc:
            raise RuntimeError(f"Failed to reach Cohere Transcribe API: {exc}") from exc
        elapsed = time.perf_counter() - start

        if response.status_code >= 400:
            raise RuntimeError(f"Cohere Transcribe error ({response.status_code}): {response.text[:400]}")

        payload = response.json()
        text = str(payload.get("text") or "").strip()
        return TranscriptionResult(
            text=text,
            language=language,
            duration_seconds=duration_s,
            elapsed_seconds=round(elapsed, 3),
            device=self.device,
        )
