import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type LayoutChangeEvent,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { BorderPattern } from '@/components/uzhavu/BorderPattern';
import { CaptionPanel } from '@/components/uzhavu/CaptionPanel';
import { ConversationHistory } from '@/components/uzhavu/ConversationHistory';
import { DevStatePanel } from '@/components/uzhavu/DevStatePanel';
import { FarmerCharacter } from '@/components/uzhavu/FarmerCharacter';
import { MicDock } from '@/components/uzhavu/MicDock';
import { SplashOverlay } from '@/components/uzhavu/SplashOverlay';
import { StateLabel } from '@/components/uzhavu/StateLabel';
import { SceneLife } from '@/components/uzhavu/SceneLife';
import { SunsetScene } from '@/components/uzhavu/SunsetScene';
import { UzhavuLogo } from '@/components/uzhavu/UzhavuLogo';
import { AUCTION_STRINGS } from '@/constants/auction-i18n';
import { MARKET_STRINGS } from '@/constants/market-i18n';
import { PLANT_DIAGNOSIS_STRINGS } from '@/constants/plant-diagnosis-i18n';
import { WEATHER_STRINGS } from '@/constants/weather-i18n';
import { border, colors, fonts, radius, spacing } from '@/constants/uzhavu-theme';
import { LanguageProvider, useLanguage } from '@/hooks/use-language';
import { useVoiceAgent, type AgentState } from '@/hooks/use-voice-agent';

const LABEL_BAND = 46;

export default function VoiceRoute() {
  return (
    <LanguageProvider>
      <VoiceScreen />
    </LanguageProvider>
  );
}

