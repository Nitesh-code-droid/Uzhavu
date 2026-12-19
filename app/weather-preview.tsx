import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BorderPattern } from '@/components/uzhavu/BorderPattern';
import { UzhavuLogo } from '@/components/uzhavu/UzhavuLogo';
import {
  LocationPickerModal,
  WeatherAlertCard,
  WeatherCard,
  WeatherForecast,
  WeatherHero,
  WeatherMetricsGrid,
  WeatherSkeleton,
  WeatherStatusBar,
} from '@/components/weather';
import { WEATHER_STRINGS } from '@/constants/weather-i18n';
import { border, colors, fonts, hardShadow, radius, spacing } from '@/constants/uzhavu-theme';
import { LanguageProvider, useLanguage } from '@/hooks/use-language';
import { useWeather } from '@/hooks/use-weather';
import type { CropType } from '@/services/weather';

const CROP_OPTIONS: CropType[] = ['general', 'paddy', 'banana', 'cotton', 'vegetables'];

type MobileWeatherTab = 'advisory' | 'forecast' | 'metrics';

export default function WeatherPreviewRoute() {
  return (
    <LanguageProvider>
      <WeatherDashboardScreen />
    </LanguageProvider>
  );
}

function WeatherDashboardScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { lang, t, toggleLang } = useLanguage();
  const wt = WEATHER_STRINGS[lang];

  const [crop, setCrop] = useState<CropType>('general');
  const [pickerOpen, setPickerOpen] = useState(false);
  const [mobileTab, setMobileTab] = useState<MobileWeatherTab>('advisory');

  const isWide = width >= 920;

  const {
    location,
    permissionStatus,
    weather,
    current,
    recommendations,
    loading,
    refreshing,
    error,
    fromCache,
    isOfflineStale,
    lastUpdated,
    refresh,
    requestGpsLocation,
    setManualLocation,
    searchManualLocations,
  } = useWeather({ autoFetch: true, crop });

  const todayForecast = weather?.daily[0];
  const hasWeather = Boolean(weather && current);

  const isOffline =
    isOfflineStale ||
    error?.code === 'NETWORK_ERROR' ||
    error?.code === 'TIMEOUT';

  const statusTone: 'live' | 'cached' | 'offline' = isOffline
    ? 'offline'
    : fromCache
      ? 'cached'
      : 'live';

  const statusLabel = isOffline
    ? wt.statusOfflineStale
    : fromCache
      ? wt.statusCached
      : wt.statusLive;

  return (
    <View style={styles.root}>
      <View style={{ width }} pointerEvents="none">
        <BorderPattern width={width} height={12} />
      </View>

      <View style={[styles.safe, { paddingTop: Math.max(insets.top, spacing.xs) }]}>
        {/* Top bar matching Uzhavu's identity with seamless feature switcher */}
        <View style={styles.topBar}>
          <View style={styles.topLeft}>
            <Pressable
              onPress={() => {
                if (router.canGoBack()) router.back();
                else router.replace('/');
              }}
              accessibilityRole="button"
              accessibilityLabel={wt.backToAssistant}
              hitSlop={8}
              style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
            >
              <Text style={styles.backText}>← {wt.backToAssistant}</Text>
            </Pressable>
            <UzhavuLogo size={24} withCaption={false} />
          </View>

          <View style={styles.topRight}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.moduleSwitcher}
            >
              <View style={[styles.moduleSeg, styles.moduleSegActive]}>
                <Text style={[styles.moduleSegText, styles.moduleSegTextActive]}>
                  {wt.navWeatherTab}
                </Text>
              </View>
              <Pressable
                onPress={() => router.replace('/plant-diagnosis')}
                accessibilityRole="button"
                style={({ pressed }) => [styles.moduleSeg, pressed && styles.pressed]}
              >
                <Text style={styles.moduleSegText}>{wt.navDiseaseTab}</Text>
              </Pressable>
              <Pressable
                onPress={() => router.replace('/mandi')}
                accessibilityRole="button"
                style={({ pressed }) => [styles.moduleSeg, pressed && styles.pressed]}
              >
                <Text style={styles.moduleSegText}>{lang === 'ta' ? 'மண்டி' : 'Mandi'}</Text>
              </Pressable>
              <Pressable
                onPress={() => router.replace('/direct-auction')}
                accessibilityRole="button"
                style={({ pressed }) => [styles.moduleSeg, pressed && styles.pressed]}
              >
                <Text style={styles.moduleSegText}>{lang === 'ta' ? 'நேரடி ஏலம்' : 'Direct'}</Text>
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
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={refresh}
              tintColor={colors.sunset}
              colors={[colors.sunset]}
            />
          }
        >
          <View style={[styles.inner, isWide && styles.innerWide]}>
            {/* Compact Command Toolbar: Eyebrow/Title + Crop Selector in 1 tight bar */}
            <View style={[styles.commandBar, isWide && styles.commandBarWide]}>
              <View style={styles.titleBlock}>
                <Text style={styles.eyebrow}>{wt.dashboardEyebrow}</Text>
                <Text style={styles.tagline} numberOfLines={1}>
                  {wt.dashboardTagline}
                </Text>
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.cropRow}
              >
                {CROP_OPTIONS.map((c) => {
                  const active = c === crop;
                  return (
                    <Pressable
                      key={c}
                      onPress={() => setCrop(c)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      style={[styles.cropChip, active && styles.cropChipActive]}
                    >
                      <Text style={[styles.cropChipText, active && styles.cropChipTextActive]}>
                        {wt.crops[c]}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>

            {/* Non-blocking warning if refresh failed while showing cached forecast */}
            {hasWeather && error ? (
              <View style={styles.inlineError}>
                <Text style={styles.inlineErrorText}>
                  {wt.errors[error.code] ?? error.message}
                </Text>
              </View>
            ) : null}

            {/* Loading / Empty / Initial Error vs Bento Cockpit */}
            {loading && !hasWeather ? (
              <WeatherSkeleton />
            ) : !hasWeather ? (
              <WeatherCard
                location={location}
                permissionStatus={permissionStatus}
                current={current}
                today={todayForecast}
                loading={loading}
                refreshing={refreshing}
                error={error}
                isOfflineStale={isOfflineStale}
                onRefresh={refresh}
                onRequestGps={requestGpsLocation}
                onOpenLocationPicker={() => setPickerOpen(true)}
              />
            ) : isWide ? (
              /* Desktop / Tablet Two-Column Bento Cockpit (no vertical list scrolling) */
              <View style={styles.cockpitRow}>
                <View style={styles.leftColumn}>
                  <WeatherHero
                    location={location}
                    current={current!}
                    today={todayForecast}
                    timezoneOffsetSec={weather?.location.timezoneOffsetSec}
                    lastUpdated={lastUpdated}
                    refreshing={refreshing}
                    onRefresh={refresh}
                    onOpenLocationPicker={() => setPickerOpen(true)}
                    statusLabel={statusLabel}
                    statusTone={statusTone}
                  />

                  <WeatherMetricsGrid current={current!} today={todayForecast} />
                </View>

                <View style={styles.rightColumn}>
                  <WeatherAlertCard
                    recommendations={recommendations}
                    title={wt.todaysAdvisoryTitle}
                    subtitle={wt.advisorySubtitle}
                  />

                  <WeatherForecast weather={weather} />
                </View>
              </View>
            ) : (
              /* Mobile Compact Cockpit: Hero pinned + 3 Segmented Tabs (1 tap away) */
              <View style={styles.mobileCockpit}>
                <WeatherHero
                  location={location}
                  current={current!}
                  today={todayForecast}
                  timezoneOffsetSec={weather?.location.timezoneOffsetSec}
                  lastUpdated={lastUpdated}
                  refreshing={refreshing}
                  onRefresh={refresh}
                  onOpenLocationPicker={() => setPickerOpen(true)}
                  statusLabel={statusLabel}
                  statusTone={statusTone}
                />

                {/* Segmented Tab Switcher eliminating vertical card scrolling */}
                <View style={styles.mobileTabs}>
                  {(
                    [
                      { key: 'advisory', label: `${wt.tabAdvisory} (${recommendations.length})` },
                      { key: 'forecast', label: wt.tabForecast },
                      { key: 'metrics', label: wt.tabMetrics },
                    ] as const
                  ).map((tab) => {
                    const active = mobileTab === tab.key;
                    return (
                      <Pressable
                        key={tab.key}
                        onPress={() => setMobileTab(tab.key)}
                        accessibilityRole="tab"
                        accessibilityState={{ selected: active }}
                        style={({ pressed }) => [
                          styles.mobileTabBtn,
                          active && styles.mobileTabBtnActive,
                          pressed && styles.pressed,
                        ]}
                      >
                        <Text
                          style={[styles.mobileTabText, active && styles.mobileTabTextActive]}
                          numberOfLines={1}
                        >
                          {tab.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                {mobileTab === 'advisory' ? (
                  <WeatherAlertCard
                    recommendations={recommendations}
                    title={wt.todaysAdvisoryTitle}
                    subtitle={wt.advisorySubtitle}
                  />
                ) : mobileTab === 'forecast' ? (
                  <WeatherForecast weather={weather} />
                ) : (
                  <View style={styles.mobileMetricsStack}>
                    <WeatherMetricsGrid current={current!} today={todayForecast} />
                    <WeatherStatusBar
                      source={weather!.source}
                      fromCache={fromCache}
                      isOfflineStale={isOfflineStale}
                      lastUpdated={lastUpdated}
                      refreshing={refreshing}
                      error={error}
                      onRefresh={refresh}
                    />
                  </View>
                )}
              </View>
            )}
          </View>
        </ScrollView>
      </View>

      <View style={{ width }} pointerEvents="none">
        <BorderPattern width={width} height={12} />
      </View>
      <View style={{ height: Math.max(insets.bottom, 0), backgroundColor: colors.cream }} />

      <LocationPickerModal
        visible={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onSearch={searchManualLocations}
        onSelectPlace={setManualLocation}
        onUseGps={requestGpsLocation}
      />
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
    minHeight: 30,
  },
  moduleSeg: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  moduleSegActive: {
    backgroundColor: colors.palm,
  },
  moduleSegText: {
    fontFamily: fonts.headingMedium,
    fontSize: 11.5,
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
    maxWidth: 640,
    gap: spacing.sm,
  },
  innerWide: {
    maxWidth: 1220,
  },
  commandBar: {
    gap: spacing.xs,
    backgroundColor: colors.white,
    borderWidth: border.width,
    borderColor: colors.brown,
    borderRadius: radius.md,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs + 2,
    ...hardShadow(2),
  },
  commandBarWide: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  titleBlock: {
    gap: 1,
    flexShrink: 1,
  },
  eyebrow: {
    fontFamily: fonts.latinBold,
    fontSize: 10.5,
    letterSpacing: 1.3,
    color: colors.saffron,
  },
  tagline: {
    fontFamily: fonts.headingMedium,
    fontSize: 13.5,
    color: colors.brown,
  },
  cropRow: {
    gap: 6,
    paddingVertical: 1,
    alignItems: 'center',
  },
  cropChip: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.brown,
    backgroundColor: colors.cream,
  },
  cropChipActive: {
    backgroundColor: colors.palm,
  },
  cropChipText: {
    fontFamily: fonts.headingMedium,
    fontSize: 11.5,
    color: colors.brown,
  },
  cropChipTextActive: {
    color: colors.white,
  },
  inlineError: {
    backgroundColor: '#FFF4F1',
    borderWidth: border.width,
    borderColor: colors.maroon,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  inlineErrorText: {
    fontFamily: fonts.bodyRegular,
    fontSize: 12,
    color: colors.maroon,
  },
  cockpitRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  leftColumn: {
    width: '39%',
    minWidth: 320,
    maxWidth: 440,
    gap: spacing.sm,
  },
  rightColumn: {
    flex: 1,
    minWidth: 0,
    gap: spacing.sm,
  },
  mobileCockpit: {
    gap: spacing.sm,
  },
  mobileTabs: {
    flexDirection: 'row',
    backgroundColor: colors.white,
    borderWidth: border.width,
    borderColor: colors.brown,
    borderRadius: radius.pill,
    padding: 3,
    gap: 4,
    ...hardShadow(2),
  },
  mobileTabBtn: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mobileTabBtnActive: {
    backgroundColor: colors.sunset,
  },
  mobileTabText: {
    fontFamily: fonts.headingBold,
    fontSize: 12,
    color: colors.brown,
  },
  mobileTabTextActive: {
    color: colors.white,
  },
  mobileMetricsStack: {
    gap: spacing.sm,
  },
});
