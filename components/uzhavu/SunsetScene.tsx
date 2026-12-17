import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

import { colors } from '@/constants/uzhavu-theme';

/**
 * Flat layered sunset behind the character.
 * Three hard-edged sky bands, a low setting sun on the right, the Thanjavur Periya Kovil,
 * a distant tree line and coconut palms on the horizon, the Kaveri along the
 * horizon, an irrigation channel through flooded paddy, crows and egrets.
 * No gradients anywhere. Moving life (flying birds, water shimmer) is drawn by
 * SceneLife on top of this, using the same geometry from sceneGeometry().
 */

interface Props {
  width: number;
  height: number;
}

/** Shared layout so the animated layer lines up with the static scene. */
export function sceneGeometry(width: number, height: number) {
  const horizon = height * 0.78;
  const ground = height - horizon;
  const riverTop = horizon;
  const riverBottom = horizon + ground * 0.13;
  // Irrigation channel (vaaikkal): leaves the river right of the farmer and
  // widens toward the viewer, ending at the bottom-right corner.
  const channel = {
    topL: width * 0.66,
    topR: width * 0.7,
    botL: width * 0.8,
    botR: width * 0.98,
    top: riverBottom,
    bottom: height,
  };
  // Setting sun: low over the right-hand horizon, sinking behind the tree line,
  // balancing the temple on the left and clear of the farmer's head.
  const sun = {
    cx: width * 0.785,
    r: Math.max(22, Math.min(width * 0.1, height * 0.085, 56)),
    cy: 0,
  };
  sun.cy = horizon - sun.r * 0.55;
  return { horizon, ground, riverTop, riverBottom, channel, sun };
}

