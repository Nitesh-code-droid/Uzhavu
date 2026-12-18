"""Uzhavu crop recommendation engine: GPS + date + soil photo -> the best crops to sow, explained.

Models are trained in ../../ml (see ml/README.md) and packaged into assets/ by ml/build_engine_assets.py.
This package needs only numpy, pillow, onnxruntime, requests and fastapi: no PyTorch or scikit-learn.
"""

from .api import build_router
from .engine import CropEngine

__all__ = ['CropEngine', 'build_router']
