import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { WEATHER_STRINGS } from '@/constants/weather-i18n';
import { border, colors, fonts, hardShadow, radius, spacing } from '@/constants/uzhavu-theme';
import { useLanguage } from '@/hooks/use-language';

/**
 * Loading skeleton matching the Weather Dashboard layout and Uzhavu's flat tokens.
 */
export function WeatherSkeleton() {
  const { lang } = useLanguage();
  const wt = WEATHER_STRINGS[lang];
  const reducedMotion = useReducedMotion();
  const pulse = useSharedValue(0.55);

  useEffect(() => {
    if (reducedMotion) {
      cancelAnimation(pulse);
      pulse.value = 0.7;
      return;
    }
    pulse.value = withRepeat(
      withTiming(1, { duration: 900, easing: Easing.inOut(Easing.quad) }),
      -1,
      true,
    );
    return () => cancelAnimation(pulse);
  }, [pulse, reducedMotion]);

  const pulseStyle = useAnimatedStyle(() => ({
    opacity: pulse.value,
  }));

  return (
    <View style={styles.stack} accessibilityRole="progressbar" accessibilityLabel={wt.loadingWeather}>
      <View style={styles.heroSkeleton}>
        <Animated.View style={[styles.barShort, pulseStyle]} />
        <Animated.View style={[styles.barBig, pulseStyle]} />
        <Animated.View style={[styles.barMedium, pulseStyle]} />
        <Text style={styles.loadingHint}>{wt.loadingWeather}</Text>
      </View>

      <View style={styles.cardSkeleton}>
        <Animated.View style={[styles.barMedium, pulseStyle]} />
        <Animated.View style={[styles.barFull, pulseStyle]} />
        <Animated.View style={[styles.barFull, pulseStyle]} />
      </View>

      <View style={styles.cardSkeleton}>
        <Animated.View style={[styles.barShort, pulseStyle]} />
        <View style={styles.row}>
          <Animated.View style={[styles.chip, pulseStyle]} />
          <Animated.View style={[styles.chip, pulseStyle]} />
          <Animated.View style={[styles.chip, pulseStyle]} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stack: {
    width: '100%',
    gap: spacing.md,
  },
  heroSkeleton: {
    backgroundColor: colors.skyCream,
    borderWidth: border.width,
    borderColor: colors.brown,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.sm,
    ...hardShadow(3),
  },
  cardSkeleton: {
    backgroundColor: colors.white,
    borderWidth: border.width,
    borderColor: colors.brown,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.xs,
    ...hardShadow(2),
  },
  barShort: {
    width: '42%',
    height: 16,
    borderRadius: 6,
    backgroundColor: colors.clothShade,
  },
  barMedium: {
    width: '68%',
    height: 18,
    borderRadius: 6,
    backgroundColor: colors.clothShade,
  },
  barBig: {
    width: '36%',
    height: 52,
    borderRadius: 10,
    backgroundColor: colors.skyPeach,
  },
  barFull: {
    width: '100%',
    height: 14,
    borderRadius: 6,
    backgroundColor: colors.clothShade,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  chip: {
    flex: 1,
    height: 78,
    borderRadius: radius.sm,
    backgroundColor: colors.cream,
    borderWidth: 1.5,
    borderColor: colors.clothShade,
  },
  loadingHint: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: colors.brown,
    opacity: 0.75,
    marginTop: spacing.xxs,
  },
});

export default WeatherSkeleton;
