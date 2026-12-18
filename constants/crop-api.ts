import { File } from 'expo-file-system';
import { Platform } from 'react-native';

import { getEngineBaseUrl } from '@/constants/engine-api';
import type { Lang } from '@/constants/uzhavu-i18n';

export type WaterSource = 'canal' | 'borewell' | 'rainfed' | 'unknown';
export type SoilType = 'alluvial' | 'black' | 'clay' | 'laterite' | 'red';
export const SOIL_TYPES: SoilType[] = ['red', 'black', 'alluvial', 'clay', 'laterite'];
export const WATER_SOURCES: WaterSource[] = ['canal', 'borewell', 'rainfed', 'unknown'];

export interface District {
  id: string;
  name_en: string;
  name_ta: string;
  lat: number;
  lon: number;
}

export interface CropPick {
  crop: string;
  name_ta: string;
  name_en: string;
  score: number;
  model_fit: number | null;
  local_fit: number | null;
  local_share: number | null;
  reasons_en: string[];
  reasons_ta: string[];
}

export type WeatherSourceKind = 'open-meteo' | 'open-meteo-archive' | 'open-meteo-climate' | 'fallback';

export interface RecommendResponse {
  location: {
    lat: number;
    lon: number;
    district: string | null;
    district_en: string | null;
    district_ta: string | null;
    in_tamil_nadu: boolean;
    distance_km: number | null;
  };
  season: { date: string; data_season: string; local_id: string; local_ta: string; local_en: string };
  weather: {
    temperature: number;
    humidity: number;
    rainfall: number;
    days: number;
    source: WeatherSourceKind;
    start: string;
    end: string;
    forecast_days: number;
    years: number[] | null;
    now: {
      time: string | null;
      temperature: number | null;
      humidity: number | null;
      precipitation: number | null;
      weather_code: number | null;
      wind_speed: number | null;
    } | null;
  };
  soil: {
    type: SoilType | null;
    source: 'farmer' | 'photo' | 'none';
    confidence: number | null;
    probabilities?: Record<string, number>;
  };
  soil_test: { source: 'soil_card' | 'default'; levels: Record<string, string> };
  water_source: WaterSource;
  recommendations: CropPick[];
  notes: string[];
  explanation: { lang: Lang; display: string; tts_tamil: string; source: string };
}

/** A photo chosen with expo-image-picker. */
export interface PickedPhoto {
  uri: string;
  mimeType?: string | null;
  fileName?: string | null;
}

export interface RecommendParams {
  lat: number;
  lon: number;
  /** YYYY-MM-DD */
  date: string;
  photo: PickedPhoto | null;
  waterSource: WaterSource;
  soilType: SoilType | null;
  soilCard: { n?: number; p?: number; k?: number; ph?: number };
  lang: Lang;
  signal?: AbortSignal;
}

async function errorMessage(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { detail?: unknown };
    if (typeof body?.detail === 'string') return body.detail;
    if (Array.isArray(body?.detail)) {
      return body.detail.map((d: { msg?: string }) => d?.msg ?? '').filter(Boolean).join('; ');
    }
  } catch {
    // fall through
  }
  return `HTTP ${response.status} ${response.statusText}`.trim();
}

export async function fetchDistricts(signal?: AbortSignal): Promise<District[]> {
  const response = await fetch(`${getEngineBaseUrl()}/api/recommend/districts`, { signal });
  if (!response.ok) throw new Error(await errorMessage(response));
  return ((await response.json()) as { districts: District[] }).districts;
}

export interface LocatedDistrict {
  district: string | null;
  district_en: string | null;
  district_ta: string | null;
  in_tamil_nadu: boolean;
  distance_km: number | null;
}

/** The district the server will use for a point. */
export async function locateDistrict(lat: number, lon: number, signal?: AbortSignal): Promise<LocatedDistrict> {
  const q = `lat=${lat.toFixed(6)}&lon=${lon.toFixed(6)}`;
  const response = await fetch(`${getEngineBaseUrl()}/api/recommend/locate?${q}`, { signal });
  if (!response.ok) throw new Error(await errorMessage(response));
  return (await response.json()) as LocatedDistrict;
}

async function appendPhoto(form: FormData, photo: PickedPhoto, signal?: AbortSignal) {
  const mime = photo.mimeType || 'image/jpeg';
  const ext = mime.includes('png') ? 'png' : mime.includes('webp') ? 'webp' : mime.includes('heic') ? 'heic' : 'jpg';
  const name = photo.fileName || `field.${ext}`;
  if (Platform.OS === 'web') {
    const blob = await (await fetch(photo.uri, { signal })).blob();
    form.append('photo', blob, name);
    return;
  }
  // Expo SDK 58 WinterCG fetch needs a Blob or an object with `.bytes()`.
  const file = new File(photo.uri);
  form.append('photo', { name, type: mime, bytes: () => file.bytes() } as unknown as Blob);
}

export async function recommendCrops(params: RecommendParams): Promise<RecommendResponse> {
  const form = new FormData();
  form.append('lat', params.lat.toFixed(6));
  form.append('lon', params.lon.toFixed(6));
  form.append('date', params.date);
  form.append('water_source', params.waterSource);
  form.append('lang', params.lang);
  if (params.soilType) form.append('soil_type', params.soilType);
  const card = params.soilCard;
  if (card.n !== undefined) form.append('soil_n', String(card.n));
  if (card.p !== undefined) form.append('soil_p', String(card.p));
  if (card.k !== undefined) form.append('soil_k', String(card.k));
  if (card.ph !== undefined) form.append('soil_ph', String(card.ph));
  if (params.photo) await appendPhoto(form, params.photo, params.signal);

  const response = await fetch(`${getEngineBaseUrl()}/api/recommend`, {
    method: 'POST',
    body: form,
    signal: params.signal,
  });
  if (!response.ok) throw new Error(await errorMessage(response));
  return (await response.json()) as RecommendResponse;
}

/* ---------------------------------------------------------------- dates (local calendar days) */

export function toIsoDate(d: Date): string {
  const m = `${d.getMonth() + 1}`.padStart(2, '0');
  const day = `${d.getDate()}`.padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

export function fromIsoDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(d: Date, days: number): Date {
  const out = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  out.setDate(out.getDate() + days);
  return out;
}

export function daysBetween(a: Date, b: Date): number {
  const ua = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const ub = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((ub - ua) / 86_400_000);
}

/** Matches engine1's weather.py: forecast reaches 15 days ahead. */
export const FORECAST_AHEAD_DAYS = 15;
export const MAX_DAYS_BACK = 5 * 365;
export const MAX_DAYS_AHEAD = 365;
