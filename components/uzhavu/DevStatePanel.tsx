import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { border, colors, fonts, radius, spacing } from '@/constants/uzhavu-theme';
import type { AgentState } from '@/hooks/use-voice-agent';

const STATES: { key: AgentState; ta: string; en: string }[] = [
  { key: 'idle', ta: 'தயார்', en: 'Ready' },
  { key: 'listening', ta: 'கேட்கிறேன்', en: 'Listening' },
  { key: 'thinking', ta: 'யோசிக்கிறேன்', en: 'Thinking' },
  { key: 'speaking', ta: 'பேசுகிறேன்', en: 'Speaking' },
];

interface Props {
  visible: boolean;
  current: AgentState;
  onSelect: (state: AgentState) => void;
  onClose: () => void;
}

/** Hidden preview tool: long-press the wordmark to force any character state. */
export function DevStatePanel({ visible, current, onSelect, onClose }: Props) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="மூடு" />
        <View style={styles.card}>
          <Text style={styles.title}>Dev · Character states</Text>
          <Text style={styles.note}>Force a state to preview the animation.</Text>
          <View style={styles.grid}>
            {STATES.map((s) => {
              const active = s.key === current;
              return (
                <Pressable
                  key={s.key}
                  onPress={() => onSelect(s.key)}
                  accessibilityRole="button"
                  accessibilityLabel={`${s.en} நிலைக்கு மாற்று`}
                  style={[styles.btn, active && styles.btnActive]}
                >
                  <Text style={[styles.btnTa, active && styles.btnTaActive]}>{s.ta}</Text>
                  <Text style={[styles.btnEn, active && styles.btnEnActive]}>{s.en}</Text>
                </Pressable>
              );
            })}
          </View>
          <Pressable onPress={onClose} style={styles.close} accessibilityRole="button" accessibilityLabel="மூடு">
            <Text style={styles.closeText}>மூடு</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(58,26,12,0.45)',
    padding: spacing.lg,
  },
  card: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: colors.cream,
    borderWidth: border.width,
    borderColor: colors.brown,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  title: {
    fontFamily: fonts.latinBold,
    fontSize: 15,
    color: colors.brown,
  },
  note: {
    fontFamily: fonts.bodyRegular,
    fontSize: 12,
    color: colors.brown,
    opacity: 0.7,
    marginTop: 2,
    marginBottom: spacing.sm,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  btn: {
    width: '47%',
    minHeight: 56,
    justifyContent: 'center',
    paddingHorizontal: spacing.xs,
    backgroundColor: colors.white,
    borderWidth: border.width,
    borderColor: colors.brown,
    borderRadius: radius.sm,
  },
  btnActive: {
    backgroundColor: colors.sunset,
  },
  btnTa: {
    fontFamily: fonts.headingMedium,
    fontSize: 15,
    color: colors.brown,
  },
  btnTaActive: {
    color: colors.white,
  },
  btnEn: {
    fontFamily: fonts.latinBold,
    fontSize: 9,
    letterSpacing: 0.8,
    color: colors.saffron,
  },
  btnEnActive: {
    color: '#FFE8D2',
  },
  close: {
    marginTop: spacing.md,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: border.width,
    borderColor: colors.brown,
    borderRadius: radius.sm,
    backgroundColor: colors.white,
  },
  closeText: {
    fontFamily: fonts.heading,
    fontSize: 15,
    color: colors.brown,
  },
});

export default DevStatePanel;
