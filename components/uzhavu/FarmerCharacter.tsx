import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';

import { colors } from '@/constants/uzhavu-theme';
import type { AgentState } from '@/hooks/use-voice-agent';

/**
 * Flat vector uzhavar built from layered SVG parts and animated with a small
 * rotation rig (shoulders + elbows + head). Flat fills only, one shade per
 * colour for folds, no gradients and no shadows.
 *
 * Design canvas is 300 x 470 units, scaled to the measured scene box.
 */

interface Props {
  state: AgentState;
  amplitude: SharedValue<number>;
  width: number;
  height: number;
}

const DESIGN_W = 300;
const DESIGN_H = 470;

const POSES: Record<AgentState, { aL: number; eL: number; aR: number; eR: number; tilt: number; nod: number }> = {
  idle: { aL: 8, eL: 0, aR: -8, eR: 0, tilt: 0, nod: 0 },
  // Hand cupped behind the ear
  listening: { aL: -160, eL: -26, aR: 6, eR: 0, tilt: 5, nod: 3 },
  // Right hand at the chin
  thinking: { aL: 9, eL: 0, aR: 124, eR: 24, tilt: -7, nod: -2 },
  // Slow explaining gesture
  speaking: { aL: 9, eL: 0, aR: -54, eR: -36, tilt: 0, nod: 0 },
};

const POSE_MS = 300;

