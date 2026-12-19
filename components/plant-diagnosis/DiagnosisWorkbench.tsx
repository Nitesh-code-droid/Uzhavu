import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, useReducedMotion } from 'react-native-reanimated';

import { PLANT_DIAGNOSIS_STRINGS } from '@/constants/plant-diagnosis-i18n';
import { border, colors, fonts, hardShadow, radius, spacing } from '@/constants/uzhavu-theme';
import { useLanguage } from '@/hooks/use-language';
import type {
  DiagnosisResult,
  DiseaseClassId,
  ModelId,
} from '@/services/plant-diagnosis';

import { GradCamCard } from './GradCamCard';
import { PrescriptionCard } from './PrescriptionCard';
import { ProbabilityBars } from './ProbabilityBars';

export type WorkbenchTab = 'overview' | 'gradcam' | 'treatment' | 'scores';

interface DiagnosisWorkbenchProps {
  result: DiagnosisResult | null;
  selectedImageUri?: string | null;
  selectedModelName: string;
  onOpenReport: () => void;
}

const CONDITION_ORDER: DiseaseClassId[] = [
  'early_blight',
  'late_blight',
  'leaf_miner',
  'spotted_wilt_virus',
  'nitrogen_deficiency',
  'potassium_deficiency',
  'magnesium_deficiency',
  'healthy',
];

