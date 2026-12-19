import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { PLANT_DIAGNOSIS_STRINGS } from '@/constants/plant-diagnosis-i18n';
import { border, colors, fonts, hardShadow, radius, spacing } from '@/constants/uzhavu-theme';
import { useLanguage } from '@/hooks/use-language';
import type { DiagnosticHistoryEntry } from '@/services/plant-diagnosis';

interface HistorySectionProps {
  consentGranted: boolean;
  entries: DiagnosticHistoryEntry[];
  onToggleConsent: (granted: boolean) => void;
  onOpenEntry: (entry: DiagnosticHistoryEntry) => void;
  onDeleteEntry: (id: string) => void;
  onClearAll: () => void;
}

export function HistorySection({
  consentGranted,
  entries,
  onToggleConsent,
  onOpenEntry,
  onDeleteEntry,
  onClearAll,
}: HistorySectionProps) {
  const { lang } = useLanguage();
  const s = PLANT_DIAGNOSIS_STRINGS[lang];

  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <Text style={styles.title}>{s.historyTitle}</Text>
        <View style={styles.topActions}>
          {consentGranted ? (
            <Pressable
              onPress={() => onToggleConsent(false)}
              style={({ pressed }) => [styles.smallPill, pressed && styles.pressed]}
            >
              <Text style={styles.smallPillText}>{s.historyDisableBtn}</Text>
            </Pressable>
          ) : null}
          {entries.length > 0 ? (
            <Pressable
              onPress={onClearAll}
              style={({ pressed }) => [styles.smallPill, styles.dangerPill, pressed && styles.pressed]}
            >
              <Text style={styles.dangerPillText}>{s.historyClearBtn}</Text>
            </Pressable>
          ) : null}
        </View>
      </View>

      {/* Consent Banner */}
      {!consentGranted ? (
        <View style={styles.consentBox}>
          <Text style={styles.consentTitle}>{s.historyPrivacyTitle}</Text>
          <Text style={styles.consentBody}>{s.historyPrivacyBody}</Text>
          <Pressable
            onPress={() => onToggleConsent(true)}
            accessibilityRole="button"
            style={({ pressed }) => [styles.consentBtn, pressed && styles.pressed]}
          >
            <Text style={styles.consentBtnText}>{s.historyEnableBtn}</Text>
          </Pressable>
        </View>
      ) : null}

      {/* History Entries */}
      {entries.length === 0 ? (
        consentGranted ? <Text style={styles.emptyText}>{s.historyEmpty}</Text> : null
      ) : (
        <View style={styles.list}>
          {entries.map((entry) => {
            const disease = s.classes[entry.predictedClassId];
            const thumb = entry.thumbnailDataUrl || entry.imageUri;
            let dateLabel = entry.createdAt;
            try {
              dateLabel = new Date(entry.createdAt).toLocaleString(
                lang === 'ta' ? 'ta-IN' : 'en-IN',
                { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' },
              );
            } catch {
              // Keep raw string
            }

            return (
              <View key={entry.id} style={styles.entryCard}>
                {thumb ? (
                  <Image
                    source={{ uri: thumb }}
                    style={styles.thumb}
                    resizeMode="cover"
                  />
                ) : null}

                <View style={styles.entryInfo}>
                  <Text style={styles.entryDisease} numberOfLines={1}>
                    {disease.name}
                  </Text>
                  <Text style={styles.entryMeta} numberOfLines={1}>
                    {entry.modelName} · {entry.confidence.toFixed(1)}%
                    {entry.agreementRatio ? ` (${entry.agreementRatio})` : ''}
                  </Text>
                  <Text style={styles.entryDate}>{dateLabel}</Text>
                </View>

                <View style={styles.entryBtns}>
                  <Pressable
                    onPress={() => onOpenEntry(entry)}
                    style={({ pressed }) => [styles.openBtn, pressed && styles.pressed]}
                  >
                    <Text style={styles.openBtnText}>{s.historyReopenBtn}</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => onDeleteEntry(entry.id)}
                    style={({ pressed }) => [styles.delBtn, pressed && styles.pressed]}
                  >
                    <Text style={styles.delBtnText}>{s.historyDeleteBtn}</Text>
                  </Pressable>
                </View>
              </View>
            );
          })}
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
    padding: spacing.md,
    gap: spacing.sm,
    ...hardShadow(3),
  },
  topRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.xs,
  },
  title: {
    fontFamily: fonts.headingBold,
    fontSize: 16,
    color: colors.brown,
  },
  topActions: {
    flexDirection: 'row',
    gap: 6,
  },
  smallPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.brown,
    backgroundColor: colors.cream,
  },
  smallPillText: {
    fontFamily: fonts.headingMedium,
    fontSize: 11,
    color: colors.brown,
  },
  dangerPill: {
    backgroundColor: '#FFF4F1',
    borderColor: colors.maroon,
  },
  dangerPillText: {
    fontFamily: fonts.headingMedium,
    fontSize: 11,
    color: colors.maroon,
  },
  consentBox: {
    backgroundColor: colors.cream,
    borderWidth: 1.5,
    borderColor: colors.brown,
    borderRadius: radius.sm,
    padding: spacing.sm,
    gap: 6,
  },
  consentTitle: {
    fontFamily: fonts.headingBold,
    fontSize: 13,
    color: colors.brown,
  },
  consentBody: {
    fontFamily: fonts.bodyRegular,
    fontSize: 12,
    color: colors.brown,
    opacity: 0.84,
    lineHeight: 18,
  },
  consentBtn: {
    alignSelf: 'flex-start',
    backgroundColor: colors.palm,
    borderWidth: 1.5,
    borderColor: colors.brown,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: 7,
    marginTop: 2,
  },
  consentBtnText: {
    fontFamily: fonts.headingBold,
    fontSize: 12,
    color: colors.white,
  },
  emptyText: {
    fontFamily: fonts.bodyRegular,
    fontSize: 12,
    color: colors.brown,
    opacity: 0.7,
  },
  list: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  entryCard: {
    flexGrow: 1,
    flexBasis: '47%',
    minWidth: 230,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.cream,
    borderWidth: 1.5,
    borderColor: colors.brown,
    borderRadius: radius.sm,
    padding: spacing.xs,
  },
  thumb: {
    width: 52,
    height: 52,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: colors.brown,
    backgroundColor: colors.clothShade,
  },
  entryInfo: {
    flex: 1,
    gap: 2,
  },
  entryDisease: {
    fontFamily: fonts.headingBold,
    fontSize: 13,
    color: colors.brown,
  },
  entryMeta: {
    fontFamily: fonts.latin,
    fontSize: 11,
    color: colors.saffron,
  },
  entryDate: {
    fontFamily: fonts.bodyRegular,
    fontSize: 10,
    color: colors.brown,
    opacity: 0.7,
  },
  entryBtns: {
    gap: 4,
  },
  openBtn: {
    backgroundColor: colors.turmeric,
    borderWidth: 1.5,
    borderColor: colors.brown,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
    alignItems: 'center',
  },
  openBtnText: {
    fontFamily: fonts.headingBold,
    fontSize: 11,
    color: colors.brown,
  },
  delBtn: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.maroon,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 3,
    alignItems: 'center',
  },
  delBtnText: {
    fontFamily: fonts.headingMedium,
    fontSize: 10,
    color: colors.maroon,
  },
  pressed: {
    opacity: 0.85,
  },
});
