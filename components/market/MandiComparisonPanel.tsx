import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { MARKET_STRINGS } from '@/constants/market-i18n';
import { border, colors, fonts, hardShadow, radius, spacing } from '@/constants/uzhavu-theme';
import { useLanguage } from '@/hooks/use-language';
import type { MandiComparisonSummary, MandiId } from '@/services/market';

interface MandiComparisonPanelProps {
  comparison: MandiComparisonSummary;
  selectedMarketId: MandiId;
  manualDistanceKm: number | null;
  onSelectMarket: (id: MandiId) => void;
  onChangeDistanceKm: (km: number | null) => void;
}

/**
 * Compares indicative prices, distance estimates, transport costs, and net realization
 * across 8 Tamil Nadu mandis in compact 2-column comparison cards (zero long table scroll).
 */
export function MandiComparisonPanel({
  comparison,
  selectedMarketId,
  manualDistanceKm,
  onSelectMarket,
  onChangeDistanceKm,
}: MandiComparisonPanelProps) {
  const { lang } = useLanguage();
  const mt = MARKET_STRINGS[lang];
  const [distText, setDistText] = useState(
    manualDistanceKm !== null ? String(manualDistanceKm) : '15',
  );

  const handleDistanceChange = (txt: string) => {
    setDistText(txt);
    const cleaned = txt.trim();
    if (!cleaned) {
      onChangeDistanceKm(null);
      return;
    }
    const parsed = Number(cleaned);
    if (Number.isFinite(parsed) && parsed >= 0 && parsed <= 2000) {
      onChangeDistanceKm(Math.round(parsed));
    }
  };

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.titleCol}>
          <Text style={styles.title}>{mt.comparisonTitle}</Text>
          <Text style={styles.subtitle}>{mt.comparisonSubtitle}</Text>
        </View>

        <View style={styles.spreadPill}>
          <Text style={styles.spreadText}>
            {mt.priceSpreadLabel}: ₹{comparison.priceSpread}
          </Text>
        </View>
      </View>

      {/* Distance Input + Highest/Lowest Callout */}
      <View style={styles.controlsBar}>
        <View style={styles.distBox}>
          <Text style={styles.distLabel}>{mt.distanceInputLabel}</Text>
          <View style={styles.distInputRow}>
            <TextInput
              value={distText}
              onChangeText={handleDistanceChange}
              keyboardType="numeric"
              style={styles.distInput}
              placeholder="15"
              placeholderTextColor="#9A7A62"
            />
            <Text style={styles.distUnit}>{mt.distanceUnitKm}</Text>
          </View>
        </View>

        <View style={styles.hlPair}>
          <View style={styles.hlChipHigh}>
            <Text style={styles.hlChipLabel}>{mt.highestQuotedTag}</Text>
            <Text style={styles.hlChipVal} numberOfLines={1}>
              {comparison.highestQuotedRow.market.name[lang]} · ₹{comparison.highestQuotedRow.record.modalPrice}
            </Text>
          </View>
          <View style={styles.hlChipLow}>
            <Text style={styles.hlChipLabel}>{mt.lowestQuotedTag}</Text>
            <Text style={styles.hlChipVal} numberOfLines={1}>
              {comparison.lowestQuotedRow.market.name[lang]} · ₹{comparison.lowestQuotedRow.record.modalPrice}
            </Text>
          </View>
        </View>
      </View>

      {comparison.fartherHigherCaution ? (
        <View style={styles.cautionBox}>
          <Text style={styles.cautionText}>{comparison.fartherHigherCaution[lang]}</Text>
        </View>
      ) : null}

      {/* 2-Column Bento Comparison Grid */}
      <View style={styles.grid}>
        {comparison.rows.map((row) => {
          const isSelected = row.market.id === selectedMarketId;
          return (
            <Pressable
              key={row.market.id}
              onPress={() => onSelectMarket(row.market.id)}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
              style={({ pressed }) => [
                styles.tile,
                row.isBestNetAfterTransport && styles.tileBest,
                isSelected && styles.tileSelected,
                pressed && styles.pressed,
              ]}
            >
              <View style={styles.tileTop}>
                <View style={styles.marketNameCol}>
                  <Text style={styles.marketName} numberOfLines={1}>
                    {row.market.name[lang]}
                  </Text>
                  <Text style={styles.districtName} numberOfLines={1}>
                    {row.market.district[lang]}
                  </Text>
                </View>

                <View style={styles.tagCol}>
                  {row.isBestNetAfterTransport ? (
                    <View style={styles.bestTag}>
                      <Text style={styles.bestTagText}>{mt.bestNetTag}</Text>
                    </View>
                  ) : row.isHighestQuoted ? (
                    <View style={styles.highTag}>
                      <Text style={styles.highTagText}>{mt.highestQuotedTag}</Text>
                    </View>
                  ) : null}
                </View>
              </View>

              <View style={styles.metricsRow}>
                <View style={styles.metricCol}>
                  <Text style={styles.mLabel}>{mt.quotedModalLabel}</Text>
                  <Text style={styles.mVal}>₹{row.record.modalPrice}</Text>
                </View>
                <View style={styles.metricCol}>
                  <Text style={styles.mLabel}>{mt.colTransport}</Text>
                  <Text style={styles.mSubVal}>
                    {row.estimatedTransportCostInr !== null
                      ? `-₹${row.estimatedTransportCostInr} (${row.distanceKm} ${mt.distanceUnitKm})`
                      : '—'}
                  </Text>
                </View>
                <View style={[styles.metricCol, styles.netCol]}>
                  <Text style={styles.mLabel}>{mt.colNet}</Text>
                  <Text style={styles.mNetVal}>₹{row.estimatedNetPerUnit}</Text>
                </View>
              </View>
            </Pressable>
          );
        })}
      </View>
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
    minWidth: 190,
  },
  title: {
    fontFamily: fonts.headingBold,
    fontSize: 15.5,
    color: colors.brown,
  },
  subtitle: {
    fontFamily: fonts.bodyRegular,
    fontSize: 11,
    color: colors.brown,
    opacity: 0.72,
  },
  spreadPill: {
    backgroundColor: colors.turmeric,
    borderWidth: 1.5,
    borderColor: colors.brown,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  spreadText: {
    fontFamily: fonts.headingBold,
    fontSize: 11,
    color: colors.brown,
  },
  controlsBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
    backgroundColor: colors.cream,
    borderWidth: 1.5,
    borderColor: colors.clothShade,
    borderRadius: radius.sm,
    padding: spacing.xs + 2,
  },
  distBox: {
    gap: 3,
  },
  distLabel: {
    fontFamily: fonts.headingMedium,
    fontSize: 10.5,
    color: colors.brown,
  },
  distInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  distInput: {
    width: 72,
    height: 32,
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.brown,
    borderRadius: 8,
    paddingHorizontal: 8,
    fontFamily: fonts.latinBold,
    fontSize: 13,
    color: colors.brown,
  },
  distUnit: {
    fontFamily: fonts.bodyRegular,
    fontSize: 11.5,
    color: colors.saffron,
  },
  hlPair: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  hlChipHigh: {
    backgroundColor: colors.waterLight,
    borderWidth: 1,
    borderColor: colors.palm,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  hlChipLow: {
    backgroundColor: '#FFF4F1',
    borderWidth: 1,
    borderColor: colors.maroon,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  hlChipLabel: {
    fontFamily: fonts.bodyRegular,
    fontSize: 9.5,
    color: colors.brown,
    opacity: 0.78,
  },
  hlChipVal: {
    fontFamily: fonts.headingBold,
    fontSize: 11,
    color: colors.brown,
  },
  cautionBox: {
    backgroundColor: colors.skyCream,
    borderWidth: 1.5,
    borderColor: colors.sunset,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  cautionText: {
    fontFamily: fonts.body,
    fontSize: 11.5,
    lineHeight: 16.5,
    color: colors.brown,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  tile: {
    flexGrow: 1,
    flexBasis: '47%',
    minWidth: 220,
    backgroundColor: colors.cream,
    borderWidth: 1.5,
    borderColor: colors.clothShade,
    borderRadius: radius.sm,
    padding: spacing.xs + 3,
    gap: 6,
  },
  tileBest: {
    backgroundColor: colors.waterLight,
    borderColor: colors.palm,
  },
  tileSelected: {
    borderWidth: 2,
    borderColor: colors.sunset,
    ...hardShadow(2),
  },
  pressed: {
    opacity: 0.85,
  },
  tileTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
  },
  marketNameCol: {
    flex: 1,
  },
  marketName: {
    fontFamily: fonts.headingBold,
    fontSize: 13.5,
    color: colors.brown,
  },
  districtName: {
    fontFamily: fonts.bodyRegular,
    fontSize: 10.5,
    color: colors.brown,
    opacity: 0.72,
  },
  tagCol: {
    alignItems: 'flex-end',
  },
  bestTag: {
    backgroundColor: colors.palm,
    borderRadius: radius.pill,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  bestTagText: {
    fontFamily: fonts.headingBold,
    fontSize: 9.5,
    color: colors.white,
  },
  highTag: {
    backgroundColor: colors.turmeric,
    borderRadius: radius.pill,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: colors.brown,
  },
  highTagText: {
    fontFamily: fonts.headingBold,
    fontSize: 9.5,
    color: colors.brown,
  },
  metricsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 4,
  },
  metricCol: {
    gap: 1,
  },
  netCol: {
    alignItems: 'flex-end',
  },
  mLabel: {
    fontFamily: fonts.bodyRegular,
    fontSize: 9.5,
    color: colors.brown,
    opacity: 0.7,
  },
  mVal: {
    fontFamily: fonts.latinBold,
    fontSize: 13,
    color: colors.brown,
  },
  mSubVal: {
    fontFamily: fonts.bodyRegular,
    fontSize: 10.5,
    color: colors.saffron,
  },
  mNetVal: {
    fontFamily: fonts.latinBold,
    fontSize: 14,
    color: colors.palmDark,
  },
});

export default MandiComparisonPanel;
