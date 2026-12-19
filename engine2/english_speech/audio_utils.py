"""Audio decoding, 16 kHz resampling, and WAV encoding helpers."""

from __future__ import annotations

import io
from pathlib import Path
from typing import BinaryIO, Union

import numpy as np
import soundfile as sf

AudioInput = Union[str, Path, bytes, BinaryIO]


def _resample_to_16k(waveform: np.ndarray, orig_sr: int, target_sr: int = 16000) -> np.ndarray:
    """Convert to mono float32 and resample to `target_sr` Hz using linear/scipy polyphase."""
    if waveform.ndim > 1:
        waveform = np.mean(waveform, axis=-1)
    waveform = np.asarray(waveform, dtype=np.float32)
    if orig_sr == target_sr or waveform.size == 0:
        return waveform
    from scipy.signal import resample_poly
    from math import gcd

    g = gcd(int(orig_sr), int(target_sr))
    up = int(target_sr) // g
    down = int(orig_sr) // g
    return resample_poly(waveform, up, down).astype(np.float32)


def _decode_with_pyav(source: Union[str, Path, bytes]) -> tuple[np.ndarray, int]:
    """Decode compressed audio formats (m4a, webm, ogg, mp3, aac) via PyAV."""
    import av

    container_input = io.BytesIO(source) if isinstance(source, bytes) else str(source)
    chunks: list[np.ndarray] = []
    sample_rate = 16000

    with av.open(container_input) as container:
        audio_stream = next((s for s in container.streams if s.type == "audio"), None)
        if audio_stream is None:
            raise ValueError("No audio stream found in input.")
        sample_rate = audio_stream.rate or 16000
        resampler = av.AudioResampler(format="flt", layout="mono", rate=16000)
        for frame in container.decode(audio_stream):
            for resampled_frame in resampler.resample(frame):
                arr = resampled_frame.to_ndarray().reshape(-1)
                chunks.append(arr.astype(np.float32))

    if not chunks:
        return np.zeros(0, dtype=np.float32), 16000
    return np.concatenate(chunks), 16000


def load_audio_16k(source: AudioInput) -> tuple[np.ndarray, int]:
    """Load any common audio file or bytes into a 16 kHz mono float32 array."""
    if isinstance(source, (str, Path)):
        path = Path(source)
        if not path.exists():
            raise FileNotFoundError(f"Audio file not found: {path}")
        try:
            data, sr = sf.read(str(path), dtype="float32", always_2d=False)
            return _resample_to_16k(data, sr, 16000), 16000
        except Exception:
            return _decode_with_pyav(path)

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
        return _decode_with_pyav(raw_bytes)


def audio_to_wav_16k_bytes(source: AudioInput) -> tuple[bytes, float]:
    """Normalize any audio input into 16 kHz mono PCM16 WAV bytes and return `(wav_bytes, duration_s)`."""
    waveform, sr = load_audio_16k(source)
    duration_s = float(len(waveform)) / float(sr) if sr > 0 else 0.0
    return waveform_to_wav_bytes(waveform, sample_rate=sr), round(duration_s, 3)


def waveform_to_wav_bytes(waveform: Union[np.ndarray, list[float]], sample_rate: int = 24000) -> bytes:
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
