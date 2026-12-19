import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Circle, Line, Path, Polygon } from 'react-native-svg';

import { MARKET_STRINGS } from '@/constants/market-i18n';
import { border, colors, fonts, hardShadow, radius, spacing } from '@/constants/uzhavu-theme';
import { useLanguage } from '@/hooks/use-language';
import type { HistoryRange, PriceHistoryStats } from '@/services/market';

interface PriceHistoryChartProps {
  stats: PriceHistoryStats;
  unitLabel: string;
  range: HistoryRange;
  onChangeRange: (r: HistoryRange) => void;
}

const RANGES: HistoryRange[] = ['7d', '30d', '90d'];

/**
 * Expo-compatible interactive SVG price history chart matching Uzhavu's earthy palette.
 * Plots modal line, min-max shaded band, high/low summary, volatility badge, and
 * tappable session nodes so farmers can inspect historical demo points without scrolling.
 */
export function PriceHistoryChart({
  stats,
  unitLabel,
  range,
  onChangeRange,
}: PriceHistoryChartProps) {
  const { lang } = useLanguage();
  const mt = MARKET_STRINGS[lang];
  const [chartWidth, setChartWidth] = useState(320);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  const onLayout = (e: LayoutChangeEvent) => {
    const w = Math.round(e.nativeEvent.layout.width);
    if (w > 120 && Math.abs(w - chartWidth) > 4) setChartWidth(w);
  };

  const chartHeight = 166;
  const padLeft = 42;
  const padRight = 14;
  const padTop = 14;
  const padBottom = 24;

  const plotW = Math.max(120, chartWidth - padLeft - padRight);
  const plotH = chartHeight - padTop - padBottom;

  const { minY, maxY, coords, bandPoints, linePath, activePoint } = useMemo(() => {
    const pts = stats.points;
    if (pts.length === 0) {
      return {
        minY: 0,
        maxY: 100,
        coords: [] as { x: number; yModal: number; yMin: number; yMax: number }[],
        bandPoints: '',
        linePath: '',
        activePoint: null,
      };
    }

    let rawMin = Infinity;
    let rawMax = -Infinity;
    for (const p of pts) {
      if (p.minPrice < rawMin) rawMin = p.minPrice;
      if (p.maxPrice > rawMax) rawMax = p.maxPrice;
    }
    const span = Math.max(100, rawMax - rawMin);
    const minAxis = Math.max(0, Math.floor((rawMin - span * 0.12) / 10) * 10);
    const maxAxis = Math.ceil((rawMax + span * 0.12) / 10) * 10;
    const denom = Math.max(1, maxAxis - minAxis);

    const toY = (val: number) => padTop + plotH - ((val - minAxis) / denom) * plotH;
    const toX = (i: number) =>
      pts.length === 1 ? padLeft + plotW / 2 : padLeft + (i / (pts.length - 1)) * plotW;

    const mapped = pts.map((p, i) => ({
      x: toX(i),
      yModal: toY(p.modalPrice),
      yMin: toY(p.minPrice),
      yMax: toY(p.maxPrice),
    }));

    const line = mapped
      .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.yModal.toFixed(1)}`)
      .join(' ');

    const upper = mapped.map((c) => `${c.x.toFixed(1)},${c.yMax.toFixed(1)}`);
    const lower = [...mapped].reverse().map((c) => `${c.x.toFixed(1)},${c.yMin.toFixed(1)}`);
    const band = [...upper, ...lower].join(' ');

    const targetIdx =
      selectedIdx !== null && selectedIdx >= 0 && selectedIdx < pts.length
        ? selectedIdx
        : pts.length - 1;

    return {
      minY: minAxis,
      maxY: maxAxis,
      coords: mapped,
      bandPoints: band,
      linePath: line,
      activePoint: { index: targetIdx, data: pts[targetIdx], coord: mapped[targetIdx] },
    };
  }, [stats.points, plotW, plotH, selectedIdx]);

  const volColors =
    stats.volatilityLevel === 'elevated'
      ? { bg: '#FFF4F1', border: colors.maroon, text: colors.maroon }
      : stats.volatilityLevel === 'moderate'
        ? { bg: colors.skyCream, border: colors.sunset, text: colors.saffron }
        : { bg: colors.waterLight, border: colors.palm, text: colors.palmDark };

  const sampleNodes = useMemo(() => {
    const n = coords.length;
    if (n <= 8) return coords.map((c, idx) => ({ c, idx }));
    const step = Math.max(1, Math.floor((n - 1) / 6));
    const list: { c: (typeof coords)[number]; idx: number }[] = [];
    for (let i = 0; i < n; i += step) {
      list.push({ c: coords[i], idx: i });
    }
    if (list[list.length - 1]?.idx !== n - 1) {
      list.push({ c: coords[n - 1], idx: n - 1 });
    }
    return list;
  }, [coords]);

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.titleCol}>
          <Text style={styles.title}>{mt.chartTitle}</Text>
          <View
            style={[
              styles.volBadge,
              { backgroundColor: volColors.bg, borderColor: volColors.border },
            ]}
          >
            <Text style={[styles.volText, { color: volColors.text }]}>
              {mt.volatilityLabel}: {mt.volatilityLevels[stats.volatilityLevel]} ({stats.volatilityPct}%)
            </Text>
          </View>
        </View>

        <View style={styles.rangeRow}>
          {RANGES.map((r) => {
            const active = range === r;
            return (
              <Pressable
                key={r}
                onPress={() => {
                  setSelectedIdx(null);
                  onChangeRange(r);
                }}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                style={[styles.rangeChip, active && styles.rangeChipActive]}
              >
                <Text style={[styles.rangeText, active && styles.rangeTextActive]}>
                  {mt.ranges[r]}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Summary metrics strip */}
      <View style={styles.kpiRow}>
        <View style={styles.kpiTile}>
          <Text style={styles.kpiLabel}>{mt.periodHigh}</Text>
          <Text style={[styles.kpiVal, { color: colors.palmDark }]}>₹{stats.high}</Text>
        </View>
        <View style={styles.kpiTile}>
          <Text style={styles.kpiLabel}>{mt.periodLow}</Text>
          <Text style={[styles.kpiVal, { color: colors.maroon }]}>₹{stats.low}</Text>
        </View>
        <View style={styles.kpiTile}>
          <Text style={styles.kpiLabel}>{mt.periodAvg}</Text>
          <Text style={styles.kpiVal}>₹{stats.average}</Text>
        </View>
        <View style={styles.kpiTile}>
          <Text style={styles.kpiLabel}>{mt.periodChange}</Text>
          <Text
            style={[
              styles.kpiVal,
              { color: stats.pctChange >= 0 ? colors.palmDark : colors.maroon },
            ]}
          >
            {stats.pctChange >= 0 ? '+' : ''}
            {stats.pctChange}%
          </Text>
        </View>
      </View>

      {/* Interactive SVG Plot */}
      <View style={styles.chartBox} onLayout={onLayout}>
        <Svg width={chartWidth} height={chartHeight}>
          {/* Horizontal reference grid */}
          {[0, 0.5, 1].map((t) => {
            const y = padTop + plotH * t;
            return (
              <Line
                key={t}
                x1={padLeft}
                y1={y}
                x2={chartWidth - padRight}
                y2={y}
                stroke={colors.clothShade}
                strokeWidth={1}
                strokeDasharray="4,4"
              />
            );
          })}

          {/* Min-Max shaded band */}
          {bandPoints ? (
            <Polygon points={bandPoints} fill={colors.skyPeach} opacity={0.42} />
          ) : null}

          {/* Modal price polyline */}
          {linePath ? (
            <Path
              d={linePath}
              fill="none"
              stroke={colors.sunset}
              strokeWidth={2.5}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          ) : null}

          {/* Active vertical guide */}
          {activePoint ? (
            <Line
              x1={activePoint.coord.x}
              y1={padTop}
              x2={activePoint.coord.x}
              y2={padTop + plotH}
              stroke={colors.brown}
              strokeWidth={1}
              strokeDasharray="3,3"
            />
          ) : null}

          {/* Selectable nodes */}
          {sampleNodes.map(({ c, idx }) => {
            const isSelected = activePoint?.index === idx;
            return (
              <Circle
                key={idx}
                cx={c.x}
                cy={c.yModal}
                r={isSelected ? 5 : 3.2}
                fill={isSelected ? colors.turmeric : colors.sunset}
                stroke={colors.brown}
                strokeWidth={1.5}
              />
            );
          })}
        </Svg>

        {/* Y-Axis Min/Max Labels */}
        <Text style={[styles.axisLabel, { top: padTop - 4 }]}>₹{maxY}</Text>
        <Text style={[styles.axisLabel, { top: padTop + plotH / 2 - 7 }]}>
          ₹{Math.round((maxY + minY) / 2)}
        </Text>
        <Text style={[styles.axisLabel, { top: padTop + plotH - 8 }]}>₹{minY}</Text>

        {/* Interactive Node Touch Strip */}
        <View style={styles.nodeBar}>
          {sampleNodes.map(({ idx }) => {
            const pt = stats.points[idx];
            const active = activePoint?.index === idx;
            return (
              <Pressable
                key={idx}
                onPress={() => setSelectedIdx(idx)}
                accessibilityRole="button"
                style={[styles.nodeChip, active && styles.nodeChipActive]}
              >
                <Text style={[styles.nodeText, active && styles.nodeTextActive]}>
                  {pt.date.slice(5)}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Active Point Inspector Strip */}
      {activePoint ? (
        <View style={styles.inspectorRow}>
          <Text style={styles.inspectorDate}>{activePoint.data.date}</Text>
          <Text style={styles.inspectorVals}>
            {mt.minPriceLabel}: ₹{activePoint.data.minPrice} ·{' '}
            <Text style={styles.inspectorModal}>₹{activePoint.data.modalPrice}</Text> ·{' '}
            {mt.maxPriceLabel}: ₹{activePoint.data.maxPrice} ({unitLabel})
          </Text>
        </View>
      ) : (
        <Text style={styles.tapHint}>{mt.tapPointHint}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    backgroundColor: colors.white,
    borderWidth: border.width,
    borderColor: colors.brown,
    borderRadius: radius.md,
    padding: spacing.sm + 4,
    gap: spacing.xs + 2,
    ...hardShadow(3),
  },
  headerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  titleCol: {
    flex: 1,
    minWidth: 180,
    gap: 4,
  },
  title: {
    fontFamily: fonts.headingBold,
    fontSize: 15.5,
    color: colors.brown,
  },
  volBadge: {
    alignSelf: 'flex-start',
    borderWidth: 1.5,
    borderRadius: radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  volText: {
    fontFamily: fonts.headingBold,
    fontSize: 10.5,
  },
  rangeRow: {
    flexDirection: 'row',
    backgroundColor: colors.cream,
    borderWidth: 1.5,
    borderColor: colors.brown,
    borderRadius: radius.pill,
    padding: 2,
    gap: 2,
  },
  rangeChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  rangeChipActive: {
    backgroundColor: colors.sunset,
  },
  rangeText: {
    fontFamily: fonts.headingBold,
    fontSize: 11,
    color: colors.brown,
  },
  rangeTextActive: {
    color: colors.white,
  },
  kpiRow: {
    flexDirection: 'row',
    gap: 6,
  },
  kpiTile: {
    flex: 1,
    backgroundColor: colors.cream,
    borderWidth: 1.5,
    borderColor: colors.clothShade,
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 5,
    alignItems: 'center',
  },
  kpiLabel: {
    fontFamily: fonts.bodyRegular,
    fontSize: 10,
    color: colors.brown,
    opacity: 0.72,
  },
  kpiVal: {
    fontFamily: fonts.latinBold,
    fontSize: 13,
    color: colors.brown,
  },
  chartBox: {
    position: 'relative',
    backgroundColor: colors.cream,
    borderWidth: 1.5,
    borderColor: colors.clothShade,
    borderRadius: radius.sm,
    overflow: 'hidden',
    paddingBottom: 6,
  },
  axisLabel: {
    position: 'absolute',
    left: 4,
    fontFamily: fonts.latin,
    fontSize: 9.5,
    color: colors.brown,
    opacity: 0.72,
  },
  nodeBar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: spacing.xs,
    gap: 4,
  },
  nodeChip: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.clothShade,
    backgroundColor: colors.white,
  },
  nodeChipActive: {
    backgroundColor: colors.turmeric,
    borderColor: colors.brown,
  },
  nodeText: {
    fontFamily: fonts.latin,
    fontSize: 9.5,
    color: colors.brown,
  },
  nodeTextActive: {
    fontFamily: fonts.latinBold,
  },
  inspectorRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
    backgroundColor: colors.waterLight,
    borderWidth: 1.5,
    borderColor: colors.brown,
    borderRadius: 10,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
  },
  inspectorDate: {
    fontFamily: fonts.latinBold,
    fontSize: 11,
    color: colors.palmDark,
  },
  inspectorVals: {
    fontFamily: fonts.bodyRegular,
    fontSize: 11,
    color: colors.brown,
  },
  inspectorModal: {
    fontFamily: fonts.headingBold,
    color: colors.saffron,
  },
  tapHint: {
    fontFamily: fonts.bodyRegular,
    fontSize: 11,
    color: colors.brown,
    opacity: 0.72,
  },
});

export default PriceHistoryChart;
