"""Unified sequential English STT -> Cohere Farmer LLM -> Kokoro TTS pipeline."""

from __future__ import annotations

import time
from dataclasses import dataclass
from typing import Mapping, Optional, Sequence

from .audio_utils import AudioInput
from .llm import CohereEnglishFarmerAdvisor
from .stt import CohereTranscribeSTT, TranscriptionResult
from .tts import KokoroEnglishTTS


@dataclass
class VoiceTurnResult:
    """Full English voice turn output (transcribed input, response text, and WAV audio)."""

    input_text: str
    response_text: str
    tts_text: str
    audio_wav_bytes: bytes
    sample_rate: int
    stt_result: TranscriptionResult
    llm_model: str
    llm_elapsed_seconds: float
    tts_elapsed_seconds: float


@dataclass
class TextTurnResult:
    """Full English text turn output (input text, LLM response text, and WAV audio)."""

    input_text: str
    response_text: str
    tts_text: str
    audio_wav_bytes: bytes
    sample_rate: int
    llm_model: str
    llm_elapsed_seconds: float
    tts_elapsed_seconds: float


class EnglishSpeechPipeline:
    """Combines Cohere Transcribe STT, Cohere Farmer LLM, and Kokoro TTS sequentially."""

    def __init__(
        self,
        stt: Optional[CohereTranscribeSTT] = None,
        llm: Optional[CohereEnglishFarmerAdvisor] = None,
        tts: Optional[KokoroEnglishTTS] = None,
    ) -> None:
        self.stt = stt or CohereTranscribeSTT()
        self.llm = llm or CohereEnglishFarmerAdvisor()
        self.tts = tts or KokoroEnglishTTS()

    def warmup(self) -> None:
        """Validate Cohere config and preload Kokoro TTS into memory."""
        self.stt.load()
        self.tts.load()

    def speech_to_text(self, audio: AudioInput) -> TranscriptionResult:
        """Transcribe English audio via Cohere Transcribe."""
        return self.stt.transcribe(audio, language="en")

    def text_to_speech(self, text: str, voice: Optional[str] = None) -> bytes:
        """Convert English text into spoken 24 kHz WAV bytes via Kokoro."""
        return self.tts.synthesize_wav_bytes(text, voice=voice)

    def process_voice_turn(
        self,
        audio: AudioInput,
        voice: Optional[str] = None,
        history: Optional[Sequence[Mapping[str, str]]] = None,
    ) -> VoiceTurnResult:
        """Sequential engine: 1) Cohere Transcribe STT -> 2) Cohere Farmer LLM -> 3) Maya 2 Native TTS."""
        # Step 1: Voice -> Text (Cohere Transcribe)
        stt_result = self.stt.transcribe(audio, language="en")
        transcript = stt_result.text.strip()
        if not transcript:
            fallback = "Sorry, I couldn't hear you clearly. Please speak again."
            tts_start = time.perf_counter()
            wav_bytes = self.tts.synthesize_wav_bytes(fallback, voice=voice)
            return VoiceTurnResult(
                input_text="",
                response_text=fallback,
                tts_text=fallback,
                audio_wav_bytes=wav_bytes,
                sample_rate=self.tts.sample_rate,
                stt_result=stt_result,
                llm_model=self.llm.model,
                llm_elapsed_seconds=0.0,
                tts_elapsed_seconds=round(time.perf_counter() - tts_start, 3),
            )

        # Step 2: Text -> Cohere Farmer Advisor LLM
        llm_result = self.llm.advise(transcript, history=history)

        # Step 3: Advice Text -> Maya 2 Native Speech (TTS)
        tts_start = time.perf_counter()
        wav_bytes = self.tts.synthesize_wav_bytes(llm_result.text, voice=voice)
        tts_elapsed = round(time.perf_counter() - tts_start, 3)

        return VoiceTurnResult(
            input_text=transcript,
            response_text=llm_result.text,
            tts_text=llm_result.text,
            audio_wav_bytes=wav_bytes,
            sample_rate=self.tts.sample_rate,
            stt_result=stt_result,
            llm_model=llm_result.model,
            llm_elapsed_seconds=llm_result.elapsed_seconds,
            tts_elapsed_seconds=tts_elapsed,
        )

    def process_text_turn(
        self,
        text: str,
        voice: Optional[str] = None,
        history: Optional[Sequence[Mapping[str, str]]] = None,
    ) -> TextTurnResult:
        """Sequential text engine: 1) Cohere Farmer LLM -> 2) Maya 2 Native TTS."""
        clean_input = (text or "").strip()
        if not clean_input:
            raise ValueError("Input text must not be empty.")

        llm_result = self.llm.advise(clean_input, history=history)
        tts_start = time.perf_counter()
        wav_bytes = self.tts.synthesize_wav_bytes(llm_result.text, voice=voice)
        tts_elapsed = round(time.perf_counter() - tts_start, 3)

        return TextTurnResult(
            input_text=clean_input,
            response_text=llm_result.text,
            tts_text=llm_result.text,
            audio_wav_bytes=wav_bytes,
            sample_rate=self.tts.sample_rate,
            llm_model=llm_result.model,
            llm_elapsed_seconds=llm_result.elapsed_seconds,
            tts_elapsed_seconds=tts_elapsed,
        )
