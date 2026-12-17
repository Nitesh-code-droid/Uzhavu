import React, { useEffect, useRef, useState } from 'react';
import {
  Keyboard,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import Svg, { Path, Rect } from 'react-native-svg';

import { border, colors, fonts, hardShadow, radius, spacing } from '@/constants/uzhavu-theme';
import type { AgentState } from '@/hooks/use-voice-agent';

interface Props {
  state: AgentState;
  onMicPress: () => void;
  onSendText: (text: string) => void;
  onReplay: () => void;
  replayEnabled: boolean;
}

/** Haptics are a no-op on web / unsupported devices. */
const buzz = (style: Haptics.ImpactFeedbackStyle = Haptics.ImpactFeedbackStyle.Medium) => {
  if (Platform.OS === 'web') return;
  void Haptics.impactAsync(style).catch(() => {});
};

export function MicDock({ state, onMicPress, onSendText, onReplay, replayEnabled }: Props) {
  const [typing, setTyping] = useState(false);
  const [draft, setDraft] = useState('');
  const inputRef = useRef<TextInput>(null);

  const listening = state === 'listening';
  const busy = state === 'speaking' || state === 'thinking';

  useEffect(() => {
    if (typing) inputRef.current?.focus();
  }, [typing]);

  const submit = () => {
    const text = draft.trim();
    if (!text) {
      setTyping(false);
      return;
    }
    onSendText(text);
    setDraft('');
    setTyping(false);
    Keyboard.dismiss();
  };

  if (typing) {
    return (
      <View style={styles.dock}>
        <View style={styles.inputRow}>
          <TextInput
            ref={inputRef}
            value={draft}
            onChangeText={setDraft}
            placeholder="உங்கள் கேள்வியை எழுதுங்கள்…"
            placeholderTextColor="#9A7A62"
            style={styles.input}
            multiline
            maxLength={240}
            accessibilityLabel="உங்கள் கேள்வியை தமிழில் எழுதுங்கள்"
            onSubmitEditing={submit}
            returnKeyType="send"
            blurOnSubmit
          />
          <Pressable
            onPress={submit}
            accessibilityRole="button"
            accessibilityLabel="கேள்வியை அனுப்பு"
            style={({ pressed }) => [styles.sendBtn, pressed && styles.sendBtnPressed]}
          >
            <Text style={styles.sendText}>அனுப்பு</Text>
          </Pressable>
        </View>
        <Pressable
          onPress={() => {
            setTyping(false);
            Keyboard.dismiss();
          }}
          accessibilityRole="button"
          accessibilityLabel="எழுத்து பயன்முறையை மூடு"
          style={styles.cancelRow}
          hitSlop={8}
        >
          <Text style={styles.cancelText}>குரல் பயன்முறைக்குத் திரும்பு</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.dock}>
      <View style={styles.dockRow}>
        <Pressable
          onPress={() => {
            buzz(Haptics.ImpactFeedbackStyle.Light);
            setTyping(true);
          }}
          accessibilityRole="button"
          accessibilityLabel="தட்டச்சு செய்து கேள்"
          style={({ pressed }) => [styles.sideBtn, pressed && styles.sideBtnPressed]}
          hitSlop={6}
        >
          <KeyboardIcon />
        </Pressable>

        <View style={styles.micWrap}>
          {listening ? <View style={styles.micRingActive} /> : null}
          <Pressable
            onPress={() => {
              buzz(listening ? Haptics.ImpactFeedbackStyle.Light : Haptics.ImpactFeedbackStyle.Medium);
              onMicPress();
            }}
            accessibilityRole="button"
            accessibilityState={{ selected: listening }}
            accessibilityLabel={
              listening
                ? 'கேட்பதை நிறுத்து'
                : busy
                  ? 'பேச்சை நிறுத்திவிட்டு மீண்டும் கேள்'
                  : 'பேசத் தொடங்கு'
            }
            accessibilityHint="தட்டினால் உழவு உங்கள் கேள்வியைக் கேட்கும்"
            style={({ pressed }) => [
              styles.micBtn,
              listening && styles.micBtnOn,
              pressed && styles.micBtnPressed,
            ]}
          >
            <MicIcon active={listening || busy} />
          </Pressable>
        </View>

        <Pressable
          onPress={() => {
            buzz(Haptics.ImpactFeedbackStyle.Light);
            onReplay();
          }}
          disabled={!replayEnabled}
          accessibilityRole="button"
          accessibilityLabel="கடைசி பதிலை மீண்டும் கேள்"
          accessibilityState={{ disabled: !replayEnabled }}
          style={({ pressed }) => [
            styles.sideBtn,
            !replayEnabled && styles.sideBtnDisabled,
            pressed && replayEnabled && styles.sideBtnPressed,
          ]}
          hitSlop={6}
        >
          <ReplayIcon />
        </Pressable>
      </View>

      <Text style={styles.hint} accessibilityElementsHidden>
        {listening
          ? 'பேசுங்கள்… முடிந்ததும் மீண்டும் தட்டவும்'
          : busy
            ? 'தட்டினால் பதிலை நிறுத்தலாம்'
            : 'கேட்க மைக்கைத் தட்டவும்'}
      </Text>
    </View>
  );
}

function MicIcon({ active }: { active: boolean }) {
  const tint = active ? colors.white : colors.brown;
  return (
    <Svg width={40} height={44} viewBox="0 0 40 44">
      <Rect x={14} y={2} width={12} height={22} rx={6} fill={tint} />
      <Rect x={16.5} y={5} width={3} height={14} rx={1.5} fill={active ? colors.sunset : colors.turmeric} />
      <Path d="M 8 20 q 0 14 12 14 q 12 0 12 -14" stroke={tint} strokeWidth={3.4} fill="none" strokeLinecap="round" />
      <Path d="M 20 34 L 20 41" stroke={tint} strokeWidth={3.4} strokeLinecap="round" />
      <Path d="M 13 41 L 27 41" stroke={tint} strokeWidth={3.4} strokeLinecap="round" />
    </Svg>
  );
}

function KeyboardIcon() {
  return (
    <Svg width={26} height={20} viewBox="0 0 26 20">
      <Rect x={1} y={1} width={24} height={18} rx={4} fill="none" stroke={colors.brown} strokeWidth={2} />
      {[5, 10, 15, 20].map((x) => (
        <Rect key={x} x={x} y={5.5} width={2.6} height={2.6} rx={0.8} fill={colors.brown} />
      ))}
      {[5, 10, 15, 20].map((x) => (
        <Rect key={`b-${x}`} x={x} y={11} width={2.6} height={2.6} rx={0.8} fill={colors.brown} />
      ))}
    </Svg>
  );
}

function ReplayIcon() {
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24">
      <Path
        d="M 6 9 L 3 12 L 6 15"
        stroke={colors.brown}
        strokeWidth={2}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path
        d="M 3.6 12 L 14 12 a 6 6 0 1 1 -6 6"
        stroke={colors.brown}
        strokeWidth={2}
        fill="none"
        strokeLinecap="round"
      />
    </Svg>
  );
}

