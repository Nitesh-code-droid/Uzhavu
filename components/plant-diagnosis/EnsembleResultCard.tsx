import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, useReducedMotion } from 'react-native-reanimated';

import { PLANT_DIAGNOSIS_STRINGS } from '@/constants/plant-diagnosis-i18n';
import { border, colors, fonts, hardShadow, radius, spacing } from '@/constants/uzhavu-theme';
import { useLanguage } from '@/hooks/use-language';
import type { EnsemblePredictionResult, ModelId } from '@/services/plant-diagnosis';

import { ProbabilityBars } from './ProbabilityBars';

interface EnsembleResultCardProps {
  result: EnsemblePredictionResult;
  onOpenReport: () => void;
}

export function EnsembleResultCard({ result, onOpenReport }: EnsembleResultCardProps) {
  const { lang } = useLanguage();
  const s = PLANT_DIAGNOSIS_STRINGS[lang];
  const reducedMotion = useReducedMotion();

  const [showScores, setShowScores] = useState(false);
  const [selectedDistKey, setSelectedDistKey] = useState<'consensus' | ModelId>('consensus');

  const { consensus, models } = result;
  const consensusClassId = consensus.consensusClassId ?? 'early_blight';
  const consensusDisease = s.classes[consensusClassId];
  const isHealthy = consensusDisease.type === 'healthy';

  const activeModel =
    selectedDistKey === 'consensus'
      ? null
      : models.find((m) => m.modelId === selectedDistKey) ?? null;

  const activeProbs = activeModel ? activeModel.probabilities : result.consensusProbabilities;
  const activeDistLabel = activeModel ? activeModel.modelName : s.consensusMeanOption;

  return (
    <Animated.View
      entering={reducedMotion ? undefined : FadeInDown.duration(260)}
      style={styles.card}
    >
      {/* Header Row */}
      <View style={styles.topRow}>
        <Text style={styles.eyebrow}>{s.ensembleResultEyebrow}</Text>
        <Pressable
          onPress={onOpenReport}
          accessibilityRole="button"
          style={({ pressed }) => [styles.reportBtn, pressed && styles.pressed]}
        >
          <Text style={styles.reportBtnText}>{s.exportReportBtn}</Text>
        </Pressable>
      </View>

      {/* Consensus Hero Card */}
      <View style={styles.heroBox}>
        <View style={styles.badgeRow}>
          <View
            style={[
              styles.catBadge,
              { backgroundColor: isHealthy ? colors.palm : colors.sunset },
            ]}
          >
            <Text style={styles.catBadgeText}>{s.categoryLabels[consensusDisease.type]}</Text>
          </View>
          <View style={styles.agreeBadge}>
            <Text style={styles.agreeBadgeText}>
              {consensus.agreementRatio} {s.agreementLabel}
            </Text>
          </View>
          <View style={styles.matchBadge}>
            <Text style={styles.matchBadgeText}>
              {consensus.averageConfidence.toFixed(0)}% {s.confidenceLabel}
            </Text>
          </View>
        </View>

        <Text style={styles.diseaseName}>{consensusDisease.name}</Text>
        {consensusDisease.scientificName ? (
          <Text style={styles.scientific}>{consensusDisease.scientificName}</Text>
        ) : null}

        <Text style={styles.bodyText}>{consensusDisease.shortDescription}</Text>

        {/* Visual 4-Expert Agreement Strip */}
        <View style={styles.agreementMeter}>
          {models.map((m) => {
            const agrees = m.className === consensus.consensusClassName;
            return (
              <View
                key={m.modelId}
                style={[
                  styles.agreeSegment,
                  agrees ? styles.agreeSegmentYes : styles.agreeSegmentNo,
                ]}
              >
                <Text
                  style={[
                    styles.agreeSegText,
                    agrees ? styles.agreeSegTextYes : styles.agreeSegTextNo,
                  ]}
                  numberOfLines={1}
                >
                  {m.modelName.replace('-Large', '')}
                </Text>
              </View>
            );
          })}
        </View>

        <Text style={styles.notice}>{s.aiPredictionNotice}</Text>
      </View>

      {/* Individual 4 Model Cards */}
      <View style={styles.modelsSection}>
        <Text style={styles.sectionTitle}>{s.individualModelsTitle}</Text>
        <View style={styles.modelGrid}>
          {models.map((m) => {
            const agrees = m.className === consensus.consensusClassName;
            const selected = selectedDistKey === m.modelId;
            const localizedPred = s.classes[m.classId].name;

            return (
              <Pressable
                key={m.modelId}
                onPress={() => {
                  setSelectedDistKey(m.modelId);
                  setShowScores(true);
                }}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                style={({ pressed }) => [
                  styles.modelCard,
                  agrees ? styles.modelCardAgree : styles.modelCardDiverge,
                  selected && showScores && styles.modelCardSelected,
                  pressed && styles.pressed,
                ]}
              >
                <View style={styles.modelTop}>
                  <Text style={styles.modelName}>{m.modelName}</Text>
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

                <Text style={styles.modelPred} numberOfLines={2}>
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

                <View style={styles.modelFooter}>
                  <Text style={styles.modelConf}>
                    {m.confidence.toFixed(0)}% {s.confidenceLabel}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Collapsible Full 8-Condition Scores & Technical Timing */}
      <Pressable
        onPress={() => setShowScores((v) => !v)}
        accessibilityRole="button"
        style={({ pressed }) => [styles.scoresToggle, pressed && styles.pressed]}
      >
        <Text style={styles.scoresToggleText}>
          {showScores ? s.hideAllScoresToggle : s.seeAllScoresToggle}
        </Text>
        <Text style={styles.subtleTech}>
          {consensus.fastestModel} · {consensus.totalLatencyMs.toFixed(0)} ms
        </Text>
      </Pressable>

      {showScores ? (
        <View style={styles.expandedDetails}>
          <View style={styles.summaryGrid}>
            <View style={styles.summaryCell}>
              <Text style={styles.cellLabel}>{s.fastestModelLabel}</Text>
              <Text style={styles.cellValue} numberOfLines={1}>
                {consensus.fastestModel} ({consensus.fastestLatencyMs.toFixed(1)} ms)
              </Text>
            </View>
            <View style={styles.summaryCell}>
              <Text style={styles.cellLabel}>{s.highestConfLabel}</Text>
              <Text style={styles.cellValue} numberOfLines={1}>
                {consensus.highestConfidenceModel} ({consensus.highestConfidence.toFixed(1)}%)
              </Text>
            </View>
          </View>

          <View style={styles.distControls}>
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
            {models.map((m) => {
              const active = selectedDistKey === m.modelId;
              return (
                <Pressable
                  key={m.modelId}
                  onPress={() => setSelectedDistKey(m.modelId)}
                  style={[styles.distChip, active && styles.distChipActive]}
                >
                  <Text style={[styles.distChipText, active && styles.distChipTextActive]}>
                    {m.modelName}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <ProbabilityBars
            title={s.showingDistributionFor(activeDistLabel)}
            probabilities={activeProbs}
            highlightClassName={
              activeModel ? activeModel.className : consensus.consensusClassName
            }
          />
        </View>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    backgroundColor: colors.white,
    borderWidth: border.width,
    borderColor: colors.brown,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.sm,
    ...hardShadow(3),
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  eyebrow: {
    fontFamily: fonts.latinBold,
    fontSize: 11,
    letterSpacing: 1,
    color: colors.palm,
  },
  reportBtn: {
    backgroundColor: colors.turmeric,
    borderWidth: 1.5,
    borderColor: colors.brown,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: 5,
  },
  reportBtnText: {
    fontFamily: fonts.headingBold,
    fontSize: 11,
    color: colors.brown,
  },
  heroBox: {
    backgroundColor: colors.cream,
    borderWidth: 1.5,
    borderColor: colors.brown,
    borderRadius: radius.sm,
    padding: spacing.sm,
    gap: 8,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  catBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.brown,
  },
  catBadgeText: {
    fontFamily: fonts.headingBold,
    fontSize: 11,
    color: colors.white,
  },
  agreeBadge: {
    backgroundColor: colors.turmeric,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.brown,
  },
  agreeBadgeText: {
    fontFamily: fonts.headingBold,
    fontSize: 11,
    color: colors.brown,
  },
  matchBadge: {
    backgroundColor: colors.waterLight,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.brown,
  },
  matchBadgeText: {
    fontFamily: fonts.headingBold,
    fontSize: 11,
    color: colors.brown,
  },
  diseaseName: {
    fontFamily: fonts.heading,
    fontSize: 22,
    color: colors.brown,
  },
  scientific: {
    fontFamily: fonts.bodyRegular,
    fontStyle: 'italic',
    fontSize: 12,
    color: colors.saffron,
    marginTop: -4,
  },
  bodyText: {
    fontFamily: fonts.bodyRegular,
    fontSize: 13,
    color: colors.brown,
    lineHeight: 20,
  },
  agreementMeter: {
    flexDirection: 'row',
    gap: 4,
  },
  agreeSegment: {
    flex: 1,
    paddingVertical: 5,
    paddingHorizontal: 4,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: colors.brown,
    alignItems: 'center',
  },
  agreeSegmentYes: {
    backgroundColor: colors.palm,
  },
  agreeSegmentNo: {
    backgroundColor: '#FFF4F1',
  },
  agreeSegText: {
    fontFamily: fonts.latinBold,
    fontSize: 10,
  },
  agreeSegTextYes: {
    color: colors.white,
  },
  agreeSegTextNo: {
    color: colors.maroon,
  },
  notice: {
    fontFamily: fonts.bodyRegular,
    fontSize: 11,
    color: colors.maroon,
    lineHeight: 16,
  },
  modelsSection: {
    gap: 6,
  },
  sectionTitle: {
    fontFamily: fonts.headingBold,
    fontSize: 14,
    color: colors.brown,
  },
  modelGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  modelCard: {
    width: '48.5%',
    borderWidth: border.width,
    borderColor: colors.brown,
    borderRadius: radius.sm,
    padding: spacing.xs,
    gap: 6,
  },
  modelCardAgree: {
    backgroundColor: colors.cream,
  },
  modelCardDiverge: {
    backgroundColor: '#FFF4F1',
  },
  modelCardSelected: {
    borderColor: colors.sunset,
    backgroundColor: '#FFF1DF',
  },
  modelTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.brown,
  },
  voteBadgeYes: {
    backgroundColor: colors.waterLight,
  },
  voteBadgeNo: {
    backgroundColor: colors.maroon,
  },
  voteBadgeText: {
    fontFamily: fonts.headingBold,
    fontSize: 9,
  },
  voteBadgeTextYes: {
    color: colors.brown,
  },
  voteBadgeTextNo: {
    color: colors.white,
  },
  modelPred: {
    fontFamily: fonts.headingMedium,
    fontSize: 12,
    color: colors.brown,
    minHeight: 34,
  },
  confTrack: {
    height: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.brown,
    overflow: 'hidden',
  },
  confFill: {
    height: '100%',
  },
  modelFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modelConf: {
    fontFamily: fonts.latinBold,
    fontSize: 12,
    color: colors.palm,
  },
  scoresToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: radius.sm,
    borderWidth: 1.5,
    borderColor: colors.clothShade,
    backgroundColor: colors.cream,
  },
  scoresToggleText: {
    fontFamily: fonts.headingMedium,
    fontSize: 12,
    color: colors.saffron,
  },
  subtleTech: {
    fontFamily: fonts.latin,
    fontSize: 11,
    color: colors.brown,
    opacity: 0.7,
  },
  expandedDetails: {
    gap: spacing.xs,
  },
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  summaryCell: {
    width: '48.5%',
    backgroundColor: colors.cream,
    borderWidth: 1.5,
    borderColor: colors.brown,
    borderRadius: 10,
    padding: spacing.xs,
  },
  cellLabel: {
    fontFamily: fonts.bodyRegular,
    fontSize: 10,
    color: colors.brown,
    opacity: 0.72,
  },
  cellValue: {
    fontFamily: fonts.latinBold,
    fontSize: 12,
    color: colors.brown,
    marginTop: 2,
  },
  distControls: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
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
