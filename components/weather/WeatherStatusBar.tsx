import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { WEATHER_STRINGS } from '@/constants/weather-i18n';
import { border, colors, fonts, hardShadow, radius, spacing } from '@/constants/uzhavu-theme';
import { useLanguage } from '@/hooks/use-language';
import type { WeatherDataSource, WeatherServiceError } from '@/services/weather/weather-types';

export interface WeatherStatusBarProps {
  source: WeatherDataSource;
  fromCache: boolean;
  isOfflineStale: boolean;
  lastUpdated: string | null;
  refreshing: boolean;
  error: WeatherServiceError | null;
  onRefresh: () => void;
}

function formatTimestamp(iso: string | null, lang: 'ta' | 'en'): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  try {
    return d.toLocaleString(lang === 'ta' ? 'ta-IN' : 'en-IN', {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  } catch {
    return iso.slice(0, 16).replace('T', ' ');
  }
}

/**
 * Displays weather intelligence operational status: live vs cached vs offline stale,
 * upstream endpoint source, last updated timestamp, and manual refresh control.
 */
export function WeatherStatusBar({
  source,
  fromCache,
  isOfflineStale,
  lastUpdated,
  refreshing,
  error,
  onRefresh,
}: WeatherStatusBarProps) {
  const { lang } = useLanguage();
  const wt = WEATHER_STRINGS[lang];

  const isOffline =
    isOfflineStale ||
    error?.code === 'NETWORK_ERROR' ||
    error?.code === 'TIMEOUT';

  const statusLabel = isOffline
    ? wt.statusOfflineStale
    : fromCache
      ? wt.statusCached
      : wt.statusLive;

  const badgeColors = isOffline
    ? { bg: colors.maroon, text: colors.white, dot: colors.turmeric }
    : fromCache
      ? { bg: colors.turmeric, text: colors.brown, dot: colors.brown }
      : { bg: colors.palm, text: colors.white, dot: colors.waterLight };

  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <Text style={styles.title}>{wt.statusTitle}</Text>
        <View style={[styles.statusBadge, { backgroundColor: badgeColors.bg }]}>
          <View style={[styles.dot, { backgroundColor: badgeColors.dot }]} />
          <Text style={[styles.statusText, { color: badgeColors.text }]}>{statusLabel}</Text>
        </View>
      </View>

      <View style={styles.metaRow}>
        <View style={styles.metaCol}>
          <Text style={styles.metaLine}>
            <Text style={styles.metaKey}>{wt.dataSourceLabel}: </Text>
            {wt.dataSource[source]}
          </Text>
          <Text style={styles.metaLine}>
            <Text style={styles.metaKey}>{wt.lastUpdatedLabel}: </Text>
            {formatTimestamp(lastUpdated, lang)}
          </Text>
        </View>

        <Pressable
          onPress={onRefresh}
          disabled={refreshing}
          accessibilityRole="button"
          accessibilityLabel={wt.refreshLabel}
          style={({ pressed }) => [styles.refreshBtn, pressed && styles.pressed]}
        >
          {refreshing ? (
            <ActivityIndicator size="small" color={colors.brown} />
          ) : (
            <Text style={styles.refreshText}>{wt.refreshLabel}</Text>
          )}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    backgroundColor: colors.cream,
    borderWidth: border.width,
    borderColor: colors.brown,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.xs,
    ...hardShadow(2),
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  title: {
    fontFamily: fonts.headingBold,
    fontSize: 14,
    color: colors.brown,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.xs,
    paddingVertical: 3,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.brown,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  statusText: {
    fontFamily: fonts.headingBold,
    fontSize: 11,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  metaCol: {
    flex: 1,
    gap: 2,
  },
  metaLine: {
    fontFamily: fonts.bodyRegular,
    fontSize: 12,
    color: colors.brown,
  },
  metaKey: {
    fontFamily: fonts.headingMedium,
    color: colors.saffron,
  },
  refreshBtn: {
    minHeight: 38,
    minWidth: 84,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.sm,
    borderWidth: border.width,
    borderColor: colors.brown,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  refreshText: {
    fontFamily: fonts.headingBold,
    fontSize: 12,
    color: colors.brown,
  },
  pressed: {
    opacity: 0.85,
  },
});

export default WeatherStatusBar;
