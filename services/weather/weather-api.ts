/**
 * OpenWeather API client and response normalizer.
 *
 * Security model:
 * - In production, routes all requests through EXPO_PUBLIC_WEATHER_PROXY_URL so
 *   OPENWEATHER_API_KEY is never bundled into client code.
 * - In __DEV__ only, if no proxy URL is set and EXPO_PUBLIC_OPENWEATHER_API_KEY
 *   is provided, queries OpenWeather directly (One Call 3.0 first, falling back
 *   to 2.5 current + 5-day/3-hour forecast if One Call 3.0 is unavailable).
 */

import { WEATHER_API_CONFIG, getWeatherEndpointConfig } from './weather-config';
import {
  WeatherServiceError,
  type CurrentWeather,
  type DailyForecastPoint,
  type GeocodedLocation,
  type HourlyForecastPoint,
  type RecommendationSeverity,
  type WeatherAlert,
  type WeatherConditionCode,
  type WeatherForecastBundle,
} from './weather-types';

type FetchLike = typeof fetch;

let customFetcher: FetchLike | null = null;

/** Override fetch implementation (for unit tests). */
export function setWeatherFetcher(fetcher: FetchLike | null): void {
  customFetcher = fetcher;
}

function getFetcher(): FetchLike {
  return customFetcher ?? fetch;
}

/* ------------------------------------------------------------------ */
/* OpenWeather raw shapes (minimal strict typing)                      */
/* ------------------------------------------------------------------ */

interface OwWeatherMeta {
  id?: number;
  main?: string;
  description?: string;
  icon?: string;
}

interface OwOneCallCurrent {
  dt: number;
  sunrise?: number;
  sunset?: number;
  temp: number;
  feels_like?: number;
  pressure?: number;
  humidity: number;
  visibility?: number;
  uvi?: number;
  clouds?: number;
  wind_speed: number;
  wind_deg?: number;
  wind_gust?: number;
  rain?: { '1h'?: number };
  weather?: OwWeatherMeta[];
}

interface OwOneCallHourly {
  dt: number;
  temp: number;
  feels_like?: number;
  humidity: number;
  wind_speed: number;
  wind_deg?: number;
  pop?: number;
  rain?: { '1h'?: number };
  weather?: OwWeatherMeta[];
}

interface OwOneCallDaily {
  dt: number;
  summary?: string;
  temp: { min: number; max: number };
  humidity: number;
  wind_speed: number;
  wind_deg?: number;
  pop?: number;
  rain?: number;
  weather?: OwWeatherMeta[];
}

interface OwOneCallAlert {
  sender_name?: string;
  event?: string;
  start?: number;
  end?: number;
  description?: string;
  tags?: string[];
}

export interface OwOneCallResponse {
  lat: number;
  lon: number;
  timezone?: string;
  timezone_offset?: number;
  current?: OwOneCallCurrent;
  hourly?: OwOneCallHourly[];
  daily?: OwOneCallDaily[];
  alerts?: OwOneCallAlert[];
}

export interface Ow25CurrentResponse {
  dt: number;
  name?: string;
  coord?: { lat: number; lon: number };
  timezone?: number;
  sys?: { sunrise?: number; sunset?: number };
  main?: {
    temp?: number;
    feels_like?: number;
    humidity?: number;
    pressure?: number;
  };
  wind?: { speed?: number; deg?: number; gust?: number };
  visibility?: number;
  clouds?: { all?: number };
  rain?: { '1h'?: number; '3h'?: number };
  weather?: OwWeatherMeta[];
}

export interface Ow25ForecastItem {
  dt: number;
  main?: {
    temp?: number;
    temp_min?: number;
    temp_max?: number;
    feels_like?: number;
    humidity?: number;
  };
  wind?: { speed?: number; deg?: number };
  pop?: number;
  rain?: { '3h'?: number };
  weather?: OwWeatherMeta[];
}

export interface Ow25ForecastResponse {
  city?: { name?: string; timezone?: number; sunrise?: number; sunset?: number };
  list?: Ow25ForecastItem[];
}

interface ProxyWeatherPayload {
  mode: 'onecall_3_0' | 'forecast_2_5';
  data?: OwOneCallResponse;
  current?: Ow25CurrentResponse;
  forecast?: Ow25ForecastResponse;
}

interface OwGeocodeEntry {
  name?: string;
  state?: string;
  country?: string;
  lat?: number;
  lon?: number;
}

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const CARDINALS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'] as const;

