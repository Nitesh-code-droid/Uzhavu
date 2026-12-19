import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { CommodityIcon } from '@/components/market';
import { AUCTION_STRINGS } from '@/constants/auction-i18n';
import { border, colors, fonts, hardShadow, radius, spacing } from '@/constants/uzhavu-theme';
import { useLanguage } from '@/hooks/use-language';
import { getCommodityById, type MandiPriceRecord } from '@/services/market';
import type { AuctionListing } from '@/services/auction';

interface MarketplacePulsePanelProps {
  listings: AuctionListing[];
  allMarketRecords: MandiPriceRecord[];
  onOpenAuction: (listingId: string) => void;
}

/**
 * Innovation D: Community Market Pulse showing simulated auction activity,
 * popular commodities, and indicative demo mandi movements.
 */
export function MarketplacePulsePanel({
  listings,
  allMarketRecords,
  onOpenAuction,
}: MarketplacePulsePanelProps) {
  const { lang } = useLanguage();
  const s = AUCTION_STRINGS[lang];

  const activeByBids = useMemo(
    () =>
      [...listings]
        .filter((l) => l.status === 'live')
        .sort((a, b) => b.bids.length - a.bids.length)
        .slice(0, 4),
    [listings],
  );

  const movers = useMemo(() => {
    const seen = new Set<string>();
    const list: { commodityId: MandiPriceRecord['commodityId']; pct: number; modal: number }[] = [];
    for (const r of allMarketRecords) {
      if (seen.has(r.commodityId)) continue;
      seen.add(r.commodityId);
      const pct =
        r.previousModalPrice > 0
          ? Math.round(((r.modalPrice - r.previousModalPrice) / r.previousModalPrice) * 1000) / 10
          : 0;
      list.push({ commodityId: r.commodityId, pct, modal: r.modalPrice });
    }
    return list.sort((a, b) => Math.abs(b.pct) - Math.abs(a.pct)).slice(0, 6);
  }, [allMarketRecords]);

  return (
    <View style={styles.wrap}>
      <View style={styles.bannerCard}>
        <Text style={styles.title}>{s.pulseTitle}</Text>
        <Text style={styles.subtitle}>{s.pulseSubtitle}</Text>
      </View>

      <View style={styles.grid}>
        {/* Active Demo Auctions */}
        <View style={styles.panelCard}>
          <Text style={styles.panelHeading}>{s.pulseActiveAuctions}</Text>
          <View style={styles.listGap}>
            {activeByBids.map((a) => (
              <Pressable
                key={a.id}
                onPress={() => onOpenAuction(a.id)}
                style={({ pressed }) => [styles.pulseRow, pressed && styles.pressed]}
              >
                <CommodityIcon id={a.commodityId} size={34} />
                <View style={styles.rowInfo}>
                  <Text style={styles.rowTitle} numberOfLines={1}>
                    {a.title[lang]}
                  </Text>
                  <Text style={styles.rowMeta} numberOfLines={1}>
                    {s.bidsCountLabel(a.bids.length)} · {a.locationName}
                  </Text>
                </View>
                <Text style={styles.rowPrice}>₹{a.currentHighestBid}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* Indicative Mandi Movers */}
        <View style={styles.panelCard}>
          <Text style={styles.panelHeading}>{s.pulseMovers}</Text>
          <View style={styles.moversGrid}>
            {movers.map((m) => {
              const c = getCommodityById(m.commodityId);
              const up = m.pct >= 0;
              return (
                <View key={m.commodityId} style={styles.moverTile}>
                  <CommodityIcon id={c.id} size={28} />
                  <View style={styles.moverInfo}>
                    <Text style={styles.moverName} numberOfLines={1}>
                      {c.name[lang]}
                    </Text>
                    <Text style={styles.moverPrice}>₹{m.modal}</Text>
                  </View>
                  <Text
                    style={[
                      styles.moverPct,
                      { color: up ? colors.palmDark : colors.maroon },
                    ]}
                  >
                    {up ? '+' : ''}
                    {m.pct}%
                  </Text>
                </View>
              );
            })}
          </View>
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
  bannerCard: {
    backgroundColor: colors.skyCream,
    borderWidth: border.width,
    borderColor: colors.brown,
    borderRadius: radius.md,
    padding: spacing.sm + 4,
    gap: 2,
    ...hardShadow(2),
  },
  title: {
    fontFamily: fonts.headingBold,
    fontSize: 16,
    color: colors.brown,
  },
  subtitle: {
    fontFamily: fonts.bodyRegular,
    fontSize: 11.5,
    color: colors.brown,
    opacity: 0.78,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  panelCard: {
    flexGrow: 1,
    flexBasis: '48%',
    minWidth: 260,
    backgroundColor: colors.white,
    borderWidth: border.width,
    borderColor: colors.brown,
    borderRadius: radius.md,
    padding: spacing.sm + 4,
    gap: spacing.xs + 2,
    ...hardShadow(3),
  },
  panelHeading: {
    fontFamily: fonts.headingBold,
    fontSize: 14,
    color: colors.brown,
  },
  listGap: {
    gap: 6,
  },
  pulseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.cream,
    borderWidth: 1.5,
    borderColor: colors.clothShade,
    borderRadius: radius.sm,
    padding: 7,
  },
  pressed: {
    opacity: 0.85,
  },
  rowInfo: {
    flex: 1,
    gap: 1,
  },
  rowTitle: {
    fontFamily: fonts.headingBold,
    fontSize: 12,
    color: colors.brown,
  },
  rowMeta: {
    fontFamily: fonts.bodyRegular,
    fontSize: 10.5,
    color: colors.saffron,
  },
  rowPrice: {
    fontFamily: fonts.latinBold,
    fontSize: 13.5,
    color: colors.palmDark,
  },
  moversGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  moverTile: {
    flexGrow: 1,
    flexBasis: '47%',
    minWidth: 150,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: colors.cream,
    borderWidth: 1.5,
    borderColor: colors.clothShade,
    borderRadius: 10,
    padding: 7,
  },
  moverInfo: {
    flex: 1,
  },
  moverName: {
    fontFamily: fonts.headingBold,
    fontSize: 11.5,
    color: colors.brown,
  },
  moverPrice: {
    fontFamily: fonts.latin,
    fontSize: 10.5,
    color: colors.brown,
    opacity: 0.78,
  },
  moverPct: {
    fontFamily: fonts.latinBold,
    fontSize: 11.5,
  },
});

export default MarketplacePulsePanel;
