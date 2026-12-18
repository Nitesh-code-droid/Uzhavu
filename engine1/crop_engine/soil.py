"""Soil type from a land photo (ONNX model trained in ml/02_soil_photo_model.ipynb).

Pre-processing copies torchvision's Resize + CenterCrop + Normalize exactly (checked in the
notebooks), so no PyTorch is needed here.
"""

from __future__ import annotations

import io
import json
from dataclasses import dataclass
from pathlib import Path
from typing import Optional

import numpy as np
from PIL import Image, ImageFile, ImageOps

ImageFile.LOAD_TRUNCATED_IMAGES = True


@dataclass(frozen=True)
class SoilReading:
    soil_type: Optional[str]          # None when the model is not sure
    confidence: float                 # probability of the top class
    probabilities: dict[str, float]


class SoilModel:
    def __init__(self, assets: Path) -> None:
        import onnxruntime as ort

        self.meta = json.loads((assets / 'soil_meta.json').read_text())
        self.session = ort.InferenceSession(str(assets / 'soil_model.onnx'), providers=['CPUExecutionProvider'])
        self.classes: list[str] = self.meta['classes']

    def _prepare(self, img: Image.Image) -> np.ndarray:
        m = self.meta
        img = (ImageOps.exif_transpose(img) or img).convert('RGB')   # phone photos carry their rotation in EXIF
        w, h = img.size
        r, size = m['resize'], m['img_size']
        nw, nh = (r, int(r * h / w)) if w <= h else (int(r * w / h), r)
        img = img.resize((nw, nh), Image.Resampling.BILINEAR)
        left, top = int(round((nw - size) / 2.0)), int(round((nh - size) / 2.0))
        img = img.crop((left, top, left + size, top + size))
        x = (np.asarray(img, dtype=np.float32) / 255.0 - np.array(m['mean'], dtype=np.float32)) / np.array(m['std'], dtype=np.float32)
        return x.transpose(2, 0, 1)[None].astype(np.float32)

    def read(self, photo: bytes) -> SoilReading:
        try:
            img = Image.open(io.BytesIO(photo))
            img.load()
        except Exception as exc:
            raise ValueError(f'Could not read the photo: {exc}') from exc
        logits = np.asarray(self.session.run(None, {'image': self._prepare(img)})[0])[0]
        p = np.exp(logits - logits.max())
        p /= p.sum()
        best = int(p.argmax())
        conf = float(p[best])
        sure = conf >= float(self.meta.get('unsure_threshold', 0.6))
        return SoilReading(self.classes[best] if sure else None, round(conf, 3),
                           {c: round(float(v), 3) for c, v in zip(self.classes, p)})
