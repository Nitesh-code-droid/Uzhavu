import React, { useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';

import { CommodityIcon } from '@/components/market';
import { AUCTION_STRINGS } from '@/constants/auction-i18n';
import { border, colors, fonts, hardShadow, radius, spacing } from '@/constants/uzhavu-theme';
import { useLanguage } from '@/hooks/use-language';
import type { PlaceBidResponse } from '@/hooks/use-auction';
import { getCommodityById, type MandiPriceRecord } from '@/services/market';
import {
  generateAuctionBrainInsights,
  getMinimumNextBid,
  type AuctionListing,
} from '@/services/auction';

import { formatRemainingTime } from './AuctionListingCard';

interface LiveBiddingRoomProps {
  listing: AuctionListing;
  nowMs: number;
  saved: boolean;
  mandiRecords: MandiPriceRecord[];
  onBack: () => void;
  onToggleSave: () => void;
  onPlaceBid: (amountPerUnit: number) => PlaceBidResponse;
  onTriggerRivalBid: () => PlaceBidResponse;
}

export function LiveBiddingRoom({
  listing,
  nowMs,
  saved,
  mandiRecords,
  onBack,
  onToggleSave,
  onPlaceBid,
  onTriggerRivalBid,
}: LiveBiddingRoomProps) {
  const { lang } = useLanguage();
  const s = AUCTION_STRINGS[lang];
  const { width } = useWindowDimensions();
  const isWide = width >= 900;

  const minNextBid = getMinimumNextBid(listing);
  const [customBidText, setCustomBidText] = useState(String(minNextBid));
  const [bidFeedback, setBidFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  const commodity = getCommodityById(listing.commodityId);

  const timerText = formatRemainingTime(
    listing.endsAt,
    listing.startsAt,
    listing.status,
    nowMs,
    s.endedLabel,
    s.upcomingLabel,
  );

  const relevantRecords = useMemo(
    () => mandiRecords.filter((r) => r.commodityId === listing.commodityId),
    [mandiRecords, listing.commodityId],
  );

  const brainInsights = useMemo(
    () => generateAuctionBrainInsights(listing, relevantRecords),
    [listing, relevantRecords],
  );

  const handlePlace = (amount: number) => {
    const res = onPlaceBid(amount);
    if (!res.ok) {
      setBidFeedback({ ok: false, msg: res.reason?.[lang] ?? 'Invalid bid' });
    } else {
      setBidFeedback({
        ok: true,
        msg: `${s.yourDemoBidTag}: ₹${Math.round(amount).toLocaleString('en-IN')}`,
      });
      setCustomBidText(String(Math.round(amount) + listing.minBidIncrement));
    }
  };

  const quickAmounts = [
    minNextBid,
    minNextBid + listing.minBidIncrement,
    minNextBid + listing.minBidIncrement * 2,
  ];

  const sortedBids = [...listing.bids].reverse();

  return (
    <View style={styles.root}>
      {/* Room Top Bar */}
      <View style={styles.roomTopBar}>
        <Pressable
          onPress={onBack}
          accessibilityRole="button"
          style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
        >
          <Text style={styles.backText}>{s.roomBackToList}</Text>
        </Pressable>

        <View style={styles.topRightBadges}>
          <View style={styles.simPill}>
            <Text style={styles.simPillText}>{s.simBannerTitle}</Text>
          </View>
          <Pressable
            onPress={onToggleSave}
            style={({ pressed }) => [styles.saveBtn, saved && styles.saveBtnActive, pressed && styles.pressed]}
          >
            <Text style={styles.saveBtnText}>{saved ? s.savedListingCta : s.saveListingCta}</Text>
          </Pressable>
        </View>
      </View>

      <View style={[styles.studioGrid, isWide && styles.studioGridWide]}>
        {/* Left Column: Produce Hero + Quality Checklist + Auction Brain */}
        <View style={[styles.leftCol, isWide && styles.leftColWide]}>
          <View style={styles.produceCard}>
            <View style={styles.mediaRow}>
              {listing.imageUri ? (
                <Image source={{ uri: listing.imageUri }} style={styles.heroImg} resizeMode="cover" />
              ) : (
                <View style={styles.iconShowcase}>
                  <CommodityIcon id={listing.commodityId} size={76} />
                </View>
              )}

              <View style={styles.heroMeta}>
                <View style={styles.badgeRow}>
                  <View
                    style={[
                      styles.statusBadge,
                      {
                        backgroundColor:
                          listing.status === 'live'
                            ? colors.palm
                            : listing.status === 'upcoming'
                              ? colors.turmeric
                              : colors.clothShade,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusText,
                        { color: listing.status === 'live' ? colors.white : colors.brown },
                      ]}
                    >
                      {s.statuses[listing.status]}
                    </Text>
                  </View>
                  <View style={styles.gradeBadge}>
                    <Text style={styles.gradeText}>Grade {listing.quality.farmerConfirmedGrade}</Text>
                  </View>
                </View>

                <Text style={styles.heroTitle}>{listing.title[lang]}</Text>
                <Text style={styles.heroSub}>
                  {commodity.name[lang]} · {listing.quantityUnits} {listing.unitLabel[lang].replace('₹/', '')}
                </Text>
                <Text style={styles.sellerMeta}>
                  {s.roomSellerLabel}: {listing.sellerName} ({listing.sellerVillage})
                </Text>
                <Text style={styles.sellerMeta}>
                  {s.roomHarvestLabel}: {listing.harvestDate} · {s.roomPickupLabel}: {s.pickups[listing.pickupPreference]}
                </Text>
              </View>
            </View>

            {listing.description ? (
              <Text style={styles.descText}>{listing.description}</Text>
            ) : null}

            {/* Quality Disclosure */}
            <View style={styles.qualityBox}>
              <Text style={styles.boxHeading}>
                {s.roomQualityTitle} · {listing.quality.confidenceLabel[lang]}
              </Text>
              <View style={styles.checkRow}>
                {listing.quality.checklist.map((k) => (
                  <View key={k} style={styles.checkPill}>
                    <Text style={styles.checkText}>✓ {s.checklistItems[k]}</Text>
                  </View>
                ))}
              </View>
              <Text style={styles.disclosureText}>{listing.quality.uncertaintyNotice[lang]}</Text>
            </View>
          </View>

          {/* Uzhavu Auction Brain */}
          <View style={styles.brainCard}>
            <Text style={styles.boxHeading}>{s.brainTitle}</Text>
            <Text style={styles.brainSub}>{s.brainSubtitle}</Text>
            <View style={styles.brainGrid}>
              {brainInsights.map((ins) => (
                <View
                  key={ins.id}
                  style={[
                    styles.brainTile,
                    ins.severity === 'positive'
                      ? styles.brainPositive
                      : ins.severity === 'attention'
                        ? styles.brainAttn
                        : null,
                  ]}
                >
                  <Text style={styles.brainTileTitle}>{ins.title[lang]}</Text>
                  <Text style={styles.brainTileDesc}>{ins.detail[lang]}</Text>
                </View>
              ))}
            </View>
          </View>
        </View>

        {/* Right Column: Live Bidding Console + Bid History Feed */}
        <View style={[styles.rightCol, isWide && styles.rightColWide]}>
          <View style={styles.consoleCard}>
            {/* Bid Telemetry Row */}
            <View style={styles.telemetryRow}>
              <View style={styles.telePrimary}>
                <Text style={styles.teleLabel}>
                  {listing.status === 'completed' ? s.winningBidLabel : s.currentBidLabel}
                </Text>
                <Text style={styles.teleBigVal}>
                  ₹{listing.currentHighestBid.toLocaleString('en-IN')}
                </Text>
                <Text style={styles.teleSub}>
                  {listing.unitLabel[lang]} · {s.bidsCountLabel(listing.bids.length)}
                </Text>
              </View>

              <View style={styles.teleSide}>
                <View style={styles.teleChip}>
                  <Text style={styles.teleChipLabel}>{s.timeLeftLabel}</Text>
                  <Text style={styles.teleTimer}>{timerText}</Text>
                </View>
                <View style={styles.teleChip}>
                  <Text style={styles.teleChipLabel}>{s.roomReserveLabel}</Text>
                  <Text style={styles.teleReserve}>
                    {listing.reservePricePerUnit !== null
                      ? `₹${listing.reservePricePerUnit.toLocaleString('en-IN')}`
                      : s.roomNoReserve}
                  </Text>
                </View>
              </View>
            </View>

            {/* Closed Winner Card OR Active Demo Bid Controls */}
            {listing.status === 'completed' ? (
              <View style={styles.closedBox}>
                <Text style={styles.closedTitle}>{s.roomAuctionClosedNotice}</Text>
                {listing.winningBid ? (
                  <Text style={styles.closedWinner}>
                    {s.winningBidLabel}: ₹{listing.winningBid.amountPerUnit.toLocaleString('en-IN')} ·{' '}
                    {listing.winningBid.bidderName}
                  </Text>
                ) : (
                  <Text style={styles.closedWinner}>{s.roomNoBidsYet}</Text>
                )}
              </View>
            ) : (
              <View style={styles.bidControlsBox}>
                <View style={styles.minRow}>
                  <Text style={styles.minLabel}>
                    {s.roomMinNextBidLabel}: ₹{minNextBid.toLocaleString('en-IN')} (+₹{listing.minBidIncrement})
                  </Text>
                </View>

                <View style={styles.quickRow}>
                  {quickAmounts.map((amt) => (
                    <Pressable
                      key={amt}
                      onPress={() => handlePlace(amt)}
                      disabled={listing.status !== 'live'}
                      accessibilityRole="button"
                      style={({ pressed }) => [
                        styles.quickBtn,
                        listing.status !== 'live' && styles.disabledBtn,
                        pressed && styles.pressed,
                      ]}
                    >
                      <Text style={styles.quickBtnText}>₹{amt.toLocaleString('en-IN')}</Text>
                    </Pressable>
                  ))}
                </View>

                <View style={styles.customRow}>
                  <TextInput
                    value={customBidText}
                    onChangeText={setCustomBidText}
                    keyboardType="numeric"
                    placeholder={s.roomCustomPlaceholder}
                    placeholderTextColor="#9A7A62"
                    style={styles.customInput}
                  />
                  <Pressable
                    onPress={() => handlePlace(Number(customBidText.replace(/[^0-9.]/g, '')))}
                    disabled={listing.status !== 'live'}
                    accessibilityRole="button"
                    style={({ pressed }) => [
                      styles.placeBtn,
                      listing.status !== 'live' && styles.disabledBtn,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text style={styles.placeBtnText}>{s.roomPlaceBidCta}</Text>
                  </Pressable>
                </View>

                {listing.status === 'live' ? (
                  <Pressable
                    onPress={() => {
                      const res = onTriggerRivalBid();
                      if (!res.ok && res.reason) {
                        setBidFeedback({ ok: false, msg: res.reason[lang] });
                      }
                    }}
                    accessibilityRole="button"
                    style={({ pressed }) => [styles.simRivalBtn, pressed && styles.pressed]}
                  >
                    <Text style={styles.simRivalText}>{s.roomSimulateNowBtn}</Text>
                  </Pressable>
                ) : null}

                {bidFeedback ? (
                  <View
                    style={[
                      styles.feedbackBox,
                      bidFeedback.ok ? styles.feedbackOk : styles.feedbackErr,
                    ]}
                  >
                    <Text
                      style={[
                        styles.feedbackText,
                        { color: bidFeedback.ok ? colors.palmDark : colors.maroon },
                      ]}
                    >
                      {bidFeedback.msg}
                    </Text>
                  </View>
                ) : null}
              </View>
            )}
          </View>

          {/* Live Simulated Bid Feed */}
          <View style={styles.feedCard}>
            <Text style={styles.boxHeading}>{s.roomBidHistoryTitle}</Text>
            {sortedBids.length === 0 ? (
              <Text style={styles.emptyFeedText}>{s.roomNoBidsYet}</Text>
            ) : (
              <ScrollView style={styles.feedList} nestedScrollEnabled>
                {sortedBids.map((b, idx) => (
                  <View
                    key={b.id}
                    style={[
                      styles.bidRow,
                      idx === 0 && styles.bidRowTop,
                      b.bidderType === 'you_demo' && styles.bidRowYou,
                    ]}
                  >
                    <View style={styles.bidderCol}>
                      <View style={styles.bidderTagRow}>
                        <Text style={styles.bidderName}>{b.bidderName}</Text>
                        <View style={styles.simTag}>
                          <Text style={styles.simTagText}>
                            {b.bidderType === 'you_demo' ? s.yourDemoBidTag : s.simulatedBidTag}
                          </Text>
                        </View>
                      </View>
                      <Text style={styles.bidTime}>
                        {b.bidderLocation} · {new Date(b.timestamp).toLocaleTimeString()}
                      </Text>
                    </View>

                    <Text style={styles.bidAmount}>₹{b.amountPerUnit.toLocaleString('en-IN')}</Text>
                  </View>
                ))}
              </ScrollView>
            )}
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    width: '100%',
    gap: spacing.sm,
  },
  roomTopBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  backBtn: {
    backgroundColor: colors.white,
    borderWidth: border.width,
    borderColor: colors.brown,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
  },
  backText: {
    fontFamily: fonts.headingBold,
    fontSize: 12,
    color: colors.brown,
  },
  topRightBadges: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  simPill: {
    backgroundColor: '#FFF4F1',
    borderWidth: 1.5,
    borderColor: colors.maroon,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  simPillText: {
    fontFamily: fonts.latinBold,
    fontSize: 10,
    color: colors.maroon,
  },
  saveBtn: {
    backgroundColor: colors.white,
    borderWidth: border.width,
    borderColor: colors.brown,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  saveBtnActive: {
    backgroundColor: colors.turmeric,
  },
  saveBtnText: {
    fontFamily: fonts.headingBold,
    fontSize: 11,
    color: colors.brown,
  },
  studioGrid: {
    gap: spacing.sm,
  },
  studioGridWide: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  leftCol: {
    gap: spacing.sm,
  },
  leftColWide: {
    width: '52%',
  },
  rightCol: {
    gap: spacing.sm,
  },
  rightColWide: {
    flex: 1,
    minWidth: 0,
  },
  produceCard: {
    backgroundColor: colors.white,
    borderWidth: border.width,
    borderColor: colors.brown,
    borderRadius: radius.md,
    padding: spacing.sm + 4,
    gap: spacing.xs + 2,
    ...hardShadow(3),
  },
  mediaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    alignItems: 'center',
  },
  heroImg: {
    width: 106,
    height: 106,
    borderRadius: radius.sm,
    borderWidth: border.width,
    borderColor: colors.brown,
  },
  iconShowcase: {
    width: 96,
    height: 96,
    borderRadius: radius.sm,
    backgroundColor: colors.skyCream,
    borderWidth: border.width,
    borderColor: colors.brown,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroMeta: {
    flex: 1,
    minWidth: 190,
    gap: 3,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: 5,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.brown,
  },
  statusText: {
    fontFamily: fonts.headingBold,
    fontSize: 10,
  },
  gradeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.brown,
    backgroundColor: colors.skyCream,
  },
  gradeText: {
    fontFamily: fonts.latinBold,
    fontSize: 10,
    color: colors.brown,
  },
  heroTitle: {
    fontFamily: fonts.heading,
    fontSize: 18,
    lineHeight: 24,
    color: colors.brown,
  },
  heroSub: {
    fontFamily: fonts.headingBold,
    fontSize: 12.5,
    color: colors.saffron,
  },
  sellerMeta: {
    fontFamily: fonts.bodyRegular,
    fontSize: 11,
    color: colors.brown,
    opacity: 0.8,
  },
  descText: {
    fontFamily: fonts.bodyRegular,
    fontSize: 12,
    lineHeight: 18,
    color: colors.brown,
    backgroundColor: colors.cream,
    padding: spacing.xs + 2,
    borderRadius: 10,
  },
  qualityBox: {
    backgroundColor: colors.waterLight,
    borderWidth: 1.5,
    borderColor: colors.brown,
    borderRadius: radius.sm,
    padding: spacing.xs + 4,
    gap: 6,
  },
  boxHeading: {
    fontFamily: fonts.headingBold,
    fontSize: 13.5,
    color: colors.brown,
  },
  checkRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
  },
  checkPill: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.palm,
    borderRadius: radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  checkText: {
    fontFamily: fonts.headingMedium,
    fontSize: 10.5,
    color: colors.palmDark,
  },
  disclosureText: {
    fontFamily: fonts.bodyRegular,
    fontSize: 10.5,
    lineHeight: 15,
    color: colors.brown,
    opacity: 0.82,
  },
  brainCard: {
    backgroundColor: colors.white,
    borderWidth: border.width,
    borderColor: colors.brown,
    borderRadius: radius.md,
    padding: spacing.sm + 4,
    gap: 6,
    ...hardShadow(3),
  },
  brainSub: {
    fontFamily: fonts.bodyRegular,
    fontSize: 11,
    color: colors.brown,
    opacity: 0.72,
  },
  brainGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  brainTile: {
    flexGrow: 1,
    flexBasis: '47%',
    minWidth: 180,
    backgroundColor: colors.cream,
    borderWidth: 1.5,
    borderColor: colors.clothShade,
    borderRadius: 10,
    padding: spacing.xs + 2,
    gap: 2,
  },
  brainPositive: {
    backgroundColor: colors.waterLight,
    borderColor: colors.palm,
  },
  brainAttn: {
    backgroundColor: '#FFF4F1',
    borderColor: colors.sunset,
  },
  brainTileTitle: {
    fontFamily: fonts.headingBold,
    fontSize: 12,
    color: colors.brown,
  },
  brainTileDesc: {
    fontFamily: fonts.bodyRegular,
    fontSize: 11,
    lineHeight: 16,
    color: colors.brown,
    opacity: 0.85,
  },
  consoleCard: {
    backgroundColor: colors.skyCream,
    borderWidth: border.width,
    borderColor: colors.brown,
    borderRadius: radius.md,
    padding: spacing.sm + 4,
    gap: spacing.sm,
    ...hardShadow(4),
  },
  telemetryRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  telePrimary: {
    flex: 1,
    minWidth: 170,
  },
  teleLabel: {
    fontFamily: fonts.headingMedium,
    fontSize: 11,
    color: colors.saffron,
  },
  teleBigVal: {
    fontFamily: fonts.heading,
    fontSize: 32,
    lineHeight: 38,
    color: colors.brown,
  },
  teleSub: {
    fontFamily: fonts.bodyRegular,
    fontSize: 11,
    color: colors.brown,
    opacity: 0.78,
  },
  teleSide: {
    gap: 6,
    minWidth: 135,
  },
  teleChip: {
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.brown,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  teleChipLabel: {
    fontFamily: fonts.bodyRegular,
    fontSize: 9.5,
    color: colors.brown,
    opacity: 0.72,
  },
  teleTimer: {
    fontFamily: fonts.latinBold,
    fontSize: 14,
    color: colors.maroon,
  },
  teleReserve: {
    fontFamily: fonts.latinBold,
    fontSize: 13,
    color: colors.palmDark,
  },
  closedBox: {
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.brown,
    borderRadius: radius.sm,
    padding: spacing.sm,
    gap: 4,
  },
  closedTitle: {
    fontFamily: fonts.headingBold,
    fontSize: 13,
    color: colors.maroon,
  },
  closedWinner: {
    fontFamily: fonts.body,
    fontSize: 12.5,
    color: colors.brown,
  },
  bidControlsBox: {
    backgroundColor: colors.white,
    borderWidth: border.width,
    borderColor: colors.brown,
    borderRadius: radius.sm,
    padding: spacing.sm,
    gap: spacing.xs + 2,
  },
  minRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  minLabel: {
    fontFamily: fonts.headingBold,
    fontSize: 12,
    color: colors.palmDark,
  },
  quickRow: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  quickBtn: {
    flex: 1,
    backgroundColor: colors.turmeric,
    borderWidth: 1.5,
    borderColor: colors.brown,
    borderRadius: radius.sm,
    paddingVertical: 9,
    alignItems: 'center',
  },
  quickBtnText: {
    fontFamily: fonts.latinBold,
    fontSize: 13,
    color: colors.brown,
  },
  customRow: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  customInput: {
    flex: 1,
    height: 40,
    backgroundColor: colors.cream,
    borderWidth: 1.5,
    borderColor: colors.brown,
    borderRadius: radius.sm,
    paddingHorizontal: 10,
    fontFamily: fonts.latinBold,
    fontSize: 14,
    color: colors.brown,
  },
  placeBtn: {
    backgroundColor: colors.sunset,
    borderWidth: border.width,
    borderColor: colors.brown,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeBtnText: {
    fontFamily: fonts.headingBold,
    fontSize: 13,
    color: colors.white,
  },
  simRivalBtn: {
    backgroundColor: colors.cream,
    borderWidth: 1.5,
    borderColor: colors.brown,
    borderRadius: radius.pill,
    paddingVertical: 7,
    alignItems: 'center',
  },
  simRivalText: {
    fontFamily: fonts.headingMedium,
    fontSize: 11.5,
    color: colors.brown,
  },
  disabledBtn: {
    opacity: 0.5,
  },
  feedbackBox: {
    borderRadius: 8,
    borderWidth: 1.5,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
  },
  feedbackOk: {
    backgroundColor: colors.waterLight,
    borderColor: colors.palm,
  },
  feedbackErr: {
    backgroundColor: '#FFF4F1',
    borderColor: colors.maroon,
  },
  feedbackText: {
    fontFamily: fonts.headingMedium,
    fontSize: 11.5,
  },
  feedCard: {
    backgroundColor: colors.white,
    borderWidth: border.width,
    borderColor: colors.brown,
    borderRadius: radius.md,
    padding: spacing.sm + 4,
    gap: spacing.xs,
    ...hardShadow(3),
  },
  emptyFeedText: {
    fontFamily: fonts.bodyRegular,
    fontSize: 12,
    color: colors.brown,
    opacity: 0.72,
  },
  feedList: {
    maxHeight: 240,
  },
  bidRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
    paddingVertical: 7,
    paddingHorizontal: spacing.xs + 2,
    borderRadius: 10,
    backgroundColor: colors.cream,
    borderWidth: 1,
    borderColor: colors.clothShade,
    marginBottom: 6,
  },
  bidRowTop: {
    borderColor: colors.sunset,
    backgroundColor: colors.skyCream,
  },
  bidRowYou: {
    borderColor: colors.palm,
    backgroundColor: colors.waterLight,
  },
  bidderCol: {
    flex: 1,
    gap: 2,
  },
  bidderTagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 5,
  },
  bidderName: {
    fontFamily: fonts.headingBold,
    fontSize: 12,
    color: colors.brown,
  },
  simTag: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.clothShade,
    borderRadius: radius.pill,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  simTagText: {
    fontFamily: fonts.bodyRegular,
    fontSize: 9.5,
    color: colors.saffron,
  },
  bidTime: {
    fontFamily: fonts.bodyRegular,
    fontSize: 10,
    color: colors.brown,
    opacity: 0.7,
  },
  bidAmount: {
    fontFamily: fonts.latinBold,
    fontSize: 14.5,
    color: colors.palmDark,
  },
  pressed: {
    opacity: 0.85,
  },
});

export default LiveBiddingRoom;