export function SunsetScene({ width, height }: Props) {
  const { horizon, ground, riverBottom, channel, sun } = sceneGeometry(width, height);
  const band1 = height * 0.36;
  const band2 = height * 0.62;
  const unit = Math.min(1.6, Math.max(0.8, width / 400));

  const ch = channel;
  const channelPath = `M ${ch.topL} ${ch.top} L ${ch.topR} ${ch.top} L ${ch.botR} ${ch.bottom} L ${ch.botL} ${ch.bottom} Z`;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        {/* Sky: three hard-edged bands */}
        <Rect x={0} y={0} width={width} height={band1} fill={colors.skyCream} />
        <Rect x={0} y={band1} width={width} height={band2 - band1} fill={colors.skyPeach} />
        <Rect x={0} y={band2} width={width} height={horizon - band2} fill={colors.skyOrange} />

        {/* Setting sun: flat glow rings, then a disc slightly flattened by the low horizon */}
        <Circle cx={sun.cx} cy={sun.cy} r={sun.r * 3.1} fill={colors.sunGlow} opacity={0.18} />
        <Circle cx={sun.cx} cy={sun.cy} r={sun.r * 2.2} fill={colors.sunGlow} opacity={0.26} />
        <Circle cx={sun.cx} cy={sun.cy} r={sun.r * 1.5} fill={colors.sunGlow} opacity={0.38} />
        <Ellipse cx={sun.cx} cy={sun.cy} rx={sun.r} ry={sun.r * 0.93} fill={colors.sunDisc} />
        <Ellipse cx={sun.cx} cy={sun.cy} rx={sun.r * 0.72} ry={sun.r * 0.67} fill={colors.sunCore} />

        {/* Distant tree line along the horizon */}
        <TreeLine width={width} horizon={horizon} unit={unit} />

        {/* Thanjavur Periya Kovil silhouette, left of the character */}
        <PeriyaKovil width={width} horizon={horizon} />

        {/* Coconut palms along the horizon */}
        {[0.72, 0.84, 0.95].map((fx, i) => (
          <Palm key={`palm-${i}`} x={width * fx} y={horizon} scale={1 - i * 0.12} />
        ))}

        {/* Field base */}
        <Rect x={0} y={horizon} width={width} height={ground} fill={colors.fieldGreen} />

        {/* Kaveri along the horizon, with a green bank below */}
        <Rect x={0} y={horizon} width={width} height={riverBottom - horizon} fill={colors.water} />
        <Rect x={0} y={horizon} width={width} height={1.5} fill={colors.waterBank} opacity={0.6} />
        <Rect x={0} y={riverBottom} width={width} height={2.5} fill={colors.waterBank} />

        {/* Sun's reflection: a broken golden path on the river under the disc */}
        {[0.22, 0.45, 0.68].map((f, i) => {
          const y = horizon + (riverBottom - horizon) * f;
          const w = sun.r * (1.5 - i * 0.35);
          return (
            <Rect
              key={`glint-${i}`}
              x={sun.cx - w / 2 + (i % 2 ? sun.r * 0.12 : 0)}
              y={y - 1}
              width={w}
              height={Math.max(1.6, (riverBottom - horizon) * 0.13)}
              rx={1}
              fill={colors.sunCore}
              opacity={0.85 - i * 0.15}
            />
          );
        })}

        {/* Paddy: flooded strips that mirror the sky, with seedling rows */}
        {[0, 1, 2, 3].map((row) => {
          const y = horizon + ground * (0.22 + row * 0.19);
          const thickness = ground * (0.07 + row * 0.012);
          const flooded = row % 2 === 0;
          const tufts: React.ReactNode[] = [];
          const step = 9 * unit * (1 + row * 0.25);
          for (let x = step / 2; x < width; x += step) {
            const th = 3 * unit * (1 + row * 0.35);
            tufts.push(
              <Path
                key={`t-${row}-${x}`}
                d={`M ${x - th * 0.5} ${y - th} L ${x} ${y} L ${x + th * 0.5} ${y - th} M ${x} ${y} L ${x} ${y - th * 1.2}`}
                stroke={colors.seedling}
                strokeWidth={1.1 * unit}
                strokeLinecap="round"
                fill="none"
              />,
            );
          }
          return (
            <G key={`row-${row}`}>
              <Rect
                x={0}
                y={y}
                width={width}
                height={thickness}
                fill={flooded ? colors.skyPeach : colors.fieldGreenDark}
              />
              {flooded ? (
                <Rect x={0} y={y + thickness - 1.5} width={width} height={1.5} fill={colors.waterBank} opacity={0.35} />
              ) : null}
              {tufts}
            </G>
          );
        })}

        {/* Irrigation channel with grassy bunds on both sides */}
        <Path d={channelPath} fill={colors.water} />
        <Path
          d={`M ${ch.topL} ${ch.top} L ${ch.botL} ${ch.bottom}`}
          stroke={colors.waterBank}
          strokeWidth={3 * unit}
        />
        <Path
          d={`M ${ch.topR} ${ch.top} L ${ch.botR} ${ch.bottom}`}
          stroke={colors.waterBank}
          strokeWidth={3 * unit}
        />

        {/* Bushes on the river bank */}
        {[0.03, 0.27, 0.6, 0.76].map((fx, i) => (
          <Bush key={`bush-${i}`} x={width * fx} y={riverBottom + 1} s={unit * (i % 2 ? 0.8 : 1)} />
        ))}

        {/* Egrets (kokku) wading in the paddy */}
        <Egret x={width * 0.1} y={horizon + ground * 0.62} s={unit * 0.9} />
        <Egret x={width * 0.2} y={horizon + ground * 0.82} s={unit * 1.05} flip />
        <Egret x={width * 0.88} y={horizon + ground * 0.48} s={unit * 0.8} flip />

        {/* Crows: one on a bund, one on the field edge */}
        <Crow x={width * 0.04} y={horizon + ground * 0.92} s={unit * 0.95} flip />
        {(() => {
          // Stand on the left bund of the channel, just outside the water.
          const cy = horizon + ground * 0.74;
          const t = (cy - ch.top) / (ch.bottom - ch.top);
          const bundX = ch.topL + (ch.botL - ch.topL) * t;
          return <Crow x={bundX - 7 * unit} y={cy} s={unit * 0.85} />;
        })()}
      </Svg>
    </View>
  );
}

