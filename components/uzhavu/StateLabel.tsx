import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { colors, fonts, lineHeights } from '@/constants/uzhavu-theme';
import type { AgentState } from '@/hooks/use-voice-agent';

const LABELS: Record<AgentState, { ta: string; en: string }> = {
  idle: { ta: 'தயார்', en: 'Ready' },
  listening: { ta: 'கேட்கிறேன்', en: 'Listening' },
  thinking: { ta: 'யோசிக்கிறேன்', en: 'Thinking' },
  speaking: { ta: 'பேசுகிறேன்', en: 'Speaking' },
};

/** Large Tamil state word with a small English caption underneath. */
export function StateLabel({ state }: { state: AgentState }) {
  const label = LABELS[state];

  return (
    <View
      style={styles.wrap}
      accessible
      accessibilityRole="header"
      accessibilityLabel={`நிலை: ${label.ta}, ${label.en}`}
    >
      <Animated.View key={`${state}-ta`} entering={FadeIn.duration(220)} exiting={FadeOut.duration(120)}>
        <Text style={styles.tamil} numberOfLines={1} adjustsFontSizeToFit>
          {label.ta}
        </Text>
      </Animated.View>
      <Animated.View key={`${state}-en`} entering={FadeIn.duration(260)} exiting={FadeOut.duration(120)}>
        <Text style={styles.english}>{label.en.toUpperCase()}</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  tamil: {
    fontFamily: fonts.heading,
    fontSize: 30,
    lineHeight: lineHeights.label,
    color: colors.brown,
    textAlign: 'center',
    letterSpacing: 0.2,
  },
  english: {
    fontFamily: fonts.latinBold,
    fontSize: 10,
    color: colors.saffron,
    letterSpacing: 2.4,
    marginTop: 1,
    textAlign: 'center',
  },
});

export default StateLabel;
