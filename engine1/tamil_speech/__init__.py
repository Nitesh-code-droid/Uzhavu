"""Tamil Speech-to-Text (Whisper), Cohere Farmer LLM, and Text-to-Speech (Indic-TTS) engine."""

from .llm import CohereFarmerAdvisor, LLMResult
from .pipeline import TamilSpeechPipeline, TextTurnResult, VoiceTurnResult
from .stt import TamilWhisperSTT, TranscriptionResult
from .tts import TamilIndicTTS

__all__ = [
    "CohereFarmerAdvisor",
    "LLMResult",
    "TamilWhisperSTT",
    "TranscriptionResult",
    "TamilIndicTTS",
    "TamilSpeechPipeline",
    "TextTurnResult",
    "VoiceTurnResult",
]
