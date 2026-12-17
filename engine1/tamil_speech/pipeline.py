"""Unified Tamil STT -> Cohere Farmer LLM -> TTS pipeline."""

from __future__ import annotations

import re
import time
from dataclasses import dataclass
from pathlib import Path
from typing import Callable, Mapping, Optional, Sequence

from .audio_utils import AudioInput
from .config import WHISPER_MODEL_ID
from .llm import CohereFarmerAdvisor
from .stt import TamilWhisperSTT, TranscriptionResult
from .tts import TamilIndicTTS

_LATIN_RE = re.compile(r"[A-Za-z]+")
_MULTI_SPACE_RE = re.compile(r"\s+")
_TAMIL_CHAR_RE = re.compile(r"[\u0B80-\u0BFF]")


def _prepare_tamil_tts_text(text: str) -> str:
    """Ensure text passed to Indic-TTS contains speakable Tamil characters."""
    cleaned = _MULTI_SPACE_RE.sub(" ", _LATIN_RE.sub(" ", text or "")).strip()
    if _TAMIL_CHAR_RE.search(cleaned):
        return cleaned
    return "உங்கள் கேள்விக்கான பதில் திரையில் உள்ளது."


@dataclass
class VoiceTurnResult:
    """Full voice turn output (transcribed input, response text, and WAV audio)."""

    input_text: str
    response_text: str
    audio_wav_bytes: bytes
    sample_rate: int
    stt_result: TranscriptionResult
    tts_text: str = ""
    llm_model: str = ""
    llm_elapsed_seconds: float = 0.0
    tts_elapsed_seconds: float = 0.0


@dataclass
class TextTurnResult:
    """Full text turn output (input text, LLM response text, and WAV audio)."""

    input_text: str
    response_text: str
    tts_text: str
    audio_wav_bytes: bytes
    sample_rate: int
    llm_model: str
    llm_elapsed_seconds: float
    tts_elapsed_seconds: float


