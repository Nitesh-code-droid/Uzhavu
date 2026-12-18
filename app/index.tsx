import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type LayoutChangeEvent,
} from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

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
import { TypingCard } from '@/components/uzhavu/TypingCard';
import { UzhavuLogo } from '@/components/uzhavu/UzhavuLogo';
import { CROP_STRINGS } from '@/constants/crop-i18n';
import { border, colors, fonts, radius, spacing } from '@/constants/uzhavu-theme';
import { useLanguage } from '@/hooks/use-language';
import { useVoiceAgent, type AgentState } from '@/hooks/use-voice-agent';

const LABEL_BAND = 46;

/* The language provider lives in app/_layout.tsx so the crop page shares the choice. */
export default function VoiceScreen() {
  const { lang, t, toggleLang } = useLanguage();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [stage, setStage] = useState({ width: 0, height: 0 });
  const [historyOpen, setHistoryOpen] = useState(false);
  const [devOpen, setDevOpen] = useState(false);
  const [splashDone, setSplashDone] = useState(false);
  const keyboardOpen = useKeyboardOpen();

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
      {/* Shrinks the screen to sit above the keyboard; the scene gives up the space. */}
      <KeyboardAvoidingView
        style={styles.root}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={{ width }} pointerEvents="none">
          <BorderPattern width={width} height={12} />
        </View>

        <View style={[styles.safe, { paddingTop: Math.max(insets.top, spacing.xs) }]}>
          {/* Top bar: wordmark + language chip */}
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
                onPress={() => router.push('/crop')}
                accessibilityRole="button"
                accessibilityLabel={CROP_STRINGS[lang].openCrop}
                hitSlop={8}
                style={({ pressed }) => [styles.cropChip, pressed && styles.langChipPressed]}
              >
                <Ionicons name="leaf" size={15} color={colors.white} />
                <Text style={styles.cropChipText}>{CROP_STRINGS[lang].title}</Text>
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
                {keyboardOpen ? (
                  // Typing state: too little height for the full farmer, so show a portrait card.
                  <Animated.View
                    key="typing"
                    entering={FadeIn.duration(200)}
                    exiting={FadeOut.duration(120)}
                    style={styles.typingSlot}
                  >
                    <TypingCard amplitude={amplitude} />
                  </Animated.View>
                ) : (
                  <Animated.View
                    key="farmer"
                    entering={FadeIn.duration(220)}
                    exiting={FadeOut.duration(120)}
                    style={[styles.characterSlot, { bottom: LABEL_BAND - 6 }]}
                  >
                    <FarmerCharacter
                      state={state}
                      amplitude={amplitude}
                      width={stage.width}
                      height={characterHeight}
                    />
                  </Animated.View>
                )}
              </>
            ) : null}

            {keyboardOpen ? null : (
              <View style={styles.labelSlot} pointerEvents="none">
                <StateLabel state={state} />
              </View>
            )}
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

        {/* The keyboard covers the home indicator, so drop the bottom inset while it is up. */}
        {keyboardOpen ? null : (
          <View
            style={{
              height: Math.max(insets.bottom, 0),
              backgroundColor: colors.cream,
            }}
          />
        )}
      </KeyboardAvoidingView>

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

/** True while the on-screen keyboard is showing. */
function useKeyboardOpen() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    // iOS fires the "will" events, which keeps the layout change in step with the keyboard animation.
    const showEvt = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvt = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const show = Keyboard.addListener(showEvt, () => setOpen(true));
    const hide = Keyboard.addListener(hideEvt, () => setOpen(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return open;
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
    gap: spacing.xs,
  },
  cropChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    minHeight: 30,
    borderRadius: radius.pill,
    borderWidth: border.width,
    borderColor: colors.brown,
    backgroundColor: colors.palm,
  },
  cropChipText: {
    fontFamily: fonts.headingMedium,
    fontSize: 13,
    color: colors.white,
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
    // Low enough that the screen still fits above the keyboard on small phones.
    minHeight: 100,
    overflow: 'hidden',
  },
  characterSlot: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  typingSlot: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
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
