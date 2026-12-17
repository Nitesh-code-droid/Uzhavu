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
import { border, colors, fonts, radius, spacing } from '@/constants/uzhavu-theme';
import { useVoiceAgent, type AgentState } from '@/hooks/use-voice-agent';

const STATE_ANNOUNCEMENT: Record<AgentState, string> = {
  idle: 'உழவு தயார்',
  listening: 'உழவு கேட்கிறது',
  thinking: 'உழவு யோசிக்கிறது',
  speaking: 'உழவு பேசுகிறது',
};

const LABEL_BAND = 46;

export default function VoiceScreen() {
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
  } = useVoiceAgent();

  /* Announce state changes to screen readers. */
  const announced = useRef<AgentState | null>(null);
  useEffect(() => {
    if (announced.current === state) return;
    announced.current = state;
    AccessibilityInfo.announceForAccessibility(STATE_ANNOUNCEMENT[state]);
  }, [state]);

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
        {/* Top bar: wordmark + language chip */}
        <View style={styles.topBar}>
          <Pressable
            onLongPress={() => setDevOpen(true)}
            delayLongPress={600}
            accessibilityRole="image"
            accessibilityLabel="உழவு சின்னம்"
            hitSlop={8}
          >
            <UzhavuLogo size={30} />
          </Pressable>

          <View style={styles.langChip}>
            <View style={styles.langDot} />
            <Text style={styles.langText}>தமிழ்</Text>
          </View>
        </View>

        {/* Stage: flat sunset scene + the uzhavar */}
        <View style={styles.stage} onLayout={onStageLayout}>
          {stage.width > 0 ? (
            <>
              <SunsetScene
                width={stage.width}
                height={stage.height}
                sunCenterY={stage.height * 0.42}
              />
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
  langChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: spacing.xs,
    paddingVertical: 4,
    borderRadius: radius.pill,
    borderWidth: border.width,
    borderColor: colors.brown,
    backgroundColor: colors.white,
    minHeight: 28,
  },
  langDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.sunset,
  },
  langText: {
    fontFamily: fonts.headingMedium,
    fontSize: 13,
    color: colors.brown,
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
