import { Ionicons } from '@expo/vector-icons';
import { createAudioPlayer, type AudioPlayer } from 'expo-audio';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
  type ScrollViewInstance,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BorderPattern } from '@/components/uzhavu/BorderPattern';
import { CalendarSheet } from '@/components/uzhavu/CalendarSheet';
import {
  FORECAST_AHEAD_DAYS,
  MAX_DAYS_AHEAD,
  MAX_DAYS_BACK,
  SOIL_TYPES,
  WATER_SOURCES,
  addDays,
  daysBetween,
  fetchDistricts,
  locateDistrict,
  recommendCrops,
  toIsoDate,
  type District,
  type LocatedDistrict,
  type PickedPhoto,
  type RecommendResponse,
  type SoilType,
  type WaterSource,
} from '@/constants/crop-api';
import { CROP_STRINGS, formatDate, weatherWords, type CropStrings } from '@/constants/crop-i18n';
import { synthesizeTts } from '@/constants/engine-api';
import type { Lang } from '@/constants/uzhavu-i18n';
import { border, colors, fonts, hardShadow, radius, spacing } from '@/constants/uzhavu-theme';
import { useLanguage } from '@/hooks/use-language';
import { base64WavToPlayableUri } from '@/hooks/use-voice-agent';

interface FieldLocation {
  lat: number;
  lon: number;
  /** metres, GPS only */
  accuracy: number | null;
  source: 'gps' | 'district';
  /** Place name from the phone's geocoder, or the chosen district. */
  label: string | null;
}

type LocStatus = 'idle' | 'locating' | 'ok' | 'denied' | 'failed';

const GPS_TIMEOUT_MS = 20_000;

function startOfToday() {
  const n = new Date();
  return new Date(n.getFullYear(), n.getMonth(), n.getDate());
}

function parseNumber(raw: string): number | undefined | null {
  const s = raw.trim().replace(',', '.');
  if (!s) return undefined;
  const v = Number(s);
  return Number.isFinite(v) && v >= 0 ? v : null;
}

