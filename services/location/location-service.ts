/**
 * Location service for Uzhavu Weather Intelligence.
 *
 * Handles:
 * - Foreground GPS permission requests and status checks
 * - GPS coordinate detection with last-known-position fast fallback
 * - Persistent location caching (manual or GPS)
 * - Manual location selection fallback (never assuming a default city)
 */

import * as Location from 'expo-location';

import { WEATHER_CACHE_CONFIG } from '../weather/weather-config';
import {
  WeatherServiceError,
  type GeocodedLocation,
  type LocationData,
  type LocationPermissionState,
} from '../weather/weather-types';

let memoryLocation: LocationData | null = null;

async function readStoredLocation(): Promise<LocationData | null> {
  if (memoryLocation) return memoryLocation;
  try {
    const mod = await import('@react-native-async-storage/async-storage');
    const raw = await mod.default?.getItem(WEATHER_CACHE_CONFIG.locationStorageKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LocationData;
    if (
      parsed &&
      typeof parsed.latitude === 'number' &&
      typeof parsed.longitude === 'number'
    ) {
      memoryLocation = parsed;
      return parsed;
    }
  } catch {
    // Ignore storage unavailability in non-RN environments.
  }
  return null;
}

async function writeStoredLocation(location: LocationData): Promise<void> {
  memoryLocation = location;
  try {
    const mod = await import('@react-native-async-storage/async-storage');
    await mod.default?.setItem(WEATHER_CACHE_CONFIG.locationStorageKey, JSON.stringify(location));
  } catch {
    // In-memory cache remains active.
  }
}

export async function clearCachedLocation(): Promise<void> {
  memoryLocation = null;
  try {
    const mod = await import('@react-native-async-storage/async-storage');
    await mod.default?.removeItem(WEATHER_CACHE_CONFIG.locationStorageKey);
  } catch {
    // ignore
  }
}

export async function getLocationPermissionStatus(): Promise<LocationPermissionState> {
  try {
    const perm = await Location.getForegroundPermissionsAsync();
    if (perm.status === Location.PermissionStatus.GRANTED) return 'granted';
    if (perm.status === Location.PermissionStatus.DENIED) return 'denied';
    return 'undetermined';
  } catch {
    return 'undetermined';
  }
}

export async function requestLocationPermission(): Promise<LocationPermissionState> {
  try {
    const perm = await Location.requestForegroundPermissionsAsync();
    if (perm.status === Location.PermissionStatus.GRANTED) return 'granted';
    if (perm.status === Location.PermissionStatus.DENIED) return 'denied';
    return 'undetermined';
  } catch {
    return 'denied';
  }
}

/**
 * Retrieve cached location if available.
 * Manual selections remain valid until replaced; GPS entries respect locationTtlMs unless allowExpired is true.
 */
export async function getCachedLocation(options?: { allowExpired?: boolean }): Promise<LocationData | null> {
  const stored = await readStoredLocation();
  if (!stored) return null;
  if (stored.source === 'manual' || options?.allowExpired) return stored;

  const updatedMs = Date.parse(stored.updatedAt);
  if (Number.isFinite(updatedMs) && Date.now() - updatedMs <= WEATHER_CACHE_CONFIG.locationTtlMs) {
    return stored;
  }
  return null;
}

/**
 * Persist a manually chosen location (from place search or direct lat/lon entry).
 */
export async function saveManualLocation(
  input: Pick<LocationData, 'latitude' | 'longitude' | 'name' | 'region' | 'country'>,
): Promise<LocationData> {
  if (
    !Number.isFinite(input.latitude) ||
    !Number.isFinite(input.longitude) ||
    input.latitude < -90 ||
    input.latitude > 90 ||
    input.longitude < -180 ||
    input.longitude > 180
  ) {
    throw new WeatherServiceError('INVALID_DATA', 'Manual coordinates are out of valid range.');
  }

  const saved: LocationData = {
    latitude: input.latitude,
    longitude: input.longitude,
    name: input.name?.trim() || undefined,
    region: input.region?.trim() || undefined,
    country: input.country?.trim() || undefined,
    source: 'manual',
    updatedAt: new Date().toISOString(),
  };

  await writeStoredLocation(saved);
  return saved;
}

export function geocodedToManualInput(
  place: GeocodedLocation,
): Pick<LocationData, 'latitude' | 'longitude' | 'name' | 'region' | 'country'> {
  return {
    latitude: place.latitude,
    longitude: place.longitude,
    name: place.name,
    region: place.state,
    country: place.country,
  };
}

/**
 * Detect current GPS coordinates, requesting permission if promptable.
 * Caches the resulting LocationData to avoid repeated GPS hardware wakeups.
 */
export async function detectGpsLocation(options?: {
  forceFresh?: boolean;
  promptIfNeeded?: boolean;
}): Promise<LocationData> {
  if (!options?.forceFresh) {
    const cached = await getCachedLocation();
    if (cached && cached.source === 'gps') {
      return cached;
    }
  }

  let status = await getLocationPermissionStatus();
  if (status !== 'granted' && (options?.promptIfNeeded ?? true)) {
    status = await requestLocationPermission();
  }

  if (status !== 'granted') {
    throw new WeatherServiceError(
      'LOCATION_DENIED',
      'Location permission was denied. Please select your location manually.',
    );
  }

  try {
    let position = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    }).catch(() => null);

    if (!position) {
      position = await Location.getLastKnownPositionAsync();
    }

    if (!position) {
      throw new WeatherServiceError(
        'LOCATION_UNAVAILABLE',
        'Unable to determine GPS coordinates right now.',
        { retryable: true },
      );
    }

    let name: string | undefined;
    let region: string | undefined;
    let country: string | undefined;

    try {
      const places = await Location.reverseGeocodeAsync({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      });
      const first = places[0];
      if (first) {
        name = first.city || first.district || first.subregion || first.name || undefined;
        region = first.region || undefined;
        country = first.country || undefined;
      }
    } catch {
      // Reverse geocoding is optional; coordinates alone are sufficient for OpenWeather.
    }

    const result: LocationData = {
      latitude: position.coords.latitude,
      longitude: position.coords.longitude,
      name,
      region,
      country,
      source: 'gps',
      updatedAt: new Date().toISOString(),
    };

    await writeStoredLocation(result);
    return result;
  } catch (err) {
    if (err instanceof WeatherServiceError) throw err;
    throw new WeatherServiceError(
      'LOCATION_UNAVAILABLE',
      'GPS location lookup failed.',
      { retryable: true, cause: err },
    );
  }
}
