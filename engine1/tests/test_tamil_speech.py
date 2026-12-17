"""Unit and integration tests for `tamil_speech`."""

from __future__ import annotations

import base64
import io
import os
import unittest
from unittest.mock import patch

import av
import numpy as np
import soundfile as sf
from fastapi.testclient import TestClient

from tamil_speech.audio_utils import load_audio_16k, waveform_to_wav_bytes
from tamil_speech.config import resolve_tamil_tts_paths
from tamil_speech.tts import TamilIndicTTS, normalize_tamil_text, split_tamil_sentences


class TestNormalizationAndConfig(unittest.TestCase):
    def test_normalize_tamil_numbers_and_punctuation(self) -> None:
        normalized = normalize_tamil_text("2026 ஆம் ஆண்டு 2.5 லிட்டர்")
        self.assertIn("இரண்டாயிரத்து இருபத்து ஆறு", normalized)
        self.assertIn("இரண்டு புள்ளி ஐந்து", normalized)
        self.assertTrue(normalized.endswith("."))

    def test_split_tamil_sentences(self) -> None:
        parts = split_tamil_sentences("நெல் பயிர். நாளை மழை பெய்யும்!")
        self.assertEqual(len(parts), 2)
        self.assertEqual(parts[0], "நெல் பயிர்.")
        self.assertEqual(parts[1], "நாளை மழை பெய்யும்!")

    def test_resolve_tamil_tts_paths(self) -> None:
        paths = resolve_tamil_tts_paths()
        self.assertTrue(paths.model_path.exists())
        self.assertTrue(paths.config_path.exists())
        self.assertTrue(paths.vocoder_path.exists())
        self.assertTrue(paths.vocoder_config_path.exists())
        self.assertIsNotNone(paths.speakers_file)
        self.assertTrue(paths.speakers_file.exists())


