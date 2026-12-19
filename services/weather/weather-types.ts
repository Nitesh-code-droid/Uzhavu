/**
 * Core TypeScript contracts for Uzhavu's independent Weather Intelligence module.
 * Designed so the voice-agent and LLM teams can consume structured weather
 * forecasts, alerts, and agricultural advisories without coupling to OpenWeather.
 */

export type SupportedLang = 'ta' | 'en';

export type BilingualText = Record<SupportedLang, string>;

export interface Coordinates {
  latitude: number;
  longitude: number;
}

export type LocationSource = 'gps' | 'manual' | 'cache';

export type LocationPermissionState = 'granted' | 'denied' | 'undetermined';

export interface LocationData extends Coordinates {
  /** Human-readable place name (city/town/village). */
  name?: string;
  region?: string;
  country?: string;
  source: LocationSource;
  updatedAt: string;
}

export interface GeocodedLocation extends Coordinates {
  name: string;
  state?: string;
  country: string;
}

export type WeatherConditionCode =
  | 'clear'
  | 'clouds'
  | 'rain'
  | 'drizzle'
  | 'thunderstorm'
  | 'mist'
  | 'haze'
  | 'fog'
  | 'dust'
  | 'unknown';

export interface CurrentWeather {
  /** ISO-8601 UTC timestamp of the observation. */
  timestamp: string;
  temperatureC: number;
  feelsLikeC: number;
  /** Relative humidity percentage (0-100). */
  humidity: number;
  /** Wind speed in metres per second. */
  windSpeedMs: number;
  /** Wind speed in kilometres per hour. */
  windSpeedKmh: number;
  /** Meteorological wind direction in degrees (0-360). */
  windDirectionDeg: number;
  /** Cardinal compass direction (N, NE, E, SE, S, SW, W, NW). */
  windDirectionCardinal: string;
  windGustMs?: number;
  /** Probability of precipitation (0-1). */
  rainProbability: number;
  /** Expected/observed rainfall in mm over the next/last 1h. */
  rain1hMm: number;
  conditionCode: WeatherConditionCode;
  /** OpenWeather numeric condition ID. */
  conditionId: number;
  /** Raw OpenWeather condition description. */
  conditionLabel: string;
  icon: string;
  pressureHpa?: number;
  /** Visibility in metres when provided by OpenWeather. */
  visibilityM?: number;
  uvi?: number;
  cloudsPct?: number;
  sunrise?: string;
  sunset?: string;
}

export interface HourlyForecastPoint {
  /** ISO-8601 timestamp for the forecast hour/slot. */
  timestamp: string;
  temperatureC: number;
  feelsLikeC: number;
  humidity: number;
  windSpeedMs: number;
  windSpeedKmh: number;
  windDirectionDeg: number;
  /** Probability of precipitation (0-1). */
  rainProbability: number;
  /** Expected rainfall in mm for this interval. */
  rainMm: number;
  conditionCode: WeatherConditionCode;
  conditionLabel: string;
  icon: string;
}

export interface DailyForecastPoint {
  /** Calendar date YYYY-MM-DD in location local time. */
  date: string;
  /** ISO-8601 timestamp representing the day. */
  timestamp: string;
  tempMinC: number;
  tempMaxC: number;
  humidityAvg: number;
  humidityMax: number;
  windSpeedMaxMs: number;
  windSpeedMaxKmh: number;
  windDirectionDeg: number;
  /** Peak probability of precipitation for the day (0-1). */
  rainProbability: number;
  /** Total expected rainfall in mm for the day. */
  expectedRainMm: number;
  conditionCode: WeatherConditionCode;
  conditionLabel: string;
  icon: string;
  summary?: string;
}

export type RecommendationSeverity = 'info' | 'warning' | 'critical';

export interface WeatherAlert {
  id: string;
  senderName: string;
  event: string;
  start: string;
  end: string;
  description: string;
  tags: string[];
  severity: RecommendationSeverity;
}

export type WeatherDataSource = 'onecall_3_0' | 'forecast_2_5' | 'cache';

export interface WeatherForecastBundle {
  location: Coordinates & {
    name?: string;
    timezone?: string;
    timezoneOffsetSec?: number;
  };
  /** ISO-8601 timestamp when data was fetched from upstream. */
  fetchedAt: string;
  source: WeatherDataSource;
  current: CurrentWeather;
  /** Hourly (or 3-hourly in 2.5 fallback) points up to 48 hours. */
  hourly: HourlyForecastPoint[];
  /** Daily forecast up to 5 days. */
  daily: DailyForecastPoint[];
  /** Official government/meteorological severe alerts if supported by API. */
  alerts: WeatherAlert[];
}

