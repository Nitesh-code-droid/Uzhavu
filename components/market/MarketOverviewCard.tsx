import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { MARKET_STRINGS } from '@/constants/market-i18n';
import { border, colors, fonts, hardShadow, radius, spacing } from '@/constants/uzhavu-theme';
import { useLanguage } from '@/hooks/use-language';
import type {
  CommodityInfo,
  MandiId,
  MandiMarketInfo,
  MandiPriceRecord,
  MarketBrainInsight,
} from '@/services/market';

import { CommodityIcon } from './CommodityIcon';

interface MarketOverviewCardProps {
  commodity: CommodityInfo;
  market: MandiMarketInfo;
  markets: MandiMarketInfo[];
  record: MandiPriceRecord;
  insights: MarketBrainInsight[];
  onSelectMarket: (id: MandiId) => void;
}

export function MarketOverviewCard({
  commodity,
  market,
  markets,
  record,
  insights,
  onSelectMarket,
}: MarketOverviewCardProps) {
  const { lang } = useLanguage();
  const mt = MARKET_STRINGS[lang];

  const diff = record.modalPrice - record.previousModalPrice;
  const pct =
    record.previousModalPrice > 0
      ? Math.round((diff / record.previousModalPrice) * 1000) / 10
      : 0;

  const activityBg =
    record.marketActivity === 'high'
      ? colors.palm
      : record.marketActivity === 'moderate'
        ? colors.turmeric
        : colors.waterLight;
  const activityText =
    record.marketActivity === 'high' ? colors.white : colors.brown;

  return (
    <View style={styles.wrap}>
      {/* Hero Market Card */}
      <View style={styles.heroCard}>
        <View style={styles.heroTop}>
          <View style={styles.commodityLead}>
            <CommodityIcon id={commodity.id} size={46} />
            <View style={styles.titleCol}>
              <View style={styles.demoTagRow}>
                <Text style={styles.demoPill}>{mt.demoBannerTitle}</Text>
              </View>
              <Text style={styles.commodityName}>{commodity.name[lang]}</Text>
              <Text style={styles.marketLocation} numberOfLines={1}>
                {market.name[lang]}, {market.district[lang]}
              </Text>
            </View>
          </View>

          <View style={[styles.activityBadge, { backgroundColor: activityBg }]}>
            <Text style={[styles.activityText, { color: activityText }]}>
              {mt.activityLevels[record.marketActivity]}
            </Text>
          </View>
        </View>

        {/* Market Location Selector Pills */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.mandiRow}
        >
          {markets.map((m) => {
            const active = m.id === market.id;
            return (
              <Pressable
                key={m.id}
                onPress={() => onSelectMarket(m.id)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                style={[styles.mandiChip, active && styles.mandiChipActive]}
              >
                <Text style={[styles.mandiChipText, active && styles.mandiChipTextActive]}>
                  {m.name[lang]}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Indicative Modal Price + Min/Max Grid */}
        <View style={styles.priceBox}>
          <View style={styles.modalCol}>
            <Text style={styles.modalLabel}>{mt.indicativeModalLabel}</Text>
            <View style={styles.priceNumRow}>
              <Text style={styles.modalValue}>₹{record.modalPrice.toLocaleString('en-IN')}</Text>
              <Text style={styles.unitText}>{commodity.unitLabel[lang]}</Text>
            </View>
            <Text
              style={[
                styles.deltaText,
                { color: diff >= 0 ? colors.palmDark : colors.maroon },
              ]}
            >
              {diff >= 0 ? '▲' : '▼'} {diff >= 0 ? '+' : ''}₹{diff} ({pct >= 0 ? '+' : ''}
              {pct}%) · {mt.prevSessionLabel}
            </Text>
          </View>

          <View style={styles.rangeGrid}>
            <View style={styles.rangeMini}>
              <Text style={styles.rangeMiniLabel}>{mt.minPriceLabel}</Text>
              <Text style={styles.rangeMiniVal}>₹{record.minPrice}</Text>
            </View>
            <View style={styles.rangeMini}>
              <Text style={styles.rangeMiniLabel}>{mt.maxPriceLabel}</Text>
              <Text style={styles.rangeMiniVal}>₹{record.maxPrice}</Text>
            </View>
          </View>
        </View>

        <Text style={styles.seasonalNote}>{commodity.seasonalNote[lang]}</Text>

        <View style={styles.footRow}>
          <Text style={styles.footMeta}>{record.dataSourceLabel[lang]}</Text>
          <Text style={styles.footMeta}>
            {mt.updatedLabel}: {record.date}
          </Text>
        </View>
      </View>

      {/* Uzhavu Market Brain Bento */}
      <View style={styles.brainCard}>
        <View style={styles.brainHeader}>
          <Text style={styles.brainTitle}>{mt.brainTitle}</Text>
          <Text style={styles.brainSub}>{mt.brainSubtitle}</Text>
        </View>

        <View style={styles.insightGrid}>
          {insights.map((ins) => {
            const isAttn = ins.severity === 'attention';
            return (
              <View
                key={ins.id}
                style={[styles.insightTile, isAttn && styles.insightTileAttn]}
              >
                <View style={styles.insightTop}>
                  <Text style={styles.insightMetric}>{ins.supportingMetric}</Text>
                </View>
                <Text style={styles.insightTitle}>{ins.title[lang]}</Text>
                <Text style={styles.insightDesc}>{ins.explanation[lang]}</Text>
              </View>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
    gap: spacing.sm,
  },
  heroCard: {
    width: '100%',
    backgroundColor: colors.skyCream,
    borderWidth: border.width,
    borderColor: colors.brown,
    borderRadius: radius.md,
    padding: spacing.sm + 4,
    gap: spacing.xs + 2,
    ...hardShadow(3),
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  commodityLead: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  titleCol: {
    flex: 1,
    gap: 1,
  },
  demoTagRow: {
    flexDirection: 'row',
  },
  demoPill: {
    fontFamily: fonts.latinBold,
    fontSize: 9.5,
    color: colors.maroon,
    backgroundColor: '#FFF4F1',
    borderWidth: 1,
    borderColor: colors.maroon,
    borderRadius: radius.pill,
    paddingHorizontal: 7,
    paddingVertical: 1,
  },
  commodityName: {
    fontFamily: fonts.heading,
    fontSize: 21,
    lineHeight: 27,
    color: colors.brown,
  },
  marketLocation: {
    fontFamily: fonts.bodyRegular,
    fontSize: 12,
    color: colors.saffron,
  },
  activityBadge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.brown,
  },
  activityText: {
    fontFamily: fonts.headingBold,
    fontSize: 10.5,
  },
  mandiRow: {
    gap: 6,
    paddingVertical: 2,
  },
  mandiChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.brown,
    backgroundColor: colors.white,
  },
  mandiChipActive: {
    backgroundColor: colors.palm,
  },
  mandiChipText: {
    fontFamily: fonts.headingMedium,
    fontSize: 11,
    color: colors.brown,
  },
  mandiChipTextActive: {
    color: colors.white,
  },
  priceBox: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
    backgroundColor: colors.white,
    borderWidth: border.width,
    borderColor: colors.brown,
    borderRadius: radius.sm,
    padding: spacing.sm,
  },
  modalCol: {
    flex: 1,
    minWidth: 170,
    gap: 2,
  },
  modalLabel: {
    fontFamily: fonts.headingMedium,
    fontSize: 11,
    color: colors.saffron,
  },
  priceNumRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  modalValue: {
    fontFamily: fonts.heading,
    fontSize: 30,
    lineHeight: 36,
    color: colors.brown,
  },
  unitText: {
    fontFamily: fonts.headingMedium,
    fontSize: 12,
    color: colors.brown,
    opacity: 0.78,
  },
  deltaText: {
    fontFamily: fonts.latinBold,
    fontSize: 11.5,
  },
  rangeGrid: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  rangeMini: {
    minWidth: 82,
    backgroundColor: colors.cream,
    borderWidth: 1.5,
    borderColor: colors.clothShade,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    alignItems: 'center',
  },
  rangeMiniLabel: {
    fontFamily: fonts.bodyRegular,
    fontSize: 10,
    color: colors.brown,
    opacity: 0.72,
  },
  rangeMiniVal: {
    fontFamily: fonts.latinBold,
    fontSize: 14,
    color: colors.brown,
  },
  seasonalNote: {
    fontFamily: fonts.bodyRegular,
    fontSize: 11.5,
    lineHeight: 17,
    color: colors.brown,
    opacity: 0.85,
  },
  footRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 4,
    paddingTop: 4,
    borderTopWidth: 1,
    borderTopColor: colors.skyPeach,
  },
  footMeta: {
    fontFamily: fonts.bodyRegular,
    fontSize: 10,
    color: colors.brown,
    opacity: 0.72,
  },
  brainCard: {
    width: '100%',
    backgroundColor: colors.white,
    borderWidth: border.width,
    borderColor: colors.brown,
    borderRadius: radius.md,
    padding: spacing.sm + 4,
    gap: spacing.xs + 2,
    ...hardShadow(3),
  },
  brainHeader: {
    gap: 1,
  },
  brainTitle: {
    fontFamily: fonts.headingBold,
    fontSize: 15.5,
    color: colors.brown,
  },
  brainSub: {
    fontFamily: fonts.bodyRegular,
    fontSize: 11,
    color: colors.brown,
    opacity: 0.72,
  },
  insightGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  insightTile: {
    flexGrow: 1,
    flexBasis: '47%',
    minWidth: 195,
    backgroundColor: colors.cream,
    borderWidth: 1.5,
    borderColor: colors.clothShade,
    borderLeftWidth: 4,
    borderLeftColor: colors.palm,
    borderRadius: radius.sm,
    padding: spacing.xs + 3,
    gap: 3,
  },
  insightTileAttn: {
    backgroundColor: '#FFF4F1',
    borderLeftColor: colors.sunset,
  },
  insightTop: {
    flexDirection: 'row',
  },
  insightMetric: {
    fontFamily: fonts.latinBold,
    fontSize: 10,
    color: colors.saffron,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.clothShade,
    borderRadius: radius.pill,
    paddingHorizontal: 7,
    paddingVertical: 1,
  },
  insightTitle: {
    fontFamily: fonts.headingBold,
    fontSize: 12.5,
    color: colors.brown,
  },
  insightDesc: {
    fontFamily: fonts.bodyRegular,
    fontSize: 11,
    lineHeight: 16,
    color: colors.brown,
    opacity: 0.84,
  },
});

export default MarketOverviewCard;
