/**
 * Weather forecast cache with in-memory fast path and AsyncStorage persistence.
 * Supports stale-cache fallback when the device is offline or rate-limited.
 */

import { WEATHER_CACHE_CONFIG } from './weather-config';
import type { WeatherForecastBundle } from './weather-types';

export interface CacheStorageAdapter {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
  getAllKeys?(): Promise<readonly string[]>;
}

interface CacheEnvelope {
  cachedAt: number;
  bundle: WeatherForecastBundle;
}

const memoryCache = new Map<string, CacheEnvelope>();
let customAdapter: CacheStorageAdapter | null = null;
let cachedAsyncStorage: CacheStorageAdapter | null | undefined;

async function getStorage(): Promise<CacheStorageAdapter | null> {
  if (customAdapter) return customAdapter;
  if (cachedAsyncStorage !== undefined) return cachedAsyncStorage;

  try {
    // Dynamic import avoids breaking SSR or Node-based unit test environments.
    const mod = await import('@react-native-async-storage/async-storage');
    const storage = mod.default;
    if (storage && typeof storage.getItem === 'function') {
      cachedAsyncStorage = storage;
      return storage;
    }
  } catch {
    // Fallback cleanly to in-memory cache only.
  }

  cachedAsyncStorage = null;
  return null;
}

/** Override persistence backend (primarily for automated tests). */
export function setCacheStorageAdapter(adapter: CacheStorageAdapter | null): void {
  customAdapter = adapter;
  memoryCache.clear();
}

export function buildWeatherCacheKey(latitude: number, longitude: number): string {
  const p = WEATHER_CACHE_CONFIG.coordPrecision;
  return `${WEATHER_CACHE_CONFIG.storagePrefix}${latitude.toFixed(p)},${longitude.toFixed(p)}`;
}

export async function getCachedForecast(
  latitude: number,
  longitude: number,
  options?: { allowStale?: boolean; nowMs?: number },
): Promise<{ bundle: WeatherForecastBundle; isStale: boolean } | null> {
  const key = buildWeatherCacheKey(latitude, longitude);
  const now = options?.nowMs ?? Date.now();
  const allowStale = options?.allowStale ?? false;

  let envelope = memoryCache.get(key) ?? null;

  if (!envelope) {
    const storage = await getStorage();
    if (storage) {
      try {
        const raw = await storage.getItem(key);
        if (raw) {
          const parsed = JSON.parse(raw) as CacheEnvelope;
          if (parsed && typeof parsed.cachedAt === 'number' && parsed.bundle?.current) {
            envelope = parsed;
            memoryCache.set(key, envelope);
          }
        }
      } catch {
        // Corrupt cache entry is ignored and overwritten on next fetch.
      }
    }
  }

  if (!envelope) return null;

  const ageMs = Math.max(0, now - envelope.cachedAt);
  if (ageMs <= WEATHER_CACHE_CONFIG.forecastTtlMs) {
    return { bundle: envelope.bundle, isStale: false };
  }

  if (allowStale && ageMs <= WEATHER_CACHE_CONFIG.staleMaxAgeMs) {
    return {
      bundle: {
        ...envelope.bundle,
        source: 'cache',
      },
      isStale: true,
    };
  }

  return null;
}

export async function setCachedForecast(
  latitude: number,
  longitude: number,
  bundle: WeatherForecastBundle,
  nowMs = Date.now(),
): Promise<void> {
  const key = buildWeatherCacheKey(latitude, longitude);
  const envelope: CacheEnvelope = { cachedAt: nowMs, bundle };
  memoryCache.set(key, envelope);

  const storage = await getStorage();
  if (storage) {
    try {
      await storage.setItem(key, JSON.stringify(envelope));
    } catch {
      // Non-fatal: in-memory cache still remains active for this session.
    }
  }
}

export async function clearWeatherCache(latitude?: number, longitude?: number): Promise<void> {
  if (typeof latitude === 'number' && typeof longitude === 'number') {
    const key = buildWeatherCacheKey(latitude, longitude);
    memoryCache.delete(key);
    const storage = await getStorage();
    if (storage) {
      try {
        await storage.removeItem(key);
      } catch {
        // ignore
      }
    }
    return;
  }

  memoryCache.clear();
  const storage = await getStorage();
  if (storage?.getAllKeys) {
    try {
      const keys = await storage.getAllKeys();
      const weatherKeys = keys.filter((k) => k.startsWith(WEATHER_CACHE_CONFIG.storagePrefix));
      await Promise.all(weatherKeys.map((k) => storage.removeItem(k)));
    } catch {
      // ignore
    }
  }
}