/** Low rounded canopy clumps sitting on the horizon. */
function TreeLine({ width, horizon, unit }: { width: number; horizon: number; unit: number }) {
  const far: React.ReactNode[] = [];
  const near: React.ReactNode[] = [];
  const step = 18 * unit;
  for (let i = 0, x = 0; x < width + step; i++, x += step) {
    const jitter = Math.sin(i * 12.9898) * 0.5 + 0.5; // deterministic 0..1
    const r = (7 + jitter * 6) * unit;
    far.push(<Circle key={`f-${i}`} cx={x + jitter * 6} cy={horizon - r * 0.25} r={r} fill={colors.treeFar} />);
    if (i % 3 === 1) {
      const rn = r * 0.85;
      const nx = x + step * 0.5;
      near.push(<Circle key={`n-${i}`} cx={nx} cy={horizon - rn * 0.15} r={rn} fill={colors.treeNear} />);
    }
  }
  return (
    <G>
      {far}
      {near}
    </G>
  );
}

function Bush({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <G>
      <Circle cx={x - 5 * s} cy={y - 3 * s} r={4 * s} fill={colors.treeNear} />
      <Circle cx={x + 4 * s} cy={y - 3.5 * s} r={4.5 * s} fill={colors.treeNear} />
      <Circle cx={x} cy={y - 6 * s} r={5 * s} fill={colors.seedling} />
    </G>
  );
}

/** House crow, side view, standing. Origin at the feet, facing left unless flipped. */
function Crow({ x, y, s, flip }: { x: number; y: number; s: number; flip?: boolean }) {
  const sx = flip ? -s : s;
  return (
    <G transform={`translate(${x} ${y}) scale(${sx} ${s})`}>
      <Path d="M -1.6 -5 L -2.2 0 M 1.4 -5 L 1.2 0" stroke={colors.crow} strokeWidth={0.9} />
      <Path d="M -3.8 0 L -0.6 0 M -0.4 0 L 2.6 0" stroke={colors.crow} strokeWidth={0.8} />
      {/* Grey collar of the house crow */}
      <Circle cx={-5} cy={-11.2} r={3.4} fill={colors.crowNeck} />
      <Path
        d="M -7 -8.5 C -8 -13.5, 1 -15.5, 6.5 -11.5 L 13.5 -7.8 L 12.8 -6 L 6 -7 C 2 -4, -4.5 -3.5, -7 -8.5 Z"
        fill={colors.crow}
      />
      <Circle cx={-7.4} cy={-13.4} r={3.3} fill={colors.crow} />
      <Path d="M -10.2 -14.4 L -14.6 -12.8 L -10.2 -11.8 Z" fill={colors.crow} />
      <Circle cx={-8.2} cy={-14.2} r={0.7} fill={colors.crowNeck} />
      {/* Folded wing edge */}
      <Path d="M -2 -10.5 C 2 -12, 6 -10.5, 9 -8.6" stroke={colors.crowNeck} strokeWidth={0.7} fill="none" />
    </G>
  );
}

