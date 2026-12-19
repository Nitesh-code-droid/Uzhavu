import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { CommodityIcon } from '@/components/market';
import { AUCTION_STRINGS } from '@/constants/auction-i18n';
import { border, colors, fonts, hardShadow, radius, spacing } from '@/constants/uzhavu-theme';
import { useLanguage } from '@/hooks/use-language';
import { getCommodityById } from '@/services/market';
import type { AuctionListing } from '@/services/auction';

interface AuctionListingCardProps {
  listing: AuctionListing;
  nowMs: number;
  saved: boolean;
  onToggleSave: () => void;
  onPressOpenRoom: () => void;
}

export function formatRemainingTime(endsAtIso: string, startsAtIso: string, status: AuctionListing['status'], nowMs: number, endedLabel: string, upcomingLabel: string): string {
  if (status === 'completed') return endedLabel;
  if (status === 'upcoming') {
    const startDiff = Math.max(0, Math.floor((new Date(startsAtIso).getTime() - nowMs) / 1000));
    const mins = Math.ceil(startDiff / 60);
    return `${upcomingLabel} · ${mins}m`;
  }
  const diffSec = Math.max(0, Math.floor((new Date(endsAtIso).getTime() - nowMs) / 1000));
  if (diffSec <= 0) return endedLabel;
  const hrs = Math.floor(diffSec / 3600);
  const mins = Math.floor((diffSec % 3600) / 60);
  const secs = diffSec % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return hrs > 0 ? `${hrs}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
}

export function AuctionListingCard({
  listing,
  nowMs,
  saved,
  onToggleSave,
  onPressOpenRoom,
}: AuctionListingCardProps) {
  const { lang } = useLanguage();
  const s = AUCTION_STRINGS[lang];
  const commodity = getCommodityById(listing.commodityId);

  const statusStyle =
    listing.status === 'live'
      ? { bg: colors.palm, text: colors.white }
      : listing.status === 'upcoming'
        ? { bg: colors.turmeric, text: colors.brown }
        : { bg: colors.clothShade, text: colors.brown };

  const timerText = formatRemainingTime(
    listing.endsAt,
    listing.startsAt,
    listing.status,
    nowMs,
    s.endedLabel,
    s.upcomingLabel,
  );

  return (
    <View style={styles.card}>
      {/* Top Visual & Status Strip */}
      <View style={styles.topRow}>
        <View style={styles.visualWrap}>
          {listing.imageUri ? (
            <Image source={{ uri: listing.imageUri }} style={styles.thumbImg} resizeMode="cover" />
          ) : (
            <CommodityIcon id={listing.commodityId} size={52} />
          )}
        </View>

        <View style={styles.metaCol}>
          <View style={styles.badgeRow}>
            <View style={[styles.statusBadge, { backgroundColor: statusStyle.bg }]}>
              <Text style={[styles.statusText, { color: statusStyle.text }]}>
                {s.statuses[listing.status]}
              </Text>
            </View>
            <View style={styles.demoBadge}>
              <Text style={styles.demoBadgeText}>{s.demoTag}</Text>
            </View>
            <View style={styles.gradeBadge}>
              <Text style={styles.gradeText}>Grade {listing.quality.farmerConfirmedGrade}</Text>
            </View>
          </View>

          <Text style={styles.title} numberOfLines={2}>
            {listing.title[lang]}
          </Text>
          <Text style={styles.sellerLine} numberOfLines={1}>
            {commodity.name[lang]} · {listing.quantityUnits} {listing.unitLabel[lang].replace('₹/', '')} · {listing.locationName}
          </Text>
        </View>

        <Pressable
          onPress={onToggleSave}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.saveBtn,
            saved && styles.saveBtnActive,
            pressed && styles.pressed,
          ]}
        >
          <Text style={[styles.saveText, saved && styles.saveTextActive]}>
            {saved ? s.savedListingCta : s.saveListingCta}
          </Text>
        </Pressable>
      </View>

      {/* Bid Snapshot Row */}
      <View style={styles.priceGrid}>
        <View style={styles.priceBox}>
          <Text style={styles.priceLabel}>
            {listing.status === 'completed' ? s.winningBidLabel : s.currentBidLabel}
          </Text>
          <Text style={styles.priceVal}>₹{listing.currentHighestBid.toLocaleString('en-IN')}</Text>
          <Text style={styles.unitHint}>{listing.unitLabel[lang]}</Text>
        </View>

        <View style={styles.priceBox}>
          <Text style={styles.priceLabel}>{s.startingBidLabel}</Text>
          <Text style={styles.subPriceVal}>₹{listing.startingBidPerUnit.toLocaleString('en-IN')}</Text>
          <Text style={styles.unitHint}>{s.bidsCountLabel(listing.bids.length)}</Text>
        </View>

        <View style={[styles.priceBox, listing.status === 'live' && styles.timerBoxLive]}>
          <Text style={styles.priceLabel}>{s.timeLeftLabel}</Text>
          <Text style={styles.timerVal} numberOfLines={1}>
            {timerText}
          </Text>
          <Text style={styles.unitHint} numberOfLines={1}>
            {listing.sellerName}
          </Text>
        </View>
      </View>

      <Pressable
        onPress={onPressOpenRoom}
        accessibilityRole="button"
        style={({ pressed }) => [styles.roomBtn, pressed && styles.pressed]}
      >
        <Text style={styles.roomBtnText}>{s.enterRoomCta} →</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexGrow: 1,
    flexBasis: '48%',
    minWidth: 270,
    backgroundColor: colors.white,
    borderWidth: border.width,
    borderColor: colors.brown,
    borderRadius: radius.md,
    padding: spacing.sm + 2,
    gap: spacing.xs + 2,
    ...hardShadow(3),
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.xs + 2,
  },
  visualWrap: {
    width: 52,
    height: 52,
    borderRadius: 12,
    overflow: 'hidden',
  },
  thumbImg: {
    width: 52,
    height: 52,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.brown,
  },
  metaCol: {
    flex: 1,
    gap: 3,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
  },
  statusBadge: {
    paddingHorizontal: 7,
    paddingVertical: 1.5,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.brown,
  },
  statusText: {
    fontFamily: fonts.headingBold,
    fontSize: 9.5,
  },
  demoBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.maroon,
    backgroundColor: '#FFF4F1',
  },
  demoBadgeText: {
    fontFamily: fonts.latinBold,
    fontSize: 9.5,
    color: colors.maroon,
  },
  gradeBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.brown,
    backgroundColor: colors.skyCream,
  },
  gradeText: {
    fontFamily: fonts.latinBold,
    fontSize: 9.5,
    color: colors.brown,
  },
  title: {
    fontFamily: fonts.headingBold,
    fontSize: 13.5,
    lineHeight: 18,
    color: colors.brown,
  },
  sellerLine: {
    fontFamily: fonts.bodyRegular,
    fontSize: 11,
    color: colors.saffron,
  },
  saveBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.brown,
    backgroundColor: colors.cream,
  },
  saveBtnActive: {
    backgroundColor: colors.turmeric,
  },
  saveText: {
    fontFamily: fonts.headingMedium,
    fontSize: 10.5,
    color: colors.brown,
  },
  saveTextActive: {
    fontFamily: fonts.headingBold,
  },
  priceGrid: {
    flexDirection: 'row',
    gap: 6,
  },
  priceBox: {
    flex: 1,
    backgroundColor: colors.cream,
    borderWidth: 1.5,
    borderColor: colors.clothShade,
    borderRadius: 10,
    paddingHorizontal: 7,
    paddingVertical: 5,
    gap: 1,
  },
  timerBoxLive: {
    backgroundColor: colors.waterLight,
    borderColor: colors.palm,
  },
  priceLabel: {
    fontFamily: fonts.bodyRegular,
    fontSize: 9.5,
    color: colors.brown,
    opacity: 0.72,
  },
  priceVal: {
    fontFamily: fonts.latinBold,
    fontSize: 14,
    color: colors.palmDark,
  },
  subPriceVal: {
    fontFamily: fonts.latinBold,
    fontSize: 13,
    color: colors.brown,
  },
  timerVal: {
    fontFamily: fonts.latinBold,
    fontSize: 12.5,
    color: colors.maroon,
  },
  unitHint: {
    fontFamily: fonts.bodyRegular,
    fontSize: 9.5,
    color: colors.brown,
    opacity: 0.75,
  },
  roomBtn: {
    backgroundColor: colors.sunset,
    borderWidth: border.width,
    borderColor: colors.brown,
    borderRadius: radius.sm,
    paddingVertical: 8,
    alignItems: 'center',
  },
  roomBtnText: {
    fontFamily: fonts.headingBold,
    fontSize: 12.5,
    color: colors.white,
  },
  pressed: {
    opacity: 0.85,
  },
});

export default AuctionListingCard;
