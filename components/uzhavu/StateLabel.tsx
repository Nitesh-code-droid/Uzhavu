import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { STRINGS } from '@/constants/uzhavu-i18n';
import { colors, fonts, lineHeights } from '@/constants/uzhavu-theme';
import { useLanguage } from '@/hooks/use-language';
import type { AgentState } from '@/hooks/use-voice-agent';

/** Large state word in the chosen language with a small caption in the other one. */
export function StateLabel({ state }: { state: AgentState }) {
  const { lang, t } = useLanguage();
  const primary = t.state[state];
  const secondary = STRINGS[lang === 'ta' ? 'en' : 'ta'].state[state];

  return (
    <View
      style={styles.wrap}
      accessible
      accessibilityRole="header"
      accessibilityLabel={t.stateA11y(primary, secondary)}
    >
      <Animated.View key={`${state}-${lang}-p`} entering={FadeIn.duration(220)} exiting={FadeOut.duration(120)}>
        <Text style={styles.tamil} numberOfLines={1} adjustsFontSizeToFit>
          {primary}
        </Text>
      </Animated.View>
      <Animated.View key={`${state}-${lang}-s`} entering={FadeIn.duration(260)} exiting={FadeOut.duration(120)}>
        <Text style={lang === 'ta' ? styles.english : styles.secondaryTamil}>
          {lang === 'ta' ? secondary.toUpperCase() : secondary}
        </Text>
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
  secondaryTamil: {
    fontFamily: fonts.headingBold,
    fontSize: 11,
    color: colors.saffron,
    letterSpacing: 0.6,
    marginTop: 1,
    textAlign: 'center',
  },
});

export default StateLabel;
