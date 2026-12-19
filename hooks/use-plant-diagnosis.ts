/**
 * Orchestration hook for Uzhavu Plant Disease Diagnosis:
 * - Backend health & loaded checkpoint discovery
 * - Camera capture & gallery selection via expo-image-picker
 * - Single-model and 4-model ensemble inference via FastAPI
 * - Consent-gated local diagnostic history
 */

import * as ImagePicker from 'expo-image-picker';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';

import {
  appendDiagnosticHistory,
  checkDiagnosisHealth,
  clearDiagnosticHistory,
  clearServerUrlOverride,
  deleteDiagnosticHistoryEntry,
  DiagnosisError,
  fetchAvailableModels,
  getDefaultDiagnosisServerUrl,
  getHistoryConsent,
  loadConfiguredServerUrl,
  loadDiagnosticHistory,
  predictEnsembleAll,
  predictSingleModel,
  saveServerUrlOverride,
  setHistoryConsent,
  type BackendHealthStatus,
  type DiagnosisMode,
  type DiagnosisResult,
  type DiagnosticHistoryEntry,
  type InferenceStage,
  type ModelBenchmarkInfo,
  type ModelId,
  type SelectedLeafImage,
} from '@/services/plant-diagnosis';

function assetToSelectedImage(asset: ImagePicker.ImagePickerAsset): SelectedLeafImage {
  const fileName =
    asset.fileName ||
    asset.uri.split('/').pop() ||
    `tomato_leaf_${Date.now()}.jpg`;
  const mimeType =
    asset.mimeType ||
    (fileName.toLowerCase().endsWith('.png') ? 'image/png' : 'image/jpeg');

  return {
    uri: asset.uri,
    fileName,
    mimeType,
    fileSize: asset.fileSize,
    width: asset.width,
    height: asset.height,
  };
}

