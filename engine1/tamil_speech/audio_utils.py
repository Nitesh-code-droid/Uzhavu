"""Audio decoding, resampling, and WAV encoding helpers."""

from __future__ import annotations

import io
from pathlib import Path
from typing import BinaryIO, Union

import numpy as np
import soundfile as sf
import torch
import torchaudio

AudioInput = Union[str, Path, bytes, BinaryIO]


def _resample_to_16k(waveform: np.ndarray, orig_sr: int, target_sr: int = 16000) -> np.ndarray:
    """Convert to mono float32 and resample to `target_sr` Hz."""
    if waveform.ndim > 1:
        waveform = np.mean(waveform, axis=-1)
    waveform = np.asarray(waveform, dtype=np.float32)
    if orig_sr == target_sr or waveform.size == 0:
        return waveform
    tensor = torch.from_numpy(waveform).unsqueeze(0)
    resampled = torchaudio.functional.resample(tensor, orig_freq=orig_sr, new_freq=target_sr)
    return resampled.squeeze(0).numpy().astype(np.float32)


def _decode_with_pyav(source: Union[str, Path, bytes]) -> tuple[np.ndarray, int]:
    """Decode compressed audio formats (mp3, m4a, webm, ogg, aac) via PyAV."""
    import av

    container_input = io.BytesIO(source) if isinstance(source, bytes) else str(source)
    chunks: list[np.ndarray] = []
    sample_rate = 16000

    with av.open(container_input) as container:
        audio_stream = next((s for s in container.streams if s.type == "audio"), None)
        if audio_stream is None:
            raise ValueError("No audio stream found in input.")
        sample_rate = audio_stream.rate or 16000
        resampler = av.AudioResampler(format="flt", layout="mono", rate=sample_rate)
        for frame in container.decode(audio_stream):
            for resampled_frame in resampler.resample(frame):
                arr = resampled_frame.to_ndarray().reshape(-1)
                chunks.append(arr.astype(np.float32))

    if not chunks:
        return np.zeros(0, dtype=np.float32), sample_rate
    return np.concatenate(chunks), sample_rate


def load_audio_16k(source: AudioInput) -> tuple[np.ndarray, int]:
    """Load any common audio file or bytes into a 16 kHz mono float32 numpy array."""
    if isinstance(source, (str, Path)):
        path = Path(source)
        if not path.exists():
            raise FileNotFoundError(f"Audio file not found: {path}")
        try:
            data, sr = sf.read(str(path), dtype="float32", always_2d=False)
            return _resample_to_16k(data, sr, 16000), 16000
        except Exception:
            data, sr = _decode_with_pyav(path)
            return _resample_to_16k(data, sr, 16000), 16000

    if hasattr(source, "read"):
        raw_bytes = source.read()
    elif isinstance(source, (bytes, bytearray)):
        raw_bytes = bytes(source)
    else:
        raise TypeError(f"Unsupported audio input type: {type(source)!r}")

    try:
        data, sr = sf.read(io.BytesIO(raw_bytes), dtype="float32", always_2d=False)
        return _resample_to_16k(data, sr, 16000), 16000
    except Exception:
        data, sr = _decode_with_pyav(raw_bytes)
        return _resample_to_16k(data, sr, 16000), 16000


def waveform_to_wav_bytes(waveform: Union[np.ndarray, list[float]], sample_rate: int = 22050) -> bytes:
    """Encode a float or int16 waveform array into in-memory 16-bit PCM WAV bytes."""
    arr = np.asarray(waveform)
    if arr.ndim > 1:
        arr = arr.reshape(-1)
    if np.issubdtype(arr.dtype, np.floating):
        peak = np.max(np.abs(arr)) if arr.size else 0.0
        if peak > 1.0:
            arr = arr / peak
        arr = np.clip(arr, -1.0, 1.0)
        pcm16 = (arr * 32767.0).astype(np.int16)
    else:
        pcm16 = arr.astype(np.int16)

    buf = io.BytesIO()
    sf.write(buf, pcm16, sample_rate, format="WAV", subtype="PCM_16")
    buf.seek(0)
    return buf.read()
