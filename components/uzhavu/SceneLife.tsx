import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { colors } from '@/constants/uzhavu-theme';

import { sceneGeometry } from './SunsetScene';

/**
 * Ambient life over the static sunset scene, drawn under the farmer:
 * a slow flock crossing the sky, a pair of crows flying the other way and a
 * soft shimmer on the river and channel. Everything runs on the UI thread
 * with long, calm timings so it never competes with the conversation.
 */

interface Props {
  width: number;
  height: number;
}

export function SceneLife({ width, height }: Props) {
  const unit = Math.min(1.6, Math.max(0.8, width / 400));

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <WaterShimmer width={width} height={height} />

      {/* Egret-like flock gliding right to left, high in the sky */}
      <Flight
        width={width}
        y={height * 0.14}
        durationMs={34000}
        startDelayMs={1500}
        restMs={9000}
        direction={-1}
        color={colors.flock}
        birds={[
          { dx: 0, dy: 0, size: 11 * unit },
          { dx: 18 * unit, dy: -7 * unit, size: 9 * unit },
          { dx: 20 * unit, dy: 8 * unit, size: 9.5 * unit },
          { dx: 36 * unit, dy: -13 * unit, size: 8 * unit },
          { dx: 38 * unit, dy: 15 * unit, size: 8 * unit },
        ]}
        flapMs={340}
      />

      {/* Two crows, lower and a little quicker, left to right */}
      <Flight
        width={width}
        y={height * 0.3}
        durationMs={22000}
        startDelayMs={14000}
        restMs={20000}
        direction={1}
        color={colors.crow}
        birds={[
          { dx: 0, dy: 0, size: 13 * unit },
          { dx: -26 * unit, dy: 9 * unit, size: 11.5 * unit },
        ]}
        flapMs={210}
      />
    </View>
  );
}

interface BirdSpec {
  dx: number;
  dy: number;
  size: number;
}

/** A group of birds that crosses the stage, rests off-screen, then crosses again. */
function Flight({
  width,
  y,
  durationMs,
  startDelayMs,
  restMs,
  direction,
  color,
  birds,
  flapMs,
}: {
  width: number;
  y: number;
  durationMs: number;
  startDelayMs: number;
  restMs: number;
  direction: 1 | -1;
  color: string;
  birds: BirdSpec[];
  flapMs: number;
}) {
  const progress = useSharedValue(0);
  const flap = useSharedValue(0);
  const span = 80;

  useEffect(() => {
    progress.value = withDelay(
      startDelayMs,
      withRepeat(
        withSequence(
          withTiming(1, { duration: durationMs, easing: Easing.linear }),
          withDelay(restMs, withTiming(0, { duration: 0 })),
        ),
        -1,
      ),
    );
    flap.value = withRepeat(withTiming(1, { duration: flapMs, easing: Easing.inOut(Easing.sin) }), -1, true);
    return () => {
      cancelAnimation(progress);
      cancelAnimation(flap);
    };
  }, [progress, flap, durationMs, startDelayMs, restMs, flapMs]);

  const groupStyle = useAnimatedStyle(() => {
    const from = direction < 0 ? width + span : -span;
    const to = direction < 0 ? -span * 1.5 : width + span;
    const x = from + (to - from) * progress.value;
    // Gentle rise and fall while gliding
    const bob = Math.sin(progress.value * Math.PI * 6) * 4;
    return {
      opacity: progress.value <= 0 || progress.value >= 1 ? 0 : 1,
      transform: [{ translateX: x }, { translateY: y + bob }, { scaleX: direction < 0 ? 1 : -1 }],
    };
  });

  return (
    <Animated.View style={[styles.flight, groupStyle]}>
      {birds.map((b, i) => (
        <Bird key={i} spec={b} color={color} flap={flap} phase={i % 2 === 1} />
      ))}
    </Animated.View>
  );
}

