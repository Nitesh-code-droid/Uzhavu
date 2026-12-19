/**
 * React hook orchestrating location detection, OpenWeather forecast fetching,
 * caching, loading/error states, and agricultural recommendations.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import {
  detectGpsLocation,
  geocodedToManualInput,
  getCachedLocation,
  getLocationPermissionStatus,
  saveManualLocation,
} from '@/services/location/location-service';
import {
  getAgriculturalRecommendations,
  getWeatherAlerts,
  getWeatherForecastWithMeta,
  refreshWeatherWithMeta,
  searchLocations,
} from '@/services/weather/weather-service';
import {
  WeatherServiceError,
  type AgriculturalRecommendation,
  type CropType,
  type CurrentWeather,
  type GeocodedLocation,
  type LocationData,
  type LocationPermissionState,
  type WeatherAlert,
  type WeatherForecastBundle,
} from '@/services/weather/weather-types';

export interface UseWeatherOptions {
  /** Automatically attempt cached/GPS location + forecast fetch on mount. */
  autoFetch?: boolean;
  /** Optional crop profile to tailor recommendation thresholds. */
  crop?: CropType;
}

export interface UseWeatherResult {
  location: LocationData | null;
  permissionStatus: LocationPermissionState;
  weather: WeatherForecastBundle | null;
  current: CurrentWeather | null;
  recommendations: AgriculturalRecommendation[];
  alerts: WeatherAlert[];
  loading: boolean;
  refreshing: boolean;
  error: WeatherServiceError | null;
  fromCache: boolean;
  isOfflineStale: boolean;
  lastUpdated: string | null;
  refresh: () => Promise<void>;
  requestGpsLocation: () => Promise<void>;
  setManualLocation: (
    place: GeocodedLocation | { latitude: number; longitude: number; name?: string },
  ) => Promise<void>;
  searchManualLocations: (query: string) => Promise<GeocodedLocation[]>;
}

function toServiceError(err: unknown): WeatherServiceError {
  if (err instanceof WeatherServiceError) return err;
  const msg = err instanceof Error ? err.message : 'Unexpected weather error.';
  return new WeatherServiceError('API_ERROR', msg, { retryable: true, cause: err });
}

export function useWeather(options?: UseWeatherOptions): UseWeatherResult {
  const autoFetch = options?.autoFetch ?? true;
  const crop: CropType = options?.crop ?? 'general';

  const [location, setLocation] = useState<LocationData | null>(null);
  const [permissionStatus, setPermissionStatus] = useState<LocationPermissionState>('undetermined');
  const [weather, setWeather] = useState<WeatherForecastBundle | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<WeatherServiceError | null>(null);
  const [fromCache, setFromCache] = useState<boolean>(false);
  const [isOfflineStale, setIsOfflineStale] = useState<boolean>(false);

  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const loadForLocation = useCallback(
    async (loc: LocationData, forceRefresh = false) => {
      if (forceRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);

      try {
        const result = forceRefresh
          ? await refreshWeatherWithMeta(loc.latitude, loc.longitude, {
              crop,
              locationName: loc.name,
            })
          : await getWeatherForecastWithMeta(loc.latitude, loc.longitude, {
              crop,
              locationName: loc.name,
            });

        if (!mountedRef.current) return;
        setWeather(result.bundle);
        setFromCache(result.fromCache);
        setIsOfflineStale(result.isStale);
      } catch (err) {
        if (!mountedRef.current) return;
        setError(toServiceError(err));
      } finally {
        if (mountedRef.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [crop],
  );

  const requestGpsLocation = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const gpsLoc = await detectGpsLocation({ forceFresh: true, promptIfNeeded: true });
      const status = await getLocationPermissionStatus();
      if (!mountedRef.current) return;
      setPermissionStatus(status);
      setLocation(gpsLoc);
      await loadForLocation(gpsLoc, false);
    } catch (err) {
      const status = await getLocationPermissionStatus();
      if (!mountedRef.current) return;
      setPermissionStatus(status);
      setError(toServiceError(err));
      setLoading(false);
    }
  }, [loadForLocation]);

  const setManualLocation = useCallback(
    async (place: GeocodedLocation | { latitude: number; longitude: number; name?: string }) => {
      setLoading(true);
      setError(null);
      try {
        const input = 'country' in place ? geocodedToManualInput(place) : place;
        const saved = await saveManualLocation(input);
        if (!mountedRef.current) return;
        setLocation(saved);
        await loadForLocation(saved, false);
      } catch (err) {
        if (!mountedRef.current) return;
        setError(toServiceError(err));
        setLoading(false);
      }
    },
    [loadForLocation],
  );

  const refresh = useCallback(async () => {
    if (location) {
      await loadForLocation(location, true);
      return;
    }
    await requestGpsLocation();
  }, [loadForLocation, location, requestGpsLocation]);

  const searchManualLocations = useCallback(async (query: string) => {
    return searchLocations(query, 5);
  }, []);

  useEffect(() => {
    if (!autoFetch) return;
    let active = true;

    (async () => {
      setLoading(true);
      const perm = await getLocationPermissionStatus();
      if (!active) return;
      setPermissionStatus(perm);

      // Prefer persisted location (manual or recent GPS) before requesting GPS again
      const cachedLoc = await getCachedLocation({ allowExpired: true });
      if (!active) return;

      if (cachedLoc) {
        setLocation(cachedLoc);
        await loadForLocation(cachedLoc, false);
        return;
      }

      try {
        const gpsLoc = await detectGpsLocation({ promptIfNeeded: true });
        const nextPerm = await getLocationPermissionStatus();
        if (!active) return;
        setPermissionStatus(nextPerm);
        setLocation(gpsLoc);
        await loadForLocation(gpsLoc, false);
      } catch (err) {
        const nextPerm = await getLocationPermissionStatus();
        if (!active) return;
        setPermissionStatus(nextPerm);
        setError(toServiceError(err));
        setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [autoFetch, loadForLocation]);

  const recommendations = useMemo(
    () => (weather ? getAgriculturalRecommendations(weather, { crop }) : []),
    [crop, weather],
  );

  const alerts = useMemo(() => (weather ? getWeatherAlerts(weather) : []), [weather]);

  return {
    location,
    permissionStatus,
    weather,
    current: weather?.current ?? null,
    recommendations,
    alerts,
    loading,
    refreshing,
    error,
    fromCache,
    isOfflineStale,
    lastUpdated: weather?.fetchedAt ?? null,
    refresh,
    requestGpsLocation,
    setManualLocation,
    searchManualLocations,
  };
}