export default function CropScreen() {
  const { lang, toggleLang } = useLanguage();
  const t = CROP_STRINGS[lang];
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const scrollRef = useRef<ScrollViewInstance>(null);

  /* ---------------------------------------------------------------- location */
  const [loc, setLoc] = useState<FieldLocation | null>(null);
  const [locStatus, setLocStatus] = useState<LocStatus>('locating');
  const [districtsOpen, setDistrictsOpen] = useState(false);
  /** District the server matches the GPS point to, shown before the farmer submits. */
  const [gpsDistrict, setGpsDistrict] = useState<LocatedDistrict | null>(null);

  // Bumped by every new GPS attempt and by picking a district, so a slow fix can't overwrite a newer choice.
  const locToken = useRef(0);

  /** Asks for a GPS fix. Sets no state before its first await, so it is safe to start from an effect. */
  const runLocate = useCallback(async () => {
    const token = ++locToken.current;
    const stale = () => token !== locToken.current;
    try {
      const perm = await Location.requestForegroundPermissionsAsync();
      if (stale()) return;
      if (perm.status !== 'granted') {
        setLocStatus('denied');
        return;
      }
      // A fresh, high-accuracy fix; fall back to the last known one only if the fix times out.
      const fix = await Promise.race([
        Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Highest }),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), GPS_TIMEOUT_MS)),
      ]);
      const pos = fix ?? (await Location.getLastKnownPositionAsync({ maxAge: 10 * 60_000 }));
      if (stale()) return;
      if (!pos) {
        setLocStatus('failed');
        return;
      }
      const { latitude, longitude, accuracy } = pos.coords;
      setLoc({
        lat: latitude,
        lon: longitude,
        accuracy: accuracy ? Math.round(accuracy) : null,
        source: 'gps',
        label: null,
      });
      setLocStatus('ok');
      setGpsDistrict(null);
      locateDistrict(latitude, longitude)
        .then((d) => !stale() && setGpsDistrict(d))
        .catch(() => undefined);
      // Place name from the phone's own geocoder (not available in browsers).
      if (Platform.OS !== 'web') {
        try {
          const [addr] = await Location.reverseGeocodeAsync({ latitude, longitude });
          const parts = [addr?.city || addr?.district || addr?.name, addr?.subregion].filter(Boolean);
          const label = [...new Set(parts)].join(', ');
          if (label && !stale()) setLoc((prev) => (prev ? { ...prev, label } : prev));
        } catch {
          // The name is only for display.
        }
      }
    } catch {
      if (!stale()) setLocStatus('failed');
    }
  }, []);

  const locate = () => {
    setLocStatus('locating');
    void runLocate();
  };

  // Locate once on open (from a callback, so no state is set during the effect itself).
  useEffect(() => {
    const id = setTimeout(() => void runLocate(), 0);
    return () => clearTimeout(id);
  }, [runLocate]);

  const chooseDistrict = (d: District) => {
    locToken.current += 1;
    setLoc({
      lat: d.lat,
      lon: d.lon,
      accuracy: null,
      source: 'district',
      label: lang === 'ta' ? d.name_ta : d.name_en,
    });
    setLocStatus('ok');
    setDistrictsOpen(false);
  };

  /* ---------------------------------------------------------------- date */
  const [today] = useState(startOfToday);
  const [date, setDate] = useState<Date>(today);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const ahead = daysBetween(today, date);

  /* ---------------------------------------------------------------- photo */
  const [photo, setPhoto] = useState<PickedPhoto | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);

  const pickPhoto = async (from: 'camera' | 'library') => {
    setPhotoError(null);
    try {
      if (from === 'camera') {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          setPhotoError(t.cameraDenied);
          return;
        }
      } else if (Platform.OS !== 'web') {
        const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!perm.granted) {
          setPhotoError(t.libraryDenied);
          return;
        }
      }
      const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.85, exif: false };
      const res =
        from === 'camera' ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
      if (res.canceled || !res.assets?.[0]) return;
      const a = res.assets[0];
      setPhoto({ uri: a.uri, mimeType: a.mimeType, fileName: a.fileName });
    } catch (e) {
      setPhotoError(e instanceof Error ? e.message : String(e));
    }
  };

  /* ---------------------------------------------------------------- answers */
  const [water, setWater] = useState<WaterSource>('unknown');
  const [soilType, setSoilType] = useState<SoilType | null>(null);
  const [cardOpen, setCardOpen] = useState(false);
  const [card, setCard] = useState({ n: '', p: '', k: '', ph: '' });

  /* ---------------------------------------------------------------- request */
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<RecommendResponse | null>(null);
  const [resultLang, setResultLang] = useState<Lang>(lang);
  const abortRef = useRef<AbortController | null>(null);
  const resultY = useRef(0);

  const submit = async (overrideSoil?: SoilType) => {
    if (!loc) {
      setError(t.needLocation);
      return;
    }
    const n = parseNumber(card.n);
    const p = parseNumber(card.p);
    const k = parseNumber(card.k);
    const ph = parseNumber(card.ph);
    if (n === null || p === null || k === null || ph === null || (ph !== undefined && (ph < 3 || ph > 10.5))) {
      setError(t.cardInvalid);
      setCardOpen(true);
      return;
    }
    if (overrideSoil) setSoilType(overrideSoil);
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setLoading(true);
    setError(null);
    stopAudio();
    try {
      const res = await recommendCrops({
        lat: loc.lat,
        lon: loc.lon,
        date: toIsoDate(date),
        photo,
        waterSource: water,
        soilType: overrideSoil ?? soilType,
        soilCard: { n, p, k, ph },
        lang,
        signal: ctrl.signal,
      });
      setResult(res);
      setResultLang(lang);
      setTimeout(() => scrollRef.current?.scrollTo({ y: resultY.current - spacing.md, animated: true }), 80);
    } catch (e) {
      if (ctrl.signal.aborted) return;
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      if (abortRef.current === ctrl) setLoading(false);
    }
  };

  useEffect(() => () => abortRef.current?.abort(), []);

  /* ---------------------------------------------------------------- audio */
  const [audioState, setAudioState] = useState<'idle' | 'loading' | 'playing'>('idle');
  const playerRef = useRef<AudioPlayer | HTMLAudioElement | null>(null);
  const cleanupRef = useRef<(() => void) | undefined>(undefined);

  function stopAudio() {
    const pl = playerRef.current;
    if (pl) {
      if (Platform.OS === 'web') (pl as HTMLAudioElement).pause();
      else (pl as AudioPlayer).remove();
    }
    playerRef.current = null;
    cleanupRef.current?.();
    cleanupRef.current = undefined;
    setAudioState('idle');
  }

  // Stop speech when leaving the page.
  useEffect(
    () => () => {
      const pl = playerRef.current;
      if (pl && Platform.OS === 'web') (pl as HTMLAudioElement).pause();
      else if (pl) (pl as AudioPlayer).remove();
      cleanupRef.current?.();
    },
    [],
  );

  const listen = async () => {
    if (audioState !== 'idle') {
      stopAudio();
      return;
    }
    if (!result) return;
    setAudioState('loading');
    try {
      const tts = await synthesizeTts({ text: result.explanation.tts_tamil });
      const { uri, cleanup } = await base64WavToPlayableUri(tts.audio_base64);
      cleanupRef.current = cleanup;
      if (Platform.OS === 'web') {
        const el = new globalThis.Audio(uri);
        el.onended = () => stopAudio();
        playerRef.current = el;
        await el.play();
      } else {
        const pl = createAudioPlayer({ uri });
        pl.addListener('playbackStatusUpdate', (s) => {
          if (s.didJustFinish) stopAudio();
        });
        playerRef.current = pl;
        pl.play();
      }
      setAudioState('playing');
    } catch (e) {
      stopAudio();
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  /* ---------------------------------------------------------------- render */
  const dateNote =
    ahead < 0
      ? t.dateWeatherPast
      : ahead === 0
        ? t.dateWeatherLive
        : ahead <= FORECAST_AHEAD_DAYS
          ? t.dateWeatherForecast(ahead)
          : t.dateWeatherClimate;

  return (
    <View style={styles.root}>
      <View style={{ width }} pointerEvents="none">
        <BorderPattern width={width} height={12} />
      </View>
      <View style={[styles.topBar, { marginTop: Math.max(insets.top, spacing.xs) }]}>
        <Pressable
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
          accessibilityRole="button"
          accessibilityLabel={t.back}
          hitSlop={10}
          style={styles.iconBtn}
        >
          <Ionicons name="arrow-back" size={22} color={colors.brown} />
        </Pressable>
        <Text style={styles.title} numberOfLines={1}>
          {t.title}
        </Text>
        <Pressable
          onPress={toggleLang}
          accessibilityRole="switch"
          accessibilityState={{ checked: lang === 'en' }}
          hitSlop={8}
          style={styles.langChip}
        >
          <Text style={styles.langText}>{lang === 'ta' ? 'EN' : 'தமிழ்'}</Text>
        </Pressable>
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.xl }]}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.subtitle}>{t.subtitle}</Text>

          {/* 1. Location */}
          <Section title={t.locationTitle}>
            {locStatus === 'locating' ? (
              <View style={styles.rowCenter}>
                <ActivityIndicator color={colors.sunset} />
                <Text style={styles.body}>{t.locating}</Text>
              </View>
            ) : null}
            {loc ? (
              <View style={styles.locBox}>
                <Ionicons
                  name={loc.source === 'gps' ? 'navigate' : 'business'}
                  size={20}
                  color={colors.sunset}
                />
                <View style={{ flex: 1 }}>
                  <Text style={styles.bodyStrong}>
                    {loc.source === 'district' && loc.label
                      ? t.districtChosen(loc.label)
                      : [
                          loc.label,
                          gpsDistrict &&
                            (gpsDistrict.in_tamil_nadu
                              ? t.inDistrict((lang === 'ta' ? gpsDistrict.district_ta : gpsDistrict.district_en) ?? '')
                              : t.outsideTn),
                        ]
                          .filter(Boolean)
                          .join(' · ') || t.locating}
                  </Text>
                  <Text style={styles.small}>
                    {loc.lat.toFixed(5)}, {loc.lon.toFixed(5)}
                    {loc.accuracy !== null ? `  ·  ${t.gpsAccuracy(loc.accuracy)}` : ''}
                  </Text>
                </View>
              </View>
            ) : null}
            {locStatus === 'denied' ? <Text style={styles.warn}>{t.gpsDenied}</Text> : null}
            {locStatus === 'failed' ? (
              <Text style={styles.warn}>
                {t.gpsFailed}
                {Platform.OS === 'web' ? `\n${t.gpsWebHint}` : ''}
              </Text>
            ) : null}
            <View style={styles.chipRow}>
              <Chip
                icon="locate"
                label={loc?.source === 'gps' ? t.refreshGps : t.useGps}
                onPress={locate}
                disabled={locStatus === 'locating'}
              />
              <Chip icon="list" label={t.pickDistrict} onPress={() => setDistrictsOpen(true)} />
            </View>
            {loc?.source !== 'district' ? <Text style={styles.small}>{t.orPickDistrict}</Text> : null}
          </Section>

          {/* 2. Date */}
          <Section title={t.dateTitle}>
            <Text style={styles.bodyStrong}>{formatDate(toIsoDate(date), lang)}</Text>
            <View style={styles.chipRow}>
              <Chip label={t.today} active={ahead === 0} onPress={() => setDate(today)} />
              <Chip label={t.inDays(7)} active={ahead === 7} onPress={() => setDate(addDays(today, 7))} />
              <Chip label={t.inDays(15)} active={ahead === 15} onPress={() => setDate(addDays(today, 15))} />
              <Chip icon="calendar" label={t.pickDate} onPress={() => setCalendarOpen(true)} />
            </View>
            <View style={styles.rowCenter}>
              <Ionicons name="cloud-outline" size={16} color={colors.saffron} />
              <Text style={[styles.small, { flex: 1 }]}>{dateNote}</Text>
            </View>
          </Section>

          {/* 3. Photo */}
          <Section title={t.photoTitle}>
            <Text style={styles.small}>{t.photoHint}</Text>
            {photo ? (
              <View style={styles.photoWrap}>
                <Image source={{ uri: photo.uri }} style={styles.photo} contentFit="cover" />
                <Pressable
                  onPress={() => setPhoto(null)}
                  style={styles.photoRemove}
                  accessibilityRole="button"
                  accessibilityLabel={t.removePhoto}
                  hitSlop={8}
                >
                  <Ionicons name="close" size={18} color={colors.white} />
                </Pressable>
              </View>
            ) : null}
            <View style={styles.chipRow}>
              <Chip icon="camera" label={t.takePhoto} onPress={() => pickPhoto('camera')} />
              <Chip icon="image" label={t.uploadPhoto} onPress={() => pickPhoto('library')} />
            </View>
            {photoError ? <Text style={styles.warn}>{photoError}</Text> : null}
          </Section>

          {/* 4. Water */}
          <Section title={t.waterTitle}>
            <View style={styles.chipRow}>
              {WATER_SOURCES.map((w) => (
                <Chip key={w} label={t.water[w]} active={water === w} onPress={() => setWater(w)} />
              ))}
            </View>
          </Section>

          {/* 5. Soil type */}
          <Section title={t.soilTitle}>
            <View style={styles.chipRow}>
              <Chip label={t.soilAuto} active={soilType === null} onPress={() => setSoilType(null)} />
              {SOIL_TYPES.map((s) => (
                <Chip key={s} label={t.soil[s]} active={soilType === s} onPress={() => setSoilType(s)} />
              ))}
            </View>
          </Section>

          {/* Soil Health Card */}
          <View style={styles.section}>
            <Pressable
              onPress={() => setCardOpen((o) => !o)}
              style={styles.cardToggle}
              accessibilityRole="button"
              accessibilityState={{ expanded: cardOpen }}
            >
              <Text style={styles.sectionTitle}>{t.cardTitle}</Text>
              <Ionicons name={cardOpen ? 'chevron-up' : 'chevron-down'} size={20} color={colors.brown} />
            </Pressable>
            {cardOpen ? (
              <>
                <Text style={styles.small}>{t.cardHint}</Text>
                <View style={styles.cardGrid}>
                  {(
                    [
                      ['n', t.cardN],
                      ['p', t.cardP],
                      ['k', t.cardK],
                      ['ph', t.cardPh],
                    ] as const
                  ).map(([key, label]) => (
                    <View key={key} style={styles.cardField}>
                      <Text style={styles.small}>{label}</Text>
                      <TextInput
                        value={card[key]}
                        onChangeText={(v) => setCard((c) => ({ ...c, [key]: v }))}
                        keyboardType="decimal-pad"
                        inputMode="decimal"
                        style={styles.input}
                        accessibilityLabel={label}
                        placeholder="—"
                        placeholderTextColor="#B9A38F"
                      />
                    </View>
                  ))}
                </View>
              </>
            ) : null}
          </View>

          {error ? (
            <View style={styles.errorBox}>
              <Ionicons name="alert-circle" size={18} color={colors.maroon} />
              <Text style={[styles.body, { color: colors.maroon, flex: 1 }]}>{error}</Text>
            </View>
          ) : null}

          <Pressable
            onPress={() => submit()}
            disabled={loading || !loc}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.submit,
              (loading || !loc) && styles.submitDisabled,
              pressed && styles.submitPressed,
            ]}
          >
            {loading ? <ActivityIndicator color={colors.white} /> : <Ionicons name="leaf" size={20} color={colors.white} />}
            <Text style={styles.submitText}>{loading ? t.submitting : t.submit}</Text>
          </Pressable>
          {!loc && locStatus !== 'locating' ? <Text style={styles.smallCenter}>{t.needLocation}</Text> : null}

          {result ? (
            <View onLayout={(e) => (resultY.current = e.nativeEvent.layout.y)}>
              <Result
                r={result}
                lang={resultLang}
                t={CROP_STRINGS[resultLang]}
                usedPhoto={!!photo}
                loc={loc}
                audioState={audioState}
                onListen={listen}
                onRetryWithSoil={(s) => submit(s)}
                loading={loading}
              />
            </View>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>

      <CalendarSheet
        visible={calendarOpen}
        lang={lang}
        value={date}
        today={today}
        min={addDays(today, -MAX_DAYS_BACK)}
        max={addDays(today, MAX_DAYS_AHEAD)}
        closeLabel={lang === 'ta' ? 'மூடு' : 'Close'}
        onPick={(d) => {
          setDate(d);
          setCalendarOpen(false);
        }}
        onClose={() => setCalendarOpen(false)}
      />

      <DistrictSheet
        visible={districtsOpen}
        lang={lang}
        t={t}
        onPick={chooseDistrict}
        onClose={() => setDistrictsOpen(false)}
      />
    </View>
  );
}

