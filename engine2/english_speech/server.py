"""FastAPI backend exposing sequential English STT -> Cohere LLM -> Kokoro TTS."""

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

from .pipeline import EnglishSpeechPipeline

pipeline_instance = EnglishSpeechPipeline()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    if os.environ.get("ENGLISH_PRELOAD_MODELS", "1") == "1":
        pipeline_instance.warmup()
    yield


app = FastAPI(
    title="Uzhavu — English Voice Farming Assistant Engine (engine2)",
    description="Sequential engine: Cohere Transcribe STT -> Cohere Farmer LLM -> Kokoro English TTS.",
    version="0.1.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class TTSRequest(BaseModel):
    text: str = Field(..., min_length=1, description="English text to synthesize into speech.")
    speaker: Optional[str] = Field(default=None, description="Optional Kokoro voice name (defaults to male 'am_michael').")


class HistoryMessage(BaseModel):
    role: Literal["user", "assistant"]
    text: str = Field(..., min_length=1)


class ChatRequest(BaseModel):
    text: str = Field(..., min_length=1, description="Farmer's typed English question.")
    speaker: Optional[str] = Field(default=None)
    lang: Literal["ta", "en"] = Field(default="en")
    history: Optional[List[HistoryMessage]] = Field(default=None)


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
        "service": "Uzhavu — English Voice Farming Assistant Engine (engine2)",
        "endpoints": [
            "GET /health",
            "POST /api/voice-turn",
            "POST /api/chat",
            "POST /api/stt",
            "POST /api/tts",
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
        "tts_voice": pipeline_instance.tts.default_voice,
        "tts_sample_rate": pipeline_instance.tts.sample_rate,
        "llm_configured": pipeline_instance.llm.is_configured,
        "llm_model": pipeline_instance.llm.model,
    }


@app.post("/api/stt", response_model=STTResponse)
async def speech_to_text(file: UploadFile = File(...)):
    """Transcribe uploaded English audio via Cohere Transcribe (`cohere-transcribe-03-2026`)."""
    audio_bytes = await file.read()
    if not audio_bytes:
        raise HTTPException(status_code=400, detail="Uploaded audio file is empty.")
    try:
        result = pipeline_instance.speech_to_text(audio_bytes)
    except RuntimeError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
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
    """Synthesize English text into spoken 24 kHz WAV audio via Maya 2 Native (male voice)."""
    try:
        wav_bytes = pipeline_instance.text_to_speech(payload.text)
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


@app.post("/api/voice-turn")
async def voice_turn(
    file: UploadFile = File(...),
    speaker: Optional[str] = Form(default=None),
    lang: Literal["ta", "en"] = Form(default="en"),
    history: Optional[str] = Form(default=None),
):
    """Full sequential English voice engine: Cohere Transcribe STT -> Cohere LLM -> Maya 2 Native TTS."""
    audio_bytes = await file.read()
    if not audio_bytes:
        raise HTTPException(status_code=400, detail="Uploaded audio file is empty.")
    parsed_history = _parse_history_json(history)
    try:
        turn = pipeline_instance.process_voice_turn(
            audio_bytes,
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
    """Sequential English text engine: Cohere Farmer LLM -> Maya 2 Native TTS."""
    history = [{"role": m.role, "text": m.text} for m in payload.history] if payload.history else None
    try:
        turn = pipeline_instance.process_text_turn(
            payload.text,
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
