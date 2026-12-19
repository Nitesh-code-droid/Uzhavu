/**
 * Runtime endpoint configuration for Uzhavu Plant Diagnosis FastAPI backend.
 * Reads EXPO_PUBLIC_PLANT_DIAGNOSIS_URL and supports an optional user-configured
 * LAN/cloud override stored locally in AsyncStorage for physical-device testing.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

const OVERRIDE_STORAGE_KEY = 'uzhavu:plant_diagnosis:server_url:v1';

export const PLANT_DIAGNOSIS_TIMEOUTS = {
  healthMs: 8_000,
  predictMs: 45_000,
} as const;

export function getDefaultDiagnosisServerUrl(): string {
  const envUrl = process.env.EXPO_PUBLIC_PLANT_DIAGNOSIS_URL?.trim();
  if (envUrl) {
    return envUrl.replace(/\/+$/, '');
  }
  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:8000';
  }
  return 'http://localhost:8000';
}

export async function loadConfiguredServerUrl(): Promise<string> {
  try {
    const saved = await AsyncStorage.getItem(OVERRIDE_STORAGE_KEY);
    if (saved && saved.trim()) {
      return saved.trim().replace(/\/+$/, '');
    }
  } catch {
    // Ignore storage read failure and fall back to env/default.
  }
  return getDefaultDiagnosisServerUrl();
}

export async function saveServerUrlOverride(url: string): Promise<string> {
  const cleaned = url.trim().replace(/\/+$/, '');
  if (!cleaned || !/^https?:\/\/.+/i.test(cleaned)) {
    throw new Error('Server URL must start with http:// or https://');
  }
  await AsyncStorage.setItem(OVERRIDE_STORAGE_KEY, cleaned);
  return cleaned;
}

export async function clearServerUrlOverride(): Promise<string> {
  try {
    await AsyncStorage.removeItem(OVERRIDE_STORAGE_KEY);
  } catch {
    // Ignore storage failure
  }
  return getDefaultDiagnosisServerUrl();
}
