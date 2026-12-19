import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { WEATHER_STRINGS } from '@/constants/weather-i18n';
import { border, colors, fonts, hardShadow, radius, spacing } from '@/constants/uzhavu-theme';
import { useLanguage } from '@/hooks/use-language';
import type {
  CurrentWeather,
  DailyForecastPoint,
  LocationData,
} from '@/services/weather/weather-types';

import { WeatherIcon } from './WeatherIcon';

export interface WeatherHeroProps {
  location: LocationData | null;
  current: CurrentWeather;
  today?: DailyForecastPoint;
  timezoneOffsetSec?: number;
  lastUpdated: string | null;
  refreshing: boolean;
  onRefresh: () => void;
  onOpenLocationPicker: () => void;
  statusLabel?: string;
  statusTone?: 'live' | 'cached' | 'offline';
}

function formatLocationDateTime(lang: 'ta' | 'en', timezoneOffsetSec?: number): string {
  const now = new Date();
  if (typeof timezoneOffsetSec === 'number' && Number.isFinite(timezoneOffsetSec)) {
    const shifted = new Date(now.getTime() + timezoneOffsetSec * 1000);
    try {
      return shifted.toLocaleString(lang === 'ta' ? 'ta-IN' : 'en-IN', {
        timeZone: 'UTC',
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      });
    } catch {
      return shifted.toISOString().slice(0, 16).replace('T', ' ');
    }
  }
  try {
    return now.toLocaleString(lang === 'ta' ? 'ta-IN' : 'en-IN', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  } catch {
    return now.toISOString().slice(0, 16).replace('T', ' ');
  }
}

function formatUpdatedTime(iso: string | null, lang: 'ta' | 'en'): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  try {
    return d.toLocaleTimeString(lang === 'ta' ? 'ta-IN' : 'en-IN', {
      hour: 'numeric',
      minute: '2-digit',
    });
  } catch {
    return iso.slice(11, 16);
  }
}

/**
 * Atmospheric hero centerpiece styled in Uzhavu's flat sunset & paddy palette.
 */
