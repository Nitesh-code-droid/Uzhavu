"""Tamil Speech-to-Text (STT) using vasista22/whisper-tamil-large-v2."""

from __future__ import annotations

import logging
import time
from dataclasses import dataclass

import numpy as np
import torch
from transformers import (
    WhisperForConditionalGeneration,
    WhisperProcessor,
    pipeline,
)

from .audio_utils import AudioInput, load_audio_16k
from .config import WHISPER_MODEL_ID

logger = logging.getLogger(__name__)


def resolve_stt_device(device: str = "auto") -> str:
    """Select the best PyTorch device for Whisper inference."""
    if device != "auto":
        return device
    if torch.cuda.is_available():
        return "cuda:0"
    if getattr(torch.backends, "mps", None) and torch.backends.mps.is_available():
        try:
            torch.zeros(1, device="mps")
            return "mps"
        except Exception:
            pass
    return "cpu"


@dataclass
class TranscriptionResult:
    """Result returned by TamilWhisperSTT."""

    text: str
    language: str
    duration_seconds: float
    elapsed_seconds: float
    device: str


class TamilWhisperSTT:
    """Speech-to-Text wrapper around `vasista22/whisper-tamil-large-v2`."""

    def __init__(
        self,
        model_id: str = WHISPER_MODEL_ID,
        device: str = "auto",
        chunk_length_s: int = 30,
        batch_size: int = 1,
    ) -> None:
        self.model_id = model_id
        self.device = resolve_stt_device(device)
        self.chunk_length_s = chunk_length_s
        self.batch_size = batch_size
        self._dtype = torch.float16 if (self.device.startswith("cuda") or self.device == "mps") else torch.float32
        self._processor: WhisperProcessor | None = None
        self._model: WhisperForConditionalGeneration | None = None
        self._pipe = None

    @property
    def is_loaded(self) -> bool:
        return self._model is not None

    def load(self) -> None:
        """Load Whisper Tamil STT into memory and warm up short-clip decoding."""
        if self._model is not None:
            return

        logger.info("Loading Whisper Tamil STT model '%s' on %s (%s)...", self.model_id, self.device, self._dtype)
        try:
            processor = WhisperProcessor.from_pretrained(self.model_id, local_files_only=True)
            model = WhisperForConditionalGeneration.from_pretrained(
                self.model_id,
                local_files_only=True,
                dtype=self._dtype,
            )
        except Exception:
            processor = WhisperProcessor.from_pretrained(self.model_id)
            model = WhisperForConditionalGeneration.from_pretrained(
                self.model_id,
                dtype=self._dtype,
            )

        model = model.to(self.device)
        model.eval()

        forced_ids = processor.get_decoder_prompt_ids(language="ta", task="transcribe")
        model.config.forced_decoder_ids = forced_ids
        if getattr(model, "generation_config", None) is not None:
            model.generation_config.forced_decoder_ids = forced_ids

        self._processor = processor
        self._model = model

        # Warm up Metal/CUDA kernels at startup so the first user utterance is fast.
        if self.device == "mps" or self.device.startswith("cuda"):
            try:
                dummy = processor(np.zeros(3200, dtype=np.float32), sampling_rate=16000, return_tensors="pt")
                feats = dummy.input_features.to(self.device, dtype=self._dtype)
                with torch.no_grad():
                    _ = model.generate(feats, max_new_tokens=4, num_beams=1, do_sample=False)
                if self.device == "mps":
                    torch.mps.synchronize()
            except Exception as exc:
                logger.warning("Whisper warmup skipped (%s)", exc)

        logger.info("Whisper Tamil STT model loaded.")

    def _get_long_form_pipe(self):
        if self._pipe is None:
            self._pipe = pipeline(
                task="automatic-speech-recognition",
                model=self._model,
                tokenizer=self._processor.tokenizer,
                feature_extractor=self._processor.feature_extractor,
                chunk_length_s=self.chunk_length_s,
                batch_size=self.batch_size,
                device=self.device,
            )
        return self._pipe

    def transcribe_array(self, waveform: np.ndarray, sample_rate: int = 16000) -> TranscriptionResult:
        """Transcribe an already-loaded mono float32 waveform."""
        if self._model is None or self._processor is None:
            self.load()

        if waveform.ndim > 1:
            waveform = np.mean(waveform, axis=-1)
        waveform = np.asarray(waveform, dtype=np.float32)

        duration_s = float(len(waveform)) / float(sample_rate) if sample_rate > 0 else 0.0
        if waveform.size == 0:
            return TranscriptionResult(
                text="",
                language="ta",
                duration_seconds=0.0,
                elapsed_seconds=0.0,
                device=self.device,
            )

        start = time.perf_counter()
        if duration_s <= 29.0:
            inputs = self._processor(waveform, sampling_rate=sample_rate, return_tensors="pt")
            input_features = inputs.input_features.to(self.device, dtype=self._dtype)
            with torch.no_grad():
                predicted_ids = self._model.generate(
                    input_features,
                    num_beams=1,
                    do_sample=False,
                    max_new_tokens=225,
                )
            if self.device == "mps":
                torch.mps.synchronize()
            text = self._processor.batch_decode(predicted_ids, skip_special_tokens=True)[0].strip()
        else:
            asr_pipe = self._get_long_form_pipe()
            output = asr_pipe(
                {"raw": waveform, "sampling_rate": sample_rate},
                generate_kwargs={"num_beams": 1, "do_sample": False},
            )
            text = (output.get("text") or "").strip() if isinstance(output, dict) else str(output).strip()

        elapsed = time.perf_counter() - start
        return TranscriptionResult(
            text=text,
            language="ta",
            duration_seconds=round(duration_s, 3),
            elapsed_seconds=round(elapsed, 3),
            device=self.device,
        )

    def transcribe(self, audio: AudioInput) -> TranscriptionResult:
        """Transcribe audio from a file path, raw bytes, or binary file-like object."""
        waveform, sr = load_audio_16k(audio)
        return self.transcribe_array(waveform, sample_rate=sr)

    def transcribe_text(self, audio: AudioInput) -> str:
        """Convenience helper returning only the transcribed Tamil string."""
        return self.transcribe(audio).text