class TamilSpeechPipeline:
    """Combines Tamil Whisper STT, Cohere Farmer LLM, and Indic-TTS sequentially."""

    def __init__(
        self,
        stt_model_id: str = WHISPER_MODEL_ID,
        stt_device: str = "auto",
        tts_models_dir: Optional[Path] = None,
        tts_use_cuda: Optional[bool] = None,
        default_speaker: str = "male",
        llm: Optional[CohereFarmerAdvisor] = None,
    ) -> None:
        self.stt = TamilWhisperSTT(model_id=stt_model_id, device=stt_device)
        self.tts = TamilIndicTTS(
            models_dir=tts_models_dir,
            use_cuda=tts_use_cuda,
            default_speaker=default_speaker,
        )
        self.llm = llm or CohereFarmerAdvisor()

    def warmup(self) -> None:
        """Preload both STT and TTS models into memory."""
        self.stt.load()
        self.tts.load()

    def speech_to_text(self, audio: AudioInput) -> TranscriptionResult:
        """Transcribe Tamil audio into Tamil text."""
        return self.stt.transcribe(audio)

    def text_to_speech(self, text: str, speaker: Optional[str] = None) -> bytes:
        """Convert Tamil text into spoken Tamil WAV bytes."""
        return self.tts.synthesize_wav_bytes(_prepare_tamil_tts_text(text), speaker=speaker)

    def process_voice(
        self,
        audio: AudioInput,
        respond_fn: Optional[Callable[[str], str]] = None,
        speaker: Optional[str] = None,
    ) -> VoiceTurnResult:
        """Run STT -> optional `respond_fn(tamil_text)` -> TTS."""
        stt_result = self.stt.transcribe(audio)
        response_text = respond_fn(stt_result.text) if respond_fn else stt_result.text
        if not response_text.strip():
            response_text = "மன்னிக்கவும், உங்கள் குரல் தெளிவாகக் கேட்கவில்லை."
        tts_start = time.perf_counter()
        wav_bytes = self.text_to_speech(response_text, speaker=speaker)
        tts_elapsed = round(time.perf_counter() - tts_start, 3)
        return VoiceTurnResult(
            input_text=stt_result.text,
            response_text=response_text,
            audio_wav_bytes=wav_bytes,
            sample_rate=self.tts.sample_rate,
            stt_result=stt_result,
            tts_text=_prepare_tamil_tts_text(response_text),
            tts_elapsed_seconds=tts_elapsed,
        )

    def process_voice_turn(
        self,
        audio: AudioInput,
        speaker: Optional[str] = None,
        lang: str = "ta",
        history: Optional[Sequence[Mapping[str, str]]] = None,
    ) -> VoiceTurnResult:
        """Sequential engine: 1) Whisper STT -> 2) Cohere Farmer LLM -> 3) Indic-TTS."""
        # Step 1: Voice -> Text (STT)
        stt_result = self.stt.transcribe(audio)
        transcript = stt_result.text.strip()
        if not transcript:
            is_en = str(lang).lower().startswith("en")
            fallback_display = (
                "Sorry, I couldn't hear you clearly. Please speak again."
                if is_en
                else "மன்னிக்கவும், உங்கள் குரல் தெளிவாகக் கேட்கவில்லை. மீண்டும் ஒருமுறை பேசுங்கள்."
            )
            fallback_tts = "மன்னிக்கவும், உங்கள் குரல் தெளிவாகக் கேட்கவில்லை. மீண்டும் ஒருமுறை பேசுங்கள்."
            tts_start = time.perf_counter()
            wav_bytes = self.text_to_speech(fallback_tts, speaker=speaker)
            return VoiceTurnResult(
                input_text="",
                response_text=fallback_display,
                audio_wav_bytes=wav_bytes,
                sample_rate=self.tts.sample_rate,
                stt_result=stt_result,
                tts_text=fallback_tts,
                llm_model=self.llm.model,
                llm_elapsed_seconds=0.0,
                tts_elapsed_seconds=round(time.perf_counter() - tts_start, 3),
            )

        # Step 2: Text -> Cohere Farmer Advisor LLM
        llm_result = self.llm.advise(transcript, lang=lang, history=history)

        # Step 3: Advice Text -> Speech (TTS)
        tts_text = _prepare_tamil_tts_text(llm_result.tts_text)
        tts_start = time.perf_counter()
        wav_bytes = self.tts.synthesize_wav_bytes(tts_text, speaker=speaker)
        tts_elapsed = round(time.perf_counter() - tts_start, 3)

        return VoiceTurnResult(
            input_text=transcript,
            response_text=llm_result.text,
            audio_wav_bytes=wav_bytes,
            sample_rate=self.tts.sample_rate,
            stt_result=stt_result,
            tts_text=tts_text,
            llm_model=llm_result.model,
            llm_elapsed_seconds=llm_result.elapsed_seconds,
            tts_elapsed_seconds=tts_elapsed,
        )

    def process_text_turn(
        self,
        text: str,
        speaker: Optional[str] = None,
        lang: str = "ta",
        history: Optional[Sequence[Mapping[str, str]]] = None,
    ) -> TextTurnResult:
        """Sequential engine for typed text: 1) Cohere Farmer LLM -> 2) Indic-TTS."""
        clean_input = (text or "").strip()
        if not clean_input:
            raise ValueError("Input text must not be empty.")

        llm_result = self.llm.advise(clean_input, lang=lang, history=history)
        tts_text = _prepare_tamil_tts_text(llm_result.tts_text)
        tts_start = time.perf_counter()
        wav_bytes = self.tts.synthesize_wav_bytes(tts_text, speaker=speaker)
        tts_elapsed = round(time.perf_counter() - tts_start, 3)

        return TextTurnResult(
            input_text=clean_input,
            response_text=llm_result.text,
            tts_text=tts_text,
            audio_wav_bytes=wav_bytes,
            sample_rate=self.tts.sample_rate,
            llm_model=llm_result.model,
            llm_elapsed_seconds=llm_result.elapsed_seconds,
            tts_elapsed_seconds=tts_elapsed,
        )
