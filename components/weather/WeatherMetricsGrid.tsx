import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { WEATHER_STRINGS } from '@/constants/weather-i18n';
import { border, colors, fonts, hardShadow, radius, spacing } from '@/constants/uzhavu-theme';
import { useLanguage } from '@/hooks/use-language';
import type { CurrentWeather, DailyForecastPoint } from '@/services/weather/weather-types';

export interface WeatherMetricsGridProps {
  current: CurrentWeather;
  today?: DailyForecastPoint;
}

/**
 * Displays actual weather measurements from OpenWeather without fabricating
 * missing fields (shows localized unavailable label when omitted by API).
 */
export function WeatherMetricsGrid({ current, today }: WeatherMetricsGridProps) {
  const { lang } = useLanguage();
  const wt = WEATHER_STRINGS[lang];

  const visibilityValue =
    typeof current.visibilityM === 'number'
      ? `${(current.visibilityM / 1000).toFixed(1)} km`
      : wt.unavailableMetric;

  const pressureValue =
    typeof current.pressureHpa === 'number'
      ? `${current.pressureHpa} hPa`
      : wt.unavailableMetric;

  const items: { label: string; value: string; hint?: string; bg?: string }[] = [
    { label: wt.humidity, value: `${current.humidity}%`, bg: colors.waterLight },
    {
      label: wt.rainfallLabel,
      value: `${current.rain1hMm} mm`,
      hint: today ? `${wt.rainfall24hLabel}: ${today.expectedRainMm} mm` : undefined,
      bg: colors.waterLight,
    },
    { label: wt.feelsLikeLabel, value: `${Math.round(current.feelsLikeC)}°C`, bg: colors.skyCream },
    {
      label: wt.windSpeedLabel,
      value: `${current.windSpeedKmh} km/h`,
      hint: `${current.windSpeedMs} m/s`,
    },
    {
      label: wt.windDirLabel,
      value: current.windDirectionCardinal,
      hint: `${current.windDirectionDeg}°`,
    },
    { label: wt.pressureLabel, value: pressureValue },
    { label: wt.visibilityLabel, value: visibilityValue },
  ];

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <Text style={styles.sectionTitle}>{wt.metricsTitle}</Text>
      </View>
      <View style={styles.grid}>
        {items.map((item) => (
          <View
            key={item.label}
            style={[styles.cell, item.bg ? { backgroundColor: item.bg } : null]}
          >
            <Text style={styles.label} numberOfLines={1}>
              {item.label}
            </Text>
            <Text style={styles.value} numberOfLines={1}>
              {item.value}
            </Text>
            {item.hint ? (
              <Text style={styles.hint} numberOfLines={1}>
                {item.hint}
              </Text>
            ) : null}
          </View>
        ))}
      </View>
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
    padding: spacing.sm + 2,
    ...hardShadow(3),
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  sectionTitle: {
    fontFamily: fonts.headingBold,
    fontSize: 15,
    color: colors.brown,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  cell: {
    flexGrow: 1,
    flexBasis: '31%',
    minWidth: 96,
    backgroundColor: colors.cream,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: colors.clothShade,
    paddingHorizontal: spacing.xs + 2,
    paddingVertical: 7,
  },
  label: {
    fontFamily: fonts.bodyRegular,
    fontSize: 10.5,
    color: colors.brown,
    opacity: 0.74,
  },
  value: {
    fontFamily: fonts.headingBold,
    fontSize: 15,
    color: colors.brown,
    marginTop: 1,
  },
  hint: {
    fontFamily: fonts.bodyRegular,
    fontSize: 10,
    color: colors.saffron,
    marginTop: 1,
  },
});

export default WeatherMetricsGrid;
