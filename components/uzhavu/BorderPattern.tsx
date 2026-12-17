import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, G, Line, Path, Rect } from 'react-native-svg';

import { border, colors } from '@/constants/uzhavu-theme';

/**
 * Thin kolam / Kanchipuram temple-border strip drawn as repeated flat SVG shapes.
 * Used along the top and bottom screen edges; it never carries information.
 */

const UNIT_W = 22;

export function BorderPattern({ width, height = 14 }: { width: number; height?: number }) {
  const units = Math.max(1, Math.ceil(width / UNIT_W));
  const h = height;

  return (
    <Svg width={width} height={h} viewBox={`0 0 ${units * UNIT_W} ${h}`}>
      <Rect x={0} y={0} width={units * UNIT_W} height={h} fill={colors.cream} />
      <Rect x={0} y={0} width={units * UNIT_W} height={1.5} fill={colors.brown} />
      <Rect x={0} y={h - 1.5} width={units * UNIT_W} height={1.5} fill={colors.brown} />

      {Array.from({ length: units }).map((_, i) => {
        const x = i * UNIT_W;
        const mid = h / 2;
        if (i % 3 === 0) {
          // maroon temple dash
          return (
            <G key={`u-${i}`}>
              <Rect x={x + 4} y={mid - 2} width={14} height={4} rx={1} fill={colors.maroon} />
              <Circle cx={x + 11} cy={mid} r={1.3} fill={colors.turmeric} />
            </G>
          );
        }
        if (i % 3 === 1) {
          // kolam diamond
          return (
            <Path
              key={`u-${i}`}
              d={`M ${x + 11} ${mid - 4.2} L ${x + 15.2} ${mid} L ${x + 11} ${mid + 4.2} L ${x + 6.8} ${mid} Z`}
              fill="none"
              stroke={colors.sunset}
              strokeWidth={1.6}
            />
          );
        }
        return (
          <G key={`u-${i}`}>
            <Line
              x1={x + 2}
              y1={mid}
              x2={x + 9}
              y2={mid}
              stroke={colors.maroon}
              strokeWidth={1.4}
            />
            <Circle cx={x + 13} cy={mid} r={1.8} fill={colors.sunset} />
            <Line
              x1={x + 16}
              y1={mid}
              x2={x + 20}
              y2={mid}
              stroke={colors.maroon}
              strokeWidth={1.4}
            />
          </G>
        );
      })}
    </Svg>
  );
}

/** Full-bleed strip pinned to a screen edge. */
export function EdgeBorder({
  width,
  edge,
  height = 14,
}: {
  width: number;
  edge: 'top' | 'bottom';
  height?: number;
}) {
  return (
    <View
      pointerEvents="none"
      style={[
        styles.edge,
        edge === 'top' ? { top: 0 } : { bottom: 0 },
        { height: height + border.width, borderColor: colors.brown },
      ]}
    >
      <BorderPattern width={width} height={height} />
    </View>
  );
}

const styles = StyleSheet.create({
  edge: {
    position: 'absolute',
    left: 0,
    right: 0,
    overflow: 'hidden',
  },
});

export default BorderPattern;
