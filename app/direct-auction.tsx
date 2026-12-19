import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  AuctionListingCard,
  CreateAuctionWizard,
  LiveBiddingRoom,
  MarketplacePulsePanel,
} from '@/components/direct-auction';
import { BorderPattern } from '@/components/uzhavu/BorderPattern';
import { UzhavuLogo } from '@/components/uzhavu/UzhavuLogo';
import { AUCTION_STRINGS } from '@/constants/auction-i18n';
import { border, colors, fonts, hardShadow, radius, spacing } from '@/constants/uzhavu-theme';
import { useAuction } from '@/hooks/use-auction';
import { LanguageProvider, useLanguage } from '@/hooks/use-language';
import {
  COMMODITIES,
  MANDI_MARKETS,
  type CommodityId,
  type MandiId,
} from '@/services/market';
import type { AuctionStatus } from '@/services/auction';

type DirectStageTab = 'marketplace' | 'create' | 'activity' | 'pulse';

const STATUS_FILTERS: ('all' | AuctionStatus)[] = ['all', 'live', 'upcoming', 'completed'];

export default function DirectAuctionRoute() {
  return (
    <LanguageProvider>
      <DirectAuctionScreen />
    </LanguageProvider>
  );
}

function DirectAuctionScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ createFor?: string; market?: string; roomId?: string }>();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { lang, t, toggleLang } = useLanguage();
  const s = AUCTION_STRINGS[lang];

  const isWide = width >= 920;

  const {
    loading,
    listings,
    filteredListings,
    watchlistIds,
    role,
    statusFilter,
    commodityFilter,
    searchQuery,
    nowMs,
    allMarketRecords,
    setRole,
    setStatusFilter,
    setCommodityFilter,
    setSearchQuery,
    toggleWatchlist,
    placeDemoBid,
    triggerRivalBid,
    publishDraftAuction,
  } = useAuction();

  const [tab, setTab] = useState<DirectStageTab>('marketplace');
  const [activeRoomId, setActiveRoomId] = useState<string | null>(null);
  const [bannerNotice, setBannerNotice] = useState<string | null>(null);

  const initialCommodityId: CommodityId = useMemo(() => {
    const valid = COMMODITIES.some((c) => c.id === params.createFor);
    return valid ? (params.createFor as CommodityId) : 'tomato';
  }, [params.createFor]);

  const initialMandiId: MandiId = useMemo(() => {
    const valid = MANDI_MARKETS.some((m) => m.id === params.market);
    return valid ? (params.market as MandiId) : 'oddanchatram';
  }, [params.market]);

  useEffect(() => {
    if (params.createFor) {
      setRole('farmer');
      setTab('create');
      setActiveRoomId(null);
    } else if (params.roomId) {
      setActiveRoomId(params.roomId);
    }
  }, [params.createFor, params.roomId, setRole]);

  const activeListing = useMemo(
    () => listings.find((l) => l.id === activeRoomId) ?? null,
    [listings, activeRoomId],
  );

  const watchlistListings = useMemo(
    () => listings.filter((l) => watchlistIds.includes(l.id)),
    [listings, watchlistIds],
  );

  const myBidListings = useMemo(
    () => listings.filter((l) => l.bids.some((b) => b.bidderType === 'you_demo')),
    [listings],
  );

  const myPublishedListings = useMemo(
    () => listings.filter((l) => l.createdByFarmerDemo),
    [listings],
  );

  return (
    <View style={styles.root}>
      <View style={{ width }} pointerEvents="none">
        <BorderPattern width={width} height={12} />
      </View>

      <View style={[styles.safe, { paddingTop: Math.max(insets.top, spacing.xs) }]}>
        {/* Top bar */}
        <View style={styles.topBar}>
          <View style={styles.topLeft}>
            <Pressable
              onPress={() => {
                if (activeRoomId) {
                  setActiveRoomId(null);
                } else if (router.canGoBack()) {
                  router.back();
                } else {
                  router.replace('/');
                }
              }}
              accessibilityRole="button"
              hitSlop={8}
              style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
            >
              <Text style={styles.backText}>← {s.backHome}</Text>
            </Pressable>
            <UzhavuLogo size={24} withCaption={false} />
          </View>

          <View style={styles.topRight}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.moduleSwitcher}
            >
              <Pressable
                onPress={() => router.replace('/weather-preview')}
                style={({ pressed }) => [styles.moduleSeg, pressed && styles.pressed]}
              >
                <Text style={styles.moduleSegText}>{s.navWeather}</Text>
              </Pressable>
              <Pressable
                onPress={() => router.replace('/plant-diagnosis')}
                style={({ pressed }) => [styles.moduleSeg, pressed && styles.pressed]}
              >
                <Text style={styles.moduleSegText}>{s.navLeaf}</Text>
              </Pressable>
              <Pressable
                onPress={() => router.replace('/mandi')}
                style={({ pressed }) => [styles.moduleSeg, pressed && styles.pressed]}
              >
                <Text style={styles.moduleSegText}>{s.navMandi}</Text>
              </Pressable>
              <View style={[styles.moduleSeg, styles.moduleSegActive]}>
                <Text style={[styles.moduleSegText, styles.moduleSegTextActive]}>
                  {s.navDirect}
                </Text>
              </View>
            </ScrollView>

            <LanguageToggle lang={lang} onToggle={toggleLang} label={t.langToggleLabel} />
          </View>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: Math.max(insets.bottom, spacing.md) + spacing.sm },
          ]}
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.inner, isWide && styles.innerWide]}>
            {/* Command Strip: Title + Role Switcher + Demo Simulation Trust Banner */}
            <View style={[styles.commandGrid, isWide && styles.commandGridWide]}>
              <View style={styles.titleBlock}>
                <Text style={styles.eyebrow}>{s.eyebrow}</Text>
                <Text style={styles.pageTitle}>{s.pageTitle}</Text>
                <Text style={styles.pageSub}>{s.pageSubtitle}</Text>
              </View>

              <View style={styles.rightHeaderControls}>
                {/* Role Switcher */}
                <View style={styles.roleSwitch}>
                  <Text style={styles.roleLabel}>{s.roleLabel}:</Text>
                  {(['farmer', 'buyer'] as const).map((r) => {
                    const active = role === r;
                    return (
                      <Pressable
                        key={r}
                        onPress={() => setRole(r)}
                        style={[styles.roleSeg, active && styles.roleSegActive]}
                      >
                        <Text style={[styles.roleText, active && styles.roleTextActive]}>
                          {s.roles[r]}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                <View style={styles.simBanner}>
                  <Text style={styles.simBannerTitle}>{s.simBannerTitle}</Text>
                  <Text style={styles.simBannerBody}>{s.simBannerBody}</Text>
                </View>
              </View>
            </View>

            {bannerNotice ? (
              <View style={styles.toastBox}>
                <Text style={styles.toastText}>{bannerNotice}</Text>
                <Pressable onPress={() => setBannerNotice(null)}>
                  <Text style={styles.toastDismiss}>✕</Text>
                </Pressable>
              </View>
            ) : null}

            {loading ? (
              <View style={styles.loadingCard}>
                <ActivityIndicator color={colors.sunset} />
              </View>
            ) : activeListing ? (
              /* Immersive Live Bidding Room */
              <LiveBiddingRoom
                listing={activeListing}
                nowMs={nowMs}
                saved={watchlistIds.includes(activeListing.id)}
                mandiRecords={allMarketRecords}
                onBack={() => setActiveRoomId(null)}
                onToggleSave={() => toggleWatchlist(activeListing.id)}
                onPlaceBid={(amt) => placeDemoBid(activeListing.id, amt)}
                onTriggerRivalBid={() => triggerRivalBid(activeListing.id)}
              />
            ) : (
              <>
                {/* Main Marketplace Stage Tabs */}
                <View style={styles.stageTabs}>
                  {(
                    [
                      { key: 'marketplace', label: `${s.tabMarketplace} (${listings.length})` },
                      { key: 'create', label: s.tabCreate },
                      {
                        key: 'activity',
                        label: `${s.tabMyActivity} (${watchlistIds.length + myBidListings.length})`,
                      },
                      { key: 'pulse', label: s.tabPulse },
                    ] as const
                  ).map((tb) => {
                    const active = tab === tb.key;
                    return (
                      <Pressable
                        key={tb.key}
                        onPress={() => setTab(tb.key)}
                        accessibilityRole="tab"
                        accessibilityState={{ selected: active }}
                        style={({ pressed }) => [
                          styles.stageTabBtn,
                          active && styles.stageTabBtnActive,
                          pressed && styles.pressed,
                        ]}
                      >
                        <Text
                          style={[
                            styles.stageTabText,
                            active && styles.stageTabTextActive,
                          ]}
                          numberOfLines={1}
                        >
                          {tb.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                {tab === 'marketplace' ? (
                  <View style={styles.marketPane}>
                    {/* Search + Status + Commodity Filter Bar */}
                    <View style={styles.filterCard}>
                      <View style={styles.filterTop}>
                        <TextInput
                          value={searchQuery}
                          onChangeText={setSearchQuery}
                          placeholder={s.searchPlaceholder}
                          placeholderTextColor="#9A7A62"
                          style={styles.searchInput}
                        />
                        <ScrollView
                          horizontal
                          showsHorizontalScrollIndicator={false}
                          contentContainerStyle={styles.statusRow}
                        >
                          {STATUS_FILTERS.map((st) => {
                            const active = statusFilter === st;
                            const label = st === 'all' ? s.statusFilterAll : s.statuses[st];
                            return (
                              <Pressable
                                key={st}
                                onPress={() => setStatusFilter(st)}
                                style={[styles.filterChip, active && styles.filterChipActive]}
                              >
                                <Text
                                  style={[
                                    styles.filterChipText,
                                    active && styles.filterChipTextActive,
                                  ]}
                                >
                                  {label}
                                </Text>
                              </Pressable>
                            );
                          })}
                        </ScrollView>
                      </View>

                      <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        contentContainerStyle={styles.commFilterRow}
                      >
                        <Pressable
                          onPress={() => setCommodityFilter('all')}
                          style={[
                            styles.filterChip,
                            commodityFilter === 'all' && styles.filterChipActive,
                          ]}
                        >
                          <Text
                            style={[
                              styles.filterChipText,
                              commodityFilter === 'all' && styles.filterChipTextActive,
                            ]}
                          >
                            {s.statusFilterAll}
                          </Text>
                        </Pressable>
                        {COMMODITIES.slice(0, 8).map((c) => {
                          const active = commodityFilter === c.id;
                          return (
                            <Pressable
                              key={c.id}
                              onPress={() => setCommodityFilter(c.id)}
                              style={[styles.filterChip, active && styles.filterChipActive]}
                            >
                              <Text
                                style={[
                                  styles.filterChipText,
                                  active && styles.filterChipTextActive,
                                ]}
                              >
                                {c.name[lang]}
                              </Text>
                            </Pressable>
                          );
                        })}
                      </ScrollView>
                    </View>

                    {/* 2-Column Bento Listing Grid */}
                    <View style={styles.listingsGrid}>
                      {filteredListings.map((listing) => (
                        <AuctionListingCard
                          key={listing.id}
                          listing={listing}
                          nowMs={nowMs}
                          saved={watchlistIds.includes(listing.id)}
                          onToggleSave={() => toggleWatchlist(listing.id)}
                          onPressOpenRoom={() => setActiveRoomId(listing.id)}
                        />
                      ))}
                    </View>
                  </View>
                ) : tab === 'create' ? (
                  <CreateAuctionWizard
                    initialCommodityId={initialCommodityId}
                    initialMandiId={initialMandiId}
                    allMarketRecords={allMarketRecords}
                    onPublish={(draft) => {
                      const created = publishDraftAuction(draft);
                      setBannerNotice(s.publishedToast);
                      return created;
                    }}
                    onCreatedOpenRoom={(created) => {
                      setTab('marketplace');
                      setActiveRoomId(created.id);
                    }}
                  />
                ) : tab === 'activity' ? (
                  <View style={styles.activityPane}>
                    <View style={styles.activitySection}>
                      <Text style={styles.activityHeading}>
                        {s.watchlistTitle} ({watchlistListings.length})
                      </Text>
                      {watchlistListings.length === 0 ? (
                        <Text style={styles.emptyActivity}>{s.emptyWatchlist}</Text>
                      ) : (
                        <View style={styles.listingsGrid}>
                          {watchlistListings.map((l) => (
                            <AuctionListingCard
                              key={l.id}
                              listing={l}
                              nowMs={nowMs}
                              saved
                              onToggleSave={() => toggleWatchlist(l.id)}
                              onPressOpenRoom={() => setActiveRoomId(l.id)}
                            />
                          ))}
                        </View>
                      )}
                    </View>

                    <View style={styles.activitySection}>
                      <Text style={styles.activityHeading}>
                        {s.myBidsTitle} ({myBidListings.length})
                      </Text>
                      {myBidListings.length === 0 ? (
                        <Text style={styles.emptyActivity}>{s.emptyMyBids}</Text>
                      ) : (
                        <View style={styles.listingsGrid}>
                          {myBidListings.map((l) => (
                            <AuctionListingCard
                              key={l.id}
                              listing={l}
                              nowMs={nowMs}
                              saved={watchlistIds.includes(l.id)}
                              onToggleSave={() => toggleWatchlist(l.id)}
                              onPressOpenRoom={() => setActiveRoomId(l.id)}
                            />
                          ))}
                        </View>
                      )}
                    </View>

                    <View style={styles.activitySection}>
                      <Text style={styles.activityHeading}>
                        {s.myListingsTitle} ({myPublishedListings.length})
                      </Text>
                      {myPublishedListings.length === 0 ? (
                        <Text style={styles.emptyActivity}>{s.emptyMyListings}</Text>
                      ) : (
                        <View style={styles.listingsGrid}>
                          {myPublishedListings.map((l) => (
                            <AuctionListingCard
                              key={l.id}
                              listing={l}
                              nowMs={nowMs}
                              saved={watchlistIds.includes(l.id)}
                              onToggleSave={() => toggleWatchlist(l.id)}
                              onPressOpenRoom={() => setActiveRoomId(l.id)}
                            />
                          ))}
                        </View>
                      )}
                    </View>
                  </View>
                ) : (
                  <MarketplacePulsePanel
                    listings={listings}
                    allMarketRecords={allMarketRecords}
                    onOpenAuction={(id) => setActiveRoomId(id)}
                  />
                )}
              </>
            )}
          </View>
        </ScrollView>
      </View>

      <View style={{ width }} pointerEvents="none">
        <BorderPattern width={width} height={12} />
      </View>
      <View style={{ height: Math.max(insets.bottom, 0), backgroundColor: colors.cream }} />
    </View>
  );
}

function LanguageToggle({
  lang,
  onToggle,
  label,
}: {
  lang: 'ta' | 'en';
  onToggle: () => void;
  label: string;
}) {
  return (
    <Pressable
      onPress={onToggle}
      accessibilityRole="switch"
      accessibilityState={{ checked: lang === 'en' }}
      accessibilityLabel={label}
      hitSlop={8}
      style={({ pressed }) => [styles.langChip, pressed && styles.pressed]}
    >
      <View style={[styles.langSeg, lang === 'ta' && styles.langSegOn]}>
        <Text style={[styles.langText, lang === 'ta' && styles.langTextOn]}>தமிழ்</Text>
      </View>
      <View style={[styles.langSeg, lang === 'en' && styles.langSegOn]}>
        <Text style={[styles.langTextEn, lang === 'en' && styles.langTextOn]}>EN</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.cream,
  },
  safe: {
    flex: 1,
  },
  topBar: {
    minHeight: 50,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
    borderBottomWidth: 1.5,
    borderBottomColor: colors.clothShade,
  },
  topLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  topRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    flexShrink: 1,
  },
  backBtn: {
    paddingHorizontal: spacing.xs + 2,
    paddingVertical: 5,
    borderRadius: radius.pill,
    borderWidth: border.width,
    borderColor: colors.brown,
    backgroundColor: colors.white,
  },
  backText: {
    fontFamily: fonts.headingMedium,
    fontSize: 12,
    color: colors.brown,
  },
  moduleSwitcher: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 2,
    borderRadius: radius.pill,
    borderWidth: border.width,
    borderColor: colors.brown,
    backgroundColor: colors.white,
    gap: 2,
  },
  moduleSeg: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  moduleSegActive: {
    backgroundColor: colors.palm,
  },
  moduleSegText: {
    fontFamily: fonts.headingMedium,
    fontSize: 11,
    color: colors.brown,
  },
  moduleSegTextActive: {
    color: colors.white,
  },
  pressed: {
    opacity: 0.85,
  },
  langChip: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 2,
    borderRadius: radius.pill,
    borderWidth: border.width,
    borderColor: colors.brown,
    backgroundColor: colors.white,
    minHeight: 30,
  },
  langSeg: {
    paddingHorizontal: 9,
    paddingVertical: 2,
    borderRadius: radius.pill,
    minWidth: 32,
    alignItems: 'center',
  },
  langSegOn: {
    backgroundColor: colors.sunset,
  },
  langText: {
    fontFamily: fonts.headingMedium,
    fontSize: 12.5,
    color: colors.brown,
  },
  langTextEn: {
    fontFamily: fonts.latinBold,
    fontSize: 11.5,
    letterSpacing: 0.6,
    color: colors.brown,
  },
  langTextOn: {
    color: colors.white,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    alignItems: 'center',
  },
  inner: {
    width: '100%',
    maxWidth: 680,
    gap: spacing.sm,
  },
  innerWide: {
    maxWidth: 1240,
  },
  commandGrid: {
    gap: spacing.xs,
  },
  commandGridWide: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  titleBlock: {
    flex: 1,
    gap: 1,
  },
  eyebrow: {
    fontFamily: fonts.latinBold,
    fontSize: 10.5,
    letterSpacing: 1.2,
    color: colors.saffron,
  },
  pageTitle: {
    fontFamily: fonts.heading,
    fontSize: 20,
    color: colors.brown,
  },
  pageSub: {
    fontFamily: fonts.bodyRegular,
    fontSize: 11.5,
    color: colors.brown,
    opacity: 0.78,
  },
  rightHeaderControls: {
    gap: 6,
    maxWidth: 480,
  },
  roleSwitch: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: colors.white,
    borderWidth: border.width,
    borderColor: colors.brown,
    borderRadius: radius.pill,
    paddingHorizontal: 6,
    paddingVertical: 3,
    gap: 4,
  },
  roleLabel: {
    fontFamily: fonts.headingMedium,
    fontSize: 11,
    color: colors.saffron,
    marginLeft: 4,
  },
  roleSeg: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  roleSegActive: {
    backgroundColor: colors.sunset,
  },
  roleText: {
    fontFamily: fonts.headingMedium,
    fontSize: 11,
    color: colors.brown,
  },
  roleTextActive: {
    color: colors.white,
    fontFamily: fonts.headingBold,
  },
  simBanner: {
    backgroundColor: '#FFF4F1',
    borderWidth: 1.5,
    borderColor: colors.maroon,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 5,
  },
  simBannerTitle: {
    fontFamily: fonts.latinBold,
    fontSize: 10,
    color: colors.maroon,
  },
  simBannerBody: {
    fontFamily: fonts.bodyRegular,
    fontSize: 10.5,
    lineHeight: 15,
    color: colors.brown,
  },
  toastBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.waterLight,
    borderWidth: 1.5,
    borderColor: colors.palm,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
  },
  toastText: {
    fontFamily: fonts.headingBold,
    fontSize: 12,
    color: colors.palmDark,
  },
  toastDismiss: {
    fontFamily: fonts.latinBold,
    fontSize: 14,
    color: colors.brown,
    paddingHorizontal: 6,
  },
  loadingCard: {
    padding: spacing.lg,
    alignItems: 'center',
  },
  stageTabs: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    backgroundColor: colors.white,
    borderWidth: border.width,
    borderColor: colors.brown,
    borderRadius: radius.pill,
    padding: 3,
    gap: 4,
    ...hardShadow(2),
  },
  stageTabBtn: {
    flexGrow: 1,
    flexBasis: '22%',
    minWidth: 115,
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stageTabBtnActive: {
    backgroundColor: colors.palm,
  },
  stageTabText: {
    fontFamily: fonts.headingBold,
    fontSize: 11.5,
    color: colors.brown,
  },
  stageTabTextActive: {
    color: colors.white,
  },
  marketPane: {
    gap: spacing.sm,
  },
  filterCard: {
    backgroundColor: colors.white,
    borderWidth: border.width,
    borderColor: colors.brown,
    borderRadius: radius.md,
    padding: spacing.sm,
    gap: spacing.xs,
    ...hardShadow(2),
  },
  filterTop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.xs,
  },
  searchInput: {
    flexGrow: 1,
    minWidth: 190,
    height: 36,
    backgroundColor: colors.cream,
    borderWidth: 1.5,
    borderColor: colors.brown,
    borderRadius: radius.pill,
    paddingHorizontal: 14,
    fontFamily: fonts.body,
    fontSize: 12.5,
    color: colors.brown,
  },
  statusRow: {
    gap: 5,
    alignItems: 'center',
  },
  commFilterRow: {
    gap: 5,
    alignItems: 'center',
  },
  filterChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.clothShade,
    backgroundColor: colors.cream,
  },
  filterChipActive: {
    backgroundColor: colors.sunset,
    borderColor: colors.brown,
  },
  filterChipText: {
    fontFamily: fonts.headingMedium,
    fontSize: 11,
    color: colors.brown,
  },
  filterChipTextActive: {
    color: colors.white,
    fontFamily: fonts.headingBold,
  },
  listingsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  activityPane: {
    gap: spacing.sm,
  },
  activitySection: {
    backgroundColor: colors.white,
    borderWidth: border.width,
    borderColor: colors.brown,
    borderRadius: radius.md,
    padding: spacing.sm + 4,
    gap: spacing.xs + 2,
    ...hardShadow(2),
  },
  activityHeading: {
    fontFamily: fonts.headingBold,
    fontSize: 14.5,
    color: colors.brown,
  },
  emptyActivity: {
    fontFamily: fonts.bodyRegular,
    fontSize: 12,
    color: colors.brown,
    opacity: 0.72,
  },
});
