import { useRouter } from 'expo-router';
import React, { useState } from 'react';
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
  CommodityIcon,
  MandiComparisonPanel,
  MarketDecisionTools,
  MarketOverviewCard,
  PriceHistoryChart,
} from '@/components/market';
import { BorderPattern } from '@/components/uzhavu/BorderPattern';
import { UzhavuLogo } from '@/components/uzhavu/UzhavuLogo';
import { MARKET_STRINGS } from '@/constants/market-i18n';
import { border, colors, fonts, hardShadow, radius, spacing } from '@/constants/uzhavu-theme';
import { LanguageProvider, useLanguage } from '@/hooks/use-language';
import { useMarket } from '@/hooks/use-market';
import type { CommodityCategory } from '@/services/market';

type MandiWorkspaceTab = 'charts' | 'compare' | 'decisions';

const CATEGORY_TABS: ('all' | CommodityCategory)[] = [
  'all',
  'grain',
  'vegetable',
  'fruit_plantation',
  'cash_spice',
];

export default function MandiRoute() {
  return (
    <LanguageProvider>
      <MandiDashboardScreen />
    </LanguageProvider>
  );
}

function MandiDashboardScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { lang, t, toggleLang } = useLanguage();
  const mt = MARKET_STRINGS[lang];

  const isWide = width >= 940;
  const [activeTab, setActiveTab] = useState<MandiWorkspaceTab>('charts');

  const {
    loading,
    filteredCommodities,
    markets,
    selectedCommodity,
    selectedMarket,
    selectedRecord,
    searchQuery,
    selectedCategory,
    historyRange,
    historyStats,
    comparison,
    insights,
    sellDecision,
    earningsSimulation,
    lotQuantity,
    manualDistanceKm,
    platformFeePct,
    auctionSimPricePerUnit,
    setSelectedCommodityId,
    setSelectedMarketId,
    setSearchQuery,
    setSelectedCategory,
    setHistoryRange,
    setLotQuantity,
    setManualDistanceKm,
    setPlatformFeePct,
    setAuctionSimPricePerUnit,
  } = useMarket();

  const handleOpenDirectAuction = () => {
    router.push({
      pathname: '/direct-auction',
      params: {
        createFor: selectedCommodity.id,
        market: selectedMarket.id,
      },
    });
  };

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
                if (router.canGoBack()) router.back();
                else router.replace('/');
              }}
              accessibilityRole="button"
              hitSlop={8}
              style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
            >
              <Text style={styles.backText}>← {mt.backHome}</Text>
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
                <Text style={styles.moduleSegText}>{mt.navWeather}</Text>
              </Pressable>
              <Pressable
                onPress={() => router.replace('/plant-diagnosis')}
                style={({ pressed }) => [styles.moduleSeg, pressed && styles.pressed]}
              >
                <Text style={styles.moduleSegText}>{mt.navLeaf}</Text>
              </Pressable>
              <View style={[styles.moduleSeg, styles.moduleSegActive]}>
                <Text style={[styles.moduleSegText, styles.moduleSegTextActive]}>
                  {mt.navMandi}
                </Text>
              </View>
              <Pressable
                onPress={() => router.replace('/direct-auction')}
                style={({ pressed }) => [styles.moduleSeg, pressed && styles.pressed]}
              >
                <Text style={styles.moduleSegText}>{mt.navDirect}</Text>
              </Pressable>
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
            {/* Header + Explicit Demo Trust Banner */}
            <View style={[styles.headerGrid, isWide && styles.headerGridWide]}>
              <View style={styles.titleBlock}>
                <Text style={styles.eyebrow}>{mt.eyebrow}</Text>
                <Text style={styles.pageTitle}>{mt.pageTitle}</Text>
                <Text style={styles.pageSub}>{mt.pageSubtitle}</Text>
              </View>

              <View style={styles.demoNoticeBox}>
                <Text style={styles.demoNoticeTitle}>{mt.demoBannerTitle}</Text>
                <Text style={styles.demoNoticeBody}>{mt.demoBannerBody}</Text>
              </View>
            </View>

            {/* Interactive Commodity Explorer Bar */}
            <View style={styles.explorerCard}>
              <View style={styles.explorerControls}>
                <TextInput
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  placeholder={mt.searchPlaceholder}
                  placeholderTextColor="#9A7A62"
                  style={styles.searchInput}
                />
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.catRow}
                >
                  {CATEGORY_TABS.map((cat) => {
                    const active = selectedCategory === cat;
                    const label = cat === 'all' ? mt.allCategories : mt.categories[cat];
                    return (
                      <Pressable
                        key={cat}
                        onPress={() => setSelectedCategory(cat)}
                        style={[styles.catChip, active && styles.catChipActive]}
                      >
                        <Text style={[styles.catChipText, active && styles.catChipTextActive]}>
                          {label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>

              {filteredCommodities.length === 0 ? (
                <Text style={styles.emptySearch}>{mt.emptySearch}</Text>
              ) : (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.commodityStrip}
                >
                  {filteredCommodities.map((c) => {
                    const active = c.id === selectedCommodity.id;
                    return (
                      <Pressable
                        key={c.id}
                        onPress={() => setSelectedCommodityId(c.id)}
                        accessibilityRole="button"
                        accessibilityState={{ selected: active }}
                        style={({ pressed }) => [
                          styles.commTile,
                          active && styles.commTileActive,
                          pressed && styles.pressed,
                        ]}
                      >
                        <CommodityIcon id={c.id} size={32} />
                        <View style={styles.commTileMeta}>
                          <Text
                            style={[styles.commTileName, active && styles.commTileNameActive]}
                            numberOfLines={1}
                          >
                            {c.name[lang]}
                          </Text>
                          <Text
                            style={[styles.commTilePrice, active && styles.commTilePriceActive]}
                            numberOfLines={1}
                          >
                            ~₹{c.baseModalInr}
                          </Text>
                        </View>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              )}
            </View>

            {loading || !selectedRecord || !historyStats || !comparison ? (
              <View style={styles.loadingCard}>
                <ActivityIndicator color={colors.sunset} />
                <Text style={styles.loadingText}>{mt.loadingText}</Text>
              </View>
            ) : isWide ? (
              /* Desktop Two-Column Bento Cockpit */
              <View style={styles.cockpitRow}>
                <View style={styles.leftCol}>
                  <MarketOverviewCard
                    commodity={selectedCommodity}
                    market={selectedMarket}
                    markets={markets}
                    record={selectedRecord}
                    insights={insights}
                    onSelectMarket={setSelectedMarketId}
                  />
                </View>

                <View style={styles.rightCol}>
                  <View style={styles.tabBar}>
                    {(
                      [
                        { key: 'charts', label: mt.tabOverview },
                        { key: 'compare', label: mt.tabCompare },
                        { key: 'decisions', label: mt.tabDecisions },
                      ] as const
                    ).map((tb) => {
                      const active = activeTab === tb.key;
                      return (
                        <Pressable
                          key={tb.key}
                          onPress={() => setActiveTab(tb.key)}
                          accessibilityRole="tab"
                          accessibilityState={{ selected: active }}
                          style={[styles.tabBtn, active && styles.tabBtnActive]}
                        >
                          <Text
                            style={[styles.tabText, active && styles.tabTextActive]}
                            numberOfLines={1}
                          >
                            {tb.label}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>

                  {activeTab === 'charts' ? (
                    <PriceHistoryChart
                      stats={historyStats}
                      unitLabel={selectedCommodity.unitLabel[lang]}
                      range={historyRange}
                      onChangeRange={setHistoryRange}
                    />
                  ) : activeTab === 'compare' ? (
                    <MandiComparisonPanel
                      comparison={comparison}
                      selectedMarketId={selectedMarket.id}
                      manualDistanceKm={manualDistanceKm}
                      onSelectMarket={setSelectedMarketId}
                      onChangeDistanceKm={setManualDistanceKm}
                    />
                  ) : sellDecision && earningsSimulation ? (
                    <MarketDecisionTools
                      decision={sellDecision}
                      simulation={earningsSimulation}
                      lotQuantity={lotQuantity}
                      platformFeePct={platformFeePct}
                      auctionSimPricePerUnit={auctionSimPricePerUnit}
                      onChangeQuantity={setLotQuantity}
                      onChangeFeePct={setPlatformFeePct}
                      onChangeAuctionPrice={setAuctionSimPricePerUnit}
                      onOpenDirectAuction={handleOpenDirectAuction}
                    />
                  ) : null}
                </View>
              </View>
            ) : (
              /* Mobile Tabbed Cockpit */
              <View style={styles.mobileWrap}>
                <View style={styles.tabBar}>
                  {(
                    [
                      { key: 'charts', label: mt.tabOverview },
                      { key: 'compare', label: mt.tabCompare },
                      { key: 'decisions', label: mt.tabDecisions },
                    ] as const
                  ).map((tb) => {
                    const active = activeTab === tb.key;
                    return (
                      <Pressable
                        key={tb.key}
                        onPress={() => setActiveTab(tb.key)}
                        accessibilityRole="tab"
                        accessibilityState={{ selected: active }}
                        style={[styles.tabBtn, active && styles.tabBtnActive]}
                      >
                        <Text
                          style={[styles.tabText, active && styles.tabTextActive]}
                          numberOfLines={1}
                        >
                          {tb.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                {activeTab === 'charts' ? (
                  <View style={styles.mobilePane}>
                    <MarketOverviewCard
                      commodity={selectedCommodity}
                      market={selectedMarket}
                      markets={markets}
                      record={selectedRecord}
                      insights={insights}
                      onSelectMarket={setSelectedMarketId}
                    />
                    <PriceHistoryChart
                      stats={historyStats}
                      unitLabel={selectedCommodity.unitLabel[lang]}
                      range={historyRange}
                      onChangeRange={setHistoryRange}
                    />
                  </View>
                ) : activeTab === 'compare' ? (
                  <MandiComparisonPanel
                    comparison={comparison}
                    selectedMarketId={selectedMarket.id}
                    manualDistanceKm={manualDistanceKm}
                    onSelectMarket={setSelectedMarketId}
                    onChangeDistanceKm={setManualDistanceKm}
                  />
                ) : sellDecision && earningsSimulation ? (
                  <MarketDecisionTools
                    decision={sellDecision}
                    simulation={earningsSimulation}
                    lotQuantity={lotQuantity}
                    platformFeePct={platformFeePct}
                    auctionSimPricePerUnit={auctionSimPricePerUnit}
                    onChangeQuantity={setLotQuantity}
                    onChangeFeePct={setPlatformFeePct}
                    onChangeAuctionPrice={setAuctionSimPricePerUnit}
                    onOpenDirectAuction={handleOpenDirectAuction}
                  />
                ) : null}
              </View>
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
  headerGrid: {
    gap: spacing.xs,
  },
  headerGridWide: {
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
  demoNoticeBox: {
    backgroundColor: '#FFF4F1',
    borderWidth: 1.5,
    borderColor: colors.maroon,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    maxWidth: 460,
  },
  demoNoticeTitle: {
    fontFamily: fonts.latinBold,
    fontSize: 10.5,
    color: colors.maroon,
  },
  demoNoticeBody: {
    fontFamily: fonts.bodyRegular,
    fontSize: 10.5,
    lineHeight: 15,
    color: colors.brown,
  },
  explorerCard: {
    backgroundColor: colors.white,
    borderWidth: border.width,
    borderColor: colors.brown,
    borderRadius: radius.md,
    padding: spacing.sm,
    gap: spacing.xs,
    ...hardShadow(2),
  },
  explorerControls: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.xs,
  },
  searchInput: {
    flexGrow: 1,
    minWidth: 200,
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
  catRow: {
    gap: 5,
    alignItems: 'center',
  },
  catChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.clothShade,
    backgroundColor: colors.cream,
  },
  catChipActive: {
    backgroundColor: colors.sunset,
    borderColor: colors.brown,
  },
  catChipText: {
    fontFamily: fonts.headingMedium,
    fontSize: 11,
    color: colors.brown,
  },
  catChipTextActive: {
    color: colors.white,
    fontFamily: fonts.headingBold,
  },
  emptySearch: {
    fontFamily: fonts.bodyRegular,
    fontSize: 12,
    color: colors.brown,
    opacity: 0.72,
    paddingVertical: 6,
  },
  commodityStrip: {
    gap: 8,
    paddingVertical: 2,
  },
  commTile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.cream,
    borderWidth: 1.5,
    borderColor: colors.clothShade,
    borderRadius: radius.sm,
    paddingHorizontal: 9,
    paddingVertical: 6,
    minWidth: 126,
  },
  commTileActive: {
    backgroundColor: colors.palm,
    borderColor: colors.brown,
    ...hardShadow(2),
  },
  commTileMeta: {
    gap: 1,
  },
  commTileName: {
    fontFamily: fonts.headingBold,
    fontSize: 12,
    color: colors.brown,
  },
  commTileNameActive: {
    color: colors.white,
  },
  commTilePrice: {
    fontFamily: fonts.latinBold,
    fontSize: 10.5,
    color: colors.saffron,
  },
  commTilePriceActive: {
    color: colors.turmeric,
  },
  loadingCard: {
    padding: spacing.lg,
    alignItems: 'center',
    gap: spacing.xs,
  },
  loadingText: {
    fontFamily: fonts.body,
    fontSize: 13,
    color: colors.brown,
  },
  cockpitRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  leftCol: {
    width: '44%',
    minWidth: 340,
    maxWidth: 500,
    gap: spacing.sm,
  },
  rightCol: {
    flex: 1,
    minWidth: 0,
    gap: spacing.sm,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: colors.white,
    borderWidth: border.width,
    borderColor: colors.brown,
    borderRadius: radius.pill,
    padding: 3,
    gap: 4,
    ...hardShadow(2),
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabBtnActive: {
    backgroundColor: colors.palm,
  },
  tabText: {
    fontFamily: fonts.headingBold,
    fontSize: 11.5,
    color: colors.brown,
  },
  tabTextActive: {
    color: colors.white,
  },
  mobileWrap: {
    gap: spacing.sm,
  },
  mobilePane: {
    gap: spacing.sm,
  },
});
