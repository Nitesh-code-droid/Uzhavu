import Constants from 'expo-constants';
import { File } from 'expo-file-system';
import { Platform } from 'react-native';

import type { Lang } from '@/constants/uzhavu-i18n';

export interface HistoryTurn {
  role: 'user' | 'assistant';
  text: string;
}

export interface EngineTurnResponse {
  input_text: string;
  response_text: string;
  tts_text: string;
  audio_base64: string;
  sample_rate: number;
  content_type: string;
  model: string;
  stt_duration_seconds: number;
  stt_elapsed_seconds: number;
  llm_elapsed_seconds: number;
  tts_elapsed_seconds: number;
}

export interface TtsOnlyResponse {
  audio_base64: string;
  sample_rate: number;
  content_type: string;
}

const DEFAULT_TA_PORT = 8000;
const DEFAULT_EN_PORT = 8001;
const DEFAULT_SPEAKER: 'male' = 'male';

/**
 * Resolve the `engine1` (Tamil, :8000) or `engine2` (English, :8001) FastAPI base URL
 * for Web, iOS/Android simulators, and physical phones running Expo Go on the same LAN.
 */
export function getEngineBaseUrl(lang: Lang = 'ta'): string {
  const override =
    lang === 'en'
      ? process.env.EXPO_PUBLIC_ENGINE_EN_URL?.trim()
      : process.env.EXPO_PUBLIC_ENGINE_URL?.trim();
  if (override) {
    return override.replace(/\/+$/, '');
  }

  const port = lang === 'en' ? DEFAULT_EN_PORT : DEFAULT_TA_PORT;

  if (Platform.OS === 'web') {
    const host =
      typeof window !== 'undefined' && window.location?.hostname
        ? window.location.hostname
        : 'localhost';
    return `http://${host}:${port}`;
  }

  const extra = Constants.manifest2?.extra as { expoGo?: { debuggerHost?: string } } | undefined;
  const rawHostUri =
    Constants.expoConfig?.hostUri ?? extra?.expoGo?.debuggerHost ?? Constants.linkingUri ?? '';
  const cleanedHostUri = rawHostUri.replace(/^[a-z][a-z0-9+.-]*:\/\//i, '');
  let host = cleanedHostUri.split('/')[0]?.split(':')[0]?.trim() || 'localhost';

  if (Platform.OS === 'android' && (host === 'localhost' || host === '127.0.0.1')) {
    host = '10.0.2.2';
  }

  return `http://${host}:${port}`;
}

async function parseErrorMessage(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { detail?: string };
    if (body?.detail) return body.detail;
  } catch {
    // Ignore JSON parse errors and fall back to status text.
  }
  return `HTTP ${response.status} ${response.statusText}`.trim();
}

/**
 * Step 1->2->3 sequential voice turn:
 * Audio recording -> Whisper STT -> Cohere Farmer LLM -> Indic-TTS WAV (male voice).
 */
export async function sendVoiceTurn(params: {
  recordingUri: string;
  lang: Lang;
  history: HistoryTurn[];
  signal?: AbortSignal;
}): Promise<EngineTurnResponse> {
  const baseUrl = getEngineBaseUrl(params.lang);
  const form = new FormData();

  if (Platform.OS === 'web') {
    const blobResp = await fetch(params.recordingUri, { signal: params.signal });
    const blob = await blobResp.blob();
    const ext = blob.type.includes('ogg') ? 'ogg' : blob.type.includes('mp4') ? 'm4a' : 'webm';
    form.append('file', blob, `recording.${ext}`);
  } else {
    // Expo SDK 58 WinterCG fetch requires a Blob or an object with `.bytes()`.
    const recordedFile = new File(params.recordingUri);
    const lower = params.recordingUri.toLowerCase();
    const ext = lower.endsWith('.wav')
      ? 'wav'
      : lower.endsWith('.webm')
        ? 'webm'
        : lower.endsWith('.caf')
          ? 'caf'
          : 'm4a';
    const mime =
      ext === 'wav'
        ? 'audio/wav'
        : ext === 'webm'
          ? 'audio/webm'
          : ext === 'caf'
            ? 'audio/x-caf'
            : 'audio/m4a';
    form.append('file', {
      name: recordedFile.name || `recording.${ext}`,
      type: mime,
      bytes: () => recordedFile.bytes(),
    } as unknown as Blob);
  }

  form.append('lang', params.lang);
  form.append('speaker', DEFAULT_SPEAKER);
  if (params.history.length > 0) {
    form.append('history', JSON.stringify(params.history.slice(-8)));
  }

  const response = await fetch(`${baseUrl}/api/voice-turn`, {
    method: 'POST',
    body: form,
    signal: params.signal,
  });

  if (!response.ok) {
    throw new Error(await parseErrorMessage(response));
  }

  return (await response.json()) as EngineTurnResponse;
}

/**
 * Sequential typed-question turn:
 * Cohere Farmer LLM -> Indic-TTS WAV (male voice).
 */
export async function sendTextTurn(params: {
  text: string;
  lang: Lang;
  history: HistoryTurn[];
  signal?: AbortSignal;
}): Promise<EngineTurnResponse> {
  const baseUrl = getEngineBaseUrl(params.lang);
  const response = await fetch(`${baseUrl}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      text: params.text,
      lang: params.lang,
      speaker: DEFAULT_SPEAKER,
      history: params.history.slice(-8),
    }),
    signal: params.signal,
  });

  if (!response.ok) {
    throw new Error(await parseErrorMessage(response));
  }

  return (await response.json()) as EngineTurnResponse;
}

/**
 * Synthesize Tamil (`engine1`) or English (`engine2`) speech WAV on demand.
 */
export async function synthesizeTts(params: {
  text: string;
  lang?: Lang;
  signal?: AbortSignal;
}): Promise<TtsOnlyResponse> {
  const baseUrl = getEngineBaseUrl(params.lang ?? 'ta');
  const response = await fetch(`${baseUrl}/api/tts?format=json`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      text: params.text,
      speaker: DEFAULT_SPEAKER,
    }),
    signal: params.signal,
  });

  if (!response.ok) {
    throw new Error(await parseErrorMessage(response));
  }

  return (await response.json()) as TtsOnlyResponse;
}