/** Two-frame flapping silhouette: wings raised, then wings swept down. */
function Bird({
  spec,
  color,
  flap,
  phase,
}: {
  spec: BirdSpec;
  color: string;
  flap: SharedValue<number>;
  phase: boolean;
}) {
  const w = spec.size * 2;
  const h = spec.size * 1.2;
  const up = useAnimatedStyle(() => {
    const v = phase ? 1 - flap.value : flap.value;
    return { opacity: v > 0.5 ? 1 : 0 };
  });
  const down = useAnimatedStyle(() => {
    const v = phase ? 1 - flap.value : flap.value;
    return { opacity: v > 0.5 ? 0 : 1 };
  });

  const box = { position: 'absolute' as const, left: spec.dx - w / 2, top: spec.dy - h / 2, width: w, height: h };
  return (
    <>
      <Animated.View style={[box, up]}>
        <Svg width={w} height={h} viewBox="-12 -8 24 12">
          {/* Wings up, body and head toward the left */}
          <Path
            d="M -11 -6 Q -6 -6.5 -1 0.5 Q 3 -7 11 -7.2 Q 4 -3 1.5 2.2 Q -0.5 2.6 -2.5 2 Q -5 -2.6 -11 -6 Z"
            fill={color}
          />
          <Path d="M -1.5 0.8 L -5 1.2 L -1.5 2 Z" fill={color} />
        </Svg>
      </Animated.View>
      <Animated.View style={[box, down]}>
        <Svg width={w} height={h} viewBox="-12 -8 24 12">
          {/* Wings swept down */}
          <Path
            d="M -10 3.4 Q -5 -0.4 -1 0.4 Q 3 -0.6 10 3.8 Q 4 1.4 1.5 2.4 Q -0.5 2.8 -2.5 2.2 Q -5 1.2 -10 3.4 Z"
            fill={color}
          />
          <Path d="M -1.5 0.8 L -5 1.2 L -1.5 2 Z" fill={color} />
        </Svg>
      </Animated.View>
    </>
  );
}

/** Light ripple dashes on the river and the channel, pulsing slowly out of phase. */
function WaterShimmer({ width, height }: Props) {
  const { horizon, riverBottom, channel: ch } = sceneGeometry(width, height);
  const a = useSharedValue(0);

  useEffect(() => {
    a.value = withRepeat(withTiming(1, { duration: 2600, easing: Easing.inOut(Easing.sin) }), -1, true);
    return () => cancelAnimation(a);
  }, [a]);

  const styleA = useAnimatedStyle(() => ({ opacity: 0.25 + a.value * 0.6 }));
  const styleB = useAnimatedStyle(() => ({ opacity: 0.85 - a.value * 0.6 }));

  const riverMid = (horizon + riverBottom) / 2;
  const riverH = riverBottom - horizon;
  const dashes = (offset: number) => {
    const out: string[] = [];
    for (let x = offset; x < width; x += 46) {
      const yy = riverMid + (((x / 46) | 0) % 2 === 0 ? -riverH * 0.18 : riverH * 0.18);
      out.push(`M ${x} ${yy} L ${x + 12} ${yy}`);
    }
    // Ripples along the channel, longer as it comes closer
    for (let t = 0.15 + (offset % 2 ? 0.12 : 0); t < 1; t += 0.24) {
      const yy = ch.top + (ch.bottom - ch.top) * t;
      const l = ch.topL + (ch.botL - ch.topL) * t;
      const r = ch.topR + (ch.botR - ch.topR) * t;
      const w = r - l;
      out.push(`M ${l + w * 0.3} ${yy} L ${l + w * 0.6} ${yy}`);
    }
    return out.join(' ');
  };

  return (
    <>
      <Animated.View style={[StyleSheet.absoluteFill, styleA]}>
        <Svg width={width} height={height}>
          <Path d={dashes(10)} stroke={colors.waterLight} strokeWidth={1.6} strokeLinecap="round" />
        </Svg>
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, styleB]}>
        <Svg width={width} height={height}>
          <Path d={dashes(33)} stroke={colors.waterLight} strokeWidth={1.6} strokeLinecap="round" />
        </Svg>
      </Animated.View>
    </>
  );
}

const styles = StyleSheet.create({
  flight: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: 1,
    height: 1,
  },
});

export default SceneLife;