export function degreesToCardinal(deg: number | undefined): string {
  if (typeof deg !== 'number' || !Number.isFinite(deg)) return 'N';
  const normalized = ((deg % 360) + 360) % 360;
  return CARDINALS[Math.round(normalized / 45) % 8];
}

export function msToKmh(ms: number): number {
  return Math.round(ms * 3.6 * 10) / 10;
}

export function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

export function mapConditionCode(id?: number): WeatherConditionCode {
  if (typeof id !== 'number') return 'unknown';
  if (id >= 200 && id < 300) return 'thunderstorm';
  if (id >= 300 && id < 400) return 'drizzle';
  if (id >= 500 && id < 600) return 'rain';
  if (id === 701) return 'mist';
  if (id === 721) return 'haze';
  if (id === 741) return 'fog';
  if (id === 731 || id === 751 || id === 761) return 'dust';
  if (id === 800) return 'clear';
  if (id > 800 && id < 900) return 'clouds';
  return 'unknown';
}

function toIso(epochSec: number | undefined): string {
  if (typeof epochSec !== 'number' || !Number.isFinite(epochSec)) {
    return new Date().toISOString();
  }
  return new Date(epochSec * 1000).toISOString();
}

function toLocalDateKey(epochSec: number, timezoneOffsetSec = 0): string {
  const d = new Date((epochSec + timezoneOffsetSec) * 1000);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function inferAlertSeverity(event: string, tags: string[]): RecommendationSeverity {
  const text = `${event} ${tags.join(' ')}`.toLowerCase();
  if (
    text.includes('red') ||
    text.includes('extreme') ||
    text.includes('severe') ||
    text.includes('cyclone') ||
    text.includes('hurricane') ||
    text.includes('flood') ||
    text.includes('tornado')
  ) {
    return 'critical';
  }
  if (
    text.includes('orange') ||
    text.includes('yellow') ||
    text.includes('warning') ||
    text.includes('watch') ||
    text.includes('thunderstorm') ||
    text.includes('heat') ||
    text.includes('rain') ||
    text.includes('wind')
  ) {
    return 'warning';
  }
  return 'info';
}

/* ------------------------------------------------------------------ */
/* Normalizers                                                         */
/* ------------------------------------------------------------------ */

export function normalizeOneCallResponse(
  raw: OwOneCallResponse,
  meta?: { latitude?: number; longitude?: number; locationName?: string },
): WeatherForecastBundle {
  if (!raw || !raw.current || typeof raw.current.temp !== 'number') {
    throw new WeatherServiceError('INVALID_DATA', 'OpenWeather One Call response is missing current weather.');
  }
  if (!Array.isArray(raw.daily) || raw.daily.length === 0) {
    throw new WeatherServiceError('INVALID_DATA', 'OpenWeather One Call response is missing daily forecast.');
  }

  const tzOffset = raw.timezone_offset ?? 0;
  const hourlyRaw = Array.isArray(raw.hourly) ? raw.hourly : [];
  const hourly: HourlyForecastPoint[] = hourlyRaw
    .slice(0, WEATHER_API_CONFIG.maxHourlyForecastPoints)
    .map((h) => {
      const w = h.weather?.[0];
      const windMs = h.wind_speed ?? 0;
      return {
        timestamp: toIso(h.dt),
        temperatureC: round1(h.temp),
        feelsLikeC: round1(h.feels_like ?? h.temp),
        humidity: Math.round(h.humidity ?? 0),
        windSpeedMs: round1(windMs),
        windSpeedKmh: msToKmh(windMs),
        windDirectionDeg: Math.round(h.wind_deg ?? 0),
        rainProbability: Math.min(1, Math.max(0, h.pop ?? 0)),
        rainMm: round1(h.rain?.['1h'] ?? 0),
        conditionCode: mapConditionCode(w?.id),
        conditionLabel: w?.description ?? w?.main ?? 'clear',
        icon: w?.icon ?? '01d',
      };
    });

  const daily: DailyForecastPoint[] = raw.daily
    .slice(0, WEATHER_API_CONFIG.maxDailyForecastDays)
    .map((d) => {
      const w = d.weather?.[0];
      const windMs = d.wind_speed ?? 0;
      return {
        date: toLocalDateKey(d.dt, tzOffset),
        timestamp: toIso(d.dt),
        tempMinC: round1(d.temp.min),
        tempMaxC: round1(d.temp.max),
        humidityAvg: Math.round(d.humidity ?? 0),
        humidityMax: Math.round(d.humidity ?? 0),
        windSpeedMaxMs: round1(windMs),
        windSpeedMaxKmh: msToKmh(windMs),
        windDirectionDeg: Math.round(d.wind_deg ?? 0),
        rainProbability: Math.min(1, Math.max(0, d.pop ?? 0)),
        expectedRainMm: round1(d.rain ?? 0),
        conditionCode: mapConditionCode(w?.id),
        conditionLabel: w?.description ?? w?.main ?? 'clear',
        icon: w?.icon ?? '01d',
        summary: d.summary,
      };
    });

  const curW = raw.current.weather?.[0];
  const curWindMs = raw.current.wind_speed ?? 0;
  const nextHourPop = hourly[0]?.rainProbability ?? daily[0]?.rainProbability ?? 0;
  const current: CurrentWeather = {
    timestamp: toIso(raw.current.dt),
    temperatureC: round1(raw.current.temp),
    feelsLikeC: round1(raw.current.feels_like ?? raw.current.temp),
    humidity: Math.round(raw.current.humidity ?? 0),
    windSpeedMs: round1(curWindMs),
    windSpeedKmh: msToKmh(curWindMs),
    windDirectionDeg: Math.round(raw.current.wind_deg ?? 0),
    windDirectionCardinal: degreesToCardinal(raw.current.wind_deg),
    windGustMs: typeof raw.current.wind_gust === 'number' ? round1(raw.current.wind_gust) : undefined,
    rainProbability: nextHourPop,
    rain1hMm: round1(raw.current.rain?.['1h'] ?? hourly[0]?.rainMm ?? 0),
    conditionCode: mapConditionCode(curW?.id),
    conditionId: curW?.id ?? 800,
    conditionLabel: curW?.description ?? curW?.main ?? 'clear',
    icon: curW?.icon ?? '01d',
    pressureHpa: raw.current.pressure,
    visibilityM: typeof raw.current.visibility === 'number' ? raw.current.visibility : undefined,
    uvi: raw.current.uvi,
    cloudsPct: raw.current.clouds,
    sunrise: raw.current.sunrise ? toIso(raw.current.sunrise) : undefined,
    sunset: raw.current.sunset ? toIso(raw.current.sunset) : undefined,
  };

  const alerts: WeatherAlert[] = (raw.alerts ?? []).map((a, idx) => {
    const event = a.event?.trim() || 'Weather Warning';
    const tags = Array.isArray(a.tags) ? a.tags : [];
    return {
      id: `ow-alert-${a.start ?? idx}-${idx}`,
      senderName: a.sender_name?.trim() || 'Meteorological Authority',
      event,
      start: toIso(a.start),
      end: toIso(a.end),
      description: a.description?.trim() || event,
      tags,
      severity: inferAlertSeverity(event, tags),
    };
  });

  return {
    location: {
      latitude: meta?.latitude ?? raw.lat,
      longitude: meta?.longitude ?? raw.lon,
      name: meta?.locationName,
      timezone: raw.timezone,
      timezoneOffsetSec: tzOffset,
    },
    fetchedAt: new Date().toISOString(),
    source: 'onecall_3_0',
    current,
    hourly,
    daily,
    alerts,
  };
}

export function normalize25Response(
  rawCurrent: Ow25CurrentResponse,
  rawForecast: Ow25ForecastResponse,
  meta?: { latitude?: number; longitude?: number; locationName?: string },
): WeatherForecastBundle {
  if (!rawCurrent?.main || typeof rawCurrent.main.temp !== 'number') {
    throw new WeatherServiceError('INVALID_DATA', 'OpenWeather 2.5 response is missing current temperature.');
  }
  if (!rawForecast || !Array.isArray(rawForecast.list) || rawForecast.list.length === 0) {
    throw new WeatherServiceError('INVALID_DATA', 'OpenWeather 2.5 forecast list is empty.');
  }

  const tzOffset = rawCurrent.timezone ?? rawForecast.city?.timezone ?? 0;

  // Map 3-hour blocks to HourlyForecastPoint slots (up to 48 hours / 16 slots)
  const hourly: HourlyForecastPoint[] = rawForecast.list
    .slice(0, 16)
    .map((item) => {
      const w = item.weather?.[0];
      const temp = item.main?.temp ?? rawCurrent.main?.temp ?? 0;
      const windMs = item.wind?.speed ?? 0;
      return {
        timestamp: toIso(item.dt),
        temperatureC: round1(temp),
        feelsLikeC: round1(item.main?.feels_like ?? temp),
        humidity: Math.round(item.main?.humidity ?? 0),
        windSpeedMs: round1(windMs),
        windSpeedKmh: msToKmh(windMs),
        windDirectionDeg: Math.round(item.wind?.deg ?? 0),
        rainProbability: Math.min(1, Math.max(0, item.pop ?? 0)),
        rainMm: round1(item.rain?.['3h'] ?? 0),
        conditionCode: mapConditionCode(w?.id),
        conditionLabel: w?.description ?? w?.main ?? 'clear',
        icon: w?.icon ?? '01d',
      };
    });

  // Aggregate 3-hour slots into up to 5 calendar days
  const grouped = new Map<string, Ow25ForecastItem[]>();
  for (const item of rawForecast.list) {
    const key = toLocalDateKey(item.dt, tzOffset);
    const arr = grouped.get(key);
    if (arr) arr.push(item);
    else grouped.set(key, [item]);
  }

  const daily: DailyForecastPoint[] = Array.from(grouped.entries())
    .slice(0, WEATHER_API_CONFIG.maxDailyForecastDays)
    .map(([date, items]) => {
      const temps = items.map((i) => i.main?.temp ?? 0);
      const mins = items.map((i) => i.main?.temp_min ?? i.main?.temp ?? 0);
      const maxs = items.map((i) => i.main?.temp_max ?? i.main?.temp ?? 0);
      const humidities = items.map((i) => i.main?.humidity ?? 0);
      const winds = items.map((i) => i.wind?.speed ?? 0);
      const pops = items.map((i) => i.pop ?? 0);
      const rainTotal = items.reduce((sum, i) => sum + (i.rain?.['3h'] ?? 0), 0);

      // Pick representative midday slot (or middle slot)
      const rep = items[Math.floor(items.length / 2)] ?? items[0];
      const repW = rep.weather?.[0];
      const maxWindMs = Math.max(...winds, 0);

      return {
        date,
        timestamp: toIso(rep.dt),
        tempMinC: round1(Math.min(...mins, ...temps)),
        tempMaxC: round1(Math.max(...maxs, ...temps)),
        humidityAvg: Math.round(humidities.reduce((a, b) => a + b, 0) / Math.max(1, humidities.length)),
        humidityMax: Math.round(Math.max(...humidities, 0)),
        windSpeedMaxMs: round1(maxWindMs),
        windSpeedMaxKmh: msToKmh(maxWindMs),
        windDirectionDeg: Math.round(rep.wind?.deg ?? 0),
        rainProbability: Math.min(1, Math.max(...pops, 0)),
        expectedRainMm: round1(rainTotal),
        conditionCode: mapConditionCode(repW?.id),
        conditionLabel: repW?.description ?? repW?.main ?? 'clear',
        icon: repW?.icon ?? '01d',
      };
    });

  const curW = rawCurrent.weather?.[0];
  const curWindMs = rawCurrent.wind?.speed ?? 0;
  const current: CurrentWeather = {
    timestamp: toIso(rawCurrent.dt),
    temperatureC: round1(rawCurrent.main.temp),
    feelsLikeC: round1(rawCurrent.main.feels_like ?? rawCurrent.main.temp),
    humidity: Math.round(rawCurrent.main.humidity ?? 0),
    windSpeedMs: round1(curWindMs),
    windSpeedKmh: msToKmh(curWindMs),
    windDirectionDeg: Math.round(rawCurrent.wind?.deg ?? 0),
    windDirectionCardinal: degreesToCardinal(rawCurrent.wind?.deg),
    windGustMs: typeof rawCurrent.wind?.gust === 'number' ? round1(rawCurrent.wind.gust) : undefined,
    rainProbability: hourly[0]?.rainProbability ?? daily[0]?.rainProbability ?? 0,
    rain1hMm: round1(rawCurrent.rain?.['1h'] ?? (rawCurrent.rain?.['3h'] ? rawCurrent.rain['3h'] / 3 : 0)),
    conditionCode: mapConditionCode(curW?.id),
    conditionId: curW?.id ?? 800,
    conditionLabel: curW?.description ?? curW?.main ?? 'clear',
    icon: curW?.icon ?? '01d',
    pressureHpa: rawCurrent.main.pressure,
    visibilityM: typeof rawCurrent.visibility === 'number' ? rawCurrent.visibility : undefined,
    cloudsPct: rawCurrent.clouds?.all,
    sunrise: rawCurrent.sys?.sunrise ? toIso(rawCurrent.sys.sunrise) : undefined,
    sunset: rawCurrent.sys?.sunset ? toIso(rawCurrent.sys.sunset) : undefined,
  };

  return {
    location: {
      latitude: meta?.latitude ?? rawCurrent.coord?.lat ?? 0,
      longitude: meta?.longitude ?? rawCurrent.coord?.lon ?? 0,
      name: meta?.locationName ?? (rawCurrent.name || rawForecast.city?.name || undefined),
      timezoneOffsetSec: tzOffset,
    },
    fetchedAt: new Date().toISOString(),
    source: 'forecast_2_5',
    current,
    hourly,
    daily,
    alerts: [],
  };
}

/* ------------------------------------------------------------------ */
/* HTTP Transport                                                      */
/* ------------------------------------------------------------------ */

async function requestJson<T>(url: string): Promise<{ status: number; ok: boolean; data: T | null }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), WEATHER_API_CONFIG.requestTimeoutMs);
  const fetcher = getFetcher();

  try {
    const res = await fetcher(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });

    const text = await res.text();
    let parsed: T | null = null;
    if (text) {
      try {
        parsed = JSON.parse(text) as T;
      } catch {
        parsed = null;
      }
    }
    return { status: res.status, ok: res.ok, data: parsed };
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new WeatherServiceError('TIMEOUT', 'Weather request timed out.', {
        retryable: true,
        cause: err,
      });
    }
    throw new WeatherServiceError('NETWORK_ERROR', 'Network request to weather service failed.', {
      retryable: true,
      cause: err,
    });
  } finally {
    clearTimeout(timer);
  }
}

