"""Tamil Text-to-Speech (TTS) using AI4Bharat Indic-TTS (FastPitch + HiFi-GAN V1)."""

from __future__ import annotations

import json
import logging
import re
from pathlib import Path
from typing import List, Optional, Tuple

import numpy as np
import torch

from .audio_utils import waveform_to_wav_bytes
from .config import IndicTTSPaths, resolve_tamil_tts_paths

logger = logging.getLogger(__name__)

_DECIMAL_RE = re.compile(r"\b\d+\.\d+\b")
_INTEGER_RE = re.compile(r"\b\d[\d,]*\b")
_RANGE_RE = re.compile(r"(\d+)\s*[-–—]\s*(\d+)")
_PERCENT_RE = re.compile(r"(\d+(?:\.\d+)?)\s*%")
_MULTI_SPACE_RE = re.compile(r"\s+")
_SENTENCE_SPLIT_RE = re.compile(r"(?<=[.!?])\s+|\n+")


def _number_to_tamil_words(num_str: str) -> str:
    """Convert an integer string to Tamil words using `indic_numtowords`."""
    from indic_numtowords import num2words

    cleaned = num_str.replace(",", "")
    try:
        return str(num2words(int(cleaned), lang="ta"))
    except Exception:
        return num_str


def normalize_tamil_text(text: str) -> str:
    """Normalize Tamil text (punctuation, numerals, whitespace) for FastPitch synthesis."""
    if not text or not text.strip():
        return ""

    text = text.replace("।", ".").replace("|", ".").replace("꯫", ".")
    text = text.replace("–", " முதல் ").replace("—", ", ")
    text = re.sub(r"\.\.+", ".", text)
    for bracket in ("(", ")", "{", "}", "[", "]"):
        text = text.replace(bracket, ", ")
    text = text.replace(";", ",")
    text = _PERCENT_RE.sub(r"\1 சதவீதம்", text)
    text = _RANGE_RE.sub(r"\1 முதல் \2", text)

    # Convert decimals like 12.5 -> "12 புள்ளி 5" before integer conversion
    def _replace_decimal(match: re.Match[str]) -> str:
        whole, frac = match.group(0).split(".", 1)
        whole_w = _number_to_tamil_words(whole)
        frac_digits = " ".join(_number_to_tamil_words(d) for d in frac)
        return f"{whole_w} புள்ளி {frac_digits}"

    text = _DECIMAL_RE.sub(_replace_decimal, text)
    text = _INTEGER_RE.sub(lambda m: f" {_number_to_tamil_words(m.group(0))} ", text)
    text = _MULTI_SPACE_RE.sub(" ", text).strip()

    if text and text[-1] not in ".!?,:;":
        text = f"{text} ."
    return text


def split_tamil_sentences(text: str) -> List[str]:
    """Split normalized Tamil text into clean non-empty sentences."""
    normalized = normalize_tamil_text(text)
    if not normalized:
        return []
    parts = [p.strip() for p in _SENTENCE_SPLIT_RE.split(normalized) if p.strip()]
    return [p if p[-1] in ".!?,:;" else f"{p} ." for p in parts]


