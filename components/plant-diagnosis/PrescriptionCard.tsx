import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { PLANT_DIAGNOSIS_STRINGS } from '@/constants/plant-diagnosis-i18n';
import { border, colors, fonts, hardShadow, radius, spacing } from '@/constants/uzhavu-theme';
import { useLanguage } from '@/hooks/use-language';
import {
  buildAgronomicPrescription,
  type DiseaseClassId,
} from '@/services/plant-diagnosis';

interface PrescriptionCardProps {
  classId: DiseaseClassId;
  confidence: number;
}

export function PrescriptionCard({ classId, confidence }: PrescriptionCardProps) {
  const { lang } = useLanguage();
  const s = PLANT_DIAGNOSIS_STRINGS[lang];
  const rx = buildAgronomicPrescription(classId, confidence, lang);

  const sevColors =
    rx.severityLevel === 'Severe'
      ? { bg: colors.maroon, text: colors.white }
      : rx.severityLevel === 'Moderate'
        ? { bg: colors.sunset, text: colors.white }
        : { bg: colors.palm, text: colors.white };

  const renderBullets = (title: string, items: string[], accent: string) => (
    <View style={styles.section}>
      <Text style={[styles.sectionHeading, { color: accent }]}>{title}</Text>
      {items.map((item, idx) => (
        <View key={idx} style={styles.bulletRow}>
          <View style={[styles.bulletDot, { backgroundColor: accent }]} />
          <Text style={styles.bulletText}>{item}</Text>
        </View>
      ))}
    </View>
  );

  return (
    <View style={styles.card}>
      <View style={styles.topBar}>
        <View style={styles.header}>
          <Text style={styles.title}>{s.prescriptionTitle}</Text>
          <Text style={styles.subtitle}>{s.prescriptionSubtitle}</Text>
        </View>

        {/* Severity & Urgency Row */}
        <View style={styles.metaRow}>
          <View style={[styles.pill, { backgroundColor: sevColors.bg }]}>
            <Text style={[styles.pillText, { color: sevColors.text }]}>
              {s.severityLabel}: {s.severityMap[rx.severityLevel]}
            </Text>
          </View>
          <View style={styles.urgencyPill}>
            <Text style={styles.urgencyText}>
              {s.urgencyLabel}: {s.urgencyMap[rx.urgencyKey]}
            </Text>
          </View>
        </View>
      </View>

      {/* 2x2 Treatment Quadrant Grid */}
      <View style={styles.quadrantGrid}>
        {renderBullets(s.chemicalTitle, rx.chemicalTreatment, colors.saffron)}
        {renderBullets(s.biologicalTitle, rx.biologicalTreatment, colors.palm)}
        {renderBullets(s.culturalTitle, rx.culturalPractices, colors.brown)}
        {renderBullets(s.safetyTitle, rx.safetyPrecautions, colors.maroon)}
      </View>

      {/* Dosage & Disclaimer Side-by-Side Row */}
      <View style={styles.footerGrid}>
        <View style={styles.dosageBox}>
          <Text style={styles.dosageTitle}>{s.dosageTitle}</Text>
          <Text style={styles.dosageText}>{rx.dosageAdvice}</Text>
        </View>

        <View style={styles.disclaimerBox}>
          <Text style={styles.disclaimerTitle}>{s.agronomicDisclaimerTitle}</Text>
          <Text style={styles.disclaimerText}>{s.agronomicDisclaimerBody}</Text>
        </View>
      </View>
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
  topBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  header: {
    flexShrink: 1,
    gap: 1,
  },
  title: {
    fontFamily: fonts.headingBold,
    fontSize: 15.5,
    color: colors.brown,
  },
  subtitle: {
    fontFamily: fonts.bodyRegular,
    fontSize: 11.5,
    color: colors.brown,
    opacity: 0.78,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  pill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.brown,
  },
  pillText: {
    fontFamily: fonts.headingBold,
    fontSize: 10.5,
  },
  urgencyPill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.brown,
    backgroundColor: colors.turmeric,
  },
  urgencyText: {
    fontFamily: fonts.headingBold,
    fontSize: 10.5,
    color: colors.brown,
  },
  quadrantGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  section: {
    flexGrow: 1,
    flexBasis: '47%',
    minWidth: 220,
    backgroundColor: colors.cream,
    borderWidth: 1.5,
    borderColor: colors.clothShade,
    borderRadius: radius.sm,
    padding: spacing.xs + 4,
    gap: 5,
  },
  sectionHeading: {
    fontFamily: fonts.headingBold,
    fontSize: 12.5,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 7,
  },
  bulletDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginTop: 6,
  },
  bulletText: {
    flex: 1,
    fontFamily: fonts.bodyRegular,
    fontSize: 11.5,
    color: colors.brown,
    lineHeight: 17,
  },
  footerGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  dosageBox: {
    flexGrow: 1,
    flexBasis: '47%',
    minWidth: 220,
    backgroundColor: colors.waterLight,
    borderWidth: 1.5,
    borderColor: colors.brown,
    borderRadius: radius.sm,
    padding: spacing.sm,
    gap: 3,
  },
  dosageTitle: {
    fontFamily: fonts.headingBold,
    fontSize: 11.5,
    color: colors.brown,
  },
  dosageText: {
    fontFamily: fonts.bodyRegular,
    fontSize: 11.5,
    color: colors.brown,
    lineHeight: 17,
  },
  disclaimerBox: {
    flexGrow: 1,
    flexBasis: '47%',
    minWidth: 220,
    backgroundColor: '#FFF4F1',
    borderWidth: 1.5,
    borderColor: colors.maroon,
    borderRadius: radius.sm,
    padding: spacing.sm,
    gap: 3,
  },
  disclaimerTitle: {
    fontFamily: fonts.headingBold,
    fontSize: 11.5,
    color: colors.maroon,
  },
  disclaimerText: {
    fontFamily: fonts.bodyRegular,
    fontSize: 11,
    color: colors.brown,
    lineHeight: 16,
  },
});
