import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { colors, fonts } from '@/constants/uzhavu-theme';

/**
 * Brief launch moment: the turmeric sun disc springs in, the seven rays fade in
 * one by one, the letters settle, then the conversation screen takes over.
 *
 * The mark is rebuilt from plain views here so the whole build-up can be
 * animated; the top bar keeps the crisp SVG version.
 */

const MARK = 132;
const DISC = MARK * 0.62;
const SIDE_FONT = DISC * 0.95;
const HERO_FONT = SIDE_FONT * 1.4;
const RAY_LEN = MARK * 0.16;
const RAY_BOX = DISC + RAY_LEN * 2;
const RAY_COUNT = 7;

export function SplashOverlay({ onDone }: { onDone: () => void }) {
  const disc = useSharedValue(0);
  const rays = useSharedValue(0);
  const letters = useSharedValue(0);
  const fade = useSharedValue(1);

  useEffect(() => {
    disc.value = withSpring(1, { damping: 11, stiffness: 150, mass: 0.8 });
    rays.value = withDelay(240, withTiming(1, { duration: 760, easing: Easing.out(Easing.quad) }));
    letters.value = withDelay(120, withTiming(1, { duration: 320 }));
    fade.value = withDelay(
      1500,
      withTiming(0, { duration: 320, easing: Easing.in(Easing.quad) }, (finished) => {
        if (finished) runOnJS(onDone)();
      }),
    );

    // Safety net: the overlay must always unmount, even if the animation
    // callback is dropped by a web runtime.
    const fallback = setTimeout(onDone, 2100);
    return () => clearTimeout(fallback);
  }, [disc, fade, letters, onDone, rays]);

  const rootStyle = useAnimatedStyle(() => ({ opacity: fade.value }));

  const discStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 0.7 + disc.value * 0.3 }],
  }));

  const lettersStyle = useAnimatedStyle(() => ({ opacity: letters.value }));

  return (
    <Animated.View
      style={[StyleSheet.absoluteFill, styles.root, rootStyle]}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <View style={styles.mark}>
        {Array.from({ length: RAY_COUNT }).map((_, i) => (
          <Ray key={i} index={i} progress={rays} />
        ))}

        <Animated.View style={[styles.discWrap, discStyle]}>
          <View style={styles.discShadow} />
          <View style={styles.disc} />
          <Text style={styles.heroLetter} allowFontScaling={false}>
            ழ
          </Text>
        </Animated.View>

        <Animated.View style={[styles.sideLeft, lettersStyle]}>
          <Text style={styles.sideLetter} allowFontScaling={false}>
            உ
          </Text>
        </Animated.View>
        <Animated.View style={[styles.sideRight, lettersStyle]}>
          <Text style={styles.sideLetter} allowFontScaling={false}>
            வு
          </Text>
        </Animated.View>
      </View>

      <Animated.Text style={[styles.caption, lettersStyle]}>UZHAVU</Animated.Text>
    </Animated.View>
  );
}

function Ray({ index, progress }: { index: number; progress: SharedValue<number> }) {
  const angle = -73 + (146 / (RAY_COUNT - 1)) * index;

  const style = useAnimatedStyle(() => {
    const start = index * 0.1;
    return {
      opacity: interpolate(progress.value, [start, start + 0.22], [0, 1], 'clamp'),
      transform: [{ rotate: `${angle}deg` }],
    };
  });

  return (
    <Animated.View style={[styles.rayOrbit, style]} pointerEvents="none">
      <View style={styles.rayDash} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: {
    backgroundColor: colors.cream,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mark: {
    width: DISC + SIDE_FONT * 1.4,
    height: DISC + RAY_LEN,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rayOrbit: {
    position: 'absolute',
    width: RAY_BOX,
    height: RAY_BOX,
    alignItems: 'center',
  },
  rayDash: {
    width: MARK * 0.045,
    height: RAY_LEN * 0.62,
    borderRadius: MARK * 0.03,
    backgroundColor: colors.turmeric,
  },
  discWrap: {
    width: DISC,
    height: DISC,
    alignItems: 'center',
    justifyContent: 'center',
  },
  discShadow: {
    position: 'absolute',
    left: 5,
    top: 5,
    width: DISC,
    height: DISC,
    borderRadius: DISC / 2,
    backgroundColor: colors.brown,
  },
  disc: {
    position: 'absolute',
    width: DISC,
    height: DISC,
    borderRadius: DISC / 2,
    backgroundColor: colors.turmeric,
    borderWidth: 2.5,
    borderColor: colors.brown,
  },
  heroLetter: {
    fontFamily: fonts.heading,
    fontSize: HERO_FONT * 0.78,
    lineHeight: HERO_FONT,
    color: colors.sunset,
    textAlign: 'center',
    includeFontPadding: false,
  },
  sideLeft: {
    position: 'absolute',
    left: -SIDE_FONT * 0.52,
    top: DISC * 0.34,
  },
  sideRight: {
    position: 'absolute',
    right: -SIDE_FONT * 0.72,
    top: DISC * 0.34,
  },
  sideLetter: {
    fontFamily: fonts.heading,
    fontSize: SIDE_FONT * 0.78,
    lineHeight: SIDE_FONT,
    color: colors.brown,
    textAlign: 'center',
    includeFontPadding: false,
  },
  caption: {
    fontFamily: fonts.latinBold,
    fontSize: 12,
    letterSpacing: 6,
    color: colors.brown,
    textAlign: 'center',
    marginTop: 18,
  },
});