function throwForHttpStatus(status: number, context: string): never {
  if (status === 401 || status === 403) {
    throw new WeatherServiceError('UNAUTHORIZED', `${context}: API credentials rejected (${status}).`, {
      statusCode: status,
      retryable: false,
    });
  }
  if (status === 429) {
    throw new WeatherServiceError('RATE_LIMITED', `${context}: OpenWeather rate limit reached (429).`, {
      statusCode: status,
      retryable: true,
    });
  }
  throw new WeatherServiceError('API_ERROR', `${context}: upstream returned HTTP ${status}.`, {
    statusCode: status,
    retryable: status >= 500,
  });
}

/**
 * Fetch and normalize weather forecast for coordinates.
 * Prefers EXPO_PUBLIC_WEATHER_PROXY_URL; allows direct OpenWeather calls only in __DEV__.
 */
export async function fetchWeatherBundle(
  latitude: number,
  longitude: number,
  options?: { locationName?: string },
): Promise<WeatherForecastBundle> {
  const { proxyUrl, devApiKey } = getWeatherEndpointConfig();
  const meta = { latitude, longitude, locationName: options?.locationName };

  // 1. Secure proxy path (recommended in production & dev)
  if (proxyUrl) {
    const url = `${proxyUrl}/api/weather?lat=${encodeURIComponent(latitude)}&lon=${encodeURIComponent(longitude)}`;
    const res = await requestJson<ProxyWeatherPayload>(url);
    if (!res.ok) {
      throwForHttpStatus(res.status, 'Weather proxy');
    }
    if (!res.data) {
      throw new WeatherServiceError('INVALID_DATA', 'Weather proxy returned empty JSON.');
    }
    if (res.data.mode === 'onecall_3_0' && res.data.data) {
      return normalizeOneCallResponse(res.data.data, meta);
    }
    if (res.data.mode === 'forecast_2_5' && res.data.current && res.data.forecast) {
      return normalize25Response(res.data.current, res.data.forecast, meta);
    }
    throw new WeatherServiceError('INVALID_DATA', 'Weather proxy returned unrecognized payload.');
  }

  // 2. __DEV__-only direct OpenWeather path for quick local testing
  if (!devApiKey) {
    throw new WeatherServiceError(
      'MISSING_CREDENTIALS',
      'Missing EXPO_PUBLIC_WEATHER_PROXY_URL (or dev-only EXPO_PUBLIC_OPENWEATHER_API_KEY).',
    );
  }

  const base = WEATHER_API_CONFIG.openWeatherBaseUrl;
  const oneCallUrl =
    `${base}/data/3.0/onecall?lat=${latitude}&lon=${longitude}` +
    `&units=${WEATHER_API_CONFIG.units}&exclude=minutely&appid=${encodeURIComponent(devApiKey)}`;

  const oneCallRes = await requestJson<OwOneCallResponse>(oneCallUrl);
  if (oneCallRes.ok && oneCallRes.data) {
    return normalizeOneCallResponse(oneCallRes.data, meta);
  }

  // Fallback to 2.5 current + 5-day/3-hour forecast if One Call 3.0 isn't enabled on the key
  if (oneCallRes.status === 401 || oneCallRes.status === 403 || oneCallRes.status === 404) {
    const currentUrl =
      `${base}/data/2.5/weather?lat=${latitude}&lon=${longitude}` +
      `&units=${WEATHER_API_CONFIG.units}&appid=${encodeURIComponent(devApiKey)}`;
    const forecastUrl =
      `${base}/data/2.5/forecast?lat=${latitude}&lon=${longitude}` +
      `&units=${WEATHER_API_CONFIG.units}&appid=${encodeURIComponent(devApiKey)}`;

    const [curRes, fcRes] = await Promise.all([
      requestJson<Ow25CurrentResponse>(currentUrl),
      requestJson<Ow25ForecastResponse>(forecastUrl),
    ]);

    if (!curRes.ok) throwForHttpStatus(curRes.status, 'OpenWeather current 2.5');
    if (!fcRes.ok) throwForHttpStatus(fcRes.status, 'OpenWeather forecast 2.5');
    if (!curRes.data || !fcRes.data) {
      throw new WeatherServiceError('INVALID_DATA', 'OpenWeather 2.5 returned empty JSON.');
    }

    return normalize25Response(curRes.data, fcRes.data, meta);
  }

  throwForHttpStatus(oneCallRes.status, 'OpenWeather One Call 3.0');
}

