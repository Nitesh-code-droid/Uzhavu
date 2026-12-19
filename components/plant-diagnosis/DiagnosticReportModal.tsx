import React, { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { PLANT_DIAGNOSIS_STRINGS } from '@/constants/plant-diagnosis-i18n';
import { border, colors, fonts, hardShadow, radius, spacing } from '@/constants/uzhavu-theme';
import { useLanguage } from '@/hooks/use-language';
import {
  buildAgronomicPrescription,
  exportDiagnosticPdf,
  shareDiagnosticTextSummary,
  type DiagnosisResult,
  type DiseaseClassId,
} from '@/services/plant-diagnosis';

interface DiagnosticReportModalProps {
  visible: boolean;
  result: DiagnosisResult | null;
  imageUri: string | null;
  onClose: () => void;
}

export function DiagnosticReportModal({
  visible,
  result,
  imageUri,
  onClose,
}: DiagnosticReportModalProps) {
  const { lang } = useLanguage();
  const s = PLANT_DIAGNOSIS_STRINGS[lang];
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  if (!result) return null;

  const primaryClassId: DiseaseClassId =
    result.kind === 'single'
      ? result.classId
      : result.consensus.consensusClassId ?? 'early_blight';
  const confidence =
    result.kind === 'single'
      ? result.confidence
      : result.consensus.averageConfidence;
  const disease = s.classes[primaryClassId];
  const rx = buildAgronomicPrescription(primaryClassId, confidence, lang);
  const leafSrc = result.gradcamInputBase64 || imageUri;
  const gradcamSrc = result.gradcamOverlayBase64;

  const handlePrintPdf = async () => {
    setExporting(true);
    setExportError(null);
    try {
      await exportDiagnosticPdf(result, imageUri, lang);
    } catch (err: unknown) {
      setExportError(err instanceof Error ? err.message : 'PDF export failed');
    } finally {
      setExporting(false);
    }
  };

  const handleShareText = async () => {
    setExportError(null);
    try {
      await shareDiagnosticTextSummary(result, lang);
    } catch (err: unknown) {
      setExportError(err instanceof Error ? err.message : 'Share failed');
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.topBar}>
            <Text style={styles.topTitle} numberOfLines={1}>
              {s.reportModalTitle}
            </Text>
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              style={({ pressed }) => [styles.closeBtn, pressed && styles.pressed]}
            >
              <Text style={styles.closeBtnText}>{s.close}</Text>
            </Pressable>
          </View>

          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.headerCard}>
              <Text style={styles.eyebrow}>{s.eyebrow}</Text>
              <Text style={styles.diseaseName}>{disease.name}</Text>
              {disease.scientificName ? (
                <Text style={styles.scientific}>{disease.scientificName}</Text>
              ) : null}
              <Text style={styles.metaLine}>
                {s.confidenceLabel}: {confidence.toFixed(1)}%
                {result.kind === 'ensemble'
                  ? ` · ${s.agreementLabel}: ${result.consensus.agreementRatio}`
                  : ` · ${result.modelName} (${result.latencyMs.toFixed(2)} ms)`}
              </Text>
              <Text style={styles.metaTime}>
                {new Date(result.timestamp).toLocaleString()}
              </Text>
            </View>

            {leafSrc || gradcamSrc ? (
              <View style={styles.imagesRow}>
                {leafSrc ? (
                  <View style={styles.imageCol}>
                    <Image source={{ uri: leafSrc }} style={styles.reportImg} resizeMode="cover" />
                    <Text style={styles.imgLabel}>{s.splitOriginalLabel}</Text>
                  </View>
                ) : null}
                {gradcamSrc ? (
                  <View style={styles.imageCol}>
                    <Image source={{ uri: gradcamSrc }} style={styles.reportImg} resizeMode="cover" />
                    <Text style={styles.imgLabel}>{s.splitOverlayLabel}</Text>
                  </View>
                ) : null}
              </View>
            ) : null}

            {result.kind === 'ensemble' ? (
              <View style={styles.sectionBox}>
                <Text style={styles.sectionTitle}>{s.individualModelsTitle}</Text>
                {result.models.map((m) => (
                  <View key={m.modelId} style={styles.modelRow}>
                    <Text style={styles.modelName}>{m.modelName}</Text>
                    <Text style={styles.modelVal}>
                      {s.classes[m.classId].name} ({m.confidence.toFixed(1)}%)
                    </Text>
                  </View>
                ))}
              </View>
            ) : null}

            <View style={styles.sectionBox}>
              <Text style={styles.sectionTitle}>
                {s.prescriptionTitle} ({s.severityMap[rx.severityLevel]})
              </Text>
              <Text style={styles.subLine}>
                {s.urgencyLabel}: {s.urgencyMap[rx.urgencyKey]}
              </Text>
              <Text style={styles.groupLabel}>{s.chemicalTitle}</Text>
              {rx.chemicalTreatment.map((item, i) => (
                <Text key={i} style={styles.itemText}>
                  • {item}
                </Text>
              ))}
              <Text style={styles.groupLabel}>{s.biologicalTitle}</Text>
              {rx.biologicalTreatment.map((item, i) => (
                <Text key={i} style={styles.itemText}>
                  • {item}
                </Text>
              ))}
              <Text style={styles.groupLabel}>{s.culturalTitle}</Text>
              {rx.culturalPractices.map((item, i) => (
                <Text key={i} style={styles.itemText}>
                  • {item}
                </Text>
              ))}
              <Text style={styles.groupLabel}>{s.dosageTitle}</Text>
              <Text style={styles.itemText}>{rx.dosageAdvice}</Text>
              <Text style={styles.groupLabel}>{s.safetyTitle}</Text>
              {rx.safetyPrecautions.map((item, i) => (
                <Text key={i} style={styles.itemText}>
                  • {item}
                </Text>
              ))}
            </View>

            <View style={styles.disclaimer}>
              <Text style={styles.disclaimerTitle}>{s.agronomicDisclaimerTitle}</Text>
              <Text style={styles.disclaimerBody}>{s.agronomicDisclaimerBody}</Text>
            </View>

            {exportError ? <Text style={styles.errorText}>{exportError}</Text> : null}
          </ScrollView>

          <View style={styles.footerActions}>
            <Pressable
              onPress={handleShareText}
              style={({ pressed }) => [styles.footerBtn, styles.shareBtn, pressed && styles.pressed]}
            >
              <Text style={styles.shareBtnText}>{s.shareSummaryBtn}</Text>
            </Pressable>
            <Pressable
              onPress={handlePrintPdf}
              disabled={exporting}
              style={({ pressed }) => [styles.footerBtn, styles.pdfBtn, pressed && styles.pressed]}
            >
              {exporting ? (
                <ActivityIndicator size="small" color={colors.white} />
              ) : (
                <Text style={styles.pdfBtnText}>{s.printPdfBtn}</Text>
              )}
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(58,26,12,0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.md,
  },
  sheet: {
    width: '100%',
    maxWidth: 640,
    maxHeight: '90%',
    backgroundColor: colors.cream,
    borderWidth: border.width,
    borderColor: colors.brown,
    borderRadius: radius.md,
    overflow: 'hidden',
    ...hardShadow(5),
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.white,
    borderBottomWidth: border.width,
    borderBottomColor: colors.brown,
    gap: spacing.xs,
  },
  topTitle: {
    flex: 1,
    fontFamily: fonts.headingBold,
    fontSize: 15,
    color: colors.brown,
  },
  closeBtn: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 5,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.brown,
    backgroundColor: colors.cream,
  },
  closeBtnText: {
    fontFamily: fonts.headingBold,
    fontSize: 12,
    color: colors.brown,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.md,
    gap: spacing.sm,
  },
  headerCard: {
    backgroundColor: colors.white,
    borderWidth: border.width,
    borderColor: colors.brown,
    borderRadius: radius.sm,
    padding: spacing.sm,
    gap: 4,
  },
  eyebrow: {
    fontFamily: fonts.latinBold,
    fontSize: 10,
    letterSpacing: 1,
    color: colors.saffron,
  },
  diseaseName: {
    fontFamily: fonts.heading,
    fontSize: 19,
    color: colors.brown,
  },
  scientific: {
    fontFamily: fonts.bodyRegular,
    fontStyle: 'italic',
    fontSize: 12,
    color: colors.saffron,
  },
  metaLine: {
    fontFamily: fonts.headingMedium,
    fontSize: 12,
    color: colors.palm,
    marginTop: 2,
  },
  metaTime: {
    fontFamily: fonts.bodyRegular,
    fontSize: 11,
    color: colors.brown,
    opacity: 0.72,
  },
  imagesRow: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  imageCol: {
    flex: 1,
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.brown,
    borderRadius: radius.sm,
    padding: 6,
    alignItems: 'center',
    gap: 4,
  },
  reportImg: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: 6,
  },
  imgLabel: {
    fontFamily: fonts.headingMedium,
    fontSize: 11,
    color: colors.brown,
  },
  sectionBox: {
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.brown,
    borderRadius: radius.sm,
    padding: spacing.sm,
    gap: 4,
  },
  sectionTitle: {
    fontFamily: fonts.headingBold,
    fontSize: 14,
    color: colors.brown,
    marginBottom: 2,
  },
  modelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: colors.clothShade,
    paddingVertical: 4,
    gap: spacing.xs,
  },
  modelName: {
    fontFamily: fonts.latinBold,
    fontSize: 12,
    color: colors.brown,
  },
  modelVal: {
    flex: 1,
    textAlign: 'right',
    fontFamily: fonts.bodyRegular,
    fontSize: 12,
    color: colors.brown,
  },
  subLine: {
    fontFamily: fonts.headingMedium,
    fontSize: 12,
    color: colors.saffron,
  },
  groupLabel: {
    fontFamily: fonts.headingBold,
    fontSize: 12,
    color: colors.palm,
    marginTop: 6,
  },
  itemText: {
    fontFamily: fonts.bodyRegular,
    fontSize: 12,
    color: colors.brown,
    lineHeight: 18,
  },
  disclaimer: {
    backgroundColor: '#FFF4F1',
    borderWidth: 1.5,
    borderColor: colors.maroon,
    borderRadius: radius.sm,
    padding: spacing.sm,
    gap: 4,
  },
  disclaimerTitle: {
    fontFamily: fonts.headingBold,
    fontSize: 12,
    color: colors.maroon,
  },
  disclaimerBody: {
    fontFamily: fonts.bodyRegular,
    fontSize: 11,
    color: colors.brown,
    lineHeight: 17,
  },
  errorText: {
    fontFamily: fonts.bodyRegular,
    fontSize: 12,
    color: colors.maroon,
  },
  footerActions: {
    flexDirection: 'row',
    gap: spacing.xs,
    padding: spacing.sm,
    backgroundColor: colors.white,
    borderTopWidth: border.width,
    borderTopColor: colors.brown,
  },
  footerBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: radius.sm,
    borderWidth: border.width,
    borderColor: colors.brown,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shareBtn: {
    backgroundColor: colors.turmeric,
  },
  pdfBtn: {
    backgroundColor: colors.palm,
  },
  shareBtnText: {
    fontFamily: fonts.headingBold,
    fontSize: 13,
    color: colors.brown,
  },
  pdfBtnText: {
    fontFamily: fonts.headingBold,
    fontSize: 13,
    color: colors.white,
  },
  pressed: {
    opacity: 0.85,
  },
});
