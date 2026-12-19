"""Unit and endpoint tests for `english_speech` (engine2)."""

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

from english_speech.audio_utils import audio_to_wav_16k_bytes, waveform_to_wav_bytes
from english_speech.llm import _extract_text_blocks
from english_speech.stt import TranscriptionResult


class TestAudioAndLLMHelpers(unittest.TestCase):
    def test_audio_to_wav_16k_roundtrip_and_mp3_decode(self) -> None:
        sr = 24000
        t = np.linspace(0, 0.25, int(sr * 0.25), endpoint=False, dtype=np.float32)
        wave = 0.2 * np.sin(2 * np.pi * 440.0 * t)
        wav_bytes = waveform_to_wav_bytes(wave, sample_rate=sr)
        out_wav, duration_s = audio_to_wav_16k_bytes(wav_bytes)
        data, out_sr = sf.read(io.BytesIO(out_wav))
        self.assertEqual(out_sr, 16000)
        self.assertGreater(len(data), 3500)
        self.assertAlmostEqual(duration_s, 0.25, delta=0.02)

        buf = io.BytesIO()
        with av.open(buf, mode="w", format="mp3") as container:
            stream = container.add_stream("mp3", rate=16000)
            stream.layout = "mono"
            frame = av.AudioFrame.from_ndarray(np.zeros((1, 4000), dtype=np.float32), format="flt", layout="mono")
            frame.sample_rate = 16000
            for pkt in stream.encode(frame):
                container.mux(pkt)
            for pkt in stream.encode(None):
                container.mux(pkt)
        mp3_wav, _ = audio_to_wav_16k_bytes(buf.getvalue())
        _, mp3_sr = sf.read(io.BytesIO(mp3_wav))
        self.assertEqual(mp3_sr, 16000)

    def test_extract_text_blocks_ignores_thinking(self) -> None:
        from english_speech.llm import _clean_spoken_text

        payload = {
            "message": {
                "role": "assistant",
                "content": [
                    {"type": "thinking", "thinking": "Internal reasoning"},
                    {"type": "text", "text": "**Apply compost** in 20\u201125 days before watering."},
                ],
            }
        }
        self.assertEqual(
            _clean_spoken_text(_extract_text_blocks(payload)),
            "Apply compost in 20 to 25 days before watering.",
        )


class TestEnglishFastAPIServer(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        os.environ["ENGLISH_PRELOAD_MODELS"] = "0"
        from english_speech.server import app

        cls.client = TestClient(app)

    def test_root_health_chat_and_voice_turn(self) -> None:
        from english_speech.llm import LLMResult
        from english_speech.server import pipeline_instance

        root = self.client.get("/")
        self.assertEqual(root.status_code, 200)
        self.assertEqual(root.json()["status"], "ok")

        health = self.client.get("/health")
        self.assertEqual(health.status_code, 200)
        self.assertEqual(health.json()["stt_model"], "cohere-transcribe-03-2026")
        self.assertEqual(health.json()["tts_voice"], "am_michael")

        fake_wav = waveform_to_wav_bytes(np.zeros(4800, dtype=np.float32), sample_rate=24000)
        fake_stt = TranscriptionResult(
            text="When should I irrigate my paddy field?",
            language="en",
            duration_seconds=1.5,
            elapsed_seconds=0.35,
            device="cohere-api",
        )
        fake_llm = LLMResult(
            text="Water early in the morning and keep two centimeters of standing water after transplanting.",
            model="command-a-plus-05-2026",
            elapsed_seconds=0.45,
        )

        with (
            patch.object(pipeline_instance.llm, "advise", return_value=fake_llm),
            patch.object(pipeline_instance.tts, "synthesize_wav_bytes", return_value=fake_wav),
        ):
            chat_resp = self.client.post("/api/chat", json={"text": "When to water paddy?", "lang": "en"})
            self.assertEqual(chat_resp.status_code, 200)
            body = chat_resp.json()
            self.assertEqual(body["response_text"], fake_llm.text)
            self.assertEqual(body["sample_rate"], 24000)
            decoded, sr = sf.read(io.BytesIO(base64.b64decode(body["audio_base64"])))
            self.assertEqual(sr, 24000)
            self.assertEqual(len(decoded), 4800)

        with (
            patch.object(pipeline_instance.stt, "transcribe", return_value=fake_stt),
            patch.object(pipeline_instance.llm, "advise", return_value=fake_llm),
            patch.object(pipeline_instance.tts, "synthesize_wav_bytes", return_value=fake_wav),
        ):
            voice_resp = self.client.post(
                "/api/voice-turn",
                files={"file": ("q.wav", fake_wav, "audio/wav")},
                data={"lang": "en"},
            )
            self.assertEqual(voice_resp.status_code, 200)
            vbody = voice_resp.json()
            self.assertEqual(vbody["input_text"], fake_stt.text)
            self.assertEqual(vbody["response_text"], fake_llm.text)


if __name__ == "__main__":
    unittest.main()
