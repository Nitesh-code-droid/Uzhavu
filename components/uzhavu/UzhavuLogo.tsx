import React from 'react';
import Svg, { Circle, G, Rect, Text as SvgText } from 'react-native-svg';

import { colors, fonts } from '@/constants/uzhavu-theme';

/**
 * Uzhavu brand mark: உ ழ வு with the hero letter ழ sitting 1.4x larger on a
 * flat turmeric sun disc (hard brown offset, no blur) and seven short rounded
 * rays evenly fanned across the disc's top half.
 *
 * Flat SVG throughout, so it stays crisp at any size.
 */

interface Props {
  /** Height of the wordmark itself, without the Latin caption. */
  size?: number;
  /** Render the small letter-spaced UZHAVU caption underneath. */
  withCaption?: boolean;
}

const RAY_COUNT = 7;
const RAY_START = -163;
const RAY_SPAN = 146;

export function UzhavuLogo({ size = 32, withCaption = true }: Props) {
  const captionH = withCaption ? size * 0.3 : 0;
  const totalH = size + captionH;

  const disc = size * 0.62;
  const sideSize = disc * 0.95;
  const heroSize = sideSize * 1.4;

  const wSide = sideSize * 0.58;
  const wHero = heroSize * 0.54;
  const wLast = sideSize * 0.78;
  const gap = size * 0.045;
  const width = wSide + wHero + wLast + gap * 2;

  const discCx = wSide + gap + wHero / 2;
  const discCy = size * 0.54;
  const discR = disc / 2;
  const shadow = Math.max(1, size * 0.05);
  const stroke = Math.max(1, size * 0.035);

  const baseline = discCy + sideSize * 0.35;

  return (
    <Svg width={width} height={totalH} viewBox={`0 0 ${width} ${totalH}`}>
      <G>
        {Array.from({ length: RAY_COUNT }).map((_, i) => {
          const angle = RAY_START + (RAY_SPAN / (RAY_COUNT - 1)) * i;
          const rad = (angle * Math.PI) / 180;
          const inner = discR + size * 0.07;
          const thick = Math.max(1.2, size * 0.055);
          const len = size * (i === Math.floor(RAY_COUNT / 2) ? 0.2 : 0.15);
          const mid = inner + len / 2;
          const mx = discCx + Math.cos(rad) * mid;
          const my = discCy + Math.sin(rad) * mid;
          return (
            <Rect
              key={`ray-${i}`}
              x={mx - thick / 2}
              y={my - len / 2}
              width={thick}
              height={len}
              rx={thick / 2}
              fill={colors.turmeric}
              transform={`rotate(${angle + 90} ${mx} ${my})`}
            />
          );
        })}
      </G>

      {/* Hard, unblurred offset under the sun disc */}
      <Circle cx={discCx + shadow} cy={discCy + shadow} r={discR} fill={colors.brown} />

      <Circle
        cx={discCx}
        cy={discCy}
        r={discR}
        fill={colors.turmeric}
        stroke={colors.brown}
        strokeWidth={stroke}
      />

      <SvgText
        x={wSide / 2}
        y={baseline}
        fontSize={sideSize}
        fontFamily={fonts.latinBold}
        fill={colors.brown}
        textAnchor="middle"
      >
        உ
      </SvgText>

      <SvgText
        x={discCx}
        y={baseline - (heroSize - sideSize) * 0.28}
        fontSize={heroSize}
        fontFamily={fonts.latinBold}
        fill={colors.sunset}
        textAnchor="middle"
      >
        ழ
      </SvgText>

      <SvgText
        x={width - wLast / 2}
        y={baseline}
        fontSize={sideSize}
        fontFamily={fonts.latinBold}
        fill={colors.brown}
        textAnchor="middle"
      >
        வு
      </SvgText>

      {withCaption ? (
        <SvgText
          x={width / 2}
          y={totalH - size * 0.015}
          fontSize={Math.max(5, size * 0.16)}
          fontFamily={fonts.latinBold}
          fill={colors.brown}
          textAnchor="middle"
          letterSpacing={size * 0.06}
        >
          UZHAVU
        </SvgText>
      ) : null}
    </Svg>
  );
}

export default UzhavuLogo;
