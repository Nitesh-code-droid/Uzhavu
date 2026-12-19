# Uzhavu English Speech Engine (`engine2`)

Standalone English voice engine parallel to `engine1` (Tamil):
1. **English STT:** Cohere Transcribe (`cohere-transcribe-03-2026`) via Cohere API.
2. **Farmer Advisor LLM:** Cohere `command-a-plus-05-2026` with a warm farmer persona.
3. **English Male TTS:** Kokoro-82M INT8 (`kokoro-onnx`, male voice `am_michael`, 24 kHz WAV).

## Run Locally (Port 8001)

```bash
cd engine2
.venv/bin/uvicorn english_speech.server:app --host 0.0.0.0 --port 8001
```

Endpoints match `engine1`: `GET /`, `GET /health`, `POST /api/stt`, `POST /api/tts`, `POST /api/voice-turn`, `POST /api/chat`.