class TamilIndicTTS:
    """Text-to-Speech wrapper around AI4Bharat Indic-TTS Tamil FastPitch + HiFi-GAN."""

    def __init__(
        self,
        models_dir: Optional[Path] = None,
        use_cuda: Optional[bool] = None,
        default_speaker: str = "male",
    ) -> None:
        self.models_dir = models_dir
        self.use_cuda = torch.cuda.is_available() if use_cuda is None else use_cuda
        self.default_speaker = default_speaker
        self._paths: Optional[IndicTTSPaths] = None
        self._synthesizer = None

    @property
    def is_loaded(self) -> bool:
        return self._synthesizer is not None

    @property
    def sample_rate(self) -> int:
        if self._synthesizer is None:
            return 22050
        return int(self._synthesizer.output_sample_rate)

    @property
    def available_speakers(self) -> List[str]:
        if self._synthesizer is None:
            return []
        sm = getattr(self._synthesizer.tts_model, "speaker_manager", None)
        ids = getattr(sm, "ids", None)
        if isinstance(ids, dict):
            return list(ids.keys())
        return []

    def load(self) -> None:
        """Load FastPitch acoustic model and HiFi-GAN V1 vocoder into memory."""
        if self._synthesizer is not None:
            return

        from TTS.utils.synthesizer import Synthesizer

        self._paths = resolve_tamil_tts_paths(self.models_dir)
        logger.info("Loading Indic-TTS Tamil models from %s (cuda=%s)...", self._paths.root, self.use_cuda)

        config_path = self._resolve_config_with_speakers(
            self._paths.config_path,
            self._paths.speakers_file,
        )

        self._synthesizer = Synthesizer(
            tts_checkpoint=str(self._paths.model_path),
            tts_config_path=str(config_path),
            tts_speakers_file=str(self._paths.speakers_file) if self._paths.speakers_file else "",
            tts_languages_file="",
            vocoder_checkpoint=str(self._paths.vocoder_path),
            vocoder_config=str(self._paths.vocoder_config_path),
            encoder_checkpoint="",
            encoder_config="",
            use_cuda=self.use_cuda,
        )
        logger.info("Indic-TTS Tamil loaded. Speakers: %s", self.available_speakers)

    @staticmethod
    def _resolve_config_with_speakers(config_path: Path, speakers_file: Optional[Path]) -> Path:
        """Ensure `speakers_file` inside config.json points to the local `speakers.pth`."""
        if speakers_file is None or not speakers_file.exists():
            return config_path
        data = json.loads(config_path.read_text(encoding="utf-8"))
        speakers_str = str(speakers_file.resolve())
        current_top = data.get("speakers_file")
        current_args = (data.get("model_args") or {}).get("speakers_file")
        if (
            current_top and Path(current_top).exists()
            and current_args and Path(current_args).exists()
        ):
            return config_path

        data["speakers_file"] = speakers_str
        if isinstance(data.get("model_args"), dict):
            data["model_args"]["speakers_file"] = speakers_str
        resolved_path = config_path.with_name("config.resolved.json")
        resolved_path.write_text(json.dumps(data, ensure_ascii=False, indent=4), encoding="utf-8")
        return resolved_path

    def _resolve_speaker(self, speaker: Optional[str]) -> str:
        speakers = self.available_speakers
        if not speakers:
            return ""
        requested = (speaker or self.default_speaker).strip()
        if requested in speakers:
            return requested
        lower_map = {s.lower(): s for s in speakers}
        if requested.lower() in lower_map:
            return lower_map[requested.lower()]
        raise ValueError(f"Unknown Tamil speaker '{requested}'. Available speakers: {speakers}")

    def synthesize(
        self,
        text: str,
        speaker: Optional[str] = None,
        pause_seconds: float = 0.12,
    ) -> Tuple[np.ndarray, int]:
        """Synthesize Tamil text into a float32 waveform and sample rate."""
        if self._synthesizer is None:
            self.load()

        sentences = split_tamil_sentences(text)
        if not sentences:
            raise ValueError("Input text must not be empty.")

        speaker_name = self._resolve_speaker(speaker)
        sr = self.sample_rate
        pause = np.zeros(int(sr * pause_seconds), dtype=np.float32) if pause_seconds > 0 else None

        chunks: List[np.ndarray] = []
        for idx, sentence in enumerate(sentences):
            wav = self._synthesizer.tts(
                text=sentence,
                speaker_name=speaker_name,
                style_wav="",
            )
            arr = np.asarray(wav, dtype=np.float32).reshape(-1)
            chunks.append(arr)
            if pause is not None and idx < len(sentences) - 1:
                chunks.append(pause)

        full_wav = np.concatenate(chunks) if len(chunks) > 1 else chunks[0]
        return full_wav, sr

    def synthesize_wav_bytes(self, text: str, speaker: Optional[str] = None) -> bytes:
        """Synthesize Tamil text directly into 16-bit PCM WAV bytes."""
        wav, sr = self.synthesize(text, speaker=speaker)
        return waveform_to_wav_bytes(wav, sample_rate=sr)

    def synthesize_to_file(
        self,
        text: str,
        output_path: str | Path,
        speaker: Optional[str] = None,
    ) -> Path:
        """Synthesize Tamil text and write the resulting WAV file to disk."""
        out = Path(output_path)
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_bytes(self.synthesize_wav_bytes(text, speaker=speaker))
        return out
