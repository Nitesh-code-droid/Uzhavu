import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';

import { FarmerCharacter } from '@/components/uzhavu/FarmerCharacter';
import { STRINGS } from '@/constants/uzhavu-i18n';
import { border, colors, fonts, hardShadow, radius, spacing } from '@/constants/uzhavu-theme';
import { useLanguage } from '@/hooks/use-language';

/** FarmerCharacter's design canvas (300 x 470) and the head-and-shoulders crop within it. */
const DESIGN_W = 300;
const DESIGN_H = 470;
const CROP = { x: 50, y: 12, size: 200 };

const AVATAR = 64;

interface Props {
  amplitude: SharedValue<number>;
}

/**
 * Compact stand-in for the full-body farmer while the keyboard is open: there
 * is not enough height for him, so he moves into a round portrait beside a
 * short prompt instead of being cut off.
 */
export function TypingCard({ amplitude }: Props) {
  const { lang, t } = useLanguage();
  const secondary = STRINGS[lang === 'ta' ? 'en' : 'ta'].typingState;

  const s = AVATAR / CROP.size;

  return (
    <View
      style={styles.card}
      accessible
      accessibilityRole="header"
      accessibilityLabel={t.typingState}
    >
      <View style={styles.avatar}>
        <View
          style={{
            position: 'absolute',
            left: -CROP.x * s,
            top: -CROP.y * s,
          }}
        >
          <FarmerCharacter
            state="idle"
            amplitude={amplitude}
            width={DESIGN_W * s}
            height={DESIGN_H * s}
          />
        </View>
      </View>

      <View style={styles.texts}>
        <Text style={styles.title} numberOfLines={1} adjustsFontSizeToFit>
          {t.typingState}
        </Text>
        <Text style={lang === 'ta' ? styles.subLatin : styles.subTamil} numberOfLines={1}>
          {lang === 'ta' ? secondary.toUpperCase() : secondary}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.xs,
    paddingLeft: spacing.xs,
    paddingRight: spacing.md,
    backgroundColor: colors.cream,
    borderWidth: border.width,
    borderColor: colors.brown,
    borderRadius: radius.pill,
    maxWidth: '90%',
    ...hardShadow(3),
  },
  avatar: {
    width: AVATAR,
    height: AVATAR,
    borderRadius: AVATAR / 2,
    borderWidth: 2,
    borderColor: colors.brown,
    backgroundColor: colors.skyPeach,
    overflow: 'hidden',
  },
  texts: {
    flexShrink: 1,
  },
  title: {
    fontFamily: fonts.heading,
    fontSize: 20,
    color: colors.brown,
  },
  subLatin: {
    fontFamily: fonts.latinBold,
    fontSize: 10,
    letterSpacing: 2,
    color: colors.saffron,
  },
  subTamil: {
    fontFamily: fonts.headingBold,
    fontSize: 11,
    color: colors.saffron,
  },
});

export default TypingCard;
