import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { border, colors, fonts, hardShadow, lineHeights, radius, spacing } from '@/constants/uzhavu-theme';
import { useLanguage } from '@/hooks/use-language';
import type { Speaker } from '@/hooks/use-voice-agent';

interface Props {
  caption: string;
  speaker: Speaker;
  highlightIndex: number;
  speaking: boolean;
  onOpenHistory: () => void;
  historyCount: number;
}

/**
 * Current line of the conversation. While the assistant speaks, each word is
 * highlighted in sync with the mocked TTS timer. The pull-up handle reveals
 * the full conversation.
 */
export function CaptionPanel({
  caption,
  speaker,
  highlightIndex,
  speaking,
  onOpenHistory,
  historyCount,
}: Props) {
  const { t } = useLanguage();
  const words = caption.split(' ').filter(Boolean);
  const isAssistant = speaker === 'assistant';

  return (
    <View style={styles.wrap}>
      <Pressable
        onPress={onOpenHistory}
        accessibilityRole="button"
        accessibilityLabel={t.openHistory}
        hitSlop={12}
        style={styles.handleHit}
      >
        <View style={styles.handleBar} />
      </Pressable>

      <View style={styles.panel}>
        <View style={styles.metaRow}>
          <View style={[styles.tag, isAssistant ? styles.tagAssistant : styles.tagUser]}>
            <Text style={[styles.tagText, isAssistant ? styles.tagTextOnOrange : styles.tagTextOnCream]}>
              {isAssistant ? 'Assistant' : 'You'}
            </Text>
          </View>
          <Pressable
            onPress={onOpenHistory}
            accessibilityRole="button"
            accessibilityLabel={t.historyButton(historyCount)}
            hitSlop={12}
            style={styles.historyBtn}
          >
            <Text style={styles.historyText}>{t.history}</Text>
            <ChevronUp />
          </Pressable>
        </View>

        <Text style={styles.caption} accessibilityLabel={caption}>
          {words.map((word, i) => {
            const active = speaking && i === highlightIndex;
            const done = speaking && i < highlightIndex;
            return (
              <Text
                key={`${word}-${i}`}
                style={[styles.word, done && styles.wordDone, active && styles.wordActive]}
              >
                {word}
                {i < words.length - 1 ? ' ' : ''}
              </Text>
            );
          })}
        </Text>
      </View>
    </View>
  );
}

function ChevronUp() {
  return (
    <Svg width={12} height={12} viewBox="0 0 12 12">
      <Path d="M 2 8 L 6 4 L 10 8" stroke={colors.brown} strokeWidth={1.8} fill="none" strokeLinecap="round" />
    </Svg>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
  },
  handleHit: {
    alignSelf: 'center',
    paddingVertical: spacing.xs,
    paddingHorizontal: 24,
    marginBottom: -spacing.xxs,
  },
  handleBar: {
    width: 44,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.brown,
    opacity: 0.28,
  },
  panel: {
    backgroundColor: colors.white,
    borderWidth: border.width,
    borderColor: colors.brown,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    ...hardShadow(3),
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  tag: {
    paddingHorizontal: spacing.xs,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: colors.brown,
  },
  tagAssistant: {
    backgroundColor: colors.sunset,
  },
  tagUser: {
    backgroundColor: colors.cream,
  },
  tagText: {
    fontFamily: fonts.latinBold,
    fontSize: 10,
    letterSpacing: 0.8,
  },
  tagTextOnOrange: {
    color: colors.white,
  },
  tagTextOnCream: {
    color: colors.brown,
  },
  historyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    minHeight: 24,
  },
  historyText: {
    fontFamily: fonts.headingMedium,
    fontSize: 12,
    color: colors.brown,
  },
  caption: {
    fontFamily: fonts.headingMedium,
    fontSize: 20,
    lineHeight: lineHeights.caption,
    color: colors.brown,
    textAlign: 'left',
  },
  word: {
    fontFamily: fonts.headingMedium,
    fontSize: 20,
    lineHeight: lineHeights.caption,
    color: colors.brown,
  },
  wordDone: {
    color: colors.saffron,
  },
  wordActive: {
    color: colors.sunset,
    fontFamily: fonts.heading,
  },
});

export default CaptionPanel;
