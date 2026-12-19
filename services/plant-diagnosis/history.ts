/**
 * Consent-gated local diagnostic history stored in AsyncStorage.
 * No image or diagnosis entry is persisted unless the user explicitly opts in.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

import type { DiagnosticHistoryEntry } from './types';

const CONSENT_KEY = 'uzhavu:plant_diagnosis:history_consent:v1';
const HISTORY_KEY = 'uzhavu:plant_diagnosis:history_entries:v1';
const MAX_HISTORY_ENTRIES = 15;

export async function getHistoryConsent(): Promise<boolean> {
  try {
    const val = await AsyncStorage.getItem(CONSENT_KEY);
    return val === 'granted';
  } catch {
    return false;
  }
}

export async function setHistoryConsent(granted: boolean): Promise<void> {
  await AsyncStorage.setItem(CONSENT_KEY, granted ? 'granted' : 'revoked');
}

export async function loadDiagnosticHistory(): Promise<DiagnosticHistoryEntry[]> {
  try {
    const raw = await AsyncStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as DiagnosticHistoryEntry[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function appendDiagnosticHistory(
  entry: DiagnosticHistoryEntry,
): Promise<DiagnosticHistoryEntry[]> {
  const consented = await getHistoryConsent();
  if (!consented) return await loadDiagnosticHistory();

  const existing = await loadDiagnosticHistory();
  // Strip bulky secondary base64 fields if needed, keeping cropped input/overlay for report reopening
  const next = [entry, ...existing].slice(0, MAX_HISTORY_ENTRIES);
  await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(next));
  return next;
}

export async function deleteDiagnosticHistoryEntry(
  id: string,
): Promise<DiagnosticHistoryEntry[]> {
  const existing = await loadDiagnosticHistory();
  const next = existing.filter((item) => item.id !== id);
  await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(next));
  return next;
}

export async function clearDiagnosticHistory(): Promise<void> {
  await AsyncStorage.removeItem(HISTORY_KEY);
}