function VoiceScreen() {
  const router = useRouter();
  const { lang, t, toggleLang } = useLanguage();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [stage, setStage] = useState({ width: 0, height: 0 });
  const [historyOpen, setHistoryOpen] = useState(false);
  const [devOpen, setDevOpen] = useState(false);
  const [splashDone, setSplashDone] = useState(false);

  const {
    state,
    amplitude,
    messages,
    currentCaption,
    speaker,
    highlightIndex,
    startListening,
    stopListening,
    interrupt,
    sendText,
    forceState,
    replayLastAnswer,
  } = useVoiceAgent(lang);

  /* Announce state changes to screen readers. */
  const announced = useRef<AgentState | null>(null);
  useEffect(() => {
    if (announced.current === state) return;
    announced.current = state;
    AccessibilityInfo.announceForAccessibility(t.announce[state]);
  }, [state, t]);

  const onStageLayout = useCallback((e: LayoutChangeEvent) => {
    const { width: w, height: h } = e.nativeEvent.layout;
    setStage({ width: w, height: h });
  }, []);

  const onMicPress = () => {
    if (state === 'listening') stopListening();
    else if (state === 'speaking' || state === 'thinking') interrupt();
    else startListening();
  };

  const hasAssistantLine = messages.some((m) => m.role === 'assistant');
  const characterHeight = Math.max(140, stage.height - LABEL_BAND);

  return (
    <View style={styles.root}>
      <View style={{ width }} pointerEvents="none">
        <BorderPattern width={width} height={12} />
      </View>

      <View style={[styles.safe, { paddingTop: Math.max(insets.top, spacing.xs) }]}>
        {/* Top bar: wordmark + weather & leaf scan links + language chip */}
        <View style={styles.topBar}>
          <Pressable
            onLongPress={() => setDevOpen(true)}
            delayLongPress={600}
            accessibilityRole="image"
            accessibilityLabel={t.logoLabel}
            hitSlop={8}
          >
            <UzhavuLogo size={30} />
          </Pressable>

          <View style={styles.topActions}>
            <Pressable
              onPress={() => router.push('/weather-preview')}
              accessibilityRole="button"
              accessibilityLabel={WEATHER_STRINGS[lang].weatherTitle}
              hitSlop={6}
              style={({ pressed }) => [
                styles.shortcutBtn,
                width < 660 && styles.shortcutBtnIconOnly,
                pressed && styles.langChipPressed,
              ]}
            >
              <Svg width={15} height={15} viewBox="0 0 24 24">
                <Circle
                  cx={9.5}
                  cy={9.5}
                  r={4.2}
                  fill={colors.turmeric}
                  stroke={colors.brown}
                  strokeWidth={1.8}
                />
                <Path
                  d="M7 18.5 H17.2 A3.3 3.3 0 0 0 17.7 12 A4.3 4.3 0 0 0 9.4 10.9 A3.4 3.4 0 0 0 7 18.5 Z"
                  fill={colors.waterLight}
                  stroke={colors.brown}
                  strokeWidth={1.8}
                  strokeLinejoin="round"
                />
              </Svg>
              {width >= 660 ? (
                <Text style={styles.leafShortcutText}>
                  {WEATHER_STRINGS[lang].navWeatherTab}
                </Text>
              ) : null}
            </Pressable>

            <Pressable
              onPress={() => router.push('/plant-diagnosis')}
              accessibilityRole="button"
              accessibilityLabel={PLANT_DIAGNOSIS_STRINGS[lang].homeShortcutA11y}
              hitSlop={6}
              style={({ pressed }) => [
                styles.shortcutBtn,
                width < 660 && styles.shortcutBtnIconOnly,
                pressed && styles.langChipPressed,
              ]}
            >
              <Svg width={14} height={14} viewBox="0 0 24 24">
                <Path
                  d="M5 19 C4 10, 11 4, 20 4 C20 13, 14 20, 5 19 Z"
                  fill={colors.fieldGreen}
                  stroke={colors.brown}
                  strokeWidth={2}
                  strokeLinejoin="round"
                />
                <Path d="M5 19 L15 9" stroke={colors.brown} strokeWidth={2} strokeLinecap="round" />
              </Svg>
              {width >= 660 ? (
                <Text style={styles.leafShortcutText}>
                  {PLANT_DIAGNOSIS_STRINGS[lang].homeShortcut}
                </Text>
              ) : null}
            </Pressable>

            <Pressable
              onPress={() => router.push('/mandi')}
              accessibilityRole="button"
              accessibilityLabel={MARKET_STRINGS[lang].pageTitle}
              hitSlop={6}
              style={({ pressed }) => [
                styles.shortcutBtn,
                width < 660 && styles.shortcutBtnIconOnly,
                pressed && styles.langChipPressed,
              ]}
            >
              <Svg width={14} height={14} viewBox="0 0 24 24">
                <Rect x={4} y={12} width={4} height={8} rx={1} fill={colors.turmeric} stroke={colors.brown} strokeWidth={1.6} />
                <Rect x={10} y={7} width={4} height={13} rx={1} fill={colors.sunset} stroke={colors.brown} strokeWidth={1.6} />
                <Rect x={16} y={4} width={4} height={16} rx={1} fill={colors.palm} stroke={colors.brown} strokeWidth={1.6} />
              </Svg>
              {width >= 660 ? (
                <Text style={styles.leafShortcutText}>
                  {MARKET_STRINGS[lang].navMandi}
                </Text>
              ) : null}
            </Pressable>

            <Pressable
              onPress={() => router.push('/direct-auction')}
              accessibilityRole="button"
              accessibilityLabel={AUCTION_STRINGS[lang].pageTitle}
              hitSlop={6}
              style={({ pressed }) => [
                styles.shortcutBtn,
                width < 660 && styles.shortcutBtnIconOnly,
                pressed && styles.langChipPressed,
              ]}
            >
              <Svg width={14} height={14} viewBox="0 0 24 24">
                <Path
                  d="M5 10 H19 L17.5 19 H6.5 Z"
                  fill={colors.sunset}
                  stroke={colors.brown}
                  strokeWidth={1.8}
                  strokeLinejoin="round"
                />
                <Path
                  d="M8.5 10 V7.5 A3.5 3.5 0 0 1 15.5 7.5 V10"
                  fill="none"
                  stroke={colors.brown}
                  strokeWidth={1.8}
                  strokeLinecap="round"
                />
              </Svg>
              {width >= 660 ? (
                <Text style={styles.leafShortcutText}>
                  {AUCTION_STRINGS[lang].navDirect}
                </Text>
              ) : null}
            </Pressable>

            <LanguageToggle lang={lang} onToggle={toggleLang} label={t.langToggleLabel} />
          </View>
        </View>

        {/* Stage: flat sunset scene + the uzhavar */}
        <View style={styles.stage} onLayout={onStageLayout}>
          {stage.width > 0 ? (
            <>
              <SunsetScene width={stage.width} height={stage.height} />
              <SceneLife width={stage.width} height={stage.height} />
              <View style={[styles.characterSlot, { bottom: LABEL_BAND - 6 }]}>
                <FarmerCharacter
                  state={state}
                  amplitude={amplitude}
                  width={stage.width}
                  height={characterHeight}
                />
              </View>
            </>
          ) : null}

          <View style={styles.labelSlot} pointerEvents="none">
            <StateLabel state={state} />
          </View>
        </View>

        {/* Caption + dock */}
        <View style={styles.bottomBlock}>
          <CaptionPanel
            caption={currentCaption}
            speaker={speaker}
            highlightIndex={highlightIndex}
            speaking={state === 'speaking'}
            onOpenHistory={() => setHistoryOpen(true)}
            historyCount={messages.length}
          />

          <View style={styles.dockSlot}>
            <MicDock
              state={state}
              onMicPress={onMicPress}
              onSendText={sendText}
              onReplay={replayLastAnswer}
              replayEnabled={hasAssistantLine}
            />
          </View>
        </View>
      </View>

      <View style={{ width }} pointerEvents="none">
        <BorderPattern width={width} height={12} />
      </View>

      <View style={{ height: Math.max(insets.bottom, 0), backgroundColor: colors.cream }} />

      <ConversationHistory
        visible={historyOpen}
        messages={messages}
        onClose={() => setHistoryOpen(false)}
      />

      <DevStatePanel
        visible={devOpen}
        current={state}
        onSelect={(s) => {
          forceState(s);
          setDevOpen(false);
        }}
        onClose={() => setDevOpen(false)}
      />

      {splashDone ? null : <SplashOverlay onDone={() => setSplashDone(true)} />}
    </View>
  );
}

