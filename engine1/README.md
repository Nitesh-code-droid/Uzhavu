# Tamil Nadu Farming Assistant — Speech Backend (STT + TTS)

Backend Python package and FastAPI service integrating:
1. **Tamil Speech-to-Text (STT):** [`vasista22/whisper-tamil-large-v2`](https://huggingface.co/vasista22/whisper-tamil-large-v2) via Hugging Face `transformers`.
2. **Tamil Text-to-Speech (TTS):** [AI4Bharat Indic-TTS](https://github.com/AI4Bharat/Indic-TTS) (`gokulkarthik/TTS` + `gokulkarthik/Trainer`) FastPitch acoustic model + HiFi-GAN V1 vocoder (`ta.zip` checkpoints).

No frontend is included; the module and API endpoints are ready to plug an LLM / farming advisory pipeline in between STT and TTS.

## Project Layout

- `tamil_speech/stt.py` — `TamilWhisperSTT` wrapper around `vasista22/whisper-tamil-large-v2`.
- `tamil_speech/tts.py` — `TamilIndicTTS` wrapper around `TTS.utils.synthesizer.Synthesizer` with Tamil number/punctuation normalization.
- `tamil_speech/pipeline.py` — `TamilSpeechPipeline` combining STT + optional `respond_fn(tamil_text) -> str` LLM callback + TTS.
- `tamil_speech/server.py` — FastAPI server (`/health`, `/api/stt`, `/api/tts`, `/api/voice-roundtrip`).
- `tamil_speech/audio_utils.py` — Audio decoding (`wav`, `mp3`, `webm`, `ogg`, `m4a`, `flac`) via `soundfile` and `av` (PyAV) + 16 kHz resampling.
- `scripts/download_models.py` — Downloads Indic-TTS Tamil checkpoints and caches Whisper Tamil.
- `scripts/test_pipeline.py` — End-to-end TTS -> WAV -> STT verification script.

## Setup (Fresh Machine)

Requires **Python 3.10** (`TTS` enforces `>=3.7,<3.11`).

```bash
python3.10 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python scripts/setup_vendor.py
pip install --no-deps -e .
python scripts/download_models.py
```

## Running Locally

Use the Python 3.10 virtual environment in `.venv`:

```bash
source .venv/bin/activate
```

### 1. Run the FastAPI Speech Server

```bash
uvicorn tamil_speech.server:app --host 0.0.0.0 --port 8000
```

Endpoints:
- `GET /health`
- `POST /api/stt` (`multipart/form-data` with `file`)
- `POST /api/tts` (`{"text": "வணக்கம் விவசாயி", "speaker": "female"}`)
- `POST /api/voice-roundtrip` (`multipart/form-data` with `file`)

### 2. Plug in Your LLM Later

```python
from tamil_speech import TamilSpeechPipeline

pipeline = TamilSpeechPipeline()

def farming_llm(question_tamil: str) -> str:
    # Call your LLM + weather / mandi / PlantVillage tools here
    return "..."

turn = pipeline.process_voice("farmer_question.wav", respond_fn=farming_llm, speaker="female")
# turn.input_text -> Tamil STT output
# turn.response_text -> LLM Tamil reply
# turn.audio_wav_bytes -> Spoken Tamil WAV bytes
```

### 3. Run End-to-End Verification

```bash
python scripts/test_pipeline.py
```