/* ================================================================== result */

function Result({
  r,
  lang,
  t,
  usedPhoto,
  loc,
  audioState,
  onListen,
  onRetryWithSoil,
  loading,
}: {
  r: RecommendResponse;
  lang: Lang;
  t: CropStrings;
  usedPhoto: boolean;
  loc: FieldLocation | null;
  audioState: 'idle' | 'loading' | 'playing';
  onListen: () => void;
  onRetryWithSoil: (s: SoilType) => void;
  loading: boolean;
}) {
  const ta = lang === 'ta';
  const w = r.weather;
  const maxScore = Math.max(...r.recommendations.map((c) => c.score), 0.0001);
  const photoUnclear = r.soil.source === 'photo' && r.soil.type === null;
  const district = ta ? r.location.district_ta : r.location.district_en;

  const checks: { label: string; value: string; ok: boolean }[] = [
    {
      label: t.checks.gps,
      value:
        loc?.source === 'gps'
          ? loc.accuracy !== null
            ? `GPS ±${loc.accuracy} m`
            : 'GPS'
          : (loc?.label ?? `${r.location.lat.toFixed(3)}, ${r.location.lon.toFixed(3)}`),
      ok: loc?.source === 'gps',
    },
    {
      label: t.checks.district,
      value: r.location.in_tamil_nadu ? (district ?? '') : t.outsideTn,
      ok: r.location.in_tamil_nadu,
    },
    {
      label: t.checks.weather,
      value: t.weatherSource[w.source],
      ok: w.source === 'open-meteo' || w.source === 'open-meteo-archive',
    },
    {
      label: t.checks.photo,
      value: r.soil.type
        ? `${t.soil[r.soil.type]} · ${t.soilFrom[r.soil.source]}${
            r.soil.confidence !== null ? ` · ${t.confidence(Math.round(r.soil.confidence * 100))}` : ''
          }`
        : t.soilUnknown,
      ok: r.soil.type !== null,
    },
    {
      label: t.checks.card,
      value:
        r.soil_test.source === 'soil_card'
          ? Object.entries(r.soil_test.levels)
              .map(([k, v]) => `${k}: ${v}`)
              .join(', ') || '✓'
          : '—',
      ok: r.soil_test.source === 'soil_card',
    },
    { label: t.checks.water, value: t.water[r.water_source], ok: r.water_source !== 'unknown' },
  ];

  const improve: string[] = [];
  if (!r.location.in_tamil_nadu) improve.push(t.improve.outside);
  if (w.source === 'fallback') improve.push(t.improve.weather);
  if (w.source === 'open-meteo-climate') improve.push(t.improve.climate);
  if (r.soil_test.source === 'default') improve.push(t.improve.card);
  if (!r.soil.type && !usedPhoto) improve.push(t.improve.photo);
  if (r.water_source === 'unknown') improve.push(t.improve.water);

  return (
    <View style={styles.result}>
      <Text style={styles.resultTitle}>{t.resultTitle}</Text>
      <Text style={styles.body}>
        {r.location.in_tamil_nadu && district ? `${district} · ` : ''}
        {t.season}: {ta ? r.season.local_ta : r.season.local_en} · {formatDate(r.season.date, lang)}
      </Text>

      {/* Top crops */}
      <Text style={styles.sectionTitle}>{t.topCrops}</Text>
      {r.recommendations.length === 0 ? <Text style={styles.body}>{t.noCrops}</Text> : null}
      {r.recommendations.map((c, i) => (
        <View key={c.crop} style={[styles.cropCard, i === 0 && styles.cropCardFirst]}>
          <View style={styles.cropHead}>
            <View style={[styles.rankBadge, i === 0 && styles.rankBadgeFirst]}>
              <Text style={[styles.rankText, i === 0 && { color: colors.white }]}>{t.rank(i + 1)}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.cropName}>{ta ? c.name_ta : c.name_en}</Text>
              <Text style={styles.small}>{ta ? c.name_en : c.name_ta}</Text>
            </View>
          </View>
          <View style={styles.barTrack} accessibilityLabel={`${t.match} ${Math.round((c.score / maxScore) * 100)}%`}>
            <View style={[styles.barFill, { width: `${Math.max(6, (c.score / maxScore) * 100)}%` }]} />
          </View>
          {(ta ? c.reasons_ta : c.reasons_en).map((reason, j) => (
            <View key={j} style={styles.reasonRow}>
              <Text style={styles.reasonDot}>•</Text>
              <Text style={[styles.body, { flex: 1 }]}>{reason}</Text>
            </View>
          ))}
        </View>
      ))}

      {/* Explanation */}
      <View style={styles.explain}>
        <View style={styles.explainHead}>
          <Text style={styles.sectionTitle}>{t.explanationTitle}</Text>
          <Pressable onPress={onListen} style={styles.listenBtn} accessibilityRole="button">
            {audioState === 'loading' ? (
              <ActivityIndicator size="small" color={colors.brown} />
            ) : (
              <Ionicons name={audioState === 'playing' ? 'stop' : 'volume-high'} size={16} color={colors.brown} />
            )}
            <Text style={styles.listenText}>{audioState === 'idle' ? t.listen : t.stopListen}</Text>
          </Pressable>
        </View>
        <Text style={styles.explainText}>{r.explanation.display}</Text>
      </View>

      {photoUnclear ? (
        <View style={styles.warnBox}>
          <Text style={styles.warn}>{t.photoUnclear}</Text>
          <View style={styles.chipRow}>
            {SOIL_TYPES.map((s) => (
              <Chip key={s} label={t.soil[s]} onPress={() => onRetryWithSoil(s)} disabled={loading} />
            ))}
          </View>
        </View>
      ) : null}

      {/* Weather */}
      <Text style={styles.sectionTitle}>
        {t.weatherTitle} · {t.weatherSource[w.source]}
      </Text>
      <View style={styles.statRow}>
        <Stat label={t.temp} value={`${w.temperature}°C`} />
        <Stat label={t.humidity} value={`${w.humidity}%`} />
        <Stat label={t.rain} value={`${w.rainfall} mm`} />
      </View>
      <Text style={styles.small}>
        {w.start && w.end ? t.weatherWindow(formatDate(w.start, lang), formatDate(w.end, lang)) : ''}
        {w.forecast_days > 0 ? ` · ${t.forecastPart(w.forecast_days)}` : ''}
        {w.years?.length ? ` · ${t.climateYears(w.years.join(', '))}` : ''}
      </Text>
      {w.now && w.now.temperature !== null ? (
        <Text style={styles.small}>
          {t.weatherNow(w.now.temperature, w.now.humidity ?? 0)}
          {weatherWords(w.now.weather_code, lang) ? ` · ${weatherWords(w.now.weather_code, lang)}` : ''}
        </Text>
      ) : null}

      {/* What the answer is based on */}
      <Text style={styles.sectionTitle}>{t.basedOn}</Text>
      <View style={styles.checks}>
        {checks.map((c) => (
          <View key={c.label} style={styles.checkRow}>
            <Ionicons
              name={c.ok ? 'checkmark-circle' : 'remove-circle-outline'}
              size={18}
              color={c.ok ? colors.palm : '#B08A6A'}
            />
            <Text style={[styles.small, styles.checkLabel]}>{c.label}</Text>
            <Text style={[styles.small, styles.checkValue]} numberOfLines={2}>
              {c.value}
            </Text>
          </View>
        ))}
      </View>

      {improve.length ? (
        <View style={styles.improve}>
          <Text style={styles.bodyStrong}>{t.improveTitle}</Text>
          {improve.map((s, i) => (
            <View key={i} style={styles.reasonRow}>
              <Text style={styles.reasonDot}>•</Text>
              <Text style={[styles.small, { flex: 1 }]}>{s}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

/* ================================================================== pieces */

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

function Chip({
  label,
  icon,
  active,
  disabled,
  onPress,
}: {
  label: string;
  icon?: keyof typeof Ionicons.glyphMap;
  active?: boolean;
  disabled?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ selected: !!active, disabled: !!disabled }}
      style={({ pressed }) => [
        styles.chip,
        active && styles.chipOn,
        pressed && styles.chipPressed,
        disabled && styles.chipDisabled,
      ]}
    >
      {icon ? <Ionicons name={icon} size={16} color={active ? colors.white : colors.brown} /> : null}
      <Text style={[styles.chipText, active && styles.chipTextOn]}>{label}</Text>
    </Pressable>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.small}>{label}</Text>
    </View>
  );
}

function DistrictSheet({
  visible,
  lang,
  t,
  onPick,
  onClose,
}: {
  visible: boolean;
  lang: Lang;
  t: CropStrings;
  onPick: (d: District) => void;
  onClose: () => void;
}) {
  const [districts, setDistricts] = useState<District[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!visible || districts) return;
    const ctrl = new AbortController();
    fetchDistricts(ctrl.signal)
      .then(setDistricts)
      .catch((e) => !ctrl.signal.aborted && setError(e instanceof Error ? e.message : String(e)));
    return () => ctrl.abort();
  }, [visible, districts]);

  const q = query.trim().toLowerCase();
  const shown = (districts ?? []).filter(
    (d) => !q || d.name_en.toLowerCase().includes(q) || d.name_ta.includes(query.trim()),
  );

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.scrim} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={() => undefined}>
          <Text style={styles.sectionTitle}>{t.pickDistrict}</Text>
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={t.searchDistrict}
            placeholderTextColor="#B9A38F"
            style={styles.input}
            autoCorrect={false}
          />
          {error ? <Text style={styles.warn}>{error}</Text> : null}
          {!districts && !error ? <ActivityIndicator color={colors.sunset} style={{ margin: spacing.md }} /> : null}
          <ScrollView style={{ maxHeight: 380 }} keyboardShouldPersistTaps="handled">
            {shown.map((d) => (
              <Pressable
                key={d.id}
                onPress={() => onPick(d)}
                style={({ pressed }) => [styles.districtRow, pressed && { backgroundColor: colors.skyPeach }]}
                accessibilityRole="button"
              >
                <Text style={styles.bodyStrong}>{lang === 'ta' ? d.name_ta : d.name_en}</Text>
                <Text style={styles.small}>{lang === 'ta' ? d.name_en : d.name_ta}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

/* ================================================================== styles */

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.cream },
  topBar: {
    height: 52,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: border.width,
    borderColor: colors.brown,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { flex: 1, fontFamily: fonts.heading, fontSize: 22, color: colors.brown },
  langChip: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: radius.pill,
    borderWidth: border.width,
    borderColor: colors.brown,
    backgroundColor: colors.white,
  },
  langText: { fontFamily: fonts.headingMedium, fontSize: 13, color: colors.brown },
  content: { paddingHorizontal: spacing.md, gap: spacing.md, maxWidth: 640, width: '100%', alignSelf: 'center' },
  subtitle: { fontFamily: fonts.body, fontSize: 15, lineHeight: 24, color: colors.brown, opacity: 0.8 },
  section: {
    backgroundColor: colors.white,
    borderRadius: radius.md,
    borderWidth: border.width,
    borderColor: colors.brown,
    padding: spacing.md,
    gap: spacing.sm,
    ...hardShadow(3),
  },
  sectionTitle: { fontFamily: fonts.headingBold, fontSize: 17, color: colors.brown },
  body: { fontFamily: fonts.body, fontSize: 14, lineHeight: 22, color: colors.brown },
  bodyStrong: { fontFamily: fonts.headingBold, fontSize: 15, lineHeight: 22, color: colors.brown },
  small: { fontFamily: fonts.bodyRegular, fontSize: 12.5, lineHeight: 19, color: colors.brown, opacity: 0.8 },
  smallCenter: {
    fontFamily: fonts.bodyRegular,
    fontSize: 12.5,
    color: colors.brown,
    opacity: 0.8,
    textAlign: 'center',
  },
  warn: { fontFamily: fonts.body, fontSize: 13, lineHeight: 20, color: colors.maroon },
  rowCenter: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  locBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.skyCream,
    borderRadius: radius.sm,
    padding: spacing.sm,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.pill,
    borderWidth: border.width,
    borderColor: colors.brown,
    backgroundColor: colors.cream,
    minHeight: 40,
  },
  chipOn: { backgroundColor: colors.sunset, borderColor: colors.saffron },
  chipPressed: { opacity: 0.8 },
  chipDisabled: { opacity: 0.45 },
  chipText: { fontFamily: fonts.headingMedium, fontSize: 14, color: colors.brown },
  chipTextOn: { color: colors.white },
  photoWrap: { borderRadius: radius.sm, overflow: 'hidden', borderWidth: border.width, borderColor: colors.brown },
  photo: { width: '100%', aspectRatio: 4 / 3, backgroundColor: colors.skyCream },
  photoRemove: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(58,26,12,0.75)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardToggle: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cardGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  cardField: { flexBasis: '46%', flexGrow: 1, gap: 4 },
  input: {
    borderWidth: border.width,
    borderColor: colors.brown,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: Platform.OS === 'ios' ? 10 : 6,
    fontFamily: fonts.latin,
    fontSize: 16,
    color: colors.brown,
    backgroundColor: colors.cream,
  },
  errorBox: {
    flexDirection: 'row',
    gap: spacing.xs,
    alignItems: 'flex-start',
    padding: spacing.sm,
    borderRadius: radius.sm,
    borderWidth: border.width,
    borderColor: colors.maroon,
    backgroundColor: '#FBE9E7',
  },
  submit: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    minHeight: 56,
    borderRadius: radius.pill,
    backgroundColor: colors.sunset,
    borderWidth: border.width,
    borderColor: colors.brown,
    ...hardShadow(4),
  },
  submitDisabled: { opacity: 0.5 },
  submitPressed: { backgroundColor: colors.saffron, transform: [{ translateX: 2 }, { translateY: 2 }] },
  submitText: { fontFamily: fonts.heading, fontSize: 18, color: colors.white },
  result: {
    gap: spacing.sm,
    backgroundColor: colors.white,
    borderRadius: radius.md,
    borderWidth: border.width,
    borderColor: colors.brown,
    padding: spacing.md,
    ...hardShadow(4),
  },
  resultTitle: { fontFamily: fonts.heading, fontSize: 22, color: colors.brown },
  cropCard: {
    borderRadius: radius.sm,
    borderWidth: border.width,
    borderColor: colors.brown,
    padding: spacing.sm,
    gap: spacing.xs,
    backgroundColor: colors.cream,
  },
  cropCardFirst: { backgroundColor: '#FFF0DC', borderColor: colors.sunset },
  cropHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  rankBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: border.width,
    borderColor: colors.brown,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.white,
  },
  rankBadgeFirst: { backgroundColor: colors.sunset },
  rankText: { fontFamily: fonts.latinBold, fontSize: 15, color: colors.brown },
  cropName: { fontFamily: fonts.heading, fontSize: 20, lineHeight: 28, color: colors.brown },
  barTrack: { height: 10, borderRadius: 5, backgroundColor: '#F1E3D3', overflow: 'hidden' },
  barFill: { height: '100%', backgroundColor: colors.palm, borderRadius: 5 },
  reasonRow: { flexDirection: 'row', gap: 6 },
  reasonDot: { fontFamily: fonts.body, color: colors.sunset, fontSize: 14, lineHeight: 22 },
  explain: {
    gap: spacing.xs,
    padding: spacing.sm,
    borderRadius: radius.sm,
    backgroundColor: colors.skyCream,
  },
  explainHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  explainText: { fontFamily: fonts.body, fontSize: 15, lineHeight: 25, color: colors.brown },
  listenBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.pill,
    borderWidth: border.width,
    borderColor: colors.brown,
    backgroundColor: colors.white,
  },
  listenText: { fontFamily: fonts.headingMedium, fontSize: 13, color: colors.brown },
  warnBox: {
    gap: spacing.xs,
    padding: spacing.sm,
    borderRadius: radius.sm,
    borderWidth: border.width,
    borderColor: colors.maroon,
    backgroundColor: '#FBE9E7',
  },
  statRow: { flexDirection: 'row', gap: spacing.xs },
  stat: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.xs,
    borderRadius: radius.sm,
    backgroundColor: colors.cream,
    borderWidth: 1,
    borderColor: '#E7D3BE',
  },
  statValue: { fontFamily: fonts.latinBold, fontSize: 18, color: colors.brown },
  checks: { gap: 6 },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  checkLabel: { width: 130, opacity: 1 },
  checkValue: { flex: 1, textAlign: 'right' },
  improve: { gap: 4, padding: spacing.sm, borderRadius: radius.sm, backgroundColor: colors.skyCream },
  scrim: {
    flex: 1,
    backgroundColor: 'rgba(58,26,12,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.md,
  },
  sheet: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: colors.cream,
    borderRadius: radius.md,
    borderWidth: border.width,
    borderColor: colors.brown,
    padding: spacing.md,
    gap: spacing.sm,
    ...hardShadow(4),
  },
  districtRow: {
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: '#E7D3BE',
  },
});