/** Two-segment pill: the active language is filled in sunset orange. */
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
      style={({ pressed }) => [styles.langChip, pressed && styles.langChipPressed]}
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
    height: 48,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  shortcutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    borderWidth: border.width,
    borderColor: colors.brown,
    backgroundColor: colors.white,
    minHeight: 30,
  },
  shortcutBtnIconOnly: {
    width: 32,
    height: 30,
    paddingHorizontal: 0,
  },
  leafShortcutText: {
    fontFamily: fonts.headingMedium,
    fontSize: 12,
    color: colors.brown,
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
  langChipPressed: {
    opacity: 0.85,
  },
  langSeg: {
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderRadius: radius.pill,
    minWidth: 34,
    alignItems: 'center',
  },
  langSegOn: {
    backgroundColor: colors.sunset,
  },
  langText: {
    fontFamily: fonts.headingMedium,
    fontSize: 13,
    color: colors.brown,
  },
  langTextEn: {
    fontFamily: fonts.latinBold,
    fontSize: 12,
    letterSpacing: 0.6,
    color: colors.brown,
  },
  langTextOn: {
    color: colors.white,
  },
  stage: {
    flex: 1,
    minHeight: 180,
    overflow: 'hidden',
  },
  characterSlot: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  labelSlot: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: LABEL_BAND,
    justifyContent: 'center',
  },
  bottomBlock: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
    gap: spacing.sm,
  },
  dockSlot: {
    paddingBottom: spacing.xs,
  },
});
