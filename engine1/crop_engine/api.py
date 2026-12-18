"""FastAPI routes for the crop recommendation engine.

POST /api/recommend           multipart/form-data
    lat, lon        required, the phone's GPS position
    date            optional YYYY-MM-DD (the phone's local date); default: today in India
    photo           optional image of bare soil in the field
    water_source    canal | borewell | rainfed | unknown (default unknown)
    soil_n, soil_p, soil_k   optional Soil Health Card values in kg/ha
    soil_ph         optional Soil Health Card pH
    soil_type       optional alluvial | black | clay | laterite | red (the farmer's own answer)
    lang            ta | en (default ta)
    speak           true to include Tamil speech (audio_base64 WAV), if the voice engine is running
GET /api/recommend/health
GET /api/recommend/locate?lat=&lon=  the district a point falls in (what the recommendation will use)
GET /api/recommend/districts  Tamil Nadu districts with their headquarters, for picking a field by hand
"""

from __future__ import annotations

import base64
from datetime import date, datetime, timedelta, timezone
from typing import Callable, Literal, Optional

from fastapi import APIRouter, File, Form, HTTPException, UploadFile
from starlette.concurrency import run_in_threadpool

from .engine import CropEngine
from .location import DISTRICTS, locate

IST = timezone(timedelta(hours=5, minutes=30))
MAX_PHOTO_BYTES = 15 * 1024 * 1024
MAX_DAYS_BACK = 5 * 365
MAX_DAYS_AHEAD = 365


def build_router(engine: Optional[CropEngine] = None,
                 tts_fn: Optional[Callable[[str], bytes]] = None,
                 tts_sample_rate: Optional[Callable[[], int]] = None) -> APIRouter:
    engine = engine or CropEngine()
    router = APIRouter(tags=['crop recommendation'])

    @router.get('/api/recommend/health')
    def health():
        return {'status': 'ok', 'models_loaded': engine.is_loaded, 'speech_available': tts_fn is not None}

    @router.get('/api/recommend/locate')
    def locate_point(lat: float, lon: float):
        try:
            loc = locate(lat, lon)
        except ValueError as exc:
            raise HTTPException(status_code=400, detail=str(exc)) from exc
        return {'district': loc.district, 'district_en': loc.district_en, 'district_ta': loc.district_ta,
                'in_tamil_nadu': loc.in_tamil_nadu, 'distance_km': loc.distance_km}

    @router.get('/api/recommend/districts')
    def districts():
        return {'districts': [
            {'id': key, 'name_en': en, 'name_ta': ta, 'lat': lat, 'lon': lon}
            for key, (lat, lon, ta, en) in sorted(DISTRICTS.items(), key=lambda kv: kv[1][3])
        ]}

    @router.post('/api/recommend')
    async def recommend(
        lat: float = Form(...),
        lon: float = Form(...),
        date_: Optional[str] = Form(default=None, alias='date'),
        photo: Optional[UploadFile] = File(default=None),
        water_source: Literal['canal', 'borewell', 'rainfed', 'unknown'] = Form(default='unknown'),
        soil_n: Optional[float] = Form(default=None),
        soil_p: Optional[float] = Form(default=None),
        soil_k: Optional[float] = Form(default=None),
        soil_ph: Optional[float] = Form(default=None),
        soil_type: Optional[Literal['alluvial', 'black', 'clay', 'laterite', 'red']] = Form(default=None),
        lang: Literal['ta', 'en'] = Form(default='ta'),
        speak: bool = Form(default=False),
    ):
        try:
            day = date.fromisoformat(date_) if date_ else datetime.now(IST).date()
        except ValueError as exc:
            raise HTTPException(status_code=400, detail='date must be YYYY-MM-DD.') from exc
        today = datetime.now(IST).date()
        if not today - timedelta(days=MAX_DAYS_BACK) <= day <= today + timedelta(days=MAX_DAYS_AHEAD):
            raise HTTPException(status_code=400, detail='date must be within 5 years back and 1 year ahead.')

        photo_bytes = None
        if photo is not None and photo.filename:
            photo_bytes = await photo.read()
            if len(photo_bytes) > MAX_PHOTO_BYTES:
                raise HTTPException(status_code=413, detail='Photo is larger than 15 MB.')
            if not photo_bytes:
                photo_bytes = None

        card = {'N': soil_n, 'P': soil_p, 'K': soil_k, 'ph': soil_ph}
        try:
            result = await run_in_threadpool(
                engine.recommend, lat=lat, lon=lon, day=day, photo=photo_bytes, water_source=water_source,
                soil_card=card, soil_type=soil_type, lang=lang)
        except ValueError as exc:
            raise HTTPException(status_code=400, detail=str(exc)) from exc

        if speak:
            if tts_fn is None:
                result['audio'] = None
            else:
                try:
                    wav = await run_in_threadpool(tts_fn, result['explanation']['tts_tamil'])
                    result['audio'] = {'audio_base64': base64.b64encode(wav).decode('ascii'),
                                       'content_type': 'audio/wav',
                                       'sample_rate': tts_sample_rate() if tts_sample_rate else None}
                except Exception as exc:   # speech is optional; the recommendation still stands
                    result['audio'] = None
                    result['notes'].append(f'speech_failed: {exc}')
        return result

    return router
