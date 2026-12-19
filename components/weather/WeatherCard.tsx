import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { WEATHER_STRINGS } from '@/constants/weather-i18n';
import { border, colors, fonts, hardShadow, lineHeights, radius, spacing } from '@/constants/uzhavu-theme';
import { useLanguage } from '@/hooks/use-language';
import type {
  CurrentWeather,
  DailyForecastPoint,
  LocationData,
  LocationPermissionState,
  WeatherServiceError,
} from '@/services/weather/weather-types';

import { WeatherIcon } from './WeatherIcon';

export interface WeatherCardProps {
  location: LocationData | null;
  permissionStatus: LocationPermissionState;
  current: CurrentWeather | null;
  today?: DailyForecastPoint;
  loading: boolean;
  refreshing?: boolean;
  error: WeatherServiceError | null;
  isOfflineStale?: boolean;
  onRefresh: () => void;
  onRequestGps: () => void;
  onOpenLocationPicker: () => void;
}

/**
 * Compact, farmer-friendly current weather card aligned with Uzhavu's design tokens.
 * Handles loading, permission-denied/empty, offline-stale, and error states cleanly.
 */
export function WeatherCard({
  location,
  permissionStatus,
  current,
  today,
  loading,
  refreshing = false,
  error,
  isOfflineStale = false,
  onRefresh,
  onRequestGps,
  onOpenLocationPicker,
}: WeatherCardProps) {
  const { lang } = useLanguage();
  const wt = WEATHER_STRINGS[lang];

  // Loading state when no data is on screen yet
  if (loading && !current) {
    return (
      <View style={styles.card} accessibilityRole="progressbar">
        <View style={styles.centerState}>
          <ActivityIndicator color={colors.sunset} />
          <Text style={styles.stateText}>{wt.loadingWeather}</Text>
        </View>
      </View>
    );
  }

  // Empty / Location required state
  if (!location && !current) {
    return (
      <View style={styles.card}>
        <Text style={styles.emptyTitle}>{wt.noLocationTitle}</Text>
        <Text style={styles.emptyBody}>
          {permissionStatus === 'denied' ? wt.gpsDeniedHint : wt.noLocationBody}
        </Text>
        <View style={styles.actionRow}>
          {permissionStatus !== 'denied' ? (
            <Pressable
              onPress={onRequestGps}
              accessibilityRole="button"
              style={({ pressed }) => [styles.primaryBtn, pressed && styles.btnPressed]}
            >
              <Text style={styles.primaryBtnText}>{wt.useGpsButton}</Text>
            </Pressable>
          ) : null}
          <Pressable
            onPress={onOpenLocationPicker}
            accessibilityRole="button"
            style={({ pressed }) => [styles.secondaryBtn, pressed && styles.btnPressed]}
          >
            <Text style={styles.secondaryBtnText}>{wt.selectManuallyButton}</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  // Error state when no cached weather could be shown
  if (error && !current) {
    const errorMsg = wt.errors[error.code] ?? error.message;
    return (
      <View style={styles.card}>
        <Text style={styles.errorText}>{errorMsg}</Text>
        <View style={styles.actionRow}>
          <Pressable
            onPress={onRefresh}
            accessibilityRole="button"
            style={({ pressed }) => [styles.primaryBtn, pressed && styles.btnPressed]}
          >
            <Text style={styles.primaryBtnText}>{wt.retryButton}</Text>
          </Pressable>
          <Pressable
            onPress={onOpenLocationPicker}
            accessibilityRole="button"
            style={({ pressed }) => [styles.secondaryBtn, pressed && styles.btnPressed]}
          >
            <Text style={styles.secondaryBtnText}>{wt.changeLocationLabel}</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  if (!current) return null;

  const placeLabel =
    location?.name ||
    (location
      ? `${location.latitude.toFixed(2)}, ${location.longitude.toFixed(2)}`
      : wt.weatherTitle);

  const rainChancePct = Math.round(Math.max(current.rainProbability, today?.rainProbability ?? 0) * 100);
  const upcomingRainMm = Math.round((today?.expectedRainMm ?? current.rain1hMm) * 10) / 10;

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.placeGroup}>
          <Text style={styles.eyebrow}>{wt.weatherTitle}</Text>
          <Text style={styles.placeName} numberOfLines={1}>
            {placeLabel}
          </Text>
        </View>

        <View style={styles.headerActions}>
          <Pressable
            onPress={onOpenLocationPicker}
            accessibilityRole="button"
            accessibilityLabel={wt.changeLocationLabel}
            hitSlop={8}
            style={({ pressed }) => [styles.chipBtn, pressed && styles.btnPressed]}
          >
            <Text style={styles.chipText}>{wt.changeLocationLabel}</Text>
          </Pressable>
          <Pressable
            onPress={onRefresh}
            disabled={refreshing}
            accessibilityRole="button"
            accessibilityLabel={wt.refreshLabel}
            hitSlop={8}
            style={({ pressed }) => [styles.chipBtn, styles.refreshBtn, pressed && styles.btnPressed]}
          >
            {refreshing ? (
              <ActivityIndicator size="small" color={colors.white} />
            ) : (
              <Text style={[styles.chipText, styles.refreshText]}>{wt.refreshLabel}</Text>
            )}
          </Pressable>
        </View>
      </View>

      {isOfflineStale ? (
        <View style={styles.staleBanner}>
          <Text style={styles.staleText}>{wt.staleOfflineNotice}</Text>
        </View>
      ) : null}

      <View style={styles.heroRow}>
        <View style={styles.tempWrap}>
          <WeatherIcon condition={current.conditionCode} size={36} />
          <Text style={styles.temp}>{Math.round(current.temperatureC)}°C</Text>
        </View>
        <View style={styles.condWrap}>
          <Text style={styles.condLabel}>{wt.conditions[current.conditionCode]}</Text>
          <Text style={styles.feelsLike}>{wt.feelsLike(Math.round(current.feelsLikeC))}</Text>
        </View>
      </View>

      <View style={styles.metricsGrid}>
        <MetricCell label={wt.rainChance} value={`${rainChancePct}%`} />
        <MetricCell label={wt.expectedRain} value={`${upcomingRainMm} mm`} />
        <MetricCell label={wt.humidity} value={`${current.humidity}%`} />
        <MetricCell
          label={wt.wind}
          value={`${Math.round(current.windSpeedKmh)} km/h ${current.windDirectionCardinal}`}
        />
      </View>
    </View>
  );
}

function MetricCell({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.metricCell}>
      <Text style={styles.metricLabel} numberOfLines={1}>
        {label}
      </Text>
      <Text style={styles.metricValue} numberOfLines={1}>
        {value}
      </Text>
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
    padding: spacing.md,
    ...hardShadow(3),
  },
  centerState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
    gap: spacing.xs,
  },
  stateText: {
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.brown,
  },
  emptyTitle: {
    fontFamily: fonts.headingBold,
    fontSize: 17,
    color: colors.brown,
  },
  emptyBody: {
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: lineHeights.body - 4,
    color: colors.brown,
    opacity: 0.85,
    marginTop: spacing.xxs,
  },
  errorText: {
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: lineHeights.body - 4,
    color: colors.maroon,
  },
  actionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  primaryBtn: {
    minHeight: 44,
    paddingHorizontal: spacing.md,
    borderRadius: radius.sm,
    backgroundColor: colors.sunset,
    borderWidth: border.width,
    borderColor: colors.brown,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    fontFamily: fonts.headingMedium,
    fontSize: 14,
    color: colors.white,
  },
  secondaryBtn: {
    minHeight: 44,
    paddingHorizontal: spacing.md,
    borderRadius: radius.sm,
    backgroundColor: colors.cream,
    borderWidth: border.width,
    borderColor: colors.brown,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    fontFamily: fonts.headingMedium,
    fontSize: 14,
    color: colors.brown,
  },
  btnPressed: {
    opacity: 0.85,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  placeGroup: {
    flex: 1,
  },
  eyebrow: {
    fontFamily: fonts.latinBold,
    fontSize: 10,
    letterSpacing: 1,
    color: colors.saffron,
  },
  placeName: {
    fontFamily: fonts.headingBold,
    fontSize: 17,
    color: colors.brown,
  },
  headerActions: {
    flexDirection: 'row',
    gap: spacing.xxs,
  },
  chipBtn: {
    minHeight: 32,
    paddingHorizontal: spacing.xs,
    borderRadius: radius.sm,
    borderWidth: border.width,
    borderColor: colors.brown,
    backgroundColor: colors.cream,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipText: {
    fontFamily: fonts.headingMedium,
    fontSize: 11,
    color: colors.brown,
  },
  refreshBtn: {
    backgroundColor: colors.sunset,
  },
  refreshText: {
    color: colors.white,
  },
  staleBanner: {
    marginTop: spacing.xs,
    paddingHorizontal: spacing.xs,
    paddingVertical: spacing.xxs,
    borderRadius: 8,
    backgroundColor: colors.skyCream,
    borderWidth: 1.5,
    borderColor: colors.turmeric,
  },
  staleText: {
    fontFamily: fonts.bodyRegular,
    fontSize: 12,
    color: colors.brown,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.sm,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1.5,
    borderBottomColor: colors.clothShade,
  },
  tempWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  temp: {
    fontFamily: fonts.heading,
    fontSize: 32,
    color: colors.brown,
  },
  condWrap: {
    alignItems: 'flex-end',
    flex: 1,
    paddingLeft: spacing.xs,
  },
  condLabel: {
    fontFamily: fonts.headingMedium,
    fontSize: 15,
    color: colors.brown,
    textAlign: 'right',
  },
  feelsLike: {
    fontFamily: fonts.bodyRegular,
    fontSize: 12,
    color: colors.brown,
    opacity: 0.75,
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  metricCell: {
    width: '48%',
    backgroundColor: colors.cream,
    borderRadius: 10,
    paddingHorizontal: spacing.xs,
    paddingVertical: spacing.xs,
    borderWidth: 1.5,
    borderColor: colors.clothShade,
  },
  metricLabel: {
    fontFamily: fonts.bodyRegular,
    fontSize: 11,
    color: colors.brown,
    opacity: 0.75,
  },
  metricValue: {
    fontFamily: fonts.headingBold,
    fontSize: 14,
    color: colors.brown,
    marginTop: 2,
  },
});

export default WeatherCard;
