import React, { useEffect } from 'react';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';

import { colors } from '@/constants/uzhavu-theme';
import type { WeatherConditionCode } from '@/services/weather/weather-types';

interface Props {
  condition: WeatherConditionCode;
  size?: number;
  /** Gently floats/pulses the icon in hero contexts; respects reduced motion. */
  animated?: boolean;
}

/**
 * Flat vector weather icon aligned with Uzhavu's flat palette (no gradients or blur).
 */
export function WeatherIcon({ condition, size = 28, animated = false }: Props) {
  const reducedMotion = useReducedMotion();
  const phase = useSharedValue(0);

  useEffect(() => {
    if (!animated || reducedMotion) {
      cancelAnimation(phase);
      phase.value = 0;
      return;
    }
    phase.value = withRepeat(
      withTiming(1, { duration: 2800, easing: Easing.inOut(Easing.sin) }),
      -1,
      true,
    );
    return () => cancelAnimation(phase);
  }, [animated, phase, reducedMotion]);

  const animStyle = useAnimatedStyle(() => {
    if (!animated) return {};
    return {
      transform: [
        { translateY: -phase.value * 3 },
        { scale: 1 + phase.value * 0.03 },
      ],
    };
  });

  const renderSvg = () => {
    if (condition === 'clear') {
      return (
        <Svg width={size} height={size} viewBox="0 0 28 28">
          <Circle cx={14} cy={14} r={6} fill={colors.turmeric} stroke={colors.brown} strokeWidth={1.8} />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            const x1 = 14 + Math.cos(rad) * 8.5;
            const y1 = 14 + Math.sin(rad) * 8.5;
            const x2 = 14 + Math.cos(rad) * 11.5;
            const y2 = 14 + Math.sin(rad) * 11.5;
            return (
              <Path
                key={deg}
                d={`M ${x1} ${y1} L ${x2} ${y2}`}
                stroke={colors.sunset}
                strokeWidth={2}
                strokeLinecap="round"
              />
            );
          })}
        </Svg>
      );
    }

    if (condition === 'rain' || condition === 'drizzle') {
      return (
        <Svg width={size} height={size} viewBox="0 0 28 28">
          <Path
            d="M 8 16 H 20.5 A 3.8 3.8 0 0 0 21 8.5 A 5.2 5.2 0 0 0 11 7.2 A 4.2 4.2 0 0 0 8 16 Z"
            fill={colors.cream}
            stroke={colors.brown}
            strokeWidth={1.8}
            strokeLinejoin="round"
          />
          <Path
            d="M 10 19.5 L 8.5 23.5 M 14.5 19.5 L 13 23.5 M 19 19.5 L 17.5 23.5"
            stroke={colors.water}
            strokeWidth={2.2}
            strokeLinecap="round"
          />
        </Svg>
      );
    }

    if (condition === 'thunderstorm') {
      return (
        <Svg width={size} height={size} viewBox="0 0 28 28">
          <Path
            d="M 8 15 H 20.5 A 3.8 3.8 0 0 0 21 7.5 A 5.2 5.2 0 0 0 11 6.2 A 4.2 4.2 0 0 0 8 15 Z"
            fill={colors.clothShade}
            stroke={colors.brown}
            strokeWidth={1.8}
            strokeLinejoin="round"
          />
          <Path
            d="M 15 15 L 12 20.5 H 15.5 L 13.5 25 L 18 19 H 14.5 Z"
            fill={colors.sunset}
            stroke={colors.brown}
            strokeWidth={1}
            strokeLinejoin="round"
          />
        </Svg>
      );
    }

    if (condition === 'mist' || condition === 'haze' || condition === 'fog' || condition === 'dust') {
      return (
        <Svg width={size} height={size} viewBox="0 0 28 28">
          <Path
            d="M 5 10 H 23 M 7 15 H 21 M 5 20 H 23"
            stroke={colors.brown}
            strokeWidth={2.2}
            strokeLinecap="round"
            opacity={0.75}
          />
        </Svg>
      );
    }

    return (
      <Svg width={size} height={size} viewBox="0 0 28 28">
        <Circle cx={10} cy={11} r={4.2} fill={colors.turmeric} stroke={colors.brown} strokeWidth={1.5} />
        <Path
          d="M 8.5 19 H 21 A 3.6 3.6 0 0 0 21.5 11.8 A 5 5 0 0 0 12 10.6 A 4 4 0 0 0 8.5 19 Z"
          fill={colors.white}
          stroke={colors.brown}
          strokeWidth={1.8}
          strokeLinejoin="round"
        />
      </Svg>
    );
  };

  if (!animated) return renderSvg();

  return <Animated.View style={animStyle}>{renderSvg()}</Animated.View>;
}

export default WeatherIcon;