export type RecommendationCategory =
  | 'spraying'
  | 'irrigation'
  | 'drainage'
  | 'heat'
  | 'cold'
  | 'disease_risk'
  | 'harvest'
  | 'severe_weather';

export type CropType = 'general' | 'paddy' | 'banana' | 'cotton' | 'vegetables';

export interface TriggerMetric {
  metric: string;
  value: number;
  unit: string;
  threshold: number;
  window: string;
}

export interface AgriculturalRecommendation {
  id: string;
  ruleId: string;
  category: RecommendationCategory;
  severity: RecommendationSeverity;
  crop: CropType;
  title: BilingualText;
  reason: BilingualText;
  action: BilingualText;
  /** Explicit clarification separating weather-based risk from confirmed crop/soil state. */
  disclaimer: BilingualText;
  triggerData: TriggerMetric;
  /** ISO-8601 timestamp of the forecast period that triggered this rule. */
  forecastTimestamp: string;
}

export interface WeatherRuleThresholds {
  /** Minimum rain probability (0-1) in next 24-48h to advise postponing spraying. */
  rainTomorrowPopMin: number;
  /** Minimum expected rainfall (mm) in next 24-48h to advise postponing spraying. */
  rainTomorrowMmMin: number;
  /** Expected 24h rainfall (mm) triggering heavy rain drainage warning. */
  heavyRainMm24h: number;
  /** Expected 24h rainfall (mm) triggering critical flood/drainage alert. */
  criticalHeavyRainMm24h: number;
  /** Wind speed (m/s) above which pesticide spraying risks drift. */
  highWindSpeedMs: number;
  /** Wind speed (m/s) triggering critical wind/crop lodging warning. */
  criticalWindSpeedMs: number;
  /** Max temperature (°C) triggering heat-protection warning. */
  extremeHeatC: number;
  /** Max temperature (°C) triggering critical heat stress alert. */
  criticalHeatC: number;
  /** Minimum temperature (°C) triggering cold stress advisory. */
  lowTempC: number;
  /** Relative humidity (%) threshold for elevated fungal disease risk. */
  highHumidityPct: number;
  /** Minimum forecast hours (or equivalent daily intervals) at high humidity. */
  highHumidityMinHours: number;
  /** Consecutive low-rain days required to suggest evaluating irrigation. */
  dryDaysMin: number;
  /** Maximum daily rain (mm) to consider a day dry. */
  dryDayMaxRainMm: number;
  /** Maximum daily rain probability (0-1) to consider a day dry. */
  dryDayMaxPop: number;
}

export type WeatherErrorCode =
  | 'MISSING_CREDENTIALS'
  | 'NETWORK_ERROR'
  | 'TIMEOUT'
  | 'RATE_LIMITED'
  | 'UNAUTHORIZED'
  | 'API_ERROR'
  | 'INVALID_DATA'
  | 'LOCATION_DENIED'
  | 'LOCATION_UNAVAILABLE';

export class WeatherServiceError extends Error {
  readonly code: WeatherErrorCode;
  readonly retryable: boolean;
  readonly statusCode?: number;

  constructor(
    code: WeatherErrorCode,
    message: string,
    options?: { retryable?: boolean; statusCode?: number; cause?: unknown },
  ) {
    super(message, { cause: options?.cause });
    this.name = 'WeatherServiceError';
    this.code = code;
    this.retryable = options?.retryable ?? false;
    this.statusCode = options?.statusCode;
  }
}

export interface WeatherServiceOptions {
  /** Bypass fresh cache and hit upstream API. */
  forceRefresh?: boolean;
  /** Optional crop profile for recommendation generation. */
  crop?: CropType;
  /** Optional human-readable location name to attach to normalized bundle. */
  locationName?: string;
}

export interface WeatherFetchResult {
  bundle: WeatherForecastBundle;
  fromCache: boolean;
  isStale: boolean;
}

export interface WeatherAdvisorySummary {
  locationName?: string;
  generatedAt: string;
  current: CurrentWeather;
  alerts: WeatherAlert[];
  recommendations: AgriculturalRecommendation[];
  summaryText: BilingualText;
}
