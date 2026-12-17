import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, { FadeIn, FadeOut, SlideInDown, SlideOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { border, colors, fonts, lineHeights, radius, spacing } from '@/constants/uzhavu-theme';
import { useLanguage } from '@/hooks/use-language';
import type { Message } from '@/hooks/use-voice-agent';

interface Props {
  visible: boolean;
  messages: Message[];
  onClose: () => void;
}

/** Scrollable plain-bubble transcript pulled up from the caption handle. */
export function ConversationHistory({ visible, messages, onClose }: Props) {
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose} statusBarTranslucent>
      <Animated.View entering={FadeIn.duration(180)} exiting={FadeOut.duration(160)} style={styles.backdrop}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel={t.closeHistory}
        />
        <Animated.View
          entering={SlideInDown.duration(260)}
          exiting={SlideOutDown.duration(200)}
          style={[
            styles.sheet,
            { maxHeight: height * 0.72, paddingBottom: Math.max(insets.bottom, spacing.md) },
          ]}
          accessibilityViewIsModal
        >
          <View style={styles.grabber} />
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>{t.history}</Text>
              <Text style={styles.subtitle}>{t.historySubtitle(messages.length)}</Text>
            </View>
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel={t.close}
              style={styles.close}
              hitSlop={8}
            >
              <Text style={styles.closeText}>{t.close}</Text>
            </Pressable>
          </View>

          <ScrollView
            contentContainerStyle={styles.list}
            showsVerticalScrollIndicator={false}
          >
            {messages.map((m) => {
              const assistant = m.role === 'assistant';
              return (
                <View key={m.id} style={[styles.row, assistant ? styles.rowLeft : styles.rowRight]}>
                  <View style={[styles.bubble, assistant ? styles.bubbleAssistant : styles.bubbleUser]}>
                    <Text style={[styles.role, assistant ? styles.roleAssistant : styles.roleUser]}>
                      {assistant ? 'Assistant' : 'You'}
                    </Text>
                    <Text style={[styles.text, assistant ? styles.textOnOrange : styles.textOnCream]}>
                      {m.text}
                    </Text>
                  </View>
                </View>
              );
            })}
          </ScrollView>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(58,26,12,0.42)',
  },
  sheet: {
    backgroundColor: colors.cream,
    borderTopLeftRadius: radius.md + 4,
    borderTopRightRadius: radius.md + 4,
    borderWidth: border.width,
    borderColor: colors.brown,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
  },
  grabber: {
    alignSelf: 'center',
    width: 44,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.brown,
    opacity: 0.3,
    marginBottom: spacing.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: spacing.sm,
    borderBottomWidth: border.width,
    borderBottomColor: colors.brown,
  },
  title: {
    fontFamily: fonts.heading,
    fontSize: 22,
    lineHeight: 30,
    color: colors.brown,
  },
  subtitle: {
    fontFamily: fonts.latinBold,
    fontSize: 9,
    letterSpacing: 1.2,
    color: colors.saffron,
  },
  close: {
    minHeight: 48,
    minWidth: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: border.width,
    borderColor: colors.brown,
    borderRadius: radius.sm,
    backgroundColor: colors.white,
    paddingHorizontal: spacing.sm,
  },
  closeText: {
    fontFamily: fonts.headingMedium,
    fontSize: 14,
    color: colors.brown,
  },
  list: {
    paddingVertical: spacing.md,
    gap: spacing.sm,
  },
  row: {
    flexDirection: 'row',
  },
  rowLeft: {
    justifyContent: 'flex-start',
  },
  rowRight: {
    justifyContent: 'flex-end',
  },
  bubble: {
    maxWidth: '86%',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderWidth: border.width,
    borderColor: colors.brown,
    borderRadius: radius.sm,
  },
  bubbleAssistant: {
    backgroundColor: colors.sunset,
    borderBottomLeftRadius: 2,
  },
  bubbleUser: {
    backgroundColor: colors.white,
    borderBottomRightRadius: 2,
  },
  role: {
    fontFamily: fonts.latinBold,
    fontSize: 9,
    letterSpacing: 1,
    marginBottom: 2,
  },
  roleAssistant: {
    color: '#FFE8D2',
  },
  roleUser: {
    color: colors.saffron,
  },
  text: {
    fontFamily: fonts.body,
    fontSize: 15,
    lineHeight: lineHeights.body,
  },
  textOnOrange: {
    color: colors.white,
  },
  textOnCream: {
    color: colors.brown,
  },
});

export default ConversationHistory;
