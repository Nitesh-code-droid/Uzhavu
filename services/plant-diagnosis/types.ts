/**
 * Type definitions for Uzhavu Plant Disease Diagnosis & Explainable AI.
 * Mirrors the FastAPI backend schemas ported from the Tomato-Village project.
 */

export type ModelId =
  | 'efficientnet_b0'
  | 'mobilenet_v3_large'
  | 'resnet18'
  | 'densenet121';

export type DiseaseClassId =
  | 'early_blight'
  | 'healthy'
  | 'late_blight'
  | 'leaf_miner'
  | 'magnesium_deficiency'
  | 'nitrogen_deficiency'
  | 'potassium_deficiency'
  | 'spotted_wilt_virus';

export type CategoryType = 'fungal' | 'insect' | 'deficiency' | 'viral' | 'healthy';

export type DiagnosisMode = 'single' | 'ensemble';

export type InferenceStage =
  | 'idle'
  | 'preparing'
  | 'uploading'
  | 'inferencing'
  | 'complete'
  | 'error';

export type DiagnosisErrorCode =
  | 'NETWORK_ERROR'
  | 'TIMEOUT'
  | 'INVALID_IMAGE'
  | 'SERVER_ERROR'
  | 'MODEL_UNAVAILABLE'
  | 'PERMISSION_DENIED'
  | 'UNKNOWN';

export class DiagnosisError extends Error {
  readonly code: DiagnosisErrorCode;
  readonly retryable: boolean;

  constructor(code: DiagnosisErrorCode, message: string, retryable = true) {
    super(message);
    this.name = 'DiagnosisError';
    this.code = code;
    this.retryable = retryable;
  }
}

export interface ClassProbability {
  classId?: string;
  className: string;
  probability: number; // 0 - 100
  type: CategoryType;
}

export interface ModelBenchmarkInfo {
  id: ModelId;
  name: string;
  accuracy: number;
  macroF1: number;
  latencyMs: number;
  params: string;
  sizeMB: number;
  isLoaded?: boolean;
}

export interface AgronomicPrescription {
  severityLevel: 'Mild' | 'Moderate' | 'Severe';
  urgencyKey: 'immediate' | 'moderate' | 'routine';
  chemicalTreatment: string[];
  biologicalTreatment: string[];
  culturalPractices: string[];
  safetyPrecautions: string[];
  dosageAdvice: string;
}

export interface SinglePredictionResult {
  kind: 'single';
  modelId: ModelId;
  modelName: string;
  classId: DiseaseClassId;
  className: string;
  confidence: number;
  probabilities: ClassProbability[];
  latencyMs: number;
  isMock: false;
  device?: string;
  gradcamOverlayBase64?: string;
  gradcamHeatmapBase64?: string;
  gradcamInputBase64?: string;
  timestamp: string;
}

export interface EnsembleModelItem {
  modelId: ModelId;
  modelName: string;
  classId: DiseaseClassId;
  className: string;
  confidence: number;
  latencyMs: number;
  probabilities: ClassProbability[];
}

export interface EnsembleConsensus {
  consensusClassId?: DiseaseClassId;
  consensusClassName: string;
  agreementCount: number;
  totalModels: number;
  agreementRatio: string;
  averageConfidence: number;
  fastestModel: string;
  fastestLatencyMs: number;
  highestConfidenceModel: string;
  highestConfidence: number;
  totalLatencyMs: number;
}

export interface EnsemblePredictionResult {
  kind: 'ensemble';
  models: EnsembleModelItem[];
  consensus: EnsembleConsensus;
  consensusProbabilities: ClassProbability[];
  gradcamModelId?: ModelId;
  gradcamOverlayBase64?: string;
  gradcamHeatmapBase64?: string;
  gradcamInputBase64?: string;
  device?: string;
  timestamp: string;
}

export type DiagnosisResult = SinglePredictionResult | EnsemblePredictionResult;

export interface BackendHealthStatus {
  status: 'ok' | 'degraded' | 'offline';
  device?: string;
  modelsLoadedCount: number;
  expectedModelsCount: number;
  models: string[];
  checkedAt: string;
}

export interface SelectedLeafImage {
  uri: string;
  fileName: string;
  mimeType: string;
  fileSize?: number;
  width?: number;
  height?: number;
}

export interface DiagnosticHistoryEntry {
  id: string;
  createdAt: string;
  mode: DiagnosisMode;
  imageUri: string;
  /** Optional small JPEG data URL thumbnail when persisted safely */
  thumbnailDataUrl?: string;
  predictedClassId: DiseaseClassId;
  predictedClassName: string;
  confidence: number;
  agreementRatio?: string;
  modelName: string;
  result: DiagnosisResult;
}
