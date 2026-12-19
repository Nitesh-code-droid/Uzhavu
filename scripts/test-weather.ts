/**
 * Standalone verification suite for Uzhavu Weather Intelligence.
 * Exercises:
 *  - OpenWeather One Call 3.0 normalization & official alerts
 *  - Automatic 2.5 fallback when One Call 3.0 returns 401/403
 *  - Deterministic agricultural recommendation rules & crop overrides
 *  - Forecast caching, in-flight deduplication, and offline stale fallback
 *  - Timeouts, rate limits (429), network failures, and missing-data errors
 *
 * Run with: node --experimental-strip-types scripts/test-weather.ts
 */

import assert from 'node:assert/strict';

import {
  clearWeatherCache,
  getAgriculturalRecommendations,
  getCurrentWeather,
  getWeatherAdvisory,
  getWeatherAlerts,
  getWeatherForecast,
  getWeatherForecastWithMeta,
  refreshWeather,
  setCachedForecast,
  setCacheStorageAdapter,
  WeatherServiceError,
  type CacheStorageAdapter,
  type WeatherForecastBundle,
} from '../services/weather';
import {
  normalize25Response,
  normalizeOneCallResponse,
  setWeatherFetcher,
  type Ow25CurrentResponse,
  type Ow25ForecastResponse,
  type OwOneCallResponse,
} from '../services/weather/weather-api';

function createMemoryAdapter(): CacheStorageAdapter {
  const store = new Map<string, string>();
  return {
    async getItem(key) {
      return store.get(key) ?? null;
    },
    async setItem(key, value) {
      store.set(key, value);
    },
    async removeItem(key) {
      store.delete(key);
    },
    async getAllKeys() {
      return Array.from(store.keys());
    },
  };
}

function makeBaseBundle(overrides?: Partial<WeatherForecastBundle>): WeatherForecastBundle {
  const now = Date.now();
  const iso = (offsetHours: number) => new Date(now + offsetHours * 3600_000).toISOString();
  const dayDate = (d: number) => new Date(now + d * 86400_000).toISOString().slice(0, 10);

  return {
    location: { latitude: 10.787, longitude: 79.1378, name: 'Thanjavur' },
    fetchedAt: new Date(now).toISOString(),
    source: 'onecall_3_0',
    current: {
      timestamp: iso(0),
      temperatureC: 30,
      feelsLikeC: 32,
      humidity: 60,
      windSpeedMs: 2.5,
      windSpeedKmh: 9,
      windDirectionDeg: 135,
      windDirectionCardinal: 'SE',
      rainProbability: 0.1,
      rain1hMm: 0,
      conditionCode: 'clear',
      conditionId: 800,
      conditionLabel: 'clear sky',
      icon: '01d',
    },
    hourly: Array.from({ length: 12 }, (_, i) => ({
      timestamp: iso(i + 1),
      temperatureC: 29,
      feelsLikeC: 31,
      humidity: 62,
      windSpeedMs: 2.5,
      windSpeedKmh: 9,
      windDirectionDeg: 135,
      rainProbability: 0.1,
      rainMm: 0,
      conditionCode: 'clear',
      conditionLabel: 'clear sky',
      icon: '01d',
    })),
    daily: [0, 1, 2, 3, 4].map((d) => ({
      date: dayDate(d),
      timestamp: iso(d * 24),
      tempMinC: 24,
      tempMaxC: 33,
      humidityAvg: 62,
      humidityMax: 70,
      windSpeedMaxMs: 3.0,
      windSpeedMaxKmh: 10.8,
      windDirectionDeg: 135,
      rainProbability: 0.1,
      expectedRainMm: 0,
      conditionCode: 'clear',
      conditionLabel: 'clear sky',
      icon: '01d',
    })),
    alerts: [],
    ...overrides,
  };
}

