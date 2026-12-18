"""Weather at a point for the 30 days up to the chosen date, from Open-Meteo (free, no API key).

The crop model was trained on average temperature (°C), average relative humidity (%) and rainfall
(mm). We give it the 30 days ending on the date the farmer picked:

- window inside Open-Meteo's forecast range (93 days back to 15 days ahead): measured hours plus the
  live forecast for any days still to come                                   -> source 'open-meteo'
- window older than that: the reanalysis archive                            -> 'open-meteo-archive'
- date more than 15 days ahead (no forecast exists yet): the same 30 days averaged over the last
  CLIMATE_YEARS years from the archive, i.e. what that time of year is normally like
                                                                             -> 'open-meteo-climate'

When the window includes today, the current conditions are returned too. Results are cached per
~10 km cell and window. If Open-Meteo can't be reached, typical Tamil Nadu values are used and the
response says so ('fallback').
"""

from __future__ import annotations

import time
from dataclasses import dataclass
from datetime import date, datetime, timedelta, timezone
from typing import Any, Callable, Optional

import requests

FORECAST_URL = 'https://api.open-meteo.com/v1/forecast'
ARCHIVE_URL = 'https://archive-api.open-meteo.com/v1/archive'
DAYS = 30
FORECAST_PAST_DAYS = 92     # the forecast API serves today-93 ... today+15; one day of margin
FORECAST_AHEAD_DAYS = 15
CLIMATE_YEARS = 3
HOURLY = 'temperature_2m,relative_humidity_2m,precipitation'
IST = timezone(timedelta(hours=5, minutes=30))
# Rough Tamil Nadu plains averages, used only when the weather service is unreachable.
FALLBACK = {'temperature': 28.0, 'humidity': 72.0, 'rainfall': 80.0}


@dataclass(frozen=True)
class Weather:
    temperature: float   # mean °C over the window
    humidity: float      # mean relative humidity %
    rainfall: float      # total mm over the window
    days: int
    source: str          # 'open-meteo' | 'open-meteo-archive' | 'open-meteo-climate' | 'fallback'
    start: str = ''      # first day of the window (YYYY-MM-DD)
    end: str = ''        # last day of the window
    forecast_days: int = 0          # days of the window that are forecast, not measured
    years: Optional[list[int]] = None   # climate mode: the years averaged
    now: Optional[dict[str, Any]] = None   # current conditions, when the window includes today


Fetcher = Callable[[float, float, date, date], Weather]
_cache: dict[tuple, tuple[float, Weather]] = {}


def today_ist() -> date:
    return datetime.now(IST).date()


def window_for(day: date) -> tuple[date, date]:
    return day - timedelta(days=DAYS - 1), day


def _summarise(h: dict[str, list]) -> tuple[float, float, float]:
    temps = [v for v in h['temperature_2m'] if v is not None]
    hums = [v for v in h['relative_humidity_2m'] if v is not None]
    rain = [v for v in h['precipitation'] if v is not None]
    if len(temps) < 24 * DAYS * 0.8 or not hums:
        raise ValueError('Open-Meteo returned too little data for the window')
    return sum(temps) / len(temps), sum(hums) / len(hums), sum(rain)


def _get(url: str, params: dict[str, Any], timeout: float) -> dict[str, Any]:
    r = requests.get(url, timeout=timeout, params=params)
    if r.status_code >= 400:
        try:
            reason = r.json().get('reason')
        except Exception:
            reason = r.text[:200]
        raise ValueError(f'Open-Meteo {r.status_code}: {reason}')
    return r.json()


def fetch_open_meteo(lat: float, lon: float, start: date, end: date, timeout: float = 12.0) -> Weather:
    today = today_ist()
    point = {'latitude': round(lat, 3), 'longitude': round(lon, 3), 'timezone': 'auto', 'hourly': HOURLY}

    if end > today + timedelta(days=FORECAST_AHEAD_DAYS):
        # No forecast this far ahead: average the same window over the last few complete years.
        temps, hums, rains, years = [], [], [], []
        for back in range(1, CLIMATE_YEARS + 1):
            try:
                s, e = _shift_years(start, -back), _shift_years(end, -back)
            except ValueError:
                continue
            if e >= today - timedelta(days=5):   # archive lags a few days; skip a year not yet complete
                continue
            h = _get(ARCHIVE_URL, {**point, 'start_date': s.isoformat(), 'end_date': e.isoformat()}, timeout)['hourly']
            t, hu, r = _summarise(h)
            temps.append(t)
            hums.append(hu)
            rains.append(r)
            years.append(s.year)
        if not years:
            raise ValueError('No archive years available for this window')
        return Weather(round(sum(temps) / len(temps), 1), round(sum(hums) / len(hums), 1),
                       round(sum(rains) / len(rains), 1), DAYS, 'open-meteo-climate',
                       start.isoformat(), end.isoformat(), 0, years)

    if start >= today - timedelta(days=FORECAST_PAST_DAYS):
        params = {**point, 'start_date': start.isoformat(), 'end_date': end.isoformat()}
        includes_today = start <= today <= end
        if includes_today:
            params['current'] = 'temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m'
        data = _get(FORECAST_URL, params, timeout)
        t, hu, r = _summarise(data['hourly'])
        now = None
        if includes_today and data.get('current'):
            c = data['current']
            now = {'time': c.get('time'), 'temperature': c.get('temperature_2m'),
                   'humidity': c.get('relative_humidity_2m'), 'precipitation': c.get('precipitation'),
                   'weather_code': c.get('weather_code'), 'wind_speed': c.get('wind_speed_10m')}
        ahead = max(0, (end - today).days)
        return Weather(round(t, 1), round(hu, 1), round(r, 1), DAYS, 'open-meteo',
                       start.isoformat(), end.isoformat(), ahead, None, now)

    h = _get(ARCHIVE_URL, {**point, 'start_date': start.isoformat(), 'end_date': end.isoformat()}, timeout)['hourly']
    t, hu, r = _summarise(h)
    return Weather(round(t, 1), round(hu, 1), round(r, 1), DAYS, 'open-meteo-archive',
                   start.isoformat(), end.isoformat())


def _shift_years(d: date, years: int) -> date:
    try:
        return d.replace(year=d.year + years)
    except ValueError:   # 29 February
        return d.replace(year=d.year + years, day=28)


def recent_weather(lat: float, lon: float, fetcher: Optional[Fetcher] = None,
                   day: Optional[date] = None) -> Weather:
    """Weather for the 30 days ending on `day` (default: today in India)."""
    start, end = window_for(day or today_ist())
    key = (round(lat, 1), round(lon, 1), start.isoformat(), end.isoformat())
    hit = _cache.get(key)
    # Windows reaching today or later change as new hours are measured: keep them for 1 hour only.
    ttl = 3600 if end >= today_ist() - timedelta(days=1) else 7 * 86400
    if hit and time.time() - hit[0] < ttl:
        return hit[1]
    try:
        w = (fetcher or fetch_open_meteo)(lat, lon, start, end)
    except Exception:
        return Weather(FALLBACK['temperature'], FALLBACK['humidity'], FALLBACK['rainfall'], DAYS, 'fallback',
                       start.isoformat(), end.isoformat())
    _cache[key] = (time.time(), w)
    return w