function mapGeocodeEntries(entries: OwGeocodeEntry[] | null | undefined): GeocodedLocation[] {
  if (!Array.isArray(entries)) return [];
  return entries
    .filter(
      (e): e is Required<Pick<OwGeocodeEntry, 'name' | 'lat' | 'lon'>> & OwGeocodeEntry =>
        typeof e.name === 'string' && typeof e.lat === 'number' && typeof e.lon === 'number',
    )
    .map((e) => ({
      name: e.name,
      state: e.state,
      country: e.country ?? '',
      latitude: e.lat,
      longitude: e.lon,
    }));
}

export async function fetchGeocodingDirect(query: string, limit = 5): Promise<GeocodedLocation[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const { proxyUrl, devApiKey } = getWeatherEndpointConfig();
  if (proxyUrl) {
    const url = `${proxyUrl}/api/geocode?q=${encodeURIComponent(trimmed)}&limit=${limit}`;
    const res = await requestJson<{ results?: OwGeocodeEntry[] }>(url);
    if (!res.ok) throwForHttpStatus(res.status, 'Geocode proxy');
    return mapGeocodeEntries(res.data?.results);
  }

  if (!devApiKey) {
    throw new WeatherServiceError(
      'MISSING_CREDENTIALS',
      'Missing EXPO_PUBLIC_WEATHER_PROXY_URL (or dev-only EXPO_PUBLIC_OPENWEATHER_API_KEY).',
    );
  }

  const url =
    `${WEATHER_API_CONFIG.openWeatherBaseUrl}/geo/1.0/direct` +
    `?q=${encodeURIComponent(trimmed)}&limit=${limit}&appid=${encodeURIComponent(devApiKey)}`;
  const res = await requestJson<OwGeocodeEntry[]>(url);
  if (!res.ok) throwForHttpStatus(res.status, 'OpenWeather direct geocoding');
  return mapGeocodeEntries(res.data);
}

export async function fetchGeocodingReverse(
  latitude: number,
  longitude: number,
): Promise<GeocodedLocation | null> {
  const { proxyUrl, devApiKey } = getWeatherEndpointConfig();
  if (proxyUrl) {
    const url = `${proxyUrl}/api/geocode?lat=${encodeURIComponent(latitude)}&lon=${encodeURIComponent(longitude)}`;
    const res = await requestJson<{ results?: OwGeocodeEntry[] }>(url);
    if (!res.ok) return null;
    return mapGeocodeEntries(res.data?.results)[0] ?? null;
  }

  if (!devApiKey) return null;

  const url =
    `${WEATHER_API_CONFIG.openWeatherBaseUrl}/geo/1.0/reverse` +
    `?lat=${latitude}&lon=${longitude}&limit=1&appid=${encodeURIComponent(devApiKey)}`;
  const res = await requestJson<OwGeocodeEntry[]>(url);
  if (!res.ok) return null;
  return mapGeocodeEntries(res.data)[0] ?? null;
}
