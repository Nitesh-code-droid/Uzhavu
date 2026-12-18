"""Tests for `crop_engine`. Offline: weather is faked and the Cohere call is switched off.

    cd engine1
    python -m unittest tests.test_crop_engine -v
"""

from __future__ import annotations

import io
import os
import unittest
from datetime import date
from unittest.mock import patch

from fastapi.testclient import TestClient
from PIL import Image

from crop_engine import CropEngine, build_router
from crop_engine.location import locate
from crop_engine.season import season_for
from crop_engine.weather import Weather

DELTA_WEATHER = Weather(28.0, 80.0, 110.0, 30, 'open-meteo')
THANJAVUR = (10.787, 79.138)


def fake_weather(_lat: float, _lon: float, *_window) -> Weather:
    return DELTA_WEATHER


def soil_photo(rgb=(150, 70, 40)) -> bytes:
    buf = io.BytesIO()
    Image.new('RGB', (640, 480), rgb).save(buf, format='JPEG')
    return buf.getvalue()


ENGINE = CropEngine(weather_fetcher=fake_weather)


class TestLocationAndSeason(unittest.TestCase):
    def test_districts(self) -> None:
        self.assertEqual(locate(*THANJAVUR).district, 'THANJAVUR')
        self.assertEqual(locate(13.08, 80.27).district, 'THIRUVALLUR')   # Chennai -> nearest covered district
        self.assertEqual(locate(11.41, 76.70).district, 'THE NILGIRIS')
        self.assertFalse(locate(12.97, 77.59).in_tamil_nadu)              # Bengaluru
        self.assertFalse(locate(28.6, 77.2).in_tamil_nadu)                # Delhi
        with self.assertRaises(ValueError):
            locate(100, 0)

    def test_seasons(self) -> None:
        self.assertEqual(season_for(date(2026, 7, 1)).local_id, 'kuruvai')
        self.assertEqual(season_for(date(2026, 7, 1)).data_season, 'Kharif')
        self.assertEqual(season_for(date(2026, 9, 1)).local_id, 'samba')
        self.assertEqual(season_for(date(2026, 11, 1)).local_id, 'thaladi')
        self.assertEqual(season_for(date(2026, 11, 1)).data_season, 'Rabi')
        self.assertEqual(season_for(date(2026, 1, 15)).local_id, 'navarai')
        self.assertEqual(season_for(date(2026, 5, 1)).local_id, 'summer')


class TestEngine(unittest.TestCase):
    def run_engine(self, **kw):
        args = dict(lat=THANJAVUR[0], lon=THANJAVUR[1], day=date(2026, 7, 10), use_llm=False)
        args.update(kw)
        return ENGINE.recommend(**args)

    def test_delta_kuruvai_with_canal_water_is_paddy(self) -> None:
        r = self.run_engine(water_source='canal')
        self.assertEqual(r['recommendations'][0]['crop'], 'rice')
        self.assertEqual(r['location']['district_ta'], 'தஞ்சாவூர்')
        self.assertEqual(len(r['recommendations']), 3)

    def test_rainfed_avoids_thirsty_crops(self) -> None:
        crops = [x['crop'] for x in self.run_engine(water_source='rainfed')['recommendations']]
        self.assertNotIn('rice', crops)
        self.assertNotIn('sugarcane', crops)

    def test_dharmapuri_red_soil_rainfed_gets_dryland_crops(self) -> None:
        r = self.run_engine(lat=12.13, lon=78.16, water_source='rainfed', soil_type='red')
        dryland = {'ragi', 'groundnut', 'tapioca', 'samai', 'bajra', 'jowar', 'horsegram', 'varagu'}
        self.assertIn(r['recommendations'][0]['crop'], dryland)
        self.assertEqual(r['soil']['source'], 'farmer')

    def test_photo_is_read(self) -> None:
        r = self.run_engine(photo=soil_photo())
        self.assertEqual(r['soil']['source'], 'photo')
        self.assertAlmostEqual(sum(r['soil']['probabilities'].values()), 1.0, places=2)

    def test_soil_card_levels(self) -> None:
        r = self.run_engine(soil_card={'N': 200, 'P': 30, 'K': 150, 'ph': 7.2})
        self.assertEqual(r['soil_test'], {'source': 'soil_card', 'levels': {'N': 'low', 'P': 'high', 'K': 'medium'}})
        self.assertNotIn('no_soil_card: default nutrient values used', r['notes'])

    def test_outside_tamil_nadu_still_answers(self) -> None:
        r = self.run_engine(lat=12.97, lon=77.59)
        self.assertFalse(r['location']['in_tamil_nadu'])
        self.assertTrue(r['recommendations'])

    def test_bad_input(self) -> None:
        with self.assertRaises(ValueError):
            self.run_engine(photo=b'not an image')
        with self.assertRaises(ValueError):
            self.run_engine(water_source='river')
        with self.assertRaises(ValueError):
            self.run_engine(soil_card={'ph': 14})

    def test_template_explanation_without_cohere(self) -> None:
        for lang in ('ta', 'en'):
            ex = self.run_engine(lang=lang)['explanation']
            self.assertEqual(ex['source'], 'template')
            self.assertIn('நெல்', ex['tts_tamil'])
        self.assertIn('Paddy', self.run_engine(lang='en')['explanation']['display'])


