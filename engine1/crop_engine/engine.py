"""The crop recommendation engine: GPS + date + photo + answers -> top crops + spoken explanation."""

from __future__ import annotations

import threading
from dataclasses import asdict
from datetime import date
from pathlib import Path
from typing import Any, Optional

from .crops import CropRanker
from .explain import explain, reason_text
from .location import locate
from .season import season_for
from .soil import SoilModel
from .weather import Fetcher, recent_weather

ASSETS = Path(__file__).resolve().parent / 'assets'
WATER_SOURCES = ('canal', 'borewell', 'rainfed', 'unknown')
SOIL_TYPES = ('alluvial', 'black', 'clay', 'laterite', 'red')


class CropEngine:
    """Loads the models once (lazily) and answers recommendation requests."""

    def __init__(self, assets: Path = ASSETS, weather_fetcher: Optional[Fetcher] = None) -> None:
        self.assets = assets
        self.weather_fetcher = weather_fetcher
        self._lock = threading.Lock()
        self._soil: Optional[SoilModel] = None
        self._crops: Optional[CropRanker] = None

    def load(self) -> None:
        with self._lock:
            if self._crops is None:
                self._crops = CropRanker(self.assets)
            if self._soil is None:
                self._soil = SoilModel(self.assets)

    @property
    def is_loaded(self) -> bool:
        return self._crops is not None and self._soil is not None

    def recommend(self, *, lat: float, lon: float, day: date, photo: Optional[bytes] = None,
                  water_source: str = 'unknown', soil_card: Optional[dict[str, Optional[float]]] = None,
                  soil_type: Optional[str] = None, lang: str = 'ta', top_k: int = 3,
                  use_llm: bool = True) -> dict[str, Any]:
        if water_source not in WATER_SOURCES:
            raise ValueError(f'water_source must be one of {", ".join(WATER_SOURCES)}.')
        if soil_type is not None and soil_type not in SOIL_TYPES:
            raise ValueError(f'soil_type must be one of {", ".join(SOIL_TYPES)}.')
        lang = 'en' if str(lang).lower().startswith('en') else 'ta'
        self.load()
        assert self._crops is not None and self._soil is not None

        loc = locate(lat, lon)
        season = season_for(day)
        weather = recent_weather(lat, lon, self.weather_fetcher, day)

        # Soil type: the farmer's own answer wins over the photo model.
        reading = self._soil.read(photo) if photo else None
        if soil_type:
            soil = {'type': soil_type, 'source': 'farmer', 'confidence': None}
        elif reading:
            soil = {'type': reading.soil_type, 'source': 'photo', 'confidence': reading.confidence,
                    'probabilities': reading.probabilities}
        else:
            soil = {'type': None, 'source': 'none', 'confidence': None}

        test = self._crops.soil_test(soil_card)
        picks = self._crops.rank(
            weather={'temperature': weather.temperature, 'humidity': weather.humidity, 'rainfall': weather.rainfall},
            soil=test, soil_type=soil['type'], water_source=water_source,
            district=loc.district, data_season=season.data_season, top_k=top_k)

        result: dict[str, Any] = {
            'location': {'lat': lat, 'lon': lon, 'district': loc.district, 'district_en': loc.district_en,
                         'district_ta': loc.district_ta, 'in_tamil_nadu': loc.in_tamil_nadu,
                         'distance_km': loc.distance_km},
            'season': {'date': day.isoformat(), 'data_season': season.data_season, 'local_id': season.local_id,
                       'local_ta': season.local_ta, 'local_en': season.local_en},
            'weather': asdict(weather),
            'soil': soil,
            'soil_test': {'source': test.source, 'levels': test.levels},
            'water_source': water_source,
            'recommendations': [
                {
                    'crop': p.crop, 'name_ta': p.name_ta, 'name_en': p.name_en, 'score': p.score,
                    'model_fit': p.model_fit, 'local_fit': p.local_fit, 'local_share': p.local_share,
                    'reasons': [{'code': r.code, 'params': r.params} for r in p.reasons],
                    'reasons_en': [reason_text(r.code, r.params, 'en') for r in p.reasons],
                    'reasons_ta': [reason_text(r.code, r.params, 'ta') for r in p.reasons],
                }
                for p in picks
            ],
            'notes': _notes(loc.in_tamil_nadu, weather.source, soil, test.source),
        }
        exp = explain(result, lang, use_llm=use_llm)
        result['explanation'] = {'lang': lang, 'display': exp.display, 'tts_tamil': exp.tts_tamil,
                                 'source': exp.source, 'model': exp.model, 'elapsed_seconds': exp.elapsed_seconds}
        return result


def _notes(in_tn: bool, weather_source: str, soil: dict[str, Any], test_source: str) -> list[str]:
    notes = []
    if not in_tn:
        notes.append('outside_tamil_nadu: district cropping data not used')
    if weather_source == 'fallback':
        notes.append('weather_unavailable: typical Tamil Nadu values used')
    elif weather_source == 'open-meteo-climate':
        notes.append('weather_climate: date is beyond the 16-day forecast, so the same weeks of recent years are used')
    if soil['source'] == 'photo' and soil['type'] is None:
        notes.append('soil_photo_unclear: ask for a closer photo of bare soil')
    if test_source == 'default':
        notes.append('no_soil_card: default nutrient values used')
    return notes
