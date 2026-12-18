"""FastAPI backend exposing sequential STT -> Cohere LLM -> TTS endpoints."""

from __future__ import annotations

import base64
import json
import os
from contextlib import asynccontextmanager
from typing import List, Literal, Optional

from fastapi import FastAPI, File, Form, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from pydantic import BaseModel, Field

from crop_engine import CropEngine, build_router

from .pipeline import TamilSpeechPipeline

pipeline_instance = TamilSpeechPipeline(
    stt_device=os.environ.get("TAMIL_STT_DEVICE", "auto"),
    default_speaker=os.environ.get("TAMIL_TTS_SPEAKER", "male"),
)


crop_engine_instance = CropEngine()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    if os.environ.get("TAMIL_PRELOAD_MODELS", "1") == "1":
        pipeline_instance.warmup()
        crop_engine_instance.load()
    yield


app = FastAPI(
    title="Uzhavu — Tamil Voice Farming Assistant Engine",
    description="Sequential engine: Whisper Tamil STT -> Cohere Farmer Advisor LLM -> AI4Bharat Indic-TTS.",
    version="0.2.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Crop recommendation (GPS + date + soil photo); speaks its answer with the same Tamil voice.
app.include_router(build_router(
    crop_engine_instance,
    tts_fn=lambda text: pipeline_instance.tts.synthesize_wav_bytes(text),
    tts_sample_rate=lambda: pipeline_instance.tts.sample_rate,
))


class TTSRequest(BaseModel):
    text: str = Field(..., min_length=1, description="Tamil text to synthesize into speech.")
    speaker: Optional[str] = Field(default=None, description="Speaker name (e.g. 'female' or 'male').")


class HistoryMessage(BaseModel):
    role: Literal["user", "assistant"]
    text: str = Field(..., min_length=1)


class ChatRequest(BaseModel):
    text: str = Field(..., min_length=1, description="Farmer's typed question.")
    speaker: Optional[str] = Field(default=None, description="Indic-TTS speaker (e.g. 'female' or 'male').")
    lang: Literal["ta", "en"] = Field(default="ta", description="UI language ('ta' or 'en').")
    history: Optional[List[HistoryMessage]] = Field(default=None, description="Recent conversation turns.")


class STTResponse(BaseModel):
    text: str
    language: str
    duration_seconds: float
    elapsed_seconds: float
    device: str


def _parse_history_json(raw_history: Optional[str]) -> Optional[list[dict[str, str]]]:
    if not raw_history or not raw_history.strip():
        return None
    try:
        parsed = json.loads(raw_history)
    except json.JSONDecodeError as exc:
        raise HTTPException(status_code=400, detail=f"Invalid history JSON: {exc}") from exc
    if not isinstance(parsed, list):
        raise HTTPException(status_code=400, detail="history must be a JSON array.")
    clean: list[dict[str, str]] = []
    for item in parsed:
        if isinstance(item, dict) and item.get("role") in ("user", "assistant") and item.get("text"):
            clean.append({"role": str(item["role"]), "text": str(item["text"])})
    return clean


@app.get("/")
def root():
    return {
        "status": "ok",
        "service": "Uzhavu — Tamil Voice Farming Assistant Engine",
        "endpoints": [
            "GET /health",
            "POST /api/voice-turn",
            "POST /api/chat",
            "POST /api/stt",
            "POST /api/tts",
            "POST /api/recommend",
            "GET /api/recommend/health",
        ],
    }


@app.get("/health")
def health():
    return {
        "status": "ok",
        "stt_loaded": pipeline_instance.stt.is_loaded,
        "stt_model": pipeline_instance.stt.model_id,
        "stt_device": pipeline_instance.stt.device,
        "tts_loaded": pipeline_instance.tts.is_loaded,
        "tts_speakers": pipeline_instance.tts.available_speakers,
        "tts_sample_rate": pipeline_instance.tts.sample_rate,
        "llm_configured": pipeline_instance.llm.is_configured,
        "llm_model": pipeline_instance.llm.model,
    }


@app.post("/api/stt", response_model=STTResponse)
async def speech_to_text(file: UploadFile = File(...)):
    """Transcribe uploaded Tamil audio (wav, mp3, webm, ogg, m4a, flac) to Tamil text."""
    audio_bytes = await file.read()
    if not audio_bytes:
        raise HTTPException(status_code=400, detail="Uploaded audio file is empty.")
    try:
        result = pipeline_instance.speech_to_text(audio_bytes)
    except Exception as exc:
        raise HTTPException(status_code=422, detail=f"Failed to transcribe audio: {exc}") from exc

    return STTResponse(
        text=result.text,
        language=result.language,
        duration_seconds=result.duration_seconds,
        elapsed_seconds=result.elapsed_seconds,
        device=result.device,
    )


@app.post("/api/tts")
def text_to_speech(
    payload: TTSRequest,
    response_format: Literal["wav", "json"] = Query(default="wav", alias="format"),
):
    """Synthesize Tamil text into spoken Tamil WAV audio (or base64 JSON)."""
    try:
        wav_bytes = pipeline_instance.text_to_speech(payload.text, speaker="male")
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"TTS synthesis failed: {exc}") from exc

    if response_format == "json":
        return {
            "audio_base64": base64.b64encode(wav_bytes).decode("ascii"),
            "sample_rate": pipeline_instance.tts.sample_rate,
            "content_type": "audio/wav",
        }
    return Response(content=wav_bytes, media_type="audio/wav")


