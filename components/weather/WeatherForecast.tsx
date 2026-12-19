import React, { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { WEATHER_STRINGS } from '@/constants/weather-i18n';
import { border, colors, fonts, hardShadow, lineHeights, radius, spacing } from '@/constants/uzhavu-theme';
import { useLanguage } from '@/hooks/use-language';
import type {
  DailyForecastPoint,
  GeocodedLocation,
  HourlyForecastPoint,
  WeatherAlert,
  WeatherForecastBundle,
} from '@/services/weather/weather-types';

import { WeatherIcon } from './WeatherIcon';

export interface WeatherForecastProps {
  weather: WeatherForecastBundle | null;
}

function formatHour(iso: string, lang: 'ta' | 'en'): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  try {
    return d.toLocaleTimeString(lang === 'ta' ? 'ta-IN' : 'en-IN', {
      hour: 'numeric',
      minute: '2-digit',
    });
  } catch {
    return iso.slice(11, 16);
  }
}

function formatDayLabel(day: DailyForecastPoint, index: number, lang: 'ta' | 'en'): string {
  const wt = WEATHER_STRINGS[lang];
  if (index === 0) return wt.todayLabel;
  if (index === 1) return wt.tomorrowLabel;
  const d = new Date(`${day.date}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return day.date;
  try {
    return d.toLocaleDateString(lang === 'ta' ? 'ta-IN' : 'en-IN', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    });
  } catch {
    return day.date;
  }
}

/**
 * Displays official weather warnings (if any), horizontally scrollable hourly
 * timeline, and a 5-day horizontal card strip (zero vertical list scrolling).
 */
export function WeatherForecast({ weather }: WeatherForecastProps) {
  const { lang } = useLanguage();
  const wt = WEATHER_STRINGS[lang];
  const [panelWidth, setPanelWidth] = useState(0);
  const [subTab, setSubTab] = useState<'all' | 'hourly' | 'daily'>('all');

  if (!weather) return null;

  const hourlyPoints: HourlyForecastPoint[] = weather.hourly.slice(0, 12);
  const dailyPoints: DailyForecastPoint[] = weather.daily.slice(0, 5);
  const alerts: WeatherAlert[] = weather.alerts;
  const canFitFiveCards = panelWidth >= 500;

  return (
    <View
      style={styles.container}
      onLayout={(e) => {
        const w = e.nativeEvent.layout.width;
        if (Math.abs(w - panelWidth) > 4) setPanelWidth(w);
      }}
    >
      {alerts.length > 0 ? (
        <View style={styles.alertBanner}>
          <Text style={styles.alertBannerTitle}>{wt.officialAlertsTitle}</Text>
          {alerts.map((a) => (
            <View key={a.id} style={styles.alertRow}>
              <Text style={styles.alertEvent}>{a.event}</Text>
              <Text style={styles.alertMeta}>{a.senderName}</Text>
              {a.description ? (
                <Text style={styles.alertDesc} numberOfLines={2}>
                  {a.description}
                </Text>
              ) : null}
            </View>
          ))}
        </View>
      ) : null}

      <View style={styles.card}>
        <View style={styles.cardTopBar}>
          <Text style={styles.cardHeading}>{wt.tabForecast}</Text>
          <View style={styles.segSwitch}>
            {(['all', 'hourly', 'daily'] as const).map((key) => {
              const active = subTab === key;
              const label =
                key === 'all'
                  ? wt.allAlertsFilter
                  : key === 'hourly'
                    ? wt.tabHourly
                    : wt.tabFiveDay;
              return (
                <Pressable
                  key={key}
                  onPress={() => setSubTab(key)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  style={[styles.segBtn, active && styles.segBtnActive]}
                >
                  <Text style={[styles.segText, active && styles.segTextActive]}>{label}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {hourlyPoints.length > 0 && subTab !== 'daily' ? (
          <View style={styles.subSection}>
            <Text style={styles.subSectionLabel}>{wt.hourlyTitle}</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.hourlyRow}
            >
              {hourlyPoints.map((h) => {
                const heavyRainHour = h.rainProbability >= 0.45 || h.rainMm >= 2;
                return (
                  <View
                    key={h.timestamp}
                    style={[styles.hourChip, heavyRainHour && styles.hourChipRain]}
                  >
                    <Text style={styles.hourTime}>{formatHour(h.timestamp, lang)}</Text>
                    <WeatherIcon condition={h.conditionCode} size={22} />
                    <Text style={styles.hourTemp}>{Math.round(h.temperatureC)}°</Text>
                    <Text style={[styles.hourPop, heavyRainHour && styles.hourPopRain]}>
                      {Math.round(h.rainProbability * 100)}%
                    </Text>
                    {h.rainMm > 0 ? <Text style={styles.hourMm}>{h.rainMm} mm</Text> : null}
                  </View>
                );
              })}
            </ScrollView>
          </View>
        ) : null}

        {dailyPoints.length > 0 && subTab !== 'hourly' ? (
          <View style={styles.subSection}>
            <Text style={styles.subSectionLabel}>{wt.fiveDayTitle}</Text>
            {canFitFiveCards ? (
              <View style={styles.dailyGrid}>
                {dailyPoints.map((d, idx) => (
                  <DayForecastCard key={d.date} day={d} index={idx} lang={lang} flexEqual />
                ))}
              </View>
            ) : (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.dailyScrollRow}
              >
                {dailyPoints.map((d, idx) => (
                  <DayForecastCard key={d.date} day={d} index={idx} lang={lang} />
                ))}
              </ScrollView>
            )}
          </View>
        ) : null}
      </View>
    </View>
  );
}

function DayForecastCard({
  day,
  index,
  lang,
  flexEqual = false,
}: {
  day: DailyForecastPoint;
  index: number;
  lang: 'ta' | 'en';
  flexEqual?: boolean;
}) {
  const wt = WEATHER_STRINGS[lang];
  const rainyDay = day.rainProbability >= 0.45 || day.expectedRainMm >= 2;
  return (
    <View
      style={[
        styles.dayCard,
        flexEqual ? styles.dayCardEqual : styles.dayCardScroll,
        rainyDay && styles.dayCardRain,
      ]}
    >
      <Text style={styles.dayName} numberOfLines={1}>
        {formatDayLabel(day, index, lang)}
      </Text>
      <WeatherIcon condition={day.conditionCode} size={26} />
      <View style={styles.dayTempPair}>
        <Text style={styles.dayMax}>{Math.round(day.tempMaxC)}°</Text>
        <Text style={styles.dayMin}>{Math.round(day.tempMinC)}°</Text>
      </View>
      <Text style={styles.dayCondition} numberOfLines={1}>
        {wt.conditions[day.conditionCode]}
      </Text>
      <View style={[styles.rainPill, rainyDay && styles.rainPillActive]}>
        <Text style={[styles.dayPop, rainyDay && styles.dayPopRain]} numberOfLines={1}>
          {Math.round(day.rainProbability * 100)}%
          {day.expectedRainMm > 0 ? ` · ${day.expectedRainMm}mm` : ''}
        </Text>
      </View>
    </View>
  );
}

export interface LocationPickerModalProps {
  visible: boolean;
  onClose: () => void;
  onSearch: (query: string) => Promise<GeocodedLocation[]>;
  onSelectPlace: (place: GeocodedLocation | { latitude: number; longitude: number; name?: string }) => Promise<void>;
  onUseGps: () => Promise<void>;
}

/**
 * Manual location search + coordinate fallback modal for when GPS is denied
 * or when checking weather for another field location.
 */
export function LocationPickerModal({
  visible,
  onClose,
  onSearch,
  onSelectPlace,
  onUseGps,
}: LocationPickerModalProps) {
  const { lang } = useLanguage();
  const wt = WEATHER_STRINGS[lang];

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<GeocodedLocation[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchedOnce, setSearchedOnce] = useState(false);
  const [latText, setLatText] = useState('');
  const [lonText, setLonText] = useState('');
  const [customName, setCustomName] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const runSearch = async () => {
    const q = query.trim();
    if (!q) return;
    setSearching(true);
    setFormError(null);
    try {
      const list = await onSearch(q);
      setResults(list);
      setSearchedOnce(true);
    } catch {
      setResults([]);
      setSearchedOnce(true);
    } finally {
      setSearching(false);
    }
  };

  const applyCoords = async () => {
    const lat = Number(latText.trim());
    const lon = Number(lonText.trim());
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
      setFormError(wt.invalidCoordsError);
      return;
    }
    setFormError(null);
    await onSelectPlace({
      latitude: lat,
      longitude: lon,
      name: customName.trim() || undefined,
    });
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.modalBackdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel={wt.closeLabel} />
        <View style={styles.modalCard} accessibilityViewIsModal>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{wt.locationModalTitle}</Text>
            <Pressable onPress={onClose} style={styles.modalClose} accessibilityRole="button">
              <Text style={styles.modalCloseText}>{wt.closeLabel}</Text>
            </Pressable>
          </View>

          <Pressable
            onPress={async () => {
              onClose();
              await onUseGps();
            }}
            accessibilityRole="button"
            style={styles.gpsBtn}
          >
            <Text style={styles.gpsBtnText}>{wt.useCurrentGps}</Text>
          </Pressable>

          <View style={styles.searchRow}>
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder={wt.searchPlaceholder}
              placeholderTextColor="#9A7A62"
              style={styles.input}
              onSubmitEditing={runSearch}
              returnKeyType="search"
            />
            <Pressable onPress={runSearch} style={styles.searchBtn} accessibilityRole="button">
              <Text style={styles.searchBtnText}>{wt.searchButton}</Text>
            </Pressable>
          </View>

          {searching ? (
            <View style={styles.searchingRow}>
              <ActivityIndicator size="small" color={colors.sunset} />
              <Text style={styles.searchingText}>{wt.searching}</Text>
            </View>
          ) : null}

          {results.length > 0 ? (
            <ScrollView style={styles.resultsList}>
              {results.map((r, i) => (
                <Pressable
                  key={`${r.latitude}-${r.longitude}-${i}`}
                  onPress={async () => {
                    await onSelectPlace(r);
                    onClose();
                  }}
                  style={styles.resultRow}
                >
                  <Text style={styles.resultName}>
                    {r.name}
                    {r.state ? `, ${r.state}` : ''} ({r.country})
                  </Text>
                  <Text style={styles.resultCoords}>
                    {r.latitude.toFixed(2)}, {r.longitude.toFixed(2)}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          ) : searchedOnce && !searching ? (
            <Text style={styles.noResults}>{wt.noSearchResults}</Text>
          ) : null}

          <Text style={styles.coordsHeader}>{wt.orCoordinates}</Text>
          <View style={styles.coordsRow}>
            <TextInput
              value={latText}
              onChangeText={setLatText}
              placeholder={wt.latPlaceholder}
              placeholderTextColor="#9A7A62"
              keyboardType="numbers-and-punctuation"
              style={[styles.input, styles.coordInput]}
            />
            <TextInput
              value={lonText}
              onChangeText={setLonText}
              placeholder={wt.lonPlaceholder}
              placeholderTextColor="#9A7A62"
              keyboardType="numbers-and-punctuation"
              style={[styles.input, styles.coordInput]}
            />
          </View>
          <TextInput
            value={customName}
            onChangeText={setCustomName}
            placeholder={wt.placeNamePlaceholder}
            placeholderTextColor="#9A7A62"
            style={[styles.input, { marginTop: spacing.xs }]}
          />
          {formError ? <Text style={styles.formError}>{formError}</Text> : null}

          <Pressable onPress={applyCoords} style={styles.applyBtn} accessibilityRole="button">
            <Text style={styles.applyBtnText}>{wt.applyCoordinates}</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    gap: spacing.sm,
  },
  card: {
    width: '100%',
    backgroundColor: colors.white,
    borderWidth: border.width,
    borderColor: colors.brown,
    borderRadius: radius.md,
    padding: spacing.sm + 4,
    gap: spacing.sm,
    ...hardShadow(3),
  },
  cardTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  cardHeading: {
    fontFamily: fonts.headingBold,
    fontSize: 16,
    color: colors.brown,
  },
  segSwitch: {
    flexDirection: 'row',
    backgroundColor: colors.cream,
    borderWidth: 1.5,
    borderColor: colors.brown,
    borderRadius: radius.pill,
    padding: 2,
    gap: 2,
  },
  segBtn: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  segBtnActive: {
    backgroundColor: colors.sunset,
  },
  segText: {
    fontFamily: fonts.headingMedium,
    fontSize: 11,
    color: colors.brown,
  },
  segTextActive: {
    color: colors.white,
  },
  subSection: {
    gap: 6,
  },
  subSectionLabel: {
    fontFamily: fonts.headingMedium,
    fontSize: 12,
    color: colors.saffron,
  },
  alertBanner: {
    width: '100%',
    backgroundColor: colors.maroon,
    borderWidth: border.width,
    borderColor: colors.brown,
    borderRadius: radius.md,
    padding: spacing.sm + 2,
    ...hardShadow(3),
  },
  alertBannerTitle: {
    fontFamily: fonts.headingBold,
    fontSize: 14,
    color: colors.white,
    marginBottom: 2,
  },
  alertRow: {
    marginTop: 4,
    gap: 2,
  },
  alertEvent: {
    fontFamily: fonts.headingMedium,
    fontSize: 13,
    color: colors.turmeric,
  },
  alertMeta: {
    fontFamily: fonts.bodyRegular,
    fontSize: 11,
    color: colors.cream,
  },
  alertDesc: {
    fontFamily: fonts.bodyRegular,
    fontSize: 11.5,
    color: colors.white,
    opacity: 0.9,
  },
  hourlyRow: {
    gap: spacing.xs,
    paddingVertical: 2,
  },
  hourChip: {
    minWidth: 68,
    alignItems: 'center',
    backgroundColor: colors.cream,
    borderRadius: radius.sm,
    borderWidth: 1.5,
    borderColor: colors.clothShade,
    paddingVertical: 6,
    paddingHorizontal: spacing.xs,
    gap: 2,
  },
  hourChipRain: {
    backgroundColor: colors.skyCream,
    borderColor: colors.sunset,
    borderWidth: 2,
  },
  hourTime: {
    fontFamily: fonts.bodyRegular,
    fontSize: 10.5,
    color: colors.brown,
    opacity: 0.78,
  },
  hourTemp: {
    fontFamily: fonts.headingBold,
    fontSize: 14,
    color: colors.brown,
  },
  hourPop: {
    fontFamily: fonts.latinBold,
    fontSize: 10.5,
    color: colors.saffron,
  },
  hourPopRain: {
    color: colors.maroon,
  },
  hourMm: {
    fontFamily: fonts.bodyRegular,
    fontSize: 10,
    color: colors.palmDark,
  },
  dailyGrid: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  dailyScrollRow: {
    gap: spacing.xs,
    paddingVertical: 2,
  },
  dayCard: {
    alignItems: 'center',
    backgroundColor: colors.cream,
    borderRadius: radius.sm,
    borderWidth: 1.5,
    borderColor: colors.clothShade,
    paddingVertical: spacing.xs + 2,
    paddingHorizontal: 6,
    gap: 4,
  },
  dayCardEqual: {
    flex: 1,
    minWidth: 0,
  },
  dayCardScroll: {
    width: 106,
  },
  dayCardRain: {
    backgroundColor: colors.skyCream,
    borderColor: colors.sunset,
    borderWidth: 2,
  },
  dayName: {
    fontFamily: fonts.headingBold,
    fontSize: 12,
    color: colors.brown,
  },
  dayTempPair: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
  },
  dayMax: {
    fontFamily: fonts.headingBold,
    fontSize: 14,
    color: colors.brown,
  },
  dayMin: {
    fontFamily: fonts.bodyRegular,
    fontSize: 12,
    color: colors.brown,
    opacity: 0.65,
  },
  dayCondition: {
    fontFamily: fonts.bodyRegular,
    fontSize: 10.5,
    color: colors.brown,
    opacity: 0.78,
    textAlign: 'center',
  },
  rainPill: {
    backgroundColor: colors.white,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.clothShade,
    paddingHorizontal: 6,
    paddingVertical: 2,
    maxWidth: '100%',
  },
  rainPillActive: {
    backgroundColor: colors.waterLight,
    borderColor: colors.brown,
  },
  dayPop: {
    fontFamily: fonts.latinBold,
    fontSize: 10,
    color: colors.saffron,
  },
  dayPopRain: {
    color: colors.maroon,
  },
  modalBackdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(58,26,12,0.45)',
    padding: spacing.md,
  },
  modalCard: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: colors.cream,
    borderWidth: border.width,
    borderColor: colors.brown,
    borderRadius: radius.md,
    padding: spacing.md,
    ...hardShadow(4),
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  modalTitle: {
    fontFamily: fonts.headingBold,
    fontSize: 17,
    color: colors.brown,
    flex: 1,
  },
  modalClose: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs,
    borderRadius: radius.sm,
    borderWidth: border.width,
    borderColor: colors.brown,
    backgroundColor: colors.white,
  },
  modalCloseText: {
    fontFamily: fonts.headingMedium,
    fontSize: 12,
    color: colors.brown,
  },
  gpsBtn: {
    minHeight: 42,
    borderRadius: radius.sm,
    borderWidth: border.width,
    borderColor: colors.brown,
    backgroundColor: colors.turmeric,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  gpsBtnText: {
    fontFamily: fonts.headingBold,
    fontSize: 13,
    color: colors.brown,
  },
  searchRow: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  input: {
    flex: 1,
    minHeight: 42,
    backgroundColor: colors.white,
    borderWidth: border.width,
    borderColor: colors.brown,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.xs,
    fontFamily: fonts.body,
    fontSize: 14,
    color: colors.brown,
  },
  searchBtn: {
    minHeight: 42,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.sm,
    borderWidth: border.width,
    borderColor: colors.brown,
    backgroundColor: colors.sunset,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBtnText: {
    fontFamily: fonts.headingMedium,
    fontSize: 13,
    color: colors.white,
  },
  searchingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  searchingText: {
    fontFamily: fonts.bodyRegular,
    fontSize: 12,
    color: colors.brown,
  },
  resultsList: {
    maxHeight: 140,
    marginTop: spacing.xs,
  },
  resultRow: {
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.xs,
    borderRadius: 8,
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.brown,
    marginBottom: spacing.xxs,
  },
  resultName: {
    fontFamily: fonts.headingMedium,
    fontSize: 13,
    color: colors.brown,
  },
  resultCoords: {
    fontFamily: fonts.bodyRegular,
    fontSize: 11,
    color: colors.saffron,
  },
  noResults: {
    fontFamily: fonts.bodyRegular,
    fontSize: 12,
    color: colors.brown,
    opacity: 0.75,
    marginTop: spacing.xs,
  },
  coordsHeader: {
    fontFamily: fonts.headingMedium,
    fontSize: 12,
    color: colors.brown,
    marginTop: spacing.sm,
    marginBottom: spacing.xxs,
  },
  coordsRow: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  coordInput: {
    flex: 1,
  },
  formError: {
    fontFamily: fonts.bodyRegular,
    fontSize: 12,
    lineHeight: lineHeights.body - 6,
    color: colors.maroon,
    marginTop: spacing.xxs,
  },
  applyBtn: {
    marginTop: spacing.sm,
    minHeight: 44,
    borderRadius: radius.sm,
    borderWidth: border.width,
    borderColor: colors.brown,
    backgroundColor: colors.sunset,
    alignItems: 'center',
    justifyContent: 'center',
  },
  applyBtnText: {
    fontFamily: fonts.headingBold,
    fontSize: 14,
    color: colors.white,
  },
});

export default WeatherForecast;
