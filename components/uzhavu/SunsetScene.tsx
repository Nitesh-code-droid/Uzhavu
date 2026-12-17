import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';

import { colors } from '@/constants/uzhavu-theme';

/**
 * Flat layered sunset behind the character.
 * Three hard-edged sky bands, one large sun disc, a gopuram and coconut palms
 * on the horizon, then paddy rows in the foreground. No gradients anywhere.
 */

interface Props {
  width: number;
  height: number;
  /** Disc centre — keeps the sun behind the farmer's head. */
  sunCenterY?: number;
}

export function SunsetScene({ width, height, sunCenterY }: Props) {
  const horizon = height * 0.78;
  const band1 = height * 0.36;
  const band2 = height * 0.62;
  const sunCy = sunCenterY ?? height * 0.36;
  const sunR = Math.min(width * 0.3, height * 0.19);
  const sunCx = width * 0.5;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        {/* Sky: three hard-edged bands */}
        <Rect x={0} y={0} width={width} height={band1} fill={colors.skyCream} />
        <Rect x={0} y={band1} width={width} height={band2 - band1} fill={colors.skyPeach} />
        <Rect x={0} y={band2} width={width} height={horizon - band2} fill={colors.skyOrange} />

        {/* Sun disc behind the head */}
        <Circle cx={sunCx} cy={sunCy} r={sunR} fill={colors.sunDisc} />
        <Circle
          cx={sunCx}
          cy={sunCy}
          r={sunR}
          fill="none"
          stroke={colors.sunset}
          strokeWidth={2}
        />

        {/* Horizon field base */}
        <Rect
          x={0}
          y={horizon}
          width={width}
          height={height - horizon}
          fill={colors.paddyOrange}
        />

        {/* Temple gopuram silhouette, left of the character */}
        <G>
          {(() => {
            const gx = width * 0.13;
            const gy = horizon;
            const w = Math.min(46, width * 0.12);
            return (
              <Path
                d={`M ${gx - w / 2} ${gy}
                    L ${gx - w * 0.36} ${gy - 16}
                    L ${gx - w * 0.3} ${gy - 26}
                    L ${gx - w * 0.22} ${gy - 36}
                    L ${gx - w * 0.16} ${gy - 46}
                    L ${gx} ${gy - 62}
                    L ${gx + w * 0.16} ${gy - 46}
                    L ${gx + w * 0.22} ${gy - 36}
                    L ${gx + w * 0.3} ${gy - 26}
                    L ${gx + w * 0.36} ${gy - 16}
                    L ${gx + w / 2} ${gy} Z`}
                fill={colors.gopuram}
              />
            );
          })()}
          <Rect
            x={width * 0.13 - Math.min(46, width * 0.12) / 2 - 3}
            y={height * 0.78 - 4}
            width={Math.min(46, width * 0.12) + 6}
            height={4}
            fill={colors.brown}
            opacity={0.35}
          />
        </G>

        {/* Coconut palms along the horizon */}
        {[0.72, 0.84, 0.95].map((fx, i) => (
          <Palm key={`palm-${i}`} x={width * fx} y={horizon} scale={1 - i * 0.12} />
        ))}

        {/* Paddy rows, foreground */}
        {[0, 1, 2, 3].map((row) => {
          const y = horizon + (height - horizon) * (0.16 + row * 0.2);
          const thickness = (height - horizon) * 0.1;
          const fill = row % 2 === 0 ? colors.paddyLight : colors.paddyOrange;
          return (
            <G key={`row-${row}`}>
              <Rect x={0} y={y} width={width} height={thickness} fill={fill} />
              {fill === colors.paddyLight ? null : (
                <Rect x={0} y={y} width={width} height={2} fill={colors.sunset} opacity={0.4} />
              )}
            </G>
          );
        })}
      </Svg>
    </View>
  );
}

function Palm({ x, y, scale }: { x: number; y: number; scale: number }) {
  const h = 62 * scale;
  const trunkW = 4 * scale;
  return (
    <G>
      <Path
        d={`M ${x - trunkW / 2} ${y} Q ${x - trunkW / 2 - 4} ${y - h * 0.6} ${x + trunkW} ${
          y - h
        } L ${x + trunkW * 2} ${y - h} Q ${x + trunkW * 1.6} ${y - h * 0.6} ${
          x + trunkW / 2
        } ${y} Z`}
        fill={colors.palmDark}
      />
      {[-1, 1].map((dir) => (
        <Path
          key={`leaf-${dir}`}
          d={`M ${x + trunkW * 1.5} ${y - h} q ${dir * 26 * scale} ${-10 * scale} ${
            dir * 34 * scale
          } ${8 * scale}`}
          fill="none"
          stroke={colors.palm}
          strokeWidth={5 * scale}
          strokeLinecap="round"
        />
      ))}
      <Path
        d={`M ${x + trunkW * 1.5} ${y - h} q ${-6 * scale} ${-16 * scale} ${4 * scale} ${
          -24 * scale
        }`}
        fill="none"
        stroke={colors.palm}
        strokeWidth={5 * scale}
        strokeLinecap="round"
      />
      <Circle cx={x + trunkW * 1.5} cy={y - h} r={3.4 * scale} fill={colors.palmDark} />
    </G>
  );
}

export default SunsetScene;