/** Cattle egret, standing in shallow water. Origin at the feet, facing right unless flipped. */
function Egret({ x, y, s, flip }: { x: number; y: number; s: number; flip?: boolean }) {
  const sx = flip ? -s : s;
  return (
    <G transform={`translate(${x} ${y}) scale(${sx} ${s})`}>
      <Path d="M -0.6 -11 L -1.4 0 M 1.6 -11 L 2.2 0" stroke={colors.legs} strokeWidth={0.8} />
      <Path
        d="M -8 -13.5 C -6.5 -19, 3.5 -19.5, 5.8 -15 C 4.5 -11.2, -2 -10.4, -8 -13.5 Z"
        fill={colors.egret}
      />
      <Path d="M -6 -14 C -2 -12.2, 2 -12.4, 4.5 -13.8" stroke={colors.egretShade} strokeWidth={0.9} fill="none" />
      <Path
        d="M 3.6 -16.4 C 7.4 -19.6, 2.8 -22.8, 5.6 -26.2"
        stroke={colors.egret}
        strokeWidth={2.2}
        strokeLinecap="round"
        fill="none"
      />
      <Circle cx={6.4} cy={-26.8} r={2} fill={colors.egret} />
      <Path d="M 8 -27.4 L 13.2 -26.4 L 8 -25.9 Z" fill={colors.beak} />
      <Circle cx={6.9} cy={-27.3} r={0.45} fill={colors.legs} />
      {/* Reflection ripple */}
      <Path d="M -4 0.6 L 5 0.6" stroke={colors.waterLight} strokeWidth={0.9} strokeLinecap="round" />
    </G>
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

/**
 * Brihadeeswarar (Periya Kovil) silhouette: the 13-tier pyramidal vimana with its
 * domed shikhara and kalasam, the nearer Rajarajan gateway and the prakaram wall.
 * Flat fills only; the farther vimana is a shade lighter than the nearer gateway.
 */
function PeriyaKovil({ width, horizon }: { width: number; horizon: number }) {
  // Vimana base width, capped so the tower stays clear of the farmer.
  const B = Math.min(width * 0.2, (horizon * 0.62) / 2.35, 120);
  const cx = width * 0.19;
  const far = colors.templeFar;
  const near = colors.gopuram;
  const line = colors.brown;

  const parts: React.ReactNode[] = [];
  let y = horizon;

  // Plinth (adhishthana)
  const plinthH = B * 0.08;
  parts.push(<Rect key="plinth" x={cx - B * 0.54} y={y - plinthH} width={B * 1.08} height={plinthH} fill={far} />);
  y -= plinthH;

  // Two-storey base walls with a cornice between them
  const s1 = B * 0.28;
  parts.push(<Rect key="s1" x={cx - B / 2} y={y - s1} width={B} height={s1} fill={far} />);
  y -= s1;
  const ledge = B * 0.045;
  parts.push(<Rect key="ledge" x={cx - B * 0.53} y={y - ledge} width={B * 1.06} height={ledge} fill={far} />);
  y -= ledge;
  const s2 = B * 0.22;
  parts.push(<Rect key="s2" x={cx - B * 0.48} y={y - s2} width={B * 0.96} height={s2} fill={far} />);
  // Pilaster recesses on the base walls
  [-0.3, 0, 0.3].forEach((f, i) => {
    parts.push(
      <Rect key={`pil-${i}`} x={cx + B * f - B * 0.035} y={y - s2 + B * 0.04} width={B * 0.07} height={s2 + s1 + ledge - B * 0.08} fill={line} opacity={0.12} />,
    );
  });
  y -= s2;

  // Thirteen diminishing tiers (talas)
  const tiers = 13;
  const tiersH = B * 1.25;
  const th = tiersH / tiers;
  for (let i = 0; i < tiers; i++) {
    const t = i / (tiers - 1);
    const w = B * (0.9 - t * 0.56);
    parts.push(<Rect key={`tier-${i}`} x={cx - w / 2} y={y - th} width={w} height={th} fill={far} />);
    // Parapet shadow line + corner pavilions (kutas) on each tier
    parts.push(<Rect key={`tl-${i}`} x={cx - w / 2} y={y - th} width={w} height={Math.max(1, th * 0.18)} fill={line} opacity={0.14} />);
    const k = Math.max(1.5, th * 0.45);
    parts.push(<Rect key={`kl-${i}`} x={cx - w / 2 - k * 0.3} y={y - th - k * 0.5} width={k} height={k * 0.5} fill={far} />);
    parts.push(<Rect key={`kr-${i}`} x={cx + w / 2 - k * 0.7} y={y - th - k * 0.5} width={k} height={k * 0.5} fill={far} />);
    y -= th;
  }

  // Neck (griva)
  const neckH = B * 0.07;
  parts.push(<Rect key="neck" x={cx - B * 0.13} y={y - neckH} width={B * 0.26} height={neckH} fill={far} />);
  y -= neckH;

  // Dome (shikhara): lip, then a full rounded cap
  const lipH = B * 0.035;
  parts.push(<Rect key="lip" x={cx - B * 0.25} y={y - lipH} width={B * 0.5} height={lipH} fill={far} />);
  y -= lipH;
  const dw = B * 0.46;
  const dh = B * 0.2;
  parts.push(
    <Path
      key="dome"
      d={`M ${cx - dw / 2} ${y} C ${cx - dw / 2} ${y - dh * 1.25}, ${cx + dw / 2} ${y - dh * 1.25}, ${cx + dw / 2} ${y} Z`}
      fill={far}
    />,
  );
  y -= dh * 0.94;

  // Kalasam (finial)
  const kh = B * 0.14;
  parts.push(<Rect key="k-base" x={cx - B * 0.05} y={y - kh * 0.25} width={B * 0.1} height={kh * 0.25} fill={far} />);
  parts.push(<Circle key="k-pot" cx={cx} cy={y - kh * 0.42} r={B * 0.05} fill={far} />);
  parts.push(
    <Path key="k-tip" d={`M ${cx - B * 0.025} ${y - kh * 0.5} L ${cx} ${y - kh} L ${cx + B * 0.025} ${y - kh * 0.5} Z`} fill={far} />,
  );

  // Prakaram wall running behind everything toward the centre
  const wallH = B * 0.13;
  const wallEnd = width * 0.62;
  const wall: React.ReactNode[] = [
    <Rect key="wall" x={0} y={horizon - wallH} width={wallEnd} height={wallH} fill={near} />,
  ];
  for (let x = 4; x < wallEnd - 4; x += B * 0.12) {
    wall.push(<Rect key={`cren-${x}`} x={x} y={horizon - wallH - B * 0.03} width={B * 0.05} height={B * 0.03} fill={near} />);
  }

  // Rajarajan gateway (gopuram) in front, barrel-vaulted top with horn finials
  const gw = B * 0.62;
  const gx = Math.max(cx - B * 0.66, gw * 0.52);
  const gBaseH = gw * 0.42;
  const gTierH = gw * 0.15;
  const gate: React.ReactNode[] = [];
  let gy = horizon;
  gate.push(<Rect key="g-base" x={gx - gw / 2} y={gy - gBaseH} width={gw} height={gBaseH} fill={near} />);
  // Doorway opening shows the sky band behind
  const doorW = gw * 0.22;
  const doorH = gBaseH * 0.7;
  gate.push(
    <Path
      key="g-door"
      d={`M ${gx - doorW / 2} ${gy} L ${gx - doorW / 2} ${gy - doorH + doorW / 2} A ${doorW / 2} ${doorW / 2} 0 0 1 ${gx + doorW / 2} ${gy - doorH + doorW / 2} L ${gx + doorW / 2} ${gy} Z`}
      fill={colors.skyOrange}
    />,
  );
  gy -= gBaseH;
  for (let i = 0; i < 3; i++) {
    const wBot = gw * (0.96 - i * 0.12);
    const wTop = gw * (0.9 - i * 0.12);
    gate.push(
      <Path
        key={`g-tier-${i}`}
        d={`M ${gx - wBot / 2} ${gy} L ${gx - wTop / 2} ${gy - gTierH} L ${gx + wTop / 2} ${gy - gTierH} L ${gx + wBot / 2} ${gy} Z`}
        fill={near}
      />,
    );
    gate.push(<Rect key={`g-tl-${i}`} x={gx - wTop / 2} y={gy - gTierH} width={wTop} height={Math.max(1, gTierH * 0.15)} fill={line} opacity={0.14} />);
    gy -= gTierH;
  }
  const rw = gw * 0.7;
  const rh = gw * 0.12;
  gate.push(
    <Path
      key="g-roof"
      d={`M ${gx - rw / 2} ${gy} L ${gx - rw / 2} ${gy - rh * 0.4} Q ${gx} ${gy - rh * 1.15} ${gx + rw / 2} ${gy - rh * 0.4} L ${gx + rw / 2} ${gy} Z`}
      fill={near}
    />,
  );
  [-1, 1].forEach((d) => {
    gate.push(
      <Path
        key={`g-horn-${d}`}
        d={`M ${gx + (d * rw) / 2} ${gy - rh * 0.4} q ${d * gw * 0.06} ${-rh * 0.3} ${d * gw * 0.02} ${-rh * 0.9} l ${-d * gw * 0.05} ${rh * 0.7} Z`}
        fill={near}
      />,
    );
  });
  [-0.2, -0.1, 0, 0.1, 0.2].forEach((f, i) => {
    gate.push(<Circle key={`g-k-${i}`} cx={gx + gw * f} cy={gy - rh * (0.78 - Math.abs(f) * 0.6) - gw * 0.018} r={gw * 0.022} fill={near} />);
  });

  return (
    <G>
      {wall}
      {parts}
      {gate}
      <Rect x={0} y={horizon - 3} width={wallEnd} height={3} fill={line} opacity={0.3} />
    </G>
  );
}

export default SunsetScene;
