import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, useReducedMotion } from 'react-native-reanimated';

import { PLANT_DIAGNOSIS_STRINGS } from '@/constants/plant-diagnosis-i18n';
import { border, colors, fonts, hardShadow, radius, spacing } from '@/constants/uzhavu-theme';
import { useLanguage } from '@/hooks/use-language';
import type { SinglePredictionResult } from '@/services/plant-diagnosis';

import { ProbabilityBars } from './ProbabilityBars';

interface SingleResultCardProps {
  result: SinglePredictionResult;
  onOpenReport: () => void;
}

export function SingleResultCard({ result, onOpenReport }: SingleResultCardProps) {
  const { lang } = useLanguage();
  const s = PLANT_DIAGNOSIS_STRINGS[lang];
  const reducedMotion = useReducedMotion();
  const [showScores, setShowScores] = useState(false);

  const disease = s.classes[result.classId];
  const isHealthy = disease.type === 'healthy';

  return (
    <Animated.View
      entering={reducedMotion ? undefined : FadeInDown.duration(260)}
      style={styles.card}
    >
      {/* Top Eyebrow & Report Action */}
      <View style={styles.topRow}>
        <Text style={styles.eyebrow}>{s.singleResultEyebrow}</Text>
        <Pressable
          onPress={onOpenReport}
          accessibilityRole="button"
          style={({ pressed }) => [styles.reportBtn, pressed && styles.pressed]}
        >
          <Text style={styles.reportBtnText}>{s.exportReportBtn}</Text>
        </Pressable>
      </View>

      {/* Predicted Class Hero */}
      <View style={styles.heroBox}>
        <View style={styles.badgeRow}>
          <View
            style={[
              styles.catBadge,
              { backgroundColor: isHealthy ? colors.palm : colors.sunset },
            ]}
          >
            <Text style={styles.catBadgeText}>{s.categoryLabels[disease.type]}</Text>
          </View>
          <View style={styles.matchBadge}>
            <Text style={styles.matchBadgeText}>
              {result.confidence.toFixed(0)}% {s.confidenceLabel}
            </Text>
          </View>
        </View>

        <Text style={styles.diseaseName}>{disease.name}</Text>
        {disease.scientificName ? (
          <Text style={styles.scientific}>{disease.scientificName}</Text>
        ) : null}

        <Text style={styles.bodyText}>{disease.shortDescription}</Text>

        <Text style={styles.notice}>{s.aiPredictionNotice}</Text>
      </View>

      {/* Plain-Language Visual Cue & Symptoms */}
      <View style={styles.overviewBox}>
        <View style={styles.cueBox}>
          <Text style={styles.cueLabel}>{s.fieldVisualCueLabel}</Text>
          <Text style={styles.cueText}>{disease.fieldVisualCue}</Text>
          {disease.biologicalPathogen ? (
            <Text style={styles.pathogenText}>
              {s.pathogenLabel}: {disease.biologicalPathogen}
            </Text>
          ) : null}
        </View>

        <Text style={styles.subTitle}>{s.symptomsTitle}</Text>
        <View style={styles.symptomList}>
          {disease.symptoms.map((sym, i) => (
            <View key={i} style={styles.symptomRow}>
              <View style={styles.symptomDot} />
              <Text style={styles.symptomText}>{sym}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* Collapsible 8-Condition Score Breakdown */}
      <Pressable
        onPress={() => setShowScores((v) => !v)}
        accessibilityRole="button"
        style={({ pressed }) => [styles.scoresToggle, pressed && styles.pressed]}
      >
        <Text style={styles.scoresToggleText}>
          {showScores ? s.hideAllScoresToggle : s.seeAllScoresToggle}
        </Text>
        <Text style={styles.subtleTech}>
          {result.modelName} · {result.latencyMs.toFixed(0)} ms
        </Text>
      </Pressable>

      {showScores ? (
        <ProbabilityBars
          title={s.probabilitiesTitle}
          probabilities={result.probabilities}
          highlightClassName={result.className}
        />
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
    color: colors.saffron,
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
    gap: 6,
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
    marginTop: 2,
  },
  scientific: {
    fontFamily: fonts.bodyRegular,
    fontStyle: 'italic',
    fontSize: 12,
    color: colors.saffron,
  },
  bodyText: {
    fontFamily: fonts.bodyRegular,
    fontSize: 13,
    color: colors.brown,
    lineHeight: 20,
    marginTop: 2,
  },
  notice: {
    fontFamily: fonts.bodyRegular,
    fontSize: 11,
    color: colors.maroon,
    lineHeight: 16,
    marginTop: 2,
  },
  overviewBox: {
    gap: 8,
  },
  subTitle: {
    fontFamily: fonts.headingBold,
    fontSize: 13,
    color: colors.brown,
  },
  cueBox: {
    backgroundColor: '#F7FAF2',
    borderWidth: 1.5,
    borderColor: colors.palm,
    borderRadius: 10,
    padding: spacing.xs,
    gap: 3,
  },
  cueLabel: {
    fontFamily: fonts.headingBold,
    fontSize: 11,
    color: colors.palm,
  },
  cueText: {
    fontFamily: fonts.bodyRegular,
    fontSize: 12,
    color: colors.brown,
    lineHeight: 18,
  },
  pathogenText: {
    fontFamily: fonts.body,
    fontSize: 11,
    color: colors.saffron,
  },
  symptomList: {
    gap: 6,
  },
  symptomRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  symptomDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.sunset,
    marginTop: 6,
  },
  symptomText: {
    flex: 1,
    fontFamily: fonts.bodyRegular,
    fontSize: 12,
    color: colors.brown,
    lineHeight: 18,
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
  pressed: {
    opacity: 0.85,
  },
});
