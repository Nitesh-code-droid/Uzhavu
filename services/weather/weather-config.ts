/**
 * Configuration, cache TTLs, API timeouts, and agricultural rule thresholds.
 * Thresholds are intentionally centralized and crop-extensible.
 */

import type { CropType, WeatherRuleThresholds } from './weather-types';

export const WEATHER_API_CONFIG = {
  openWeatherBaseUrl: 'https://api.openweathermap.org',
  requestTimeoutMs: 10_000,
  maxDailyForecastDays: 5,
  maxHourlyForecastPoints: 48,
  units: 'metric' as const,
} as const;

export const WEATHER_CACHE_CONFIG = {
  /** Fresh forecast TTL: 30 minutes to avoid excessive OpenWeather calls. */
  forecastTtlMs: 30 * 60 * 1000,
  /** Maximum age for stale offline fallback cache: 24 hours. */
  staleMaxAgeMs: 24 * 60 * 60 * 1000,
  /** GPS location cache TTL: 15 minutes. */
  locationTtlMs: 15 * 60 * 1000,
  /** Coordinate grid precision (~1.1 km) for cache keys. */
  coordPrecision: 2,
  storagePrefix: 'uzhavu:weather:v1:',
  locationStorageKey: 'uzhavu:location:v1',
} as const;

/** Default agricultural advisory thresholds suitable across general crops. */
export const DEFAULT_RULE_THRESHOLDS: WeatherRuleThresholds = {
  rainTomorrowPopMin: 0.45,
  rainTomorrowMmMin: 2.0,
  heavyRainMm24h: 25.0,
  criticalHeavyRainMm24h: 50.0,
  highWindSpeedMs: 5.5, // ~19.8 km/h: pesticide spray drift risk increases above 15-20 km/h
  criticalWindSpeedMs: 9.7, // ~35 km/h: strong wind / crop lodging risk
  extremeHeatC: 37.0,
  criticalHeatC: 41.0,
  lowTempC: 12.0,
  highHumidityPct: 82,
  highHumidityMinHours: 6,
  dryDaysMin: 4,
  dryDayMaxRainMm: 1.0,
  dryDayMaxPop: 0.25,
};

/**
 * Crop-specific threshold overrides.
 * Designed so domain agronomists can tune or add crops without changing rule logic.
 */
export const CROP_THRESHOLD_OVERRIDES: Record<CropType, Partial<WeatherRuleThresholds>> = {
  general: {},
  paddy: {
    // Paddy tolerates higher ambient humidity but is sensitive to bund overflow & spray wash-off
    highHumidityPct: 86,
    heavyRainMm24h: 20.0,
    dryDaysMin: 3,
  },
  banana: {
    // Banana leaves/pseudostems are vulnerable to high winds
    highWindSpeedMs: 5.0,
    criticalWindSpeedMs: 8.3, // ~30 km/h
  },
  cotton: {
    highHumidityPct: 78,
    highWindSpeedMs: 4.5,
    rainTomorrowPopMin: 0.4,
  },
  vegetables: {
    highHumidityPct: 78,
    extremeHeatC: 35.0,
    criticalHeatC: 39.0,
    highWindSpeedMs: 4.5,
    dryDaysMin: 3,
  },
};

export function resolveRuleThresholds(
  crop: CropType = 'general',
  overrides?: Partial<WeatherRuleThresholds>,
): WeatherRuleThresholds {
  return {
    ...DEFAULT_RULE_THRESHOLDS,
    ...CROP_THRESHOLD_OVERRIDES[crop],
    ...overrides,
  };
}

/**
 * Resolve runtime weather endpoint configuration safely.
 * Production builds MUST use EXPO_PUBLIC_WEATHER_PROXY_URL so no API secret is
 * embedded in client bundles. Direct OpenWeather key access is permitted strictly
 * in __DEV__ mode for local testing convenience.
 */
declare const __DEV__: boolean;

export function getWeatherEndpointConfig(): {
  proxyUrl: string | null;
  devApiKey: string | null;
} {
  const rawProxy = process.env.EXPO_PUBLIC_WEATHER_PROXY_URL?.trim();
  const proxyUrl = rawProxy ? rawProxy.replace(/\/+$/, '') : null;

  const isDev = typeof __DEV__ !== 'undefined' && __DEV__;
  const rawDevKey = isDev ? process.env.EXPO_PUBLIC_OPENWEATHER_API_KEY?.trim() : undefined;
  const devApiKey = rawDevKey || null;

  return { proxyUrl, devApiKey };
}
