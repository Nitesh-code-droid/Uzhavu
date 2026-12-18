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

## Crop Recommendation (`crop_engine/`)

`POST /api/recommend` answers "what should I sow on this land now?" from the phone's GPS, the date and
an optional photo of the soil. It is served by the voice server above (port 8000, and can speak the
answer) and can also run on its own without PyTorch on any Python 3.10+:

```bash
pip install -r crop_engine/requirements.txt
uvicorn crop_engine.server:app --host 0.0.0.0 --port 8001
python -m unittest tests.test_crop_engine -v   # offline tests
```

How an answer is built:

| Step | Source |
|---|---|
| GPS → district | nearest of Tamil Nadu's 31 district headquarters (done on the server) |
| Date → season | Kuruvai / Samba / Thaladi / Navarai / summer, and Kharif or Rabi for the data |
| Weather | Open-Meteo, last 30 days at the GPS point (no key; typical values if offline) |
| Soil type | the photo → soil model (`soil_model.onnx`: alluvial, black, clay, laterite, red); `null` if under 60% sure. The farmer's own answer (`soil_type`) wins |
| Nutrients | Soil Health Card N, P, K (kg/ha) and pH if given; otherwise typical values |
| Ranking | crop model (`crop_model.onnx`, soil + weather) 50% + what the district grows this season (Tamil Nadu crop data 2009–2013) 50%, then soil-type and rain-fed rules |
| Explanation | Cohere (`COHERE_API_KEY` in `.env`) phrases the finished ranking in Tamil or English; it never picks crops. Falls back to a fixed template, also if it claims yields or prices |

Request (`multipart/form-data`): `lat`, `lon` (required); `date` (YYYY-MM-DD, default today in India);
`photo`; `water_source` (`canal` | `borewell` | `rainfed` | `unknown`); `soil_n`, `soil_p`, `soil_k`,
`soil_ph`; `soil_type`; `lang` (`ta` | `en`); `speak` (`true` adds `audio.audio_base64`, WAV).

```bash
curl -X POST http://localhost:8000/api/recommend \
  -F lat=10.787 -F lon=79.138 -F water_source=canal -F lang=ta -F photo=@field.jpg
```

Response (shortened):

```json
{
  "location": {"district_en": "Thanjavur", "district_ta": "தஞ்சாவூர்", "in_tamil_nadu": true},
  "season": {"date": "2026-07-10", "local_id": "kuruvai", "local_ta": "குறுவை"},
  "weather": {"temperature": 28.1, "humidity": 79.0, "rainfall": 104.2, "source": "open-meteo"},
  "soil": {"type": "alluvial", "source": "photo", "confidence": 0.81},
  "recommendations": [
    {"crop": "rice", "name_ta": "நெல்", "name_en": "Paddy", "score": 0.52,
     "reasons_en": ["it covers 77.6% of the district's farmland this season"], "reasons_ta": ["..."]}
  ],
  "notes": ["no_soil_card: default nutrient values used"],
  "explanation": {"display": "...", "tts_tamil": "...", "source": "cohere"},
  "audio": null
}
```

`notes` tells the app what to ask for next (a closer photo, a soil card). The models are trained in
`../ml` (see `ml/README.md`); after retraining, rebuild the assets with
`ml\.venv\Scripts\python ml\build_engine_assets.py --soil-version v1` from the repo root. The soil-type
and irrigation rules in `crop_engine/crops.py` are general guidance and should be checked by a local
agriculture officer or against TNAU recommendations.
