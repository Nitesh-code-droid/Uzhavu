/**
 * Public Weather Intelligence service layer.
 *
 * Coordinates OpenWeather API calls, caching, in-flight request deduplication,
 * offline stale-cache fallback, and agricultural recommendation generation.
 * Other teams (voice agent, LLM) should import from here or services/weather/index.ts.
 */

import { fetchGeocodingDirect, fetchGeocodingReverse, fetchWeatherBundle } from './weather-api';
import { buildWeatherCacheKey, getCachedForecast, setCachedForecast } from './weather-cache';
import {
  buildWeatherAdvisorySummary,
  generateAgriculturalRecommendations,
  type RecommendationEngineOptions,
} from './weather-recommendations';
import {
  WeatherServiceError,
  type AgriculturalRecommendation,
  type CurrentWeather,
  type GeocodedLocation,
  type WeatherAdvisorySummary,
  type WeatherAlert,
  type WeatherFetchResult,
  type WeatherForecastBundle,
  type WeatherServiceOptions,
} from './weather-types';

const inflightRequests = new Map<string, Promise<WeatherForecastBundle>>();

function validateCoordinates(latitude: number, longitude: number): void {
  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    throw new WeatherServiceError('INVALID_DATA', 'Coordinates must be valid latitude/longitude numbers.');
  }
}

async function fetchWithDeduplication(
  latitude: number,
  longitude: number,
  locationName?: string,
): Promise<WeatherForecastBundle> {
  const key = buildWeatherCacheKey(latitude, longitude);
  const existing = inflightRequests.get(key);
  if (existing) return existing;

  const promise = (async () => {
    let bundle = await fetchWeatherBundle(latitude, longitude, { locationName });
    // If API didn't return a place name (e.g., One Call 3.0), try reverse geocoding silently
    if (!bundle.location.name) {
      const rev = await fetchGeocodingReverse(latitude, longitude).catch(() => null);
      if (rev?.name) {
        bundle = {
          ...bundle,
          location: { ...bundle.location, name: rev.name },
        };
      }
    }
    await setCachedForecast(latitude, longitude, bundle);
    return bundle;
  })().finally(() => {
    inflightRequests.delete(key);
  });

  inflightRequests.set(key, promise);
  return promise;
}

/**
 * Retrieve weather forecast bundle with cache metadata (fresh/stale status).
 * Falls back to stale cached forecast if the network or API is unavailable.
 */
export async function getWeatherForecastWithMeta(
  latitude: number,
  longitude: number,
  options?: WeatherServiceOptions,
): Promise<WeatherFetchResult> {
  validateCoordinates(latitude, longitude);

  if (!options?.forceRefresh) {
    const fresh = await getCachedForecast(latitude, longitude, { allowStale: false });
    if (fresh) {
      const bundle =
        options?.locationName && !fresh.bundle.location.name
          ? { ...fresh.bundle, location: { ...fresh.bundle.location, name: options.locationName } }
          : fresh.bundle;
      return { bundle, fromCache: true, isStale: false };
    }
  }

  try {
    const bundle = await fetchWithDeduplication(latitude, longitude, options?.locationName);
    return { bundle, fromCache: false, isStale: false };
  } catch (err) {
    // Graceful offline / rate-limit fallback using stale cache (up to 24h)
    const stale = await getCachedForecast(latitude, longitude, { allowStale: true });
    if (stale) {
      return { bundle: stale.bundle, fromCache: true, isStale: true };
    }
    throw err;
  }
}

/**
 * Retrieve normalized weather forecast bundle (current, hourly, up to 5 daily, alerts).
 */
export async function getWeatherForecast(
  latitude: number,
  longitude: number,
  options?: WeatherServiceOptions,
): Promise<WeatherForecastBundle> {
  const result = await getWeatherForecastWithMeta(latitude, longitude, options);
  return result.bundle;
}

/**
 * Retrieve current weather conditions for the given coordinates.
 */
export async function getCurrentWeather(
  latitude: number,
  longitude: number,
  options?: WeatherServiceOptions,
): Promise<CurrentWeather> {
  const bundle = await getWeatherForecast(latitude, longitude, options);
  return bundle.current;
}

/**
 * Force-refresh weather forecast from OpenWeather, bypassing fresh cache.
 * Still falls back to stale cache if offline.
 */
export async function refreshWeatherWithMeta(
  latitude: number,
  longitude: number,
  options?: Omit<WeatherServiceOptions, 'forceRefresh'>,
): Promise<WeatherFetchResult> {
  return getWeatherForecastWithMeta(latitude, longitude, { ...options, forceRefresh: true });
}

export async function refreshWeather(
  latitude: number,
  longitude: number,
  options?: Omit<WeatherServiceOptions, 'forceRefresh'>,
): Promise<WeatherForecastBundle> {
  return getWeatherForecast(latitude, longitude, { ...options, forceRefresh: true });
}

/**
 * Generate deterministic, bilingual agricultural recommendations from a forecast bundle.
 */
export function getAgriculturalRecommendations(
  forecast: WeatherForecastBundle,
  options?: RecommendationEngineOptions,
): AgriculturalRecommendation[] {
  return generateAgriculturalRecommendations(forecast, options);
}

/**
 * Extract official severe weather alerts from a forecast bundle.
 */
export function getWeatherAlerts(forecast: WeatherForecastBundle): WeatherAlert[] {
  return forecast.alerts;
}

/**
 * High-level helper returning current weather, alerts, recommendations, and bilingual summary.
 */
export async function getWeatherAdvisory(
  latitude: number,
  longitude: number,
  options?: WeatherServiceOptions,
): Promise<WeatherAdvisorySummary> {
  const bundle = await getWeatherForecast(latitude, longitude, options);
  const recommendations = getAgriculturalRecommendations(bundle, { crop: options?.crop });
  return buildWeatherAdvisorySummary(bundle, recommendations);
}

/** Search places by name (for manual location fallback). */
export async function searchLocations(query: string, limit = 5): Promise<GeocodedLocation[]> {
  return fetchGeocodingDirect(query, limit);
}

/** Reverse-lookup a place name for coordinates. */
export async function reverseLookupLocation(
  latitude: number,
  longitude: number,
): Promise<GeocodedLocation | null> {
  validateCoordinates(latitude, longitude);
  return fetchGeocodingReverse(latitude, longitude);
}
