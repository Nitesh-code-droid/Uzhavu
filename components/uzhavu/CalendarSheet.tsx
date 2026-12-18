import { Ionicons } from '@expo/vector-icons';
import React, { useMemo, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { addDays, daysBetween, toIsoDate } from '@/constants/crop-api';
import { MONTH_NAMES, WEEKDAYS } from '@/constants/crop-i18n';
import type { Lang } from '@/constants/uzhavu-i18n';
import { border, colors, fonts, hardShadow, radius, spacing } from '@/constants/uzhavu-theme';

interface Props {
  visible: boolean;
  lang: Lang;
  value: Date;
  min: Date;
  max: Date;
  today: Date;
  closeLabel: string;
  onPick: (d: Date) => void;
  onClose: () => void;
}

/** Month-grid date picker (same on web, Android and iOS). */
export function CalendarSheet({ visible, lang, value, min, max, today, closeLabel, onPick, onClose }: Props) {
  const [cursor, setCursor] = useState(() => new Date(value.getFullYear(), value.getMonth(), 1));

  const cells = useMemo(() => {
    const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
    const offset = first.getDay();
    const count = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate();
    const out: (Date | null)[] = Array.from({ length: offset }, () => null);
    for (let d = 1; d <= count; d += 1) out.push(new Date(cursor.getFullYear(), cursor.getMonth(), d));
    while (out.length % 7) out.push(null);
    return out;
  }, [cursor]);

  const prevMonth = new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1);
  const nextMonth = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1);
  // Previous month is reachable if its last day is on or after `min`.
  const canPrev = daysBetween(min, addDays(cursor, -1)) >= 0;
  const canNext = daysBetween(nextMonth, max) >= 0;
  const valueIso = toIsoDate(value);
  const todayIso = toIsoDate(today);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.scrim} onPress={onClose} accessibilityLabel={closeLabel}>
        <Pressable style={styles.sheet} onPress={() => undefined}>
          <View style={styles.header}>
            <Pressable
              disabled={!canPrev}
              onPress={() => setCursor(prevMonth)}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel={MONTH_NAMES[lang][prevMonth.getMonth()]}
              style={!canPrev && styles.disabled}
            >
              <Ionicons name="chevron-back" size={24} color={colors.brown} />
            </Pressable>
            <Text style={styles.month}>
              {MONTH_NAMES[lang][cursor.getMonth()]} {cursor.getFullYear()}
            </Text>
            <Pressable
              disabled={!canNext}
              onPress={() => setCursor(nextMonth)}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel={MONTH_NAMES[lang][nextMonth.getMonth()]}
              style={!canNext && styles.disabled}
            >
              <Ionicons name="chevron-forward" size={24} color={colors.brown} />
            </Pressable>
          </View>

          <View style={styles.row}>
            {WEEKDAYS[lang].map((w, i) => (
              <Text key={`${w}${i}`} style={styles.weekday}>
                {w}
              </Text>
            ))}
          </View>

          <View style={styles.grid}>
            {cells.map((d, i) => {
              if (!d) return <View key={`e${i}`} style={styles.cell} />;
              const iso = toIsoDate(d);
              const out = daysBetween(min, d) < 0 || daysBetween(d, max) < 0;
              const selected = iso === valueIso;
              const isToday = iso === todayIso;
              return (
                <Pressable
                  key={iso}
                  disabled={out}
                  onPress={() => onPick(d)}
                  accessibilityRole="button"
                  accessibilityState={{ selected, disabled: out }}
                  accessibilityLabel={`${d.getDate()} ${MONTH_NAMES[lang][d.getMonth()]} ${d.getFullYear()}`}
                  style={styles.cell}
                >
                  <View style={[styles.day, isToday && styles.today, selected && styles.selected]}>
                    <Text style={[styles.dayText, out && styles.dayOut, selected && styles.selectedText]}>
                      {d.getDate()}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>

          <Pressable onPress={onClose} style={styles.close} accessibilityRole="button">
            <Text style={styles.closeText}>{closeLabel}</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: {
    flex: 1,
    backgroundColor: 'rgba(58,26,12,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.md,
  },
  sheet: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: colors.cream,
    borderRadius: radius.md,
    borderWidth: border.width,
    borderColor: colors.brown,
    padding: spacing.md,
    ...hardShadow(4),
  },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.sm },
  month: { fontFamily: fonts.headingBold, fontSize: 18, color: colors.brown },
  disabled: { opacity: 0.25 },
  row: { flexDirection: 'row' },
  weekday: {
    flex: 1,
    textAlign: 'center',
    fontFamily: fonts.headingMedium,
    fontSize: 12,
    color: colors.saffron,
    paddingVertical: 4,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: `${100 / 7}%`, aspectRatio: 1, alignItems: 'center', justifyContent: 'center' },
  day: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  today: { borderWidth: border.width, borderColor: colors.sunset },
  selected: { backgroundColor: colors.sunset, borderColor: colors.sunset },
  dayText: { fontFamily: fonts.latin, fontSize: 15, color: colors.brown },
  dayOut: { opacity: 0.25 },
  selectedText: { color: colors.white },
  close: {
    marginTop: spacing.sm,
    alignSelf: 'flex-end',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    borderWidth: border.width,
    borderColor: colors.brown,
    backgroundColor: colors.white,
  },
  closeText: { fontFamily: fonts.headingMedium, fontSize: 14, color: colors.brown },
});
