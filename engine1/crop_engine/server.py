"""Run the crop recommendation engine on its own (no speech models, no PyTorch, any Python 3.10+).

    cd engine1
    uvicorn crop_engine.server:app --host 0.0.0.0 --port 8001

The full voice server (tamil_speech.server, port 8000) serves the same /api/recommend and can also
speak the answer.
"""

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .api import build_router
from .engine import CropEngine

engine = CropEngine()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    engine.load()
    yield


app = FastAPI(title='Uzhavu crop recommendation', version='0.1.0', lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=['*'], allow_methods=['*'], allow_headers=['*'])
app.include_router(build_router(engine))