export function FarmerCharacter({ state, amplitude, width, height }: Props) {
  const s = Math.min(width / DESIGN_W, height / DESIGN_H);
  const boxW = DESIGN_W * s;
  const boxH = DESIGN_H * s;

  const armL = useSharedValue(POSES.idle.aL);
  const elbowL = useSharedValue(POSES.idle.eL);
  const armR = useSharedValue(POSES.idle.aR);
  const elbowR = useSharedValue(POSES.idle.eR);
  const tilt = useSharedValue(0);
  const nod = useSharedValue(0);
  const breathe = useSharedValue(0);
  const eyeOpen = useSharedValue(1);
  const pupilX = useSharedValue(0);
  const pupilY = useSharedValue(0);
  const mouth = useSharedValue(0);
  const tail = useSharedValue(0);
  const ripple = useSharedValue(0);
  const leaf = useSharedValue(0);
  const greeting = useSharedValue(0);

  /* Breathing + blinking run in every state. */
  useEffect(() => {
    breathe.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 2100, easing: Easing.inOut(Easing.quad) }),
        withTiming(0, { duration: 2100, easing: Easing.inOut(Easing.quad) }),
      ),
      -1,
      false,
    );
    eyeOpen.value = withRepeat(
      withDelay(
        3200,
        withSequence(
          withTiming(0.08, { duration: 80 }),
          withTiming(1, { duration: 130 }),
          withDelay(2600, withTiming(1, { duration: 60 })),
        ),
      ),
      -1,
      false,
    );
    tail.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 2600, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 2600, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      false,
    );
    leaf.value = withRepeat(
      withTiming(1, { duration: 1200, easing: Easing.linear }),
      -1,
      false,
    );
    return () => {
      cancelAnimation(breathe);
      cancelAnimation(eyeOpen);
      cancelAnimation(tail);
      cancelAnimation(leaf);
    };
  }, [breathe, eyeOpen, leaf, tail]);

  /* Small welcoming raise on first load. */
  useEffect(() => {
    greeting.value = withSequence(
      withDelay(
        500,
        withTiming(1, { duration: 420, easing: Easing.out(Easing.quad) }),
      ),
      withDelay(500, withTiming(0, { duration: 520, easing: Easing.inOut(Easing.quad) })),
    );
  }, [greeting]);

  /* Pose transitions. */
  useEffect(() => {
    const p = POSES[state];
    armL.value = withTiming(p.aL, { duration: POSE_MS });
    elbowL.value = withTiming(p.eL, { duration: POSE_MS });
    armR.value = withTiming(p.aR, { duration: POSE_MS });
    elbowR.value = withTiming(p.eR, { duration: POSE_MS });
    tilt.value = withTiming(p.tilt, { duration: POSE_MS });
    nod.value = withTiming(p.nod, { duration: POSE_MS });
  }, [armL, armR, elbowL, elbowR, nod, state, tilt]);

  /* State-specific idle motion. */
  useEffect(() => {
    cancelAnimation(mouth);
    cancelAnimation(pupilX);
    cancelAnimation(pupilY);
    cancelAnimation(ripple);

    if (state === 'speaking') {
      mouth.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 220 }),
          withTiming(0.15, { duration: 240 }),
        ),
        -1,
        true,
      );
    } else {
      mouth.value = withTiming(0, { duration: 200 });
    }

    if (state === 'thinking') {
      pupilX.value = withTiming(3.4, { duration: 260 });
      pupilY.value = withTiming(-3.2, { duration: 260 });
    } else if (state === 'listening') {
      pupilX.value = withTiming(0, { duration: 260 });
      pupilY.value = withTiming(0.4, { duration: 260 });
    } else {
      pupilX.value = withTiming(0, { duration: 260 });
      pupilY.value = withTiming(0, { duration: 260 });
    }

    if (state === 'listening') {
      ripple.value = withRepeat(
        withTiming(1, { duration: 1700, easing: Easing.out(Easing.quad) }),
        -1,
        false,
      );
    } else {
      ripple.value = withTiming(0, { duration: 220 });
    }
  }, [mouth, pupilX, pupilY, ripple, state]);

  const headStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: interpolate(breathe.value, [0, 1], [0, -1.5 * s]) },
      { rotate: `${tilt.value + Math.sin(nod.value) * 0.6}deg` },
    ],
  }));

  const torsoStyle = useAnimatedStyle(() => ({
    transform: [{ scaleY: interpolate(breathe.value, [0, 1], [1, 1.012]) }],
  }));

  const tailStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${interpolate(tail.value, [0, 1], [-3.5, 3.5])}deg` }],
  }));

  const leftArmStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${armL.value + greeting.value * -78}deg` }],
  }));
  const leftElbowStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${elbowL.value + greeting.value * -30}deg` }],
  }));
  const rightArmStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${armR.value}deg` }],
  }));
  const rightElbowStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${elbowR.value}deg` }],
  }));

  const eyeStyle = useAnimatedStyle(() => ({
    transform: [{ scaleY: eyeOpen.value }],
    opacity: interpolate(eyeOpen.value, [0.08, 0.2], [0.35, 1], 'clamp'),
  }));

  const pupilStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: pupilX.value * s },
      { translateY: pupilY.value * s },
    ],
  }));

  const mouthStyle = useAnimatedStyle(() => {
    const open = interpolate(amplitude.value, [0, 1], [0, 1]);
    const v = state === 'speaking' ? Math.max(0.25, open * mouth.value + 0.2) : 0.12;
    return { transform: [{ scaleY: v }, { scaleX: interpolate(v, [0, 1], [1, 0.82]) }] };
  });

  const rippleStyle = useAnimatedStyle(() => ({
    opacity: state === 'listening' ? interpolate(ripple.value, [0, 0.15, 1], [0, 0.7, 0]) : 0,
    transform: [
      { scale: interpolate(ripple.value, [0, 1], [0.55, 1.5]) * (0.9 + amplitude.value * 0.3) },
    ],
  }));

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel="உழவன் நண்பன் படம்"
      style={[styles.canvas, { width: boxW, height: boxH }]}
    >
      {/* Ear / mic ripples behind the head */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.abs,
          { left: 96 * s, top: 40 * s, width: 130 * s, height: 130 * s },
          rippleStyle,
        ]}
      >
        <Svg viewBox="0 0 130 130" width="100%" height="100%">
          <Circle cx={65} cy={65} r={40} fill="none" stroke={colors.sunset} strokeWidth={3} />
          <Circle
            cx={65}
            cy={65}
            r={52}
            fill="none"
            stroke={colors.turmeric}
            strokeWidth={3}
            opacity={0.8}
          />
          <Circle
            cx={65}
            cy={65}
            r={62}
            fill="none"
            stroke={colors.saffron}
            strokeWidth={2}
            opacity={0.5}
          />
        </Svg>
      </Animated.View>

      {/* Thought paddy grains above the head */}
      <ThoughtLeaves state={state} progress={leaf} s={s} />

      {/* Torso: shirt, vesthi and angavastram tail */}
      <Animated.View
        style={[styles.abs, { left: 44 * s, top: 158 * s, width: 212 * s, height: 312 * s }, torsoStyle]}
      >
        <Svg viewBox="0 0 212 312" width="100%" height="100%">
          {/* neck shadow */}
          <Rect x={92} y={0} width={28} height={16} fill={colors.skinShade} />

          {/* shirt */}
          <Path
            d="M 66 12 q 40 -14 80 0 l 24 34 q 8 22 6 56 l -4 96 q -52 12 -132 0 l -4 -92 q -2 -38 8 -62 z"
            fill={colors.cloth}
          />
          {/* shirt fold */}
          <Path d="M 74 26 q 12 40 8 90" stroke={colors.clothShade} strokeWidth={4} fill="none" />
          <Path d="M 140 26 q -10 44 -8 92" stroke={colors.clothShade} strokeWidth={3} fill="none" />
          {/* mandarin collar */}
          <Path d="M 96 8 q 10 10 20 0 l 4 10 q -12 10 -28 0 z" fill={colors.clothShade} />
          {/* half sleeve edges */}
          <Path d="M 66 14 q -16 6 -22 22 l 12 8 q 6 -14 14 -18 z" fill={colors.clothShade} />
          <Path d="M 146 14 q 16 6 22 22 l -12 8 q -6 -14 -14 -18 z" fill={colors.clothShade} />

          {/* vesthi */}
          <Path d="M 40 196 q 66 12 132 0 l 6 116 l -144 0 z" fill={colors.cloth} />
          {/* temple border stripe: maroon under orange */}
          <Rect x={40} y={206} width={132} height={7} fill={colors.maroon} />
          <Rect x={40} y={215} width={132} height={5} fill={colors.sunset} />
          <Rect x={40} y={222} width={132} height={2} fill={colors.turmeric} />
          {/* vesthi folds */}
          <Path d="M 96 232 q -4 40 4 78" stroke={colors.clothShade} strokeWidth={4} fill="none" />
          <Path d="M 118 234 q -2 40 2 78" stroke={colors.clothShade} strokeWidth={3} fill="none" />
        </Svg>
      </Animated.View>

      {/* Angavastram tail resting on the shoulder, sways gently */}
      <Animated.View
        style={[
          styles.abs,
          { left: 96 * s, top: 156 * s, width: 46 * s, height: 92 * s, transformOrigin: '26px 2px' },
          tailStyle,
        ]}
      >
        <Svg viewBox="0 0 46 92" width="100%" height="100%">
          <Path
            d="M 18 0 q 16 6 18 22 q 2 20 -6 42 l -4 26 l -16 -4 l 4 -24 q 4 -20 2 -36 q -1 -14 -10 -20 z"
            fill={colors.cloth}
          />
          <Path d="M 18 6 q 12 8 12 22" stroke={colors.clothShade} strokeWidth={3} fill="none" />
          <Path d="M 6 80 q 14 6 20 2" stroke={colors.sunset} strokeWidth={3} fill="none" />
        </Svg>
      </Animated.View>

      {/* Left arm (viewer left) */}
      <Animated.View
        style={[
          styles.arm,
          { left: 44 * s, top: 170 * s, width: 48 * s, height: 96 * s },
          leftArmStyle,
        ]}
      >
        <Svg viewBox="0 0 48 96" width="100%" height="100%">
          <Path d="M 8 2 q 18 -6 30 4 l 4 82 q -18 8 -34 0 z" fill={colors.cloth} />
          <Path d="M 10 70 q 16 6 30 0 l 2 14 q -18 8 -34 0 z" fill={colors.clothShade} />
        </Svg>
        <Animated.View
          style={[
            styles.abs,
            { left: 6 * s, top: 66 * s, width: 34 * s, height: 96 * s, transformOrigin: `${17}px ${6}px` },
            leftElbowStyle,
          ]}
        >
          <Svg viewBox="0 0 34 96" width="100%" height="100%">
            <Path d="M 8 4 q 12 -4 20 2 l -2 54 q -8 6 -16 0 z" fill={colors.skin} />
            <Path d="M 9 30 q 9 4 18 0" stroke={colors.skinShade} strokeWidth={3} fill="none" />
            {/* hand */}
            <Path
              d="M 3 52 q 14 -6 28 0 q 4 14 -2 24 q -12 8 -24 0 q -6 -10 -2 -24 z"
              fill={colors.skin}
            />
            <Path d="M 12 70 q 10 3 20 0" stroke={colors.skinShade} strokeWidth={2.5} fill="none" />
          </Svg>
        </Animated.View>
      </Animated.View>

      {/* Right arm (viewer right) */}
      <Animated.View
        style={[
          styles.arm,
          { left: 208 * s, top: 170 * s, width: 48 * s, height: 96 * s, transformOrigin: '24px 6px' },
          rightArmStyle,
        ]}
      >
        <Svg viewBox="0 0 48 96" width="100%" height="100%">
          <Path d="M 10 6 q 14 -8 30 -2 l -2 84 q -16 8 -32 0 z" fill={colors.cloth} />
          <Path d="M 8 70 q 16 6 30 0 l -2 14 q -16 8 -30 0 z" fill={colors.clothShade} />
        </Svg>
        <Animated.View
          style={[
            styles.abs,
            { left: 8 * s, top: 66 * s, width: 34 * s, height: 96 * s, transformOrigin: '17px 6px' },
            rightElbowStyle,
          ]}
        >
          <Svg viewBox="0 0 34 96" width="100%" height="100%">
            <Path d="M 8 4 q 12 -4 20 2 l -2 54 q -8 6 -16 0 z" fill={colors.skin} />
            <Path d="M 9 30 q 9 4 18 0" stroke={colors.skinShade} strokeWidth={3} fill="none" />
            <Path
              d="M 3 52 q 14 -6 28 0 q 4 14 -2 24 q -12 8 -24 0 q -6 -10 -2 -24 z"
              fill={colors.skin}
            />
            <Path d="M 12 70 q 10 3 20 0" stroke={colors.skinShade} strokeWidth={2.5} fill="none" />
          </Svg>
        </Animated.View>
      </Animated.View>

      {/* Head */}
      <Animated.View
        style={[styles.abs, { left: 75 * s, top: 22 * s, width: 150 * s, height: 152 * s }, headStyle]}
      >
        <Svg viewBox="0 0 150 152" width="100%" height="100%">
          {/* neck */}
          <Path d="M 62 112 q 13 10 26 0 l 2 34 q -15 8 -30 0 z" fill={colors.skinShade} />
          {/* ears */}
          <Circle cx={21} cy={78} r={10} fill={colors.skin} />
          <Circle cx={129} cy={78} r={10} fill={colors.skin} />
          {/* face */}
          <Ellipse cx={75} cy={70} rx={52} ry={55} fill={colors.skin} />
          {/* turban: white angavastram wrap */}
          <Path
            d="M 22 62 q -4 -46 53 -50 q 57 4 53 50 q -18 -16 -53 -16 q -35 0 -53 16 z"
            fill={colors.cloth}
          />
          <Path
            d="M 24 58 q 22 -20 51 -20 q 30 0 51 20 l -4 8 q -20 -18 -47 -18 q -27 0 -47 18 z"
            fill={colors.clothShade}
          />
          <Path d="M 34 36 q 22 -16 41 -16 q 20 0 41 16" stroke={colors.clothShade} strokeWidth={4} fill="none" />
          {/* turban knot + tail end on the shoulder */}
          <Path d="M 112 40 q 20 0 24 14 q 3 14 -6 22 l -12 -6 q 8 -10 4 -16 q -4 -6 -12 -6 z" fill={colors.cloth} />
          {/* eyebrows */}
          <Path d="M 44 62 q 10 -6 21 -2" stroke={colors.hair} strokeWidth={5} strokeLinecap="round" fill="none" />
          <Path d="M 85 60 q 11 -4 21 2" stroke={colors.hair} strokeWidth={5} strokeLinecap="round" fill="none" />
          {/* nose */}
          <Path d="M 75 74 q 6 10 -1 16 q -4 3 -9 1" stroke={colors.skinShade} strokeWidth={3.5} fill="none" strokeLinecap="round" />
          {/* thick mustache */}
          <Path
            d="M 75 96 q -12 -4 -22 2 q -8 5 -13 1 q 2 10 12 12 q 12 2 23 -6 z"
            fill={colors.hair}
          />
          <Path
            d="M 75 96 q 12 -4 22 2 q 8 5 13 1 q -2 10 -12 12 q -12 2 -23 -6 z"
            fill={colors.hair}
          />
          {/* chin line */}
          <Path d="M 66 122 q 9 5 18 0" stroke={colors.skinShade} strokeWidth={3} fill="none" strokeLinecap="round" />
        </Svg>

        {/* eyes (blink) */}
        <Animated.View
          style={[
            styles.abs,
            { left: 36 * s, top: 70 * s, width: 30 * s, height: 20 * s },
            eyeStyle,
          ]}
        >
          <Eye pupil={<Animated.View style={[StyleSheet.absoluteFill, pupilStyle]} />} />
        </Animated.View>
        <Animated.View
          style={[
            styles.abs,
            { left: 84 * s, top: 70 * s, width: 30 * s, height: 20 * s },
            eyeStyle,
          ]}
        >
          <Eye pupil={<Animated.View style={[StyleSheet.absoluteFill, pupilStyle]} />} />
        </Animated.View>

        {/* mouth, animates with the mocked voice amplitude while speaking */}
        <Animated.View
          style={[
            styles.abs,
            { left: 63 * s, top: 112 * s, width: 24 * s, height: 18 * s, transformOrigin: '50% 30%' },
            mouthStyle,
          ]}
        >
          <Svg viewBox="0 0 24 18" width="100%" height="100%">
            <Path d="M 2 4 q 10 10 20 0 q -2 12 -10 12 q -8 0 -10 -12 z" fill={colors.mouth} />
          </Svg>
        </Animated.View>
      </Animated.View>
    </View>
  );
}

function Eye({ pupil }: { pupil: React.ReactNode }) {
  return (
    <View style={{ flex: 1 }}>
      <Svg viewBox="0 0 30 20" width="100%" height="100%">
        <Ellipse cx={15} cy={10} rx={11} ry={9} fill={colors.white} />
        <Ellipse cx={15} cy={10} rx={11} ry={9} fill="none" stroke={colors.brown} strokeWidth={1.6} />
      </Svg>
      <View style={{ position: 'absolute', left: '26%', top: '26%', width: '48%', height: '48%' }}>
        {pupil}
        <Svg viewBox="0 0 20 20" width="100%" height="100%">
          <Circle cx={10} cy={10} r={7} fill={colors.hair} />
          <Circle cx={7.5} cy={7} r={2} fill={colors.white} />
        </Svg>
      </View>
    </View>
  );
}

/** Three paddy grains bouncing in sequence above the head while thinking. */
function ThoughtLeaves({
  state,
  progress,
  s,
}: {
  state: AgentState;
  progress: SharedValue<number>;
  s: number;
}) {
  return (
    <View
      pointerEvents="none"
      style={[styles.abs, { left: 104 * s, top: 0, width: 96 * s, height: 44 * s }]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {[0, 1, 2].map((i) => (
        <Leaf key={i} index={i} progress={progress} active={state === 'thinking'} s={s} />
      ))}
    </View>
  );
}

function Leaf({
  index,
  progress,
  active,
  s,
}: {
  index: number;
  progress: SharedValue<number>;
  active: boolean;
  s: number;
}) {
  const style = useAnimatedStyle(() => {
    const phase = (progress.value + index * 0.22) % 1;
    const bounce = active ? Math.sin(phase * Math.PI) : 0;
    return {
      opacity: active ? interpolate(bounce, [0, 0.4, 1], [0.45, 1, 0.45]) : 0,
      transform: [{ translateY: -bounce * 7 * s }, { scale: 0.85 + bounce * 0.2 }],
    };
  });

  return (
    <Animated.View
      style={[
        styles.abs,
        { left: (index * 28 + 6) * s, top: 10 * s, width: 20 * s, height: 30 * s },
        style,
      ]}
    >
      <Svg viewBox="0 0 20 30" width="100%" height="100%">
        <Path d="M 10 2 q 8 8 6 18 q -2 8 -6 8 q -4 0 -6 -8 q -2 -10 6 -18 z" fill={colors.turmeric} />
        <Path d="M 10 8 l 0 18" stroke={colors.saffron} strokeWidth={1.6} />
      </Svg>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  canvas: {
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  abs: {
    position: 'absolute',
  },
  arm: {
    position: 'absolute',
  },
});

export default FarmerCharacter;