class TestAudioUtils(unittest.TestCase):
    def test_wav_roundtrip_and_resample(self) -> None:
        sr = 22050
        t = np.linspace(0, 0.25, int(sr * 0.25), endpoint=False, dtype=np.float32)
        wave = 0.25 * np.sin(2 * np.pi * 440.0 * t)
        wav_bytes = waveform_to_wav_bytes(wave, sample_rate=sr)
        loaded, out_sr = load_audio_16k(wav_bytes)
        self.assertEqual(out_sr, 16000)
        self.assertEqual(loaded.dtype, np.float32)
        self.assertAlmostEqual(len(loaded), int(16000 * 0.25), delta=32)

    def test_pyav_mp3_decode(self) -> None:
        sr = 16000
        samples = np.zeros(sr // 4, dtype=np.float32)
        buf = io.BytesIO()
        with av.open(buf, mode="w", format="mp3") as container:
            stream = container.add_stream("mp3", rate=sr)
            stream.layout = "mono"
            frame = av.AudioFrame.from_ndarray(samples.reshape(1, -1), format="flt", layout="mono")
            frame.sample_rate = sr
            for pkt in stream.encode(frame):
                container.mux(pkt)
            for pkt in stream.encode(None):
                container.mux(pkt)
        mp3_bytes = buf.getvalue()
        loaded, out_sr = load_audio_16k(mp3_bytes)
        self.assertEqual(out_sr, 16000)
        self.assertGreater(len(loaded), 0)


class TestTamilTTS(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.tts = TamilIndicTTS(default_speaker="female")
        cls.tts.load()

    def test_speakers_available(self) -> None:
        self.assertIn("female", self.tts.available_speakers)
        self.assertIn("male", self.tts.available_speakers)

    def test_synthesize_female_and_male(self) -> None:
        for speaker in ("female", "male"):
            wav_bytes = self.tts.synthesize_wav_bytes("வணக்கம் விவசாயி.", speaker=speaker)
            data, sr = sf.read(io.BytesIO(wav_bytes))
            self.assertEqual(sr, 22050)
            self.assertGreater(len(data), 4000)


class TestFastAPIServer(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        os.environ["TAMIL_PRELOAD_MODELS"] = "0"
        from tamil_speech.server import app

        cls.client = TestClient(app)

    def test_health_and_tts_endpoints(self) -> None:
        health = self.client.get("/health")
        self.assertEqual(health.status_code, 200)
        self.assertEqual(health.json()["status"], "ok")

        resp_wav = self.client.post("/api/tts", json={"text": "வணக்கம்", "speaker": "female"})
        self.assertEqual(resp_wav.status_code, 200)
        self.assertEqual(resp_wav.headers["content-type"], "audio/wav")
        data, sr = sf.read(io.BytesIO(resp_wav.content))
        self.assertEqual(sr, 22050)
        self.assertGreater(len(data), 4000)

        resp_json = self.client.post("/api/tts?format=json", json={"text": "நன்றி", "speaker": "male"})
        self.assertEqual(resp_json.status_code, 200)
        body = resp_json.json()
        self.assertIn("audio_base64", body)
        self.assertEqual(body["sample_rate"], 22050)

    def test_chat_and_voice_turn_endpoints(self) -> None:
        from tamil_speech.llm import LLMResult
        from tamil_speech.stt import TranscriptionResult
        from tamil_speech.server import pipeline_instance

        fake_llm = LLMResult(
            text="நடவு செய்த பதினைந்து நாட்களில் முதல் உரம் போடுங்கள்.",
            tts_text="நடவு செய்த பதினைந்து நாட்களில் முதல் உரம் போடுங்கள்.",
            model="command-a-plus-05-2026",
            elapsed_seconds=0.25,
        )
        fake_stt = TranscriptionResult(
            text="நெல் பயிருக்கு எப்போது உரம் போட வேண்டும்?",
            language="ta",
            duration_seconds=1.2,
            elapsed_seconds=0.4,
            device="cpu",
        )

        with patch.object(pipeline_instance.llm, "advise", return_value=fake_llm):
            chat_resp = self.client.post(
                "/api/chat",
                json={"text": "எப்போது உரம் போடலாம்?", "lang": "ta", "speaker": "female"},
            )
            self.assertEqual(chat_resp.status_code, 200)
            chat_body = chat_resp.json()
            self.assertEqual(chat_body["response_text"], fake_llm.text)
            self.assertEqual(chat_body["model"], "command-a-plus-05-2026")
            wav_bytes = base64.b64decode(chat_body["audio_base64"])
            data, sr = sf.read(io.BytesIO(wav_bytes))
            self.assertEqual(sr, 22050)
            self.assertGreater(len(data), 4000)

        dummy_wav = waveform_to_wav_bytes(np.zeros(16000, dtype=np.float32), sample_rate=16000)
        with (
            patch.object(pipeline_instance.stt, "transcribe", return_value=fake_stt),
            patch.object(pipeline_instance.llm, "advise", return_value=fake_llm),
        ):
            voice_resp = self.client.post(
                "/api/voice-turn",
                files={"file": ("question.wav", dummy_wav, "audio/wav")},
                data={"lang": "ta", "speaker": "female"},
            )
            self.assertEqual(voice_resp.status_code, 200)
            voice_body = voice_resp.json()
            self.assertEqual(voice_body["input_text"], fake_stt.text)
            self.assertEqual(voice_body["response_text"], fake_llm.text)
            wav_bytes = base64.b64decode(voice_body["audio_base64"])
            data, sr = sf.read(io.BytesIO(wav_bytes))
            self.assertEqual(sr, 22050)
            self.assertGreater(len(data), 4000)


class TestCohereLLMParser(unittest.TestCase):
    def test_extract_text_blocks_ignores_thinking(self) -> None:
        from tamil_speech.llm import _extract_text_blocks, _parse_bilingual_json

        payload = {
            "message": {
                "role": "assistant",
                "content": [
                    {"type": "thinking", "thinking": "Internal reasoning"},
                    {"type": "text", "text": "வணக்கம் நண்பா! நாளை காலை உரம் போடுங்கள்."},
                ],
            }
        }
        extracted = _extract_text_blocks(payload)
        self.assertEqual(extracted, "வணக்கம் நண்பா! நாளை காலை உரம் போடுங்கள்.")

        disp, ta = _parse_bilingual_json('```json\n{"display": "Water early morning.", "tts_tamil": "காலை நேரத்தில் தண்ணீர் பாய்ச்சுங்கள்."}\n```')
        self.assertEqual(disp, "Water early morning.")
        self.assertEqual(ta, "காலை நேரத்தில் தண்ணீர் பாய்ச்சுங்கள்.")


if __name__ == "__main__":
    unittest.main()