export function usePlantDiagnosis() {
  const [serverUrl, setServerUrl] = useState<string>(getDefaultDiagnosisServerUrl());
  const [health, setHealth] = useState<BackendHealthStatus | null>(null);
  const [availableModels, setAvailableModels] = useState<ModelBenchmarkInfo[]>([]);
  const [checkingHealth, setCheckingHealth] = useState<boolean>(true);

  const [selectedImage, setSelectedImage] = useState<SelectedLeafImage | null>(null);
  const [mode, setMode] = useState<DiagnosisMode>('single');
  const [selectedModelId, setSelectedModelId] = useState<ModelId>('efficientnet_b0');

  const [stage, setStage] = useState<InferenceStage>('idle');
  const [progress, setProgress] = useState<number>(0);
  const [result, setResult] = useState<DiagnosisResult | null>(null);
  const [error, setError] = useState<DiagnosisError | null>(null);

  const [historyConsent, setHistoryConsentState] = useState<boolean>(false);
  const [historyEntries, setHistoryEntries] = useState<DiagnosticHistoryEntry[]>([]);

  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const refreshHealth = useCallback(async (urlOverride?: string) => {
    setCheckingHealth(true);
    try {
      const targetUrl = urlOverride ?? (await loadConfiguredServerUrl());
      if (mountedRef.current) setServerUrl(targetUrl);

      const [healthRes, modelsRes] = await Promise.all([
        checkDiagnosisHealth(targetUrl),
        fetchAvailableModels(targetUrl).catch(() => [] as ModelBenchmarkInfo[]),
      ]);

      if (!mountedRef.current) return;
      setHealth(healthRes);
      if (modelsRes.length > 0) setAvailableModels(modelsRes);
    } catch {
      if (!mountedRef.current) return;
      setHealth({
        status: 'offline',
        modelsLoadedCount: 0,
        expectedModelsCount: 4,
        models: [],
        checkedAt: new Date().toISOString(),
      });
    } finally {
      if (mountedRef.current) setCheckingHealth(false);
    }
  }, []);

  useEffect(() => {
    void refreshHealth();
    void (async () => {
      const [consent, entries] = await Promise.all([
        getHistoryConsent(),
        loadDiagnosticHistory(),
      ]);
      if (!mountedRef.current) return;
      setHistoryConsentState(consent);
      setHistoryEntries(entries);
    })();
  }, [refreshHealth]);

  const updateServerUrl = useCallback(
    async (nextUrl: string) => {
      const saved = await saveServerUrlOverride(nextUrl);
      setServerUrl(saved);
      await refreshHealth(saved);
    },
    [refreshHealth],
  );

  const resetServerUrl = useCallback(async () => {
    const def = await clearServerUrlOverride();
    setServerUrl(def);
    await refreshHealth(def);
  }, [refreshHealth]);

  const applySelectedAsset = useCallback((asset: ImagePicker.ImagePickerAsset) => {
    setSelectedImage(assetToSelectedImage(asset));
    setResult(null);
    setError(null);
    setStage('idle');
    setProgress(0);
  }, []);

  const captureWithCamera = useCallback(async () => {
    setError(null);
    if (Platform.OS !== 'web') {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        setError(new DiagnosisError('PERMISSION_DENIED', 'Camera permission denied.', false));
        return;
      }
    }

    const picked = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.9,
      exif: false,
    });

    if (!picked.canceled && picked.assets[0]) {
      applySelectedAsset(picked.assets[0]);
    }
  }, [applySelectedAsset]);

  const pickFromGallery = useCallback(async () => {
    setError(null);
    if (Platform.OS !== 'web') {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        setError(new DiagnosisError('PERMISSION_DENIED', 'Gallery permission denied.', false));
        return;
      }
    }

    const picked = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.9,
    });

    if (!picked.canceled && picked.assets[0]) {
      applySelectedAsset(picked.assets[0]);
    }
  }, [applySelectedAsset]);

  const clearImage = useCallback(() => {
    setSelectedImage(null);
    setResult(null);
    setError(null);
    setStage('idle');
    setProgress(0);
  }, []);

  const runDiagnosis = useCallback(async () => {
    if (!selectedImage) return;

    setError(null);
    setStage('preparing');
    setProgress(0.2);

    const progressTimer = setInterval(() => {
      setProgress((prev) => (prev < 0.85 ? Number((prev + 0.12).toFixed(2)) : prev));
    }, 280);

    try {
      setStage('uploading');
      setProgress(0.45);

      // Slight tick so the user perceives preparing -> uploading -> inferencing cleanly
      setStage('inferencing');
      const diagnosis =
        mode === 'ensemble'
          ? await predictEnsembleAll(selectedImage, serverUrl)
          : await predictSingleModel(selectedImage, selectedModelId, serverUrl);

      if (!mountedRef.current) return;
      setProgress(1);
      setStage('complete');
      setResult(diagnosis);

      if (historyConsent) {
        const entry: DiagnosticHistoryEntry = {
          id: `diag_${Date.now()}`,
          createdAt: diagnosis.timestamp,
          mode,
          imageUri: selectedImage.uri,
          thumbnailDataUrl: diagnosis.gradcamInputBase64 || diagnosis.gradcamOverlayBase64,
          predictedClassId:
            diagnosis.kind === 'single'
              ? diagnosis.classId
              : diagnosis.consensus.consensusClassId ?? 'early_blight',
          predictedClassName:
            diagnosis.kind === 'single'
              ? diagnosis.className
              : diagnosis.consensus.consensusClassName,
          confidence:
            diagnosis.kind === 'single'
              ? diagnosis.confidence
              : diagnosis.consensus.averageConfidence,
          agreementRatio:
            diagnosis.kind === 'ensemble' ? diagnosis.consensus.agreementRatio : undefined,
          modelName:
            diagnosis.kind === 'single'
              ? diagnosis.modelName
              : '4-Model Ensemble',
          result: diagnosis,
        };
        const updated = await appendDiagnosticHistory(entry);
        if (mountedRef.current) setHistoryEntries(updated);
      }
    } catch (err: unknown) {
      if (!mountedRef.current) return;
      const diagErr =
        err instanceof DiagnosisError
          ? err
          : new DiagnosisError('UNKNOWN', err instanceof Error ? err.message : 'Unexpected error.');
      setError(diagErr);
      setStage('error');
      setProgress(0);
    } finally {
      clearInterval(progressTimer);
    }
  }, [historyConsent, mode, selectedImage, selectedModelId, serverUrl]);

  const toggleHistoryConsent = useCallback(async (granted: boolean) => {
    await setHistoryConsent(granted);
    if (mountedRef.current) setHistoryConsentState(granted);
  }, []);

  const openHistoryEntry = useCallback((entry: DiagnosticHistoryEntry) => {
    const previewUri = entry.thumbnailDataUrl || entry.imageUri;
    setSelectedImage({
      uri: previewUri,
      fileName: `history_${entry.id}.jpg`,
      mimeType: 'image/jpeg',
    });
    setMode(entry.mode);
    if (entry.result.kind === 'single') {
      setSelectedModelId(entry.result.modelId);
    }
    setResult(entry.result);
    setError(null);
    setStage('complete');
    setProgress(1);
  }, []);

  const removeHistoryEntry = useCallback(async (id: string) => {
    const updated = await deleteDiagnosticHistoryEntry(id);
    if (mountedRef.current) setHistoryEntries(updated);
  }, []);

  const clearAllHistory = useCallback(async () => {
    await clearDiagnosticHistory();
    if (mountedRef.current) setHistoryEntries([]);
  }, []);

  return {
    serverUrl,
    health,
    availableModels,
    checkingHealth,
    selectedImage,
    mode,
    selectedModelId,
    stage,
    progress,
    result,
    error,
    historyConsent,
    historyEntries,
    setMode,
    setSelectedModelId,
    refreshHealth,
    updateServerUrl,
    resetServerUrl,
    captureWithCamera,
    pickFromGallery,
    clearImage,
    runDiagnosis,
    toggleHistoryConsent,
    openHistoryEntry,
    removeHistoryEntry,
    clearAllHistory,
  };
}
