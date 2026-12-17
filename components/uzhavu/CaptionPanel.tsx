import React, { useEffect, useRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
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

/** How many caption lines the fixed-height box shows at once. */
const VISIBLE_LINES = 3;
const LINE = lineHeights.caption;

/**
 * Current line of the conversation in a fixed-height box. While the assistant
 * speaks, each word is highlighted in sync with the mocked TTS timer and the
 * box scrolls so the line being spoken stays in view (karaoke style). Longer
 * text can also be scrolled by hand. The pull-up handle reveals the full
 * conversation.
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

  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  /** Top offset of each word inside the scroll content, from onLayout. */
  const wordY = useRef<number[]>([]);
  const lastScrollY = useRef(0);
  const dragging = useRef(false);

  // New line on the panel: forget old word positions and start at the top.
  useEffect(() => {
    wordY.current = [];
    lastScrollY.current = 0;
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  }, [caption]);

  // Keep the spoken line on the second row, so the previous line stays visible above it.
  useEffect(() => {
    if (!speaking || highlightIndex < 0 || dragging.current) return;
    const y = wordY.current[highlightIndex];
    if (y === undefined) return;
    const target = Math.max(0, y - LINE);
    if (target === lastScrollY.current) return;
    lastScrollY.current = target;
    scrollRef.current?.scrollTo({ y: target, animated: true });
  }, [highlightIndex, speaking]);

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

        <ScrollView
          ref={scrollRef}
          style={styles.captionBox}
          contentContainerStyle={styles.captionContent}
          showsVerticalScrollIndicator
          nestedScrollEnabled
          onScrollBeginDrag={() => {
            dragging.current = true;
          }}
          onMomentumScrollEnd={() => {
            dragging.current = false;
          }}
          onScrollEndDrag={() => {
            dragging.current = false;
          }}
          accessible
          accessibilityLabel={caption}
        >
          {words.map((word, i) => {
            const active = speaking && i === highlightIndex;
            const done = speaking && i < highlightIndex;
            return (
              <Text
                key={`${word}-${i}`}
                onLayout={(e) => {
                  wordY.current[i] = e.nativeEvent.layout.y;
                }}
                style={[styles.word, done && styles.wordDone, active && styles.wordActive]}
              >
                {word}
              </Text>
            );
          })}
        </ScrollView>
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
  /** Fixed height: the box never grows with the answer, it scrolls instead. */
  captionBox: {
    height: LINE * VISIBLE_LINES,
  },
  captionContent: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: 6,
  },
  word: {
    fontFamily: fonts.headingMedium,
    fontSize: 20,
    lineHeight: LINE,
    height: LINE,
    color: colors.brown,
  },
  wordDone: {
    color: colors.saffron,
  },
  // Colour only: a bolder font would change the word's width and re-wrap the lines mid-sentence.
  wordActive: {
    color: colors.sunset,
  },
});

export default CaptionPanel;