export function DiagnosisWorkbench({
  result,
  selectedImageUri,
  selectedModelName,
  onOpenReport,
}: DiagnosisWorkbenchProps) {
  const { lang } = useLanguage();
  const s = PLANT_DIAGNOSIS_STRINGS[lang];
  const reducedMotion = useReducedMotion();

  const [tab, setTab] = useState<WorkbenchTab>('overview');
  const [selectedDistKey, setSelectedDistKey] = useState<'consensus' | ModelId>('consensus');

  useEffect(() => {
    setTab('overview');
    setSelectedDistKey('consensus');
  }, [result]);

  if (!result) {
    return (
      <View style={styles.card}>
        <View style={styles.emptyHeader}>
          <Text style={styles.emptyEyebrow}>{s.eyebrow}</Text>
          <Text style={styles.emptyTitle}>{s.emptyWorkbenchTitle}</Text>
          <Text style={styles.emptyBody}>{s.emptyWorkbenchBody}</Text>
        </View>

        <Text style={styles.gridHeading}>{s.supportedConditionsTitle}</Text>
        <View style={styles.conditionGrid}>
          {CONDITION_ORDER.map((id) => {
            const info = s.classes[id];
            const isHealthy = info.type === 'healthy';
            return (
              <View
                key={id}
                style={[
                  styles.conditionTile,
                  isHealthy && styles.conditionTileHealthy,
                ]}
              >
                <View style={styles.conditionTop}>
                  <View
                    style={[
                      styles.catMiniBadge,
                      { backgroundColor: isHealthy ? colors.palm : colors.sunset },
                    ]}
                  >
                    <Text style={styles.catMiniText}>{s.categoryLabels[info.type]}</Text>
                  </View>
                </View>
                <Text style={styles.conditionName} numberOfLines={2}>
                  {info.name}
                </Text>
                <Text style={styles.conditionCue} numberOfLines={2}>
                  {info.fieldVisualCue}
                </Text>
              </View>
            );
          })}
        </View>
      </View>
    );
  }

  const primaryClassId: DiseaseClassId =
    result.kind === 'single'
      ? result.classId
      : result.consensus.consensusClassId ?? 'early_blight';
  const primaryConfidence =
    result.kind === 'single'
      ? result.confidence
      : result.consensus.averageConfidence;
  const disease = s.classes[primaryClassId];
  const isHealthy = disease.type === 'healthy';

  const gradcamModelLabel =
    result.kind === 'single'
      ? result.modelName
      : s.models[result.gradcamModelId ?? 'efficientnet_b0'].name;

  const activeModel =
    result.kind === 'ensemble' && selectedDistKey !== 'consensus'
      ? result.models.find((m) => m.modelId === selectedDistKey) ?? null
      : null;

  const activeProbs =
    result.kind === 'single'
      ? result.probabilities
      : activeModel
        ? activeModel.probabilities
        : result.consensusProbabilities;

  const activeHighlight =
    result.kind === 'single'
      ? result.className
      : activeModel
        ? activeModel.className
        : result.consensus.consensusClassName;

  const activeDistLabel =
    result.kind === 'single'
      ? result.modelName
      : activeModel
        ? activeModel.modelName
        : s.consensusMeanOption;

  return (
    <View style={styles.workbenchWrap}>
      {/* Pinned Diagnosis Hero Card */}
      <Animated.View
        entering={reducedMotion ? undefined : FadeIn.duration(220)}
        style={styles.heroCard}
      >
        <View style={styles.heroTopRow}>
          <View style={styles.badgeRow}>
            <View
              style={[
                styles.catBadge,
                { backgroundColor: isHealthy ? colors.palm : colors.sunset },
              ]}
            >
              <Text style={styles.catBadgeText}>{s.categoryLabels[disease.type]}</Text>
            </View>
            {result.kind === 'ensemble' ? (
              <View style={styles.agreeBadge}>
                <Text style={styles.agreeBadgeText}>
                  {result.consensus.agreementRatio} {s.agreementLabel}
                </Text>
              </View>
            ) : null}
            <View style={styles.matchBadge}>
              <Text style={styles.matchBadgeText}>
                {primaryConfidence.toFixed(0)}% {s.confidenceLabel}
              </Text>
            </View>
          </View>

          <Pressable
            onPress={onOpenReport}
            accessibilityRole="button"
            style={({ pressed }) => [styles.reportBtn, pressed && styles.pressed]}
          >
            <Text style={styles.reportBtnText}>{s.exportReportBtn}</Text>
          </Pressable>
        </View>

        <View style={styles.heroTitleRow}>
          <View style={styles.heroTitleCol}>
            <Text style={styles.diseaseName}>{disease.name}</Text>
            {disease.scientificName ? (
              <Text style={styles.scientific}>{disease.scientificName}</Text>
            ) : null}
          </View>
        </View>

        <Text style={styles.shortDesc} numberOfLines={2}>
          {disease.shortDescription}
        </Text>

        <Text style={styles.notice}>{s.aiPredictionNotice}</Text>
      </Animated.View>

      {/* Segmented Workbench Tabs */}
      <View style={styles.tabBar}>
        {(
          [
            { key: 'overview', label: s.tabOverview },
            { key: 'gradcam', label: s.tabGradcam },
            { key: 'treatment', label: s.tabPrescription },
            { key: 'scores', label: s.tabScores },
          ] as const
        ).map((item) => {
          const active = tab === item.key;
          return (
            <Pressable
              key={item.key}
              onPress={() => setTab(item.key)}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              style={({ pressed }) => [
                styles.tabBtn,
                active && styles.tabBtnActive,
                pressed && styles.pressed,
              ]}
            >
              <Text
                style={[styles.tabText, active && styles.tabTextActive]}
                numberOfLines={1}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Active Workbench Pane */}
      {tab === 'overview' ? (
        <View style={styles.overviewPane}>
          {/* Visual Cue & Symptoms Bento */}
          <View style={styles.cueCard}>
            <View style={styles.cueHeader}>
              <View style={styles.cueBlock}>
                <Text style={styles.cueLabel}>{s.fieldVisualCueLabel}</Text>
                <Text style={styles.cueText}>{disease.fieldVisualCue}</Text>
                {disease.biologicalPathogen ? (
                  <Text style={styles.pathogenText}>
                    {s.pathogenLabel}: {disease.biologicalPathogen}
                  </Text>
                ) : null}
              </View>
              <View style={styles.metaChip}>
                <Text style={styles.metaChipText}>
                  {result.kind === 'single'
                    ? `${result.modelName} · ${result.latencyMs.toFixed(0)} ms`
                    : `${s.totalPassLatencyLabel}: ${result.consensus.totalLatencyMs.toFixed(0)} ms`}
                </Text>
              </View>
            </View>

            <Text style={styles.subTitle}>{s.symptomsTitle}</Text>
            <View style={styles.symptomGrid}>
              {disease.symptoms.map((sym, idx) => (
                <View key={idx} style={styles.symptomChip}>
                  <View style={styles.symptomDot} />
                  <Text style={styles.symptomText}>{sym}</Text>
                </View>
              ))}
            </View>
          </View>

          {/* 4-Model Vote Bento (Ensemble only) */}
          {result.kind === 'ensemble' ? (
            <View style={styles.modelsCard}>
              <View style={styles.modelsTopRow}>
                <Text style={styles.subTitle}>{s.individualModelsTitle}</Text>
                <Text style={styles.tapHint}>{s.tapModelHint}</Text>
              </View>
              <View style={styles.modelGrid}>
                {result.models.map((m) => {
                  const agrees = m.className === result.consensus.consensusClassName;
                  const localizedPred = s.classes[m.classId].name;
                  return (
                    <Pressable
                      key={m.modelId}
                      onPress={() => {
                        setSelectedDistKey(m.modelId);
                        setTab('scores');
                      }}
                      accessibilityRole="button"
                      style={({ pressed }) => [
                        styles.modelTile,
                        agrees ? styles.modelTileAgree : styles.modelTileDiverge,
                        pressed && styles.pressed,
                      ]}
                    >
                      <View style={styles.modelTop}>
                        <Text style={styles.modelName} numberOfLines={1}>
                          {m.modelName}
                        </Text>
                        <View
                          style={[
                            styles.voteBadge,
                            agrees ? styles.voteBadgeYes : styles.voteBadgeNo,
                          ]}
                        >
                          <Text
                            style={[
                              styles.voteBadgeText,
                              agrees ? styles.voteBadgeTextYes : styles.voteBadgeTextNo,
                            ]}
                          >
                            {agrees ? s.inConsensusBadge : s.divergentBadge}
                          </Text>
                        </View>
                      </View>
                      <Text style={styles.modelPred} numberOfLines={1}>
                        {localizedPred}
                      </Text>
                      <View style={styles.confTrack}>
                        <View
                          style={[
                            styles.confFill,
                            {
                              width: `${Math.max(4, Math.min(100, m.confidence))}%`,
                              backgroundColor: agrees ? colors.palm : colors.sunset,
                            },
                          ]}
                        />
                      </View>
                      <Text style={styles.modelConf}>
                        {m.confidence.toFixed(0)}% {s.confidenceLabel} · {m.latencyMs.toFixed(0)} ms
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ) : null}
        </View>
      ) : tab === 'gradcam' ? (
        <GradCamCard
          modelName={gradcamModelLabel || selectedModelName}
          originalInputBase64={result.gradcamInputBase64}
          fallbackOriginalUri={selectedImageUri ?? undefined}
          gradcamHeatmapBase64={result.gradcamHeatmapBase64}
          gradcamOverlayBase64={result.gradcamOverlayBase64}
        />
      ) : tab === 'treatment' ? (
        <PrescriptionCard classId={primaryClassId} confidence={primaryConfidence} />
      ) : (
        <View style={styles.scoresCard}>
          {result.kind === 'ensemble' ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.distFilterRow}
            >
              <Pressable
                onPress={() => setSelectedDistKey('consensus')}
                style={[
                  styles.distChip,
                  selectedDistKey === 'consensus' && styles.distChipActive,
                ]}
              >
                <Text
                  style={[
                    styles.distChipText,
                    selectedDistKey === 'consensus' && styles.distChipTextActive,
                  ]}
                >
                  {s.consensusMeanOption}
                </Text>
              </Pressable>
              {result.models.map((m) => {
                const active = selectedDistKey === m.modelId;
                return (
                  <Pressable
                    key={m.modelId}
                    onPress={() => setSelectedDistKey(m.modelId)}
                    style={[styles.distChip, active && styles.distChipActive]}
                  >
                    <Text
                      style={[styles.distChipText, active && styles.distChipTextActive]}
                    >
                      {m.modelName}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          ) : null}

          <ProbabilityBars
            title={s.showingDistributionFor(activeDistLabel)}
            probabilities={activeProbs}
            highlightClassName={activeHighlight}
          />
        </View>
      )}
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
    gap: spacing.sm,
    ...hardShadow(3),
  },
  emptyHeader: {
    backgroundColor: colors.skyCream,
    borderWidth: 1.5,
    borderColor: colors.brown,
    borderRadius: radius.sm,
    padding: spacing.sm + 2,
    gap: 3,
  },
  emptyEyebrow: {
    fontFamily: fonts.latinBold,
    fontSize: 10.5,
    letterSpacing: 1.1,
    color: colors.saffron,
  },
  emptyTitle: {
    fontFamily: fonts.headingBold,
    fontSize: 17,
    color: colors.brown,
  },
  emptyBody: {
    fontFamily: fonts.bodyRegular,
    fontSize: 12,
    lineHeight: 18,
    color: colors.brown,
    opacity: 0.85,
  },
  gridHeading: {
    fontFamily: fonts.headingBold,
    fontSize: 13.5,
    color: colors.brown,
  },
  conditionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  conditionTile: {
    flexGrow: 1,
    flexBasis: '47%',
    minWidth: 165,
    backgroundColor: colors.cream,
    borderWidth: 1.5,
    borderColor: colors.clothShade,
    borderRadius: radius.sm,
    padding: spacing.xs + 2,
    gap: 4,
  },
  conditionTileHealthy: {
    backgroundColor: colors.waterLight,
    borderColor: colors.palm,
  },
  conditionTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  catMiniBadge: {
    paddingHorizontal: 7,
    paddingVertical: 1.5,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.brown,
  },
  catMiniText: {
    fontFamily: fonts.headingBold,
    fontSize: 9.5,
    color: colors.white,
  },
  conditionName: {
    fontFamily: fonts.headingBold,
    fontSize: 12.5,
    color: colors.brown,
  },
  conditionCue: {
    fontFamily: fonts.bodyRegular,
    fontSize: 10.5,
    lineHeight: 15,
    color: colors.brown,
    opacity: 0.78,
  },
  workbenchWrap: {
    width: '100%',
    gap: spacing.sm,
  },
  heroCard: {
    width: '100%',
    backgroundColor: colors.white,
    borderWidth: border.width,
    borderColor: colors.brown,
    borderRadius: radius.md,
    padding: spacing.sm + 4,
    gap: 6,
    ...hardShadow(3),
  },
  heroTopRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
    flex: 1,
  },
  catBadge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.brown,
  },
  catBadgeText: {
    fontFamily: fonts.headingBold,
    fontSize: 10.5,
    color: colors.white,
  },
  agreeBadge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.brown,
    backgroundColor: colors.waterLight,
  },
  agreeBadgeText: {
    fontFamily: fonts.headingBold,
    fontSize: 10.5,
    color: colors.palmDark,
  },
  matchBadge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.brown,
    backgroundColor: colors.turmeric,
  },
  matchBadgeText: {
    fontFamily: fonts.headingBold,
    fontSize: 10.5,
    color: colors.brown,
  },
  reportBtn: {
    backgroundColor: colors.turmeric,
    borderWidth: 1.5,
    borderColor: colors.brown,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  reportBtnText: {
    fontFamily: fonts.headingBold,
    fontSize: 11,
    color: colors.brown,
  },
  heroTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroTitleCol: {
    flex: 1,
    gap: 1,
  },
  diseaseName: {
    fontFamily: fonts.heading,
    fontSize: 20,
    lineHeight: 26,
    color: colors.brown,
  },
  scientific: {
    fontFamily: fonts.bodyRegular,
    fontSize: 11.5,
    fontStyle: 'italic',
    color: colors.saffron,
  },
  shortDesc: {
    fontFamily: fonts.bodyRegular,
    fontSize: 12,
    lineHeight: 17.5,
    color: colors.brown,
    opacity: 0.88,
  },
  notice: {
    fontFamily: fonts.bodyRegular,
    fontSize: 10.5,
    color: colors.brown,
    opacity: 0.72,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: colors.white,
    borderWidth: border.width,
    borderColor: colors.brown,
    borderRadius: radius.pill,
    padding: 3,
    gap: 3,
    ...hardShadow(2),
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabBtnActive: {
    backgroundColor: colors.sunset,
  },
  tabText: {
    fontFamily: fonts.headingBold,
    fontSize: 11.5,
    color: colors.brown,
  },
  tabTextActive: {
    color: colors.white,
  },
  overviewPane: {
    gap: spacing.sm,
  },
  cueCard: {
    width: '100%',
    backgroundColor: colors.white,
    borderWidth: border.width,
    borderColor: colors.brown,
    borderRadius: radius.md,
    padding: spacing.sm + 4,
    gap: spacing.xs + 2,
    ...hardShadow(3),
  },
  cueHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.xs,
    backgroundColor: colors.cream,
    borderWidth: 1.5,
    borderColor: colors.clothShade,
    borderRadius: radius.sm,
    padding: spacing.xs + 4,
  },
  cueBlock: {
    flex: 1,
    minWidth: 190,
    gap: 2,
  },
  cueLabel: {
    fontFamily: fonts.headingBold,
    fontSize: 11,
    color: colors.saffron,
  },
  cueText: {
    fontFamily: fonts.body,
    fontSize: 12.5,
    lineHeight: 18,
    color: colors.brown,
  },
  pathogenText: {
    fontFamily: fonts.bodyRegular,
    fontSize: 11,
    color: colors.palmDark,
    marginTop: 2,
  },
  metaChip: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.clothShade,
    borderRadius: radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  metaChipText: {
    fontFamily: fonts.latinBold,
    fontSize: 10.5,
    color: colors.brown,
    opacity: 0.78,
  },
  subTitle: {
    fontFamily: fonts.headingBold,
    fontSize: 13.5,
    color: colors.brown,
  },
  symptomGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  symptomChip: {
    flexGrow: 1,
    flexBasis: '47%',
    minWidth: 180,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 7,
    backgroundColor: colors.cream,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.clothShade,
    paddingHorizontal: spacing.xs + 2,
    paddingVertical: 7,
  },
  symptomDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.sunset,
    marginTop: 6,
  },
  symptomText: {
    flex: 1,
    fontFamily: fonts.bodyRegular,
    fontSize: 11.5,
    lineHeight: 17,
    color: colors.brown,
  },
  modelsCard: {
    width: '100%',
    backgroundColor: colors.white,
    borderWidth: border.width,
    borderColor: colors.brown,
    borderRadius: radius.md,
    padding: spacing.sm + 4,
    gap: spacing.xs,
    ...hardShadow(3),
  },
  modelsTopRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  tapHint: {
    fontFamily: fonts.bodyRegular,
    fontSize: 10.5,
    color: colors.brown,
    opacity: 0.7,
  },
  modelGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  modelTile: {
    flexGrow: 1,
    flexBasis: '47%',
    minWidth: 180,
    borderWidth: 1.5,
    borderRadius: radius.sm,
    padding: spacing.xs + 2,
    gap: 5,
  },
  modelTileAgree: {
    backgroundColor: colors.cream,
    borderColor: colors.palm,
  },
  modelTileDiverge: {
    backgroundColor: '#FFF4F1',
    borderColor: colors.sunset,
  },
  modelTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
  },
  modelName: {
    flex: 1,
    fontFamily: fonts.latinBold,
    fontSize: 12,
    color: colors.brown,
  },
  voteBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: radius.pill,
  },
  voteBadgeYes: {
    backgroundColor: colors.palm,
  },
  voteBadgeNo: {
    backgroundColor: colors.sunset,
  },
  voteBadgeText: {
    fontFamily: fonts.headingBold,
    fontSize: 9.5,
  },
  voteBadgeTextYes: {
    color: colors.white,
  },
  voteBadgeTextNo: {
    color: colors.white,
  },
  modelPred: {
    fontFamily: fonts.headingBold,
    fontSize: 12,
    color: colors.brown,
  },
  confTrack: {
    height: 6,
    backgroundColor: colors.clothShade,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  confFill: {
    height: '100%',
    borderRadius: radius.pill,
  },
  modelConf: {
    fontFamily: fonts.latinBold,
    fontSize: 10.5,
    color: colors.saffron,
  },
  scoresCard: {
    width: '100%',
    backgroundColor: colors.white,
    borderWidth: border.width,
    borderColor: colors.brown,
    borderRadius: radius.md,
    padding: spacing.sm + 4,
    gap: spacing.xs,
    ...hardShadow(3),
  },
  distFilterRow: {
    gap: 6,
    paddingBottom: 4,
  },
  distChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.brown,
    backgroundColor: colors.cream,
  },
  distChipActive: {
    backgroundColor: colors.palm,
  },
  distChipText: {
    fontFamily: fonts.headingMedium,
    fontSize: 11,
    color: colors.brown,
  },
  distChipTextActive: {
    color: colors.white,
  },
  pressed: {
    opacity: 0.85,
  },
});

export default DiagnosisWorkbench;