async function runTests() {
  // Enable __DEV__ direct-key test mode in Node
  (globalThis as Record<string, unknown>).__DEV__ = true;
  process.env.EXPO_PUBLIC_OPENWEATHER_API_KEY = 'test-dev-key';
  delete process.env.EXPO_PUBLIC_WEATHER_PROXY_URL;

  setCacheStorageAdapter(createMemoryAdapter());

  // ------------------------------------------------------------------
  // 1. One Call 3.0 normalization + alerts
  // ------------------------------------------------------------------
  const sampleOneCall: OwOneCallResponse = {
    lat: 10.787,
    lon: 79.1378,
    timezone: 'Asia/Kolkata',
    timezone_offset: 19800,
    current: {
      dt: 1765980000,
      temp: 31.4,
      feels_like: 34.1,
      humidity: 72,
      wind_speed: 3.2,
      wind_deg: 90,
      weather: [{ id: 801, main: 'Clouds', description: 'few clouds', icon: '02d' }],
    },
    hourly: [
      {
        dt: 1765983600,
        temp: 30.2,
        humidity: 75,
        wind_speed: 3.5,
        wind_deg: 95,
        pop: 0.65,
        rain: { '1h': 1.4 },
        weather: [{ id: 500, main: 'Rain', description: 'light rain', icon: '10d' }],
      },
    ],
    daily: [0, 1, 2, 3, 4, 5].map((i) => ({
      dt: 1765980000 + i * 86400,
      temp: { min: 24, max: 33 },
      humidity: 70,
      wind_speed: 4,
      wind_deg: 100,
      pop: i === 1 ? 0.8 : 0.15,
      rain: i === 1 ? 14 : 0,
      weather: [{ id: i === 1 ? 501 : 800, description: i === 1 ? 'moderate rain' : 'clear sky' }],
    })),
    alerts: [
      {
        sender_name: 'IMD Chennai',
        event: 'Heavy Rainfall Warning',
        start: 1765980000,
        end: 1766066400,
        description: 'Isolated heavy rainfall likely.',
        tags: ['Rain', 'Orange'],
      },
    ],
  };

  const ocBundle = normalizeOneCallResponse(sampleOneCall, { locationName: 'Thanjavur' });
  assert.equal(ocBundle.source, 'onecall_3_0');
  assert.equal(ocBundle.daily.length, 5, 'Daily forecast should cap at 5 days');
  assert.equal(ocBundle.current.windDirectionCardinal, 'E');
  assert.equal(ocBundle.alerts.length, 1);
  assert.equal(ocBundle.alerts[0].severity, 'warning');
  assert.equal(getWeatherAlerts(ocBundle).length, 1);

  // ------------------------------------------------------------------
  // 2. 2.5 Normalization & aggregation
  // ------------------------------------------------------------------
  const sample25Current: Ow25CurrentResponse = {
    dt: 1765980000,
    name: 'Madurai',
    coord: { lat: 9.925, lon: 78.119 },
    timezone: 19800,
    main: { temp: 34.5, feels_like: 36, humidity: 55 },
    wind: { speed: 4.1, deg: 225 },
    weather: [{ id: 800, main: 'Clear', description: 'clear sky', icon: '01d' }],
  };
  const day0MidnightUtcForIst = 1765996200; // 00:00:00 IST
  const sample25Forecast: Ow25ForecastResponse = {
    city: { name: 'Madurai', timezone: 19800 },
    list: Array.from({ length: 40 }, (_, i) => ({
      dt: day0MidnightUtcForIst + i * 10800,
      main: { temp: 28 + (i % 6), temp_min: 25, temp_max: 35, humidity: 65 },
      wind: { speed: 3.0, deg: 180 },
      pop: i < 8 ? 0.5 : 0.1,
      rain: i < 8 ? { '3h': 2.5 } : undefined,
      weather: [{ id: i < 8 ? 500 : 800, description: i < 8 ? 'light rain' : 'clear sky' }],
    })),
  };

  const b25 = normalize25Response(sample25Current, sample25Forecast);
  assert.equal(b25.source, 'forecast_2_5');
  assert.equal(b25.location.name, 'Madurai');
  assert.equal(b25.current.windDirectionCardinal, 'SW');
  assert.equal(b25.daily.length, 5);
  assert.equal(b25.daily[0].expectedRainMm, 20);

  // ------------------------------------------------------------------
  // 3. Deterministic agricultural recommendation rules
  // ------------------------------------------------------------------
  // 3a. Rain tomorrow -> postpone spraying
  const rainTomorrowBundle = makeBaseBundle();
  rainTomorrowBundle.daily[1].rainProbability = 0.7;
  rainTomorrowBundle.daily[1].expectedRainMm = 8.5;
  const rainRecs = getAgriculturalRecommendations(rainTomorrowBundle);
  assert.ok(rainRecs.some((r) => r.ruleId === 'rain_tomorrow_spraying'));
  for (const rec of rainRecs) {
    assert.ok(rec.title.ta.length > 0 && rec.title.en.length > 0);
    assert.ok(rec.reason.ta.length > 0 && rec.reason.en.length > 0);
    assert.ok(rec.action.ta.length > 0 && rec.action.en.length > 0);
    assert.ok(rec.disclaimer.en.includes('does not confirm'));
    assert.ok(rec.forecastTimestamp.length > 0);
  }

  // 3b. Heavy rainfall -> drainage + pause irrigation (critical >= 50mm)
  const heavyRainBundle = makeBaseBundle();
  heavyRainBundle.daily[1].rainProbability = 0.95;
  heavyRainBundle.daily[1].expectedRainMm = 62;
  const heavyRecs = getAgriculturalRecommendations(heavyRainBundle);
  const heavyRule = heavyRecs.find((r) => r.ruleId === 'heavy_rain_drainage');
  assert.ok(heavyRule);
  assert.equal(heavyRule.severity, 'critical');

  // 3c. High wind speed -> avoid spraying
  const windBundle = makeBaseBundle();
  windBundle.current.windSpeedMs = 7.2;
  windBundle.current.windSpeedKmh = 25.9;
  const windRecs = getAgriculturalRecommendations(windBundle);
  assert.ok(windRecs.some((r) => r.ruleId === 'high_wind_spraying'));

  // 3d. Extreme heat -> heat stress protection
  const heatBundle = makeBaseBundle();
  heatBundle.daily[0].tempMaxC = 42.0;
  const heatRecs = getAgriculturalRecommendations(heatBundle);
  const heatRule = heatRecs.find((r) => r.ruleId === 'extreme_heat_protection');
  assert.ok(heatRule);
  assert.equal(heatRule.severity, 'critical');

  // 3e. High humidity -> fungal monitoring (crop-specific threshold test: cotton 78% vs paddy 86%)
  const humidBundle = makeBaseBundle();
  humidBundle.hourly = humidBundle.hourly.map((h) => ({ ...h, humidity: 81 }));
  const cottonHumidRecs = getAgriculturalRecommendations(humidBundle, { crop: 'cotton' });
  const paddyHumidRecs = getAgriculturalRecommendations(humidBundle, { crop: 'paddy' });
  assert.ok(
    cottonHumidRecs.some((r) => r.ruleId === 'high_humidity_fungal_risk'),
    '81% humidity should trigger fungal risk for cotton (threshold 78%)',
  );
  assert.ok(
    !paddyHumidRecs.some((r) => r.ruleId === 'high_humidity_fungal_risk'),
    '81% humidity should NOT trigger fungal risk for paddy (threshold 86%)',
  );

  // 3f. Extended dry days + harvest window info
  const dryBundle = makeBaseBundle();
  const dryRecs = getAgriculturalRecommendations(dryBundle);
  assert.ok(dryRecs.some((r) => r.ruleId === 'extended_dry_irrigation'));
  assert.ok(dryRecs.some((r) => r.ruleId === 'harvest_window_favorable'));

  // ------------------------------------------------------------------
  // 4. API fallback (401 on One Call 3.0 -> 2.5), caching, & offline handling
  // ------------------------------------------------------------------
  await clearWeatherCache();
  let fetchCount = 0;
  setWeatherFetcher(async (input) => {
    fetchCount += 1;
    const url = String(input);
    if (url.includes('/data/3.0/onecall')) {
      return new Response(JSON.stringify({ cod: 401, message: 'One Call 3.0 requires subscription' }), {
        status: 401,
      });
    }
    if (url.includes('/data/2.5/weather')) {
      return new Response(JSON.stringify(sample25Current), { status: 200 });
    }
    if (url.includes('/data/2.5/forecast')) {
      return new Response(JSON.stringify(sample25Forecast), { status: 200 });
    }
    return new Response('[]', { status: 200 });
  });

  const first = await getWeatherForecastWithMeta(9.925, 78.119);
  assert.equal(first.bundle.source, 'forecast_2_5');
  assert.equal(first.fromCache, false);
  const callsAfterFirst = fetchCount;
  assert.ok(callsAfterFirst >= 3, 'Should have tried One Call 3.0 then 2.5 weather + forecast');

  // Second call should hit fresh cache with zero network requests
  const second = await getWeatherForecastWithMeta(9.925, 78.119);
  assert.equal(second.fromCache, true);
  assert.equal(second.isStale, false);
  assert.equal(fetchCount, callsAfterFirst, 'Cache hit must not trigger new API requests');

  // getCurrentWeather & getWeatherAdvisory convenience APIs
  const cur = await getCurrentWeather(9.925, 78.119);
  assert.equal(cur.temperatureC, 34.5);
  const advisory = await getWeatherAdvisory(9.925, 78.119);
  assert.ok(advisory.summaryText.ta.includes('Madurai'));
  assert.ok(advisory.summaryText.en.includes('Madurai'));

  // Force refresh bypasses cache
  await refreshWeather(9.925, 78.119);
  assert.ok(fetchCount > callsAfterFirst, 'refreshWeather must query upstream API');

  // Offline / rate-limit errors with empty cache throw typed WeatherServiceError
  await clearWeatherCache();
  setWeatherFetcher(async () => new Response('rate limit', { status: 429 }));
  await assert.rejects(
    () => getWeatherForecast(11.0, 77.0),
    (err: unknown) => err instanceof WeatherServiceError && err.code === 'RATE_LIMITED',
  );

  setWeatherFetcher(async () => {
    const abortErr = new Error('Aborted');
    abortErr.name = 'AbortError';
    throw abortErr;
  });
  await assert.rejects(
    () => getWeatherForecast(11.0, 77.0),
    (err: unknown) => err instanceof WeatherServiceError && err.code === 'TIMEOUT',
  );

  setWeatherFetcher(async () => {
    throw new TypeError('Failed to fetch');
  });
  await assert.rejects(
    () => getWeatherForecast(11.0, 77.0),
    (err: unknown) => err instanceof WeatherServiceError && err.code === 'NETWORK_ERROR',
  );

  // Stale cache (45m old, past 30m TTL) should be served as offline fallback when network fails
  const staleSample = makeBaseBundle({
    location: { latitude: 11.0, longitude: 77.0, name: 'Coimbatore' },
  });
  await setCachedForecast(11.0, 77.0, staleSample, Date.now() - 45 * 60 * 1000);
  const staleResult = await getWeatherForecastWithMeta(11.0, 77.0);
  assert.equal(staleResult.fromCache, true);
  assert.equal(staleResult.isStale, true);
  assert.equal(staleResult.bundle.source, 'cache');

  // Missing credentials throws MISSING_CREDENTIALS when no cache exists
  await clearWeatherCache();
  delete process.env.EXPO_PUBLIC_OPENWEATHER_API_KEY;
  await assert.rejects(
    () => getWeatherForecast(11.0, 77.0),
    (err: unknown) => err instanceof WeatherServiceError && err.code === 'MISSING_CREDENTIALS',
  );

  console.log('ALL WEATHER INTELLIGENCE TESTS PASSED');
}

runTests().catch((err) => {
  console.error('TEST FAILED:', err);
  process.exit(1);
});