@app.post("/api/voice-roundtrip")
async def voice_roundtrip(
    file: UploadFile = File(...),
    speaker: Optional[str] = Form(default=None),
):
    """Test STT -> TTS end-to-end without an LLM (echoes transcribed Tamil speech)."""
    audio_bytes = await file.read()
    if not audio_bytes:
        raise HTTPException(status_code=400, detail="Uploaded audio file is empty.")
    try:
        turn = pipeline_instance.process_voice(audio_bytes, speaker="male")
    except Exception as exc:
        raise HTTPException(status_code=422, detail=f"Voice roundtrip failed: {exc}") from exc

    return {
        "input_text": turn.input_text,
        "response_text": turn.response_text,
        "audio_base64": base64.b64encode(turn.audio_wav_bytes).decode("ascii"),
        "sample_rate": turn.sample_rate,
        "content_type": "audio/wav",
    }


@app.post("/api/voice-turn")
async def voice_turn(
    file: UploadFile = File(...),
    speaker: Optional[str] = Form(default=None),
    lang: Literal["ta", "en"] = Form(default="ta"),
    history: Optional[str] = Form(default=None),
):
    """Full sequential voice engine: Whisper STT -> Cohere Farmer LLM -> Indic-TTS."""
    audio_bytes = await file.read()
    if not audio_bytes:
        raise HTTPException(status_code=400, detail="Uploaded audio file is empty.")
    parsed_history = _parse_history_json(history)
    try:
        turn = pipeline_instance.process_voice_turn(
            audio_bytes,
            speaker="male",
            lang=lang,
            history=parsed_history,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=422, detail=f"Voice turn failed: {exc}") from exc

    return {
        "input_text": turn.input_text,
        "response_text": turn.response_text,
        "tts_text": turn.tts_text,
        "audio_base64": base64.b64encode(turn.audio_wav_bytes).decode("ascii"),
        "sample_rate": turn.sample_rate,
        "content_type": "audio/wav",
        "model": turn.llm_model,
        "stt_duration_seconds": turn.stt_result.duration_seconds,
        "stt_elapsed_seconds": turn.stt_result.elapsed_seconds,
        "llm_elapsed_seconds": turn.llm_elapsed_seconds,
        "tts_elapsed_seconds": turn.tts_elapsed_seconds,
    }


@app.post("/api/chat")
def chat_turn(payload: ChatRequest):
    """Sequential text engine: Cohere Farmer LLM -> Indic-TTS."""
    history = [{"role": m.role, "text": m.text} for m in payload.history] if payload.history else None
    try:
        turn = pipeline_instance.process_text_turn(
            payload.text,
            speaker="male",
            lang=payload.lang,
            history=history,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Chat turn failed: {exc}") from exc

    return {
        "input_text": turn.input_text,
        "response_text": turn.response_text,
        "tts_text": turn.tts_text,
        "audio_base64": base64.b64encode(turn.audio_wav_bytes).decode("ascii"),
        "sample_rate": turn.sample_rate,
        "content_type": "audio/wav",
        "model": turn.llm_model,
        "stt_duration_seconds": 0.0,
        "stt_elapsed_seconds": 0.0,
        "llm_elapsed_seconds": turn.llm_elapsed_seconds,
        "tts_elapsed_seconds": turn.tts_elapsed_seconds,
    }