class TestApi(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        from fastapi import FastAPI

        app = FastAPI()
        app.include_router(build_router(ENGINE, tts_fn=lambda text: b'RIFFfake', tts_sample_rate=lambda: 22050))
        cls.client = TestClient(app)

    def setUp(self) -> None:
        patcher = patch.dict(os.environ, {'COHERE_API_KEY': ''})   # keep tests offline
        patcher.start()
        self.addCleanup(patcher.stop)

    def test_recommend_with_photo_and_speech(self) -> None:
        r = self.client.post('/api/recommend', data={
            'lat': str(THANJAVUR[0]), 'lon': str(THANJAVUR[1]), 'date': '2026-07-10',
            'water_source': 'canal', 'lang': 'en', 'speak': 'true',
        }, files={'photo': ('field.jpg', soil_photo(), 'image/jpeg')})
        self.assertEqual(r.status_code, 200, r.text)
        body = r.json()
        self.assertEqual(body['season']['local_id'], 'kuruvai')
        self.assertEqual(body['explanation']['lang'], 'en')
        self.assertEqual(body['audio']['sample_rate'], 22050)

    def test_validation(self) -> None:
        self.assertEqual(self.client.post('/api/recommend', data={'lat': '10.8'}).status_code, 422)
        bad_date = self.client.post('/api/recommend', data={'lat': '10.8', 'lon': '79.1', 'date': '10/07/2026'})
        self.assertEqual(bad_date.status_code, 400)
        bad_photo = self.client.post('/api/recommend', data={'lat': '10.8', 'lon': '79.1'},
                                     files={'photo': ('x.jpg', b'junk', 'image/jpeg')})
        self.assertEqual(bad_photo.status_code, 400)

    def test_date_range(self) -> None:
        far = self.client.post('/api/recommend', data={'lat': '10.8', 'lon': '79.1', 'date': '2099-01-01'})
        self.assertEqual(far.status_code, 400)
        old = self.client.post('/api/recommend', data={'lat': '10.8', 'lon': '79.1', 'date': '2001-01-01'})
        self.assertEqual(old.status_code, 400)

    def test_districts(self) -> None:
        rows = self.client.get('/api/recommend/districts').json()['districts']
        self.assertEqual(len(rows), 31)
        thanjavur = next(d for d in rows if d['id'] == 'THANJAVUR')
        self.assertEqual(locate(thanjavur['lat'], thanjavur['lon']).district, 'THANJAVUR')
        here = self.client.get('/api/recommend/locate', params={'lat': 10.79, 'lon': 79.14}).json()
        self.assertEqual((here['district_en'], here['in_tamil_nadu']), ('Thanjavur', True))
        self.assertFalse(self.client.get('/api/recommend/locate', params={'lat': 28.6, 'lon': 77.2}).json()['in_tamil_nadu'])

    def test_health(self) -> None:
        self.assertEqual(self.client.get('/api/recommend/health').json()['speech_available'], True)


class TestWeatherWindow(unittest.TestCase):
    """Which Open-Meteo service is asked for which date (network calls are faked)."""

    def _run(self, day: date) -> tuple[list[str], Weather]:
        from crop_engine import weather as wx

        calls: list[str] = []
        hours = 24 * wx.DAYS

        def fake_get(url, params, timeout):
            calls.append(url)
            out = {'hourly': {'temperature_2m': [27.0] * hours, 'relative_humidity_2m': [75.0] * hours,
                              'precipitation': [0.1] * hours}}
            if 'current' in params:
                out['current'] = {'time': 'now', 'temperature_2m': 30.0}
            return out

        start, end = wx.window_for(day)
        with patch.object(wx, '_get', fake_get), patch.object(wx, 'today_ist', lambda: date(2026, 12, 18)):
            return calls, wx.fetch_open_meteo(10.8, 79.1, start, end)

    def test_today_is_measured_with_current_conditions(self) -> None:
        calls, w = self._run(date(2026, 12, 18))
        self.assertEqual(w.source, 'open-meteo')
        self.assertEqual((w.start, w.end), ('2026-11-19', '2026-12-18'))
        self.assertEqual(w.now['temperature'], 30.0)
        self.assertAlmostEqual(w.rainfall, 72.0)
        self.assertEqual(len(calls), 1)

    def test_next_week_includes_forecast(self) -> None:
        _, w = self._run(date(2026, 12, 25))
        self.assertEqual((w.source, w.forecast_days), ('open-meteo', 7))

    def test_far_future_uses_recent_years(self) -> None:
        calls, w = self._run(date(2027, 3, 1))
        self.assertEqual(w.source, 'open-meteo-climate')
        self.assertEqual(w.years, [2026, 2025, 2024])
        self.assertTrue(all('archive' in c for c in calls))

    def test_old_date_uses_archive(self) -> None:
        calls, w = self._run(date(2026, 6, 15))
        self.assertEqual(w.source, 'open-meteo-archive')
        self.assertIn('archive', calls[0])


if __name__ == '__main__':
    unittest.main()
