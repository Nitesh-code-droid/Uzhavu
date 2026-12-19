import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { PLANT_DIAGNOSIS_STRINGS } from '@/constants/plant-diagnosis-i18n';
import { border, colors, fonts, hardShadow, radius, spacing } from '@/constants/uzhavu-theme';
import { useLanguage } from '@/hooks/use-language';
import type {
  DiagnosisError,
  DiagnosisMode,
  InferenceStage,
  SelectedLeafImage,
} from '@/services/plant-diagnosis';

interface LeafImageCardProps {
  selectedImage: SelectedLeafImage | null;
  mode: DiagnosisMode;
  selectedModelName: string;
  stage: InferenceStage;
  progress: number;
  error: DiagnosisError | null;
  onCaptureCamera: () => void;
  onPickGallery: () => void;
  onClearImage: () => void;
  onAnalyze: () => void;
}

function CameraIcon({ color = colors.white }: { color?: string }) {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24">
      <Path
        d="M4 7h3l2-2h6l2 2h3a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Z"
        fill="none"
        stroke={color}
        strokeWidth={2}
        strokeLinejoin="round"
      />
      <Circle cx={12} cy={13} r={3.5} fill="none" stroke={color} strokeWidth={2} />
    </Svg>
  );
}

function GalleryIcon({ color = colors.brown }: { color?: string }) {
  return (
    <Svg width={20} height={20} viewBox="0 0 24 24">
      <Rect
        x={3}
        y={4}
        width={18}
        height={16}
        rx={2.5}
        fill="none"
        stroke={color}
        strokeWidth={2}
      />
      <Circle cx={8.5} cy={9.5} r={1.6} fill={color} />
      <Path
        d="M5 18l5-5 3.5 3.5 2.5-2.5 3 4"
        fill="none"
        stroke={color}
        strokeWidth={2}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function LeafScanIllustration() {
  return (
    <Svg width={64} height={64} viewBox="0 0 64 64">
      <Circle cx={32} cy={32} r={28} fill={colors.waterLight} stroke={colors.brown} strokeWidth={2} />
      <Path
        d="M20 44 C18 26, 30 16, 46 16 C46 32, 36 44, 20 44 Z"
        fill={colors.fieldGreen}
        stroke={colors.brown}
        strokeWidth={2}
        strokeLinejoin="round"
      />
      <Path d="M20 44 L40 22" stroke={colors.brown} strokeWidth={2} strokeLinecap="round" />
      <Path d="M27 36 L26 28 M33 30 L39 31" stroke={colors.brown} strokeWidth={1.6} strokeLinecap="round" />
    </Svg>
  );
}

export function LeafImageCard({
  selectedImage,
  mode,
  selectedModelName,
  stage,
  progress,
  error,
  onCaptureCamera,
  onPickGallery,
  onClearImage,
  onAnalyze,
}: LeafImageCardProps) {
  const { lang } = useLanguage();
  const s = PLANT_DIAGNOSIS_STRINGS[lang];

  const isRunning =
    stage === 'preparing' || stage === 'uploading' || stage === 'inferencing';
  const progressPct = Math.round(progress * 100);

  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>{s.captureCardTitle}</Text>
      <Text style={styles.cardHint}>{s.captureCardHint}</Text>

      {selectedImage ? (
        <View style={styles.previewWrap}>
          <Image
            source={{ uri: selectedImage.uri }}
            style={styles.previewImg}
            resizeMode="cover"
            accessibilityLabel={selectedImage.fileName}
          />
          <View style={styles.previewActions}>
            <Pressable
              onPress={onCaptureCamera}
              disabled={isRunning}
              style={({ pressed }) => [styles.actionChip, pressed && styles.pressed]}
            >
              <Text style={styles.actionChipText}>{s.cameraButton}</Text>
            </Pressable>
            <Pressable
              onPress={onPickGallery}
              disabled={isRunning}
              style={({ pressed }) => [styles.actionChip, pressed && styles.pressed]}
            >
              <Text style={styles.actionChipText}>{s.retakeButton}</Text>
            </Pressable>
            <Pressable
              onPress={onClearImage}
              disabled={isRunning}
              style={({ pressed }) => [styles.actionChip, styles.removeChip, pressed && styles.pressed]}
            >
              <Text style={styles.removeChipText}>{s.removeButton}</Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <View style={styles.emptyBox}>
          <LeafScanIllustration />
          <View style={styles.sourceRow}>
            <Pressable
              onPress={onCaptureCamera}
              accessibilityRole="button"
              accessibilityLabel={s.cameraButton}
              style={({ pressed }) => [styles.sourceBtn, styles.cameraBtn, pressed && styles.pressed]}
            >
              <CameraIcon color={colors.white} />
              <Text style={styles.cameraBtnText}>{s.cameraButton}</Text>
            </Pressable>

            <Pressable
              onPress={onPickGallery}
              accessibilityRole="button"
              accessibilityLabel={s.galleryButton}
              style={({ pressed }) => [styles.sourceBtn, styles.galleryBtn, pressed && styles.pressed]}
            >
              <GalleryIcon color={colors.brown} />
              <Text style={styles.galleryBtnText}>{s.galleryButton}</Text>
            </Pressable>
          </View>
          <Text style={styles.snapshotNote}>{s.snapshotNote}</Text>
        </View>
      )}

      {/* Upload & Inference Progress */}
      {isRunning ? (
        <View style={styles.progressBox}>
          <View style={styles.progressTop}>
            <Text style={styles.progressStage}>{s.stageLabels[stage]}</Text>
            <Text style={styles.progressPct}>{progressPct}%</Text>
          </View>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${progressPct}%` }]} />
          </View>
        </View>
      ) : null}

      {/* Error & Retry */}
      {error ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>
            {s.errors[error.code] ?? error.message}
          </Text>
          {error.code !== 'UNKNOWN' && error.message && !error.message.startsWith('HTTP') ? (
            <Text style={styles.errorDetail}>{error.message}</Text>
          ) : null}
          {selectedImage && error.retryable ? (
            <Pressable
              onPress={onAnalyze}
              style={({ pressed }) => [styles.retryBtn, pressed && styles.pressed]}
            >
              <Text style={styles.retryBtnText}>{s.retryAnalyze}</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}

      {/* Primary Analyze CTA */}
      {selectedImage ? (
        <Pressable
          onPress={onAnalyze}
          disabled={isRunning}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.analyzeCta,
            mode === 'ensemble' ? styles.analyzeCtaEnsemble : styles.analyzeCtaSingle,
            isRunning && styles.ctaDisabled,
            pressed && !isRunning && styles.pressed,
          ]}
        >
          <Text style={styles.analyzeCtaText}>
            {isRunning
              ? s.stageLabels[stage]
              : mode === 'ensemble'
                ? s.analyzeEnsembleCta
                : s.analyzeSingleCta(selectedModelName)}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    backgroundColor: colors.white,
    borderWidth: border.width,
    borderColor: colors.brown,
    borderRadius: radius.md,
    padding: spacing.sm + 4,
    gap: spacing.xs + 2,
    ...hardShadow(3),
  },
  cardTitle: {
    fontFamily: fonts.headingBold,
    fontSize: 15,
    color: colors.brown,
  },
  cardHint: {
    fontFamily: fonts.bodyRegular,
    fontSize: 11.5,
    color: colors.brown,
    opacity: 0.78,
    lineHeight: 16.5,
  },
  emptyBox: {
    backgroundColor: colors.cream,
    borderWidth: border.width,
    borderStyle: 'dashed',
    borderColor: colors.brown,
    borderRadius: radius.sm,
    padding: spacing.sm + 2,
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  sourceRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.xs,
    width: '100%',
  },
  sourceBtn: {
    flex: 1,
    minWidth: 126,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.sm,
    borderWidth: border.width,
    borderColor: colors.brown,
    ...hardShadow(2),
  },
  cameraBtn: {
    backgroundColor: colors.palm,
  },
  galleryBtn: {
    backgroundColor: colors.turmeric,
  },
  cameraBtnText: {
    fontFamily: fonts.headingBold,
    fontSize: 13,
    color: colors.white,
  },
  galleryBtnText: {
    fontFamily: fonts.headingBold,
    fontSize: 13,
    color: colors.brown,
  },
  snapshotNote: {
    fontFamily: fonts.bodyRegular,
    fontSize: 11,
    color: colors.brown,
    opacity: 0.72,
    textAlign: 'center',
    lineHeight: 15,
  },
  previewWrap: {
    gap: spacing.xs,
  },
  previewImg: {
    width: '100%',
    height: 188,
    borderRadius: radius.sm,
    borderWidth: border.width,
    borderColor: colors.brown,
    backgroundColor: colors.cream,
  },
  previewActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  actionChip: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 7,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.brown,
    backgroundColor: colors.cream,
  },
  actionChipText: {
    fontFamily: fonts.headingMedium,
    fontSize: 12,
    color: colors.brown,
  },
  removeChip: {
    backgroundColor: '#FFF4F1',
    borderColor: colors.maroon,
  },
  removeChipText: {
    fontFamily: fonts.headingMedium,
    fontSize: 12,
    color: colors.maroon,
  },
  progressBox: {
    backgroundColor: colors.cream,
    borderWidth: 1.5,
    borderColor: colors.brown,
    borderRadius: radius.sm,
    padding: spacing.xs,
    gap: 6,
  },
  progressTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progressStage: {
    fontFamily: fonts.headingMedium,
    fontSize: 12,
    color: colors.brown,
  },
  progressPct: {
    fontFamily: fonts.latinBold,
    fontSize: 12,
    color: colors.saffron,
  },
  progressTrack: {
    height: 8,
    backgroundColor: colors.clothShade,
    borderRadius: radius.pill,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.brown,
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.palm,
  },
  errorBox: {
    backgroundColor: '#FFF4F1',
    borderWidth: border.width,
    borderColor: colors.maroon,
    borderRadius: radius.sm,
    padding: spacing.sm,
    gap: 6,
  },
  errorText: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: colors.maroon,
    lineHeight: 18,
  },
  errorDetail: {
    fontFamily: fonts.bodyRegular,
    fontSize: 11,
    color: colors.brown,
    opacity: 0.75,
  },
  retryBtn: {
    alignSelf: 'flex-start',
    backgroundColor: colors.maroon,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
  retryBtnText: {
    fontFamily: fonts.headingBold,
    fontSize: 11,
    color: colors.white,
  },
  analyzeCta: {
    width: '100%',
    paddingVertical: 14,
    paddingHorizontal: spacing.md,
    borderRadius: radius.sm,
    borderWidth: border.width,
    borderColor: colors.brown,
    alignItems: 'center',
    justifyContent: 'center',
    ...hardShadow(3),
  },
  analyzeCtaSingle: {
    backgroundColor: colors.sunset,
  },
  analyzeCtaEnsemble: {
    backgroundColor: colors.palm,
  },
  analyzeCtaText: {
    fontFamily: fonts.headingBold,
    fontSize: 15,
    color: colors.white,
    textAlign: 'center',
  },
  ctaDisabled: {
    opacity: 0.65,
  },
  pressed: {
    opacity: 0.85,
  },
});