export function WeatherHero({
  location,
  current,
  today,
  timezoneOffsetSec,
  lastUpdated,
  refreshing,
  onRefresh,
  onOpenLocationPicker,
  statusLabel,
  statusTone,
}: WeatherHeroProps) {
  const { lang } = useLanguage();
  const wt = WEATHER_STRINGS[lang];
  const [box, setBox] = useState({ width: 0, height: 0 });

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (width !== box.width || height !== box.height) {
      setBox({ width, height });
    }
  };

  const placeName =
    location?.name ||
    (location
      ? `${location.latitude.toFixed(2)}, ${location.longitude.toFixed(2)}`
      : wt.weatherTitle);

  const isRainy =
    current.conditionCode === 'rain' ||
    current.conditionCode === 'drizzle' ||
    current.conditionCode === 'thunderstorm';

  const dateTimeLabel = formatLocationDateTime(lang, timezoneOffsetSec);
  const rainChancePct = Math.round(
    Math.max(current.rainProbability, today?.rainProbability ?? 0) * 100,
  );

  const statusColors =
    statusTone === 'offline'
      ? { bg: colors.maroon, text: colors.white, dot: colors.turmeric }
      : statusTone === 'cached'
        ? { bg: colors.turmeric, text: colors.brown, dot: colors.brown }
        : { bg: colors.palm, text: colors.white, dot: colors.waterLight };

  return (
    <View style={styles.heroCard} onLayout={onLayout}>
      {/* Flat atmospheric backdrop echoing SunsetScene.tsx */}
      {box.width > 0 && box.height > 0 ? (
        <HeroBackdrop width={box.width} height={box.height} rainy={isRainy} />
      ) : null}

      <View style={styles.content}>
        <View style={styles.topRow}>
          <Pressable
            onPress={onOpenLocationPicker}
            accessibilityRole="button"
            accessibilityLabel={wt.changeLocationLabel}
            style={({ pressed }) => [styles.locationPill, pressed && styles.pressed]}
          >
            <View style={styles.pinDot} />
            <Text style={styles.locationText} numberOfLines={1}>
              {placeName}
            </Text>
            {location ? (
              <View style={styles.sourceTag}>
                <Text style={styles.sourceTagText}>{wt.locationSource[location.source]}</Text>
              </View>
            ) : null}
          </Pressable>

          <Pressable
            onPress={onRefresh}
            disabled={refreshing}
            accessibilityRole="button"
            accessibilityLabel={wt.refreshLabel}
            style={({ pressed }) => [styles.refreshBtn, pressed && styles.pressed]}
          >
            {refreshing ? (
              <ActivityIndicator size="small" color={colors.white} />
            ) : (
              <Text style={styles.refreshBtnText}>{wt.refreshLabel}</Text>
            )}
          </Pressable>
        </View>

        <View style={styles.centerRow}>
          <View style={styles.tempWrap}>
            <View style={styles.tempCol}>
              <Text style={styles.tempText}>{Math.round(current.temperatureC)}°</Text>
              <Text style={styles.tempUnit}>C</Text>
            </View>
            <View style={styles.condMeta}>
              <Text style={styles.conditionPrimary} numberOfLines={1}>
                {wt.conditions[current.conditionCode]}
              </Text>
              <Text style={styles.dateTime} numberOfLines={1}>
                {dateTimeLabel}
                {today
                  ? `  ·  ${wt.highShort} ${Math.round(today.tempMaxC)}° / ${wt.lowShort} ${Math.round(today.tempMinC)}°`
                  : ''}
              </Text>
            </View>
          </View>

          <View style={styles.iconCol}>
            <WeatherIcon condition={current.conditionCode} size={56} animated />
          </View>
        </View>

        <View style={styles.strip}>
          <View style={styles.stripCell}>
            <Text style={styles.stripLabel} numberOfLines={1}>
              {wt.rainChance}
            </Text>
            <Text style={styles.stripValue}>{rainChancePct}%</Text>
          </View>
          <View style={styles.stripDivider} />
          <View style={styles.stripCell}>
            <Text style={styles.stripLabel} numberOfLines={1}>
              {wt.humidity}
            </Text>
            <Text style={styles.stripValue}>{current.humidity}%</Text>
          </View>
          <View style={styles.stripDivider} />
          <View style={styles.stripCell}>
            <Text style={styles.stripLabel} numberOfLines={1}>
              {wt.wind}
            </Text>
            <Text style={styles.stripValue}>{Math.round(current.windSpeedKmh)} km/h</Text>
          </View>
          <View style={styles.stripDivider} />
          <View style={styles.stripCell}>
            <Text style={styles.stripLabel} numberOfLines={1}>
              {wt.feelsLikeLabel}
            </Text>
            <Text style={styles.stripValue}>{Math.round(current.feelsLikeC)}°C</Text>
          </View>
        </View>

        <View style={styles.footRow}>
          {statusLabel ? (
            <View style={[styles.statusBadge, { backgroundColor: statusColors.bg }]}>
              <View style={[styles.statusDot, { backgroundColor: statusColors.dot }]} />
              <Text style={[styles.statusBadgeText, { color: statusColors.text }]}>
                {statusLabel}
              </Text>
            </View>
          ) : (
            <View />
          )}
          <Text style={styles.updatedFoot}>
            {wt.lastUpdatedLabel}: {formatUpdatedTime(lastUpdated, lang)}
          </Text>
        </View>
      </View>
    </View>
  );
}

