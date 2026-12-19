/**
 * HTTP client for Uzhavu Plant Diagnosis FastAPI backend.
 * Zero mock fallback: surfaces real backend connectivity or validation errors.
 */

import { Platform } from 'react-native';

import { PLANT_DIAGNOSIS_TIMEOUTS, loadConfiguredServerUrl } from './config';
import {
  DiagnosisError,
  type BackendHealthStatus,
  type DiseaseClassId,
  type EnsemblePredictionResult,
  type ModelBenchmarkInfo,
  type ModelId,
  type SelectedLeafImage,
  type SinglePredictionResult,
} from './types';

function resolveClassId(rawId?: string, rawName?: string): DiseaseClassId {
  const normalized = (rawId || rawName || '')
    .toLowerCase()
    .replace(/pottassium/g, 'potassium')
    .replace(/\s+/g, '_');

  const valid: DiseaseClassId[] = [
    'early_blight',
    'healthy',
    'late_blight',
    'leaf_miner',
    'magnesium_deficiency',
    'nitrogen_deficiency',
    'potassium_deficiency',
    'spotted_wilt_virus',
  ];
  return valid.includes(normalized as DiseaseClassId)
    ? (normalized as DiseaseClassId)
    : 'early_blight';
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (err: unknown) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new DiagnosisError('TIMEOUT', 'Request timed out while contacting inference server.');
    }
    throw new DiagnosisError(
      'NETWORK_ERROR',
      err instanceof Error ? err.message : 'Unable to reach inference server.',
    );
  } finally {
    clearTimeout(timer);
  }
}

async function buildMultipartFormData(image: SelectedLeafImage): Promise<FormData> {
  const formData = new FormData();

  if (Platform.OS === 'web') {
    const res = await fetch(image.uri);
    const blob = await res.blob();
    const fileName = image.fileName || `leaf_${Date.now()}.jpg`;
    formData.append('file', blob, fileName);
  } else {
    formData.append('file', {
      uri: image.uri,
      name: image.fileName || `leaf_${Date.now()}.jpg`,
      type: image.mimeType || 'image/jpeg',
    } as unknown as Blob);
  }

  return formData;
}

async function parseErrorResponse(response: Response): Promise<DiagnosisError> {
  let detail = `HTTP ${response.status}`;
  try {
    const json = (await response.json()) as { detail?: string };
    if (json?.detail) detail = json.detail;
  } catch {
    // Ignore non-JSON body
  }

  if (response.status === 400 || response.status === 413) {
    return new DiagnosisError('INVALID_IMAGE', detail, false);
  }
  if (response.status === 503) {
    return new DiagnosisError('MODEL_UNAVAILABLE', detail, true);
  }
  return new DiagnosisError('SERVER_ERROR', detail, true);
}

export async function checkDiagnosisHealth(overrideBaseUrl?: string): Promise<BackendHealthStatus> {
  const baseUrl = (overrideBaseUrl || (await loadConfiguredServerUrl())).replace(/\/+$/, '');
  const response = await fetchWithTimeout(
    `${baseUrl}/health`,
    { method: 'GET' },
    PLANT_DIAGNOSIS_TIMEOUTS.healthMs,
  );

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  const data = (await response.json()) as {
    status?: string;
    device?: string;
    models_loaded_count?: number;
    expected_models_count?: number;
    models?: string[];
  };

  const loaded = data.models_loaded_count ?? data.models?.length ?? 0;
  const expected = data.expected_models_count ?? 4;

  return {
    status: data.status === 'ok' && loaded >= expected ? 'ok' : 'degraded',
    device: data.device,
    modelsLoadedCount: loaded,
    expectedModelsCount: expected,
    models: data.models ?? [],
    checkedAt: new Date().toISOString(),
  };
}

export async function fetchAvailableModels(overrideBaseUrl?: string): Promise<ModelBenchmarkInfo[]> {
  const baseUrl = (overrideBaseUrl || (await loadConfiguredServerUrl())).replace(/\/+$/, '');
  const response = await fetchWithTimeout(
    `${baseUrl}/models`,
    { method: 'GET' },
    PLANT_DIAGNOSIS_TIMEOUTS.healthMs,
  );

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  return (await response.json()) as ModelBenchmarkInfo[];
}

export async function predictSingleModel(
  image: SelectedLeafImage,
  modelId: ModelId,
  overrideBaseUrl?: string,
): Promise<SinglePredictionResult> {
  const baseUrl = (overrideBaseUrl || (await loadConfiguredServerUrl())).replace(/\/+$/, '');
  const formData = await buildMultipartFormData(image);

  const response = await fetchWithTimeout(
    `${baseUrl}/predict?model=${encodeURIComponent(modelId)}`,
    {
      method: 'POST',
      body: formData,
    },
    PLANT_DIAGNOSIS_TIMEOUTS.predictMs,
  );

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  const data = (await response.json()) as {
    modelId: ModelId;
    modelName: string;
    classId: string;
    className: string;
    confidence: number;
    probabilities: SinglePredictionResult['probabilities'];
    latencyMs: number;
    device?: string;
    gradcamOverlayBase64?: string;
    gradcamHeatmapBase64?: string;
    gradcamInputBase64?: string;
  };

  return {
    kind: 'single',
    modelId: data.modelId,
    modelName: data.modelName,
    classId: resolveClassId(data.classId, data.className),
    className: data.className,
    confidence: data.confidence,
    probabilities: data.probabilities,
    latencyMs: data.latencyMs,
    isMock: false,
    device: data.device,
    gradcamOverlayBase64: data.gradcamOverlayBase64,
    gradcamHeatmapBase64: data.gradcamHeatmapBase64,
    gradcamInputBase64: data.gradcamInputBase64,
    timestamp: new Date().toISOString(),
  };
}

export async function predictEnsembleAll(
  image: SelectedLeafImage,
  overrideBaseUrl?: string,
): Promise<EnsemblePredictionResult> {
  const baseUrl = (overrideBaseUrl || (await loadConfiguredServerUrl())).replace(/\/+$/, '');
  const formData = await buildMultipartFormData(image);

  const response = await fetchWithTimeout(
    `${baseUrl}/predict-all`,
    {
      method: 'POST',
      body: formData,
    },
    PLANT_DIAGNOSIS_TIMEOUTS.predictMs,
  );

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  const data = (await response.json()) as {
    models: EnsemblePredictionResult['models'];
    consensus: EnsemblePredictionResult['consensus'];
    consensusProbabilities?: EnsemblePredictionResult['consensusProbabilities'];
    gradcamModelId?: ModelId;
    gradcamOverlayBase64?: string;
    gradcamHeatmapBase64?: string;
    gradcamInputBase64?: string;
    device?: string;
  };

  const consensusProbabilities = data.consensusProbabilities ?? data.models[0]?.probabilities ?? [];

  return {
    kind: 'ensemble',
    models: data.models.map((m) => ({
      ...m,
      classId: resolveClassId(m.classId, m.className),
    })),
    consensus: {
      ...data.consensus,
      consensusClassId: resolveClassId(
        data.consensus.consensusClassId,
        data.consensus.consensusClassName,
      ),
    },
    consensusProbabilities,
    gradcamModelId: data.gradcamModelId,
    gradcamOverlayBase64: data.gradcamOverlayBase64,
    gradcamHeatmapBase64: data.gradcamHeatmapBase64,
    gradcamInputBase64: data.gradcamInputBase64,
    device: data.device,
    timestamp: new Date().toISOString(),
  };
}
