import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { PLANT_DIAGNOSIS_STRINGS } from '@/constants/plant-diagnosis-i18n';
import { colors, fonts, radius, spacing } from '@/constants/uzhavu-theme';
import { useLanguage } from '@/hooks/use-language';
import type { ClassProbability, DiseaseClassId } from '@/services/plant-diagnosis';

interface ProbabilityBarsProps {
  title: string;
  probabilities: ClassProbability[];
  highlightClassName?: string;
}

export function ProbabilityBars({
  title,
  probabilities,
  highlightClassName,
}: ProbabilityBarsProps) {
  const { lang } = useLanguage();
  const s = PLANT_DIAGNOSIS_STRINGS[lang];

  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>{title}</Text>
      <View style={styles.list}>
        {probabilities.map((item, idx) => {
          const isTop = highlightClassName
            ? item.className.toLowerCase() === highlightClassName.toLowerCase()
            : idx === 0;
          const localizedName =
            item.classId && item.classId in s.classes
              ? s.classes[item.classId as DiseaseClassId].name
              : item.className;

          const barWidth = Math.max(2, Math.min(100, item.probability));
          const fillColor = isTop
            ? item.type === 'healthy'
              ? colors.palm
              : colors.sunset
            : colors.water;

          return (
            <View key={`${item.className}-${idx}`} style={styles.row}>
              <View style={styles.labelRow}>
                <Text
                  style={[styles.className, isTop && styles.classNameTop]}
                  numberOfLines={1}
                >
                  {localizedName}
                </Text>
                <Text style={[styles.pct, isTop && styles.pctTop]}>
                  {item.probability.toFixed(1)}%
                </Text>
              </View>
              <View style={styles.track}>
                <View
                  style={[
                    styles.fill,
                    { width: `${barWidth}%`, backgroundColor: fillColor },
                  ]}
                />
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: spacing.xs,
    backgroundColor: colors.cream,
    borderWidth: 1.5,
    borderColor: colors.brown,
    borderRadius: radius.sm,
    padding: spacing.sm,
  },
  title: {
    fontFamily: fonts.headingBold,
    fontSize: 13,
    color: colors.brown,
  },
  list: {
    gap: 8,
  },
  row: {
    gap: 4,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.xs,
  },
  className: {
    flex: 1,
    fontFamily: fonts.bodyRegular,
    fontSize: 12,
    color: colors.brown,
  },
  classNameTop: {
    fontFamily: fonts.headingBold,
    color: colors.brown,
  },
  pct: {
    fontFamily: fonts.latin,
    fontSize: 12,
    color: colors.brown,
    opacity: 0.8,
  },
  pctTop: {
    fontFamily: fonts.latinBold,
    color: colors.saffron,
    opacity: 1,
  },
  track: {
    height: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.brown,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
  },
});