function HeroBackdrop({ width, height, rainy }: { width: number; height: number; rainy: boolean }) {
  const reducedMotion = useReducedMotion();
  const rainShift = useSharedValue(0);

  useEffect(() => {
    if (!rainy || reducedMotion) {
      cancelAnimation(rainShift);
      rainShift.value = 0;
      return;
    }
    rainShift.value = withRepeat(
      withTiming(1, { duration: 1100, easing: Easing.linear }),
      -1,
      false,
    );
    return () => cancelAnimation(rainShift);
  }, [rainShift, rainy, reducedMotion]);

  const rainStyle = useAnimatedStyle(() => ({
    opacity: rainy ? 0.32 : 0,
    transform: [{ translateY: rainShift.value * 14 }, { translateX: -rainShift.value * 5 }],
  }));

  const band1 = height * 0.48;
  const band2 = height * 0.82;
  const sunX = width * 0.84;
  const sunY = height * 0.34;
  const sunR = Math.min(34, width * 0.09);

  return (
    <View style={[StyleSheet.absoluteFill, { pointerEvents: 'none' }]}>
      <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        <Rect x={0} y={0} width={width} height={band1} fill={colors.skyCream} />
        <Rect x={0} y={band1} width={width} height={band2 - band1} fill={colors.skyPeach} />
        <Rect x={0} y={band2} width={width} height={height - band2} fill={rainy ? colors.waterLight : colors.skyOrange} />

        {!rainy ? (
          <>
            <Circle cx={sunX} cy={sunY} r={sunR * 2.1} fill={colors.sunGlow} opacity={0.22} />
            <Circle cx={sunX} cy={sunY} r={sunR * 1.45} fill={colors.sunGlow} opacity={0.35} />
            <Circle cx={sunX} cy={sunY} r={sunR} fill={colors.sunDisc} opacity={0.9} />
            <Circle cx={sunX} cy={sunY} r={sunR * 0.68} fill={colors.sunCore} />
          </>
        ) : null}

        {/* Thin paddy earth base band */}
        <Rect x={0} y={height - 8} width={width} height={8} fill={colors.palm} />
        <Rect x={0} y={height - 10} width={width} height={2} fill={colors.waterBank} />
      </Svg>

      {rainy ? (
        <Animated.View style={[StyleSheet.absoluteFill, rainStyle]}>
          <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
            {Array.from({ length: 12 }).map((_, i) => {
              const x = (width / 12) * (i + 0.5);
              const y = (i % 3) * 26 + 12;
              return (
                <Path
                  key={i}
                  d={`M ${x} ${y} L ${x - 6} ${y + 18}`}
                  stroke={colors.palmDark}
                  strokeWidth={1.6}
                  strokeLinecap="round"
                />
              );
            })}
          </Svg>
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  heroCard: {
    width: '100%',
    borderRadius: radius.md,
    borderWidth: border.width,
    borderColor: colors.brown,
    overflow: 'hidden',
    backgroundColor: colors.skyCream,
    ...hardShadow(4),
  },
  content: {
    padding: spacing.sm + 4,
    paddingBottom: spacing.sm + 6,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  locationPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.white,
    borderWidth: border.width,
    borderColor: colors.brown,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: 5,
    minHeight: 34,
  },
  pinDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.sunset,
  },
  locationText: {
    flex: 1,
    fontFamily: fonts.headingBold,
    fontSize: 13,
    color: colors.brown,
  },
  sourceTag: {
    backgroundColor: colors.cream,
    borderRadius: radius.pill,
    paddingHorizontal: 7,
    paddingVertical: 1,
    borderWidth: 1,
    borderColor: colors.brown,
  },
  sourceTagText: {
    fontFamily: fonts.latinBold,
    fontSize: 10,
    color: colors.saffron,
  },
  refreshBtn: {
    minHeight: 34,
    minWidth: 74,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.pill,
    borderWidth: border.width,
    borderColor: colors.brown,
    backgroundColor: colors.sunset,
    alignItems: 'center',
    justifyContent: 'center',
  },
  refreshBtnText: {
    fontFamily: fonts.headingBold,
    fontSize: 12,
    color: colors.white,
  },
  pressed: {
    opacity: 0.85,
  },
  centerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.xs + 2,
    gap: spacing.xs,
  },
  tempWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  tempCol: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  tempText: {
    fontFamily: fonts.heading,
    fontSize: 48,
    lineHeight: 54,
    color: colors.brown,
  },
  tempUnit: {
    fontFamily: fonts.headingBold,
    fontSize: 19,
    color: colors.saffron,
    marginTop: 6,
    marginLeft: 1,
  },
  condMeta: {
    flex: 1,
    gap: 2,
  },
  conditionPrimary: {
    fontFamily: fonts.headingBold,
    fontSize: 17,
    color: colors.brown,
  },
  dateTime: {
    fontFamily: fonts.body,
    fontSize: 11.5,
    color: colors.brown,
    opacity: 0.78,
  },
  iconCol: {
    paddingRight: 2,
  },
  strip: {
    marginTop: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderWidth: border.width,
    borderColor: colors.brown,
    borderRadius: radius.sm,
    paddingVertical: 7,
  },
  stripCell: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 3,
  },
  stripDivider: {
    width: 1.5,
    height: 24,
    backgroundColor: colors.clothShade,
  },
  stripLabel: {
    fontFamily: fonts.bodyRegular,
    fontSize: 10,
    color: colors.brown,
    opacity: 0.72,
  },
  stripValue: {
    fontFamily: fonts.headingBold,
    fontSize: 13,
    color: colors.brown,
    marginTop: 1,
  },
  footRow: {
    marginTop: spacing.xs,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.brown,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusBadgeText: {
    fontFamily: fonts.headingBold,
    fontSize: 10.5,
  },
  updatedFoot: {
    fontFamily: fonts.bodyRegular,
    fontSize: 10.5,
    color: colors.brown,
    opacity: 0.82,
    textAlign: 'right',
  },
});

export default WeatherHero;
