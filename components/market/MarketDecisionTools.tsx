import React from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { MARKET_STRINGS } from '@/constants/market-i18n';
import { border, colors, fonts, hardShadow, radius, spacing } from '@/constants/uzhavu-theme';
import { useLanguage } from '@/hooks/use-language';
import type {
  EarningsSimulationResult,
  SellDecisionComparison,
} from '@/services/market';

interface MarketDecisionToolsProps {
  decision: SellDecisionComparison;
  simulation: EarningsSimulationResult;
  lotQuantity: number;
  platformFeePct: number;
  auctionSimPricePerUnit: number;
  onChangeQuantity: (q: number) => void;
  onChangeFeePct: (pct: number) => void;
  onChangeAuctionPrice: (p: number) => void;
  onOpenDirectAuction: () => void;
}

/**
 * Combines Innovation A ("Should I Sell Now?") and Innovation B (Farmer Earnings Simulator)
 * with transparent assumptions and direct linking to Uzhavu Direct auction creation.
 */
export function MarketDecisionTools({
  decision,
  simulation,
  lotQuantity,
  platformFeePct,
  auctionSimPricePerUnit,
  onChangeQuantity,
  onChangeFeePct,
  onChangeAuctionPrice,
  onOpenDirectAuction,
}: MarketDecisionToolsProps) {
  const { lang } = useLanguage();
  const mt = MARKET_STRINGS[lang];

  return (
    <View style={styles.wrap}>
      {/* Innovation A: Should I Sell Now? */}
      <View style={styles.card}>
        <View style={styles.topRow}>
          <View style={styles.titleCol}>
            <Text style={styles.title}>{mt.sellDecisionTitle}</Text>
            <Text style={styles.subtitle}>{mt.sellDecisionSubtitle}</Text>
          </View>

          <View style={styles.qtyControl}>
            <Text style={styles.qtyLabel}>{mt.quantityLabel}</Text>
            <View style={styles.qtyStepper}>
              <Pressable
                onPress={() => onChangeQuantity(Math.max(1, lotQuantity - 2))}
                style={styles.stepBtn}
              >
                <Text style={styles.stepBtnText}>-</Text>
              </Pressable>
              <Text style={styles.qtyVal}>
                {lotQuantity} {decision.commodity.unitLabel[lang].replace('₹/', '')}
              </Text>
              <Pressable
                onPress={() => onChangeQuantity(lotQuantity + 2)}
                style={styles.stepBtn}
              >
                <Text style={styles.stepBtnText}>+</Text>
              </Pressable>
            </View>
          </View>
        </View>

        <View style={styles.optionsGrid}>
          <View style={styles.optTile}>
            <Text style={styles.optLabel}>{mt.localMandiOption}</Text>
            <Text style={styles.optPlace} numberOfLines={1}>
              {decision.selectedMarketName[lang]}
            </Text>
            <Text style={styles.optVal}>₹{decision.selectedMandiNet.toLocaleString('en-IN')}</Text>
            <Text style={styles.optSub}>
              {mt.grossValueLabel}: ₹{decision.selectedMandiGross.toLocaleString('en-IN')}
            </Text>
          </View>

          <View style={[styles.optTile, styles.optTileGreen]}>
            <Text style={styles.optLabel}>{mt.bestNetMandiOption}</Text>
            <Text style={styles.optPlace} numberOfLines={1}>
              {decision.bestNetMandiName[lang]}
            </Text>
            <Text style={styles.optVal}>₹{decision.bestMandiNet.toLocaleString('en-IN')}</Text>
            <Text style={styles.optSub}>
              {mt.grossValueLabel}: ₹{decision.bestMandiGross.toLocaleString('en-IN')}
            </Text>
          </View>

          <View style={[styles.optTile, styles.optTileSunset]}>
            <Text style={styles.optLabel}>{mt.directStartOption}</Text>
            <Text style={styles.optPlace} numberOfLines={1}>
              ₹{decision.auctionSuggestedStartPerUnit} ({mt.estimatedNetLabel})
            </Text>
            <Text style={styles.optVal}>
              ₹{decision.auctionExpectedGrossAtStart.toLocaleString('en-IN')}
            </Text>
            <Text style={styles.optSub}>
              ₹{decision.auctionRangeLowPerUnit}–₹{decision.auctionRangeHighPerUnit}
            </Text>
          </View>
        </View>

        <Text style={styles.guidanceText}>{decision.summaryGuidance[lang]}</Text>
        <Text style={styles.disclaimerText}>{decision.uncertaintyDisclaimer[lang]}</Text>

        <Pressable
          onPress={onOpenDirectAuction}
          accessibilityRole="button"
          style={({ pressed }) => [styles.directCta, pressed && styles.pressed]}
        >
          <Text style={styles.directCtaText}>{mt.sellDirectCta}</Text>
        </Pressable>
      </View>

      {/* Innovation B: Farmer Earnings Simulator */}
      <View style={styles.card}>
        <Text style={styles.title}>{mt.earningsTitle}</Text>
        <Text style={styles.subtitle}>{mt.earningsSubtitle}</Text>

        <View style={styles.simControls}>
          <View style={styles.simField}>
            <Text style={styles.simFieldLabel}>
              {mt.directColumn} (₹/{decision.commodity.unitLabel[lang].replace('₹/', '')})
            </Text>
            <TextInput
              value={String(auctionSimPricePerUnit)}
              onChangeText={(txt) => {
                const n = Number(txt.replace(/[^0-9.]/g, ''));
                if (Number.isFinite(n) && n >= 0) onChangeAuctionPrice(Math.round(n));
              }}
              keyboardType="numeric"
              style={styles.simInput}
            />
          </View>

          <View style={styles.simField}>
            <Text style={styles.simFieldLabel}>{mt.platformFeeLabel}</Text>
            <TextInput
              value={String(platformFeePct)}
              onChangeText={(txt) => {
                const n = Number(txt.replace(/[^0-9.]/g, ''));
                if (Number.isFinite(n) && n >= 0 && n <= 20) onChangeFeePct(n);
              }}
              keyboardType="numeric"
              style={styles.simInput}
            />
          </View>
        </View>

        <View style={styles.comparePair}>
          <View style={styles.colCard}>
            <Text style={styles.colTitle}>{mt.mandiColumn}</Text>
            <Text style={styles.colRow}>
              {mt.grossValueLabel}: ₹{simulation.mandiGross.toLocaleString('en-IN')}
            </Text>
            <Text style={styles.colRow}>
              {mt.colTransport}: -₹{simulation.mandiTransport.toLocaleString('en-IN')}
            </Text>
            <Text style={styles.colNet}>
              {mt.estimatedNetLabel}: ₹{simulation.mandiNet.toLocaleString('en-IN')}
            </Text>
          </View>

          <View style={[styles.colCard, styles.colCardDirect]}>
            <Text style={styles.colTitle}>{mt.directColumn}</Text>
            <Text style={styles.colRow}>
              {mt.grossValueLabel}: ₹{simulation.auctionGross.toLocaleString('en-IN')}
            </Text>
            <Text style={styles.colRow}>
              {mt.feeLabel}: -₹{simulation.auctionFee.toLocaleString('en-IN')} · {mt.colTransport}: -₹
              {simulation.auctionTransport.toLocaleString('en-IN')}
            </Text>
            <Text style={[styles.colNet, { color: colors.palmDark }]}>
              {mt.estimatedNetLabel}: ₹{simulation.auctionNet.toLocaleString('en-IN')}
            </Text>
          </View>
        </View>

        <View style={styles.diffStrip}>
          <Text style={styles.diffLabel}>{mt.netDiffLabel}</Text>
          <Text
            style={[
              styles.diffVal,
              { color: simulation.netDifference >= 0 ? colors.palmDark : colors.maroon },
            ]}
          >
            {simulation.netDifference >= 0 ? '+' : ''}₹{simulation.netDifference.toLocaleString('en-IN')}
          </Text>
        </View>

        <Text style={styles.disclaimerText}>{simulation.assumptionsNote[lang]}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
    gap: spacing.sm,
  },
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
  topRow: {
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
  qtyControl: {
    alignItems: 'flex-end',
    gap: 2,
  },
  qtyLabel: {
    fontFamily: fonts.bodyRegular,
    fontSize: 10,
    color: colors.saffron,
  },
  qtyStepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.cream,
    borderWidth: 1.5,
    borderColor: colors.brown,
    borderRadius: radius.pill,
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  stepBtn: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.brown,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnText: {
    fontFamily: fonts.latinBold,
    fontSize: 14,
    color: colors.brown,
  },
  qtyVal: {
    fontFamily: fonts.latinBold,
    fontSize: 12,
    color: colors.brown,
    paddingHorizontal: 4,
  },
  optionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  optTile: {
    flexGrow: 1,
    flexBasis: '30%',
    minWidth: 150,
    backgroundColor: colors.cream,
    borderWidth: 1.5,
    borderColor: colors.clothShade,
    borderRadius: radius.sm,
    padding: spacing.xs + 2,
    gap: 2,
  },
  optTileGreen: {
    backgroundColor: colors.waterLight,
    borderColor: colors.palm,
  },
  optTileSunset: {
    backgroundColor: colors.skyCream,
    borderColor: colors.sunset,
  },
  optLabel: {
    fontFamily: fonts.headingMedium,
    fontSize: 10,
    color: colors.saffron,
  },
  optPlace: {
    fontFamily: fonts.headingBold,
    fontSize: 12,
    color: colors.brown,
  },
  optVal: {
    fontFamily: fonts.latinBold,
    fontSize: 16,
    color: colors.brown,
  },
  optSub: {
    fontFamily: fonts.bodyRegular,
    fontSize: 10,
    color: colors.brown,
    opacity: 0.78,
  },
  guidanceText: {
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 18,
    color: colors.brown,
  },
  disclaimerText: {
    fontFamily: fonts.bodyRegular,
    fontSize: 10.5,
    lineHeight: 15,
    color: colors.brown,
    opacity: 0.72,
  },
  directCta: {
    backgroundColor: colors.sunset,
    borderWidth: border.width,
    borderColor: colors.brown,
    borderRadius: radius.sm,
    paddingVertical: 11,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
    ...hardShadow(2),
  },
  directCtaText: {
    fontFamily: fonts.headingBold,
    fontSize: 13.5,
    color: colors.white,
  },
  pressed: {
    opacity: 0.85,
  },
  simControls: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  simField: {
    flexGrow: 1,
    flexBasis: '47%',
    minWidth: 160,
    gap: 3,
  },
  simFieldLabel: {
    fontFamily: fonts.headingMedium,
    fontSize: 10.5,
    color: colors.brown,
  },
  simInput: {
    height: 36,
    backgroundColor: colors.cream,
    borderWidth: 1.5,
    borderColor: colors.brown,
    borderRadius: 8,
    paddingHorizontal: 10,
    fontFamily: fonts.latinBold,
    fontSize: 13,
    color: colors.brown,
  },
  comparePair: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  colCard: {
    flexGrow: 1,
    flexBasis: '47%',
    minWidth: 200,
    backgroundColor: colors.cream,
    borderWidth: 1.5,
    borderColor: colors.clothShade,
    borderRadius: radius.sm,
    padding: spacing.xs + 3,
    gap: 3,
  },
  colCardDirect: {
    backgroundColor: colors.waterLight,
    borderColor: colors.palm,
  },
  colTitle: {
    fontFamily: fonts.headingBold,
    fontSize: 12.5,
    color: colors.brown,
  },
  colRow: {
    fontFamily: fonts.bodyRegular,
    fontSize: 11,
    color: colors.brown,
    opacity: 0.85,
  },
  colNet: {
    fontFamily: fonts.headingBold,
    fontSize: 13.5,
    color: colors.brown,
    marginTop: 2,
  },
  diffStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.skyCream,
    borderWidth: 1.5,
    borderColor: colors.brown,
    borderRadius: 10,
    paddingHorizontal: spacing.sm,
    paddingVertical: 7,
  },
  diffLabel: {
    fontFamily: fonts.headingBold,
    fontSize: 12,
    color: colors.brown,
  },
  diffVal: {
    fontFamily: fonts.latinBold,
    fontSize: 15,
  },
});

export default MarketDecisionTools;