const MIC_SIZE = 92;

const styles = StyleSheet.create({
  dock: {
    width: '100%',
    paddingHorizontal: spacing.md,
  },
  dockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  micWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  micRingActive: {
    position: 'absolute',
    width: MIC_SIZE + 16,
    height: MIC_SIZE + 16,
    borderRadius: (MIC_SIZE + 16) / 2,
    borderWidth: border.width,
    borderColor: colors.sunset,
    opacity: 0.45,
  },
  micBtn: {
    width: MIC_SIZE,
    height: MIC_SIZE,
    borderRadius: MIC_SIZE / 2,
    backgroundColor: colors.sunset,
    borderWidth: border.width,
    borderColor: colors.brown,
    alignItems: 'center',
    justifyContent: 'center',
    ...hardShadow(5),
  },
  micBtnOn: {
    backgroundColor: colors.saffron,
  },
  micBtnPressed: {
    transform: [{ translateY: 3 }, { translateX: 3 }],
    shadowOffset: { width: 1, height: 1 },
    elevation: 1,
  },
  sideBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.white,
    borderWidth: border.width,
    borderColor: colors.brown,
    alignItems: 'center',
    justifyContent: 'center',
    ...hardShadow(2),
  },
  sideBtnPressed: {
    backgroundColor: colors.cream,
    transform: [{ translateY: 2 }],
    shadowOffset: { width: 0, height: 0 },
    elevation: 0,
  },
  sideBtnDisabled: {
    opacity: 0.4,
  },
  hint: {
    fontFamily: fonts.headingMedium,
    fontSize: 13,
    color: colors.brown,
    opacity: 0.75,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.xs,
    backgroundColor: colors.white,
    borderWidth: border.width,
    borderColor: colors.brown,
    borderRadius: radius.md,
    padding: spacing.xs,
    ...hardShadow(3),
  },
  input: {
    flex: 1,
    minHeight: 48,
    maxHeight: 108,
    paddingHorizontal: spacing.xs,
    paddingTop: 12,
    paddingBottom: 12,
    fontFamily: fonts.body,
    fontSize: 16,
    lineHeight: 24,
    color: colors.brown,
    textAlignVertical: 'top',
  },
  sendBtn: {
    minHeight: 48,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.sm,
    backgroundColor: colors.sunset,
    borderWidth: border.width,
    borderColor: colors.brown,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnPressed: {
    backgroundColor: colors.saffron,
  },
  sendText: {
    fontFamily: fonts.heading,
    fontSize: 15,
    color: colors.white,
  },
  cancelRow: {
    alignSelf: 'center',
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  cancelText: {
    fontFamily: fonts.headingMedium,
    fontSize: 13,
    color: colors.brown,
    opacity: 0.7,
  },
});

export default MicDock;
