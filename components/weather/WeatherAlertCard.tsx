import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, useReducedMotion } from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';

import { WEATHER_STRINGS } from '@/constants/weather-i18n';
import { border, colors, fonts, hardShadow, lineHeights, radius, spacing } from '@/constants/uzhavu-theme';
import { useLanguage } from '@/hooks/use-language';
import type {
  AgriculturalRecommendation,
  RecommendationCategory,
  RecommendationSeverity,
} from '@/services/weather/weather-types';

export interface WeatherAlertCardProps {
  recommendations: AgriculturalRecommendation[];
  /** Optional limit on rendered cards. */
  maxItems?: number;
  /** Optional custom section heading (e.g. "Today's Farm Advisory"). */
  title?: string;
  /** Optional subtitle displayed under the heading. */
  subtitle?: string;
}

const SEVERITY_STYLE: Record<
  RecommendationSeverity,
  { badgeBg: string; badgeText: string; accentBorder: string; cardBg: string }
> = {
  critical: {
    badgeBg: colors.maroon,
    badgeText: colors.white,
    accentBorder: colors.maroon,
    cardBg: '#FFF4F1',
  },
  warning: {
    badgeBg: colors.sunset,
    badgeText: colors.white,
    accentBorder: colors.sunset,
    cardBg: colors.white,
  },
  info: {
    badgeBg: colors.turmeric,
    badgeText: colors.brown,
    accentBorder: colors.treeNear,
    cardBg: colors.white,
  },
};

function CategoryMark({ category, accent }: { category: RecommendationCategory; accent: string }) {
  return (
    <View style={styles.catMark}>
      <Svg width={16} height={16} viewBox="0 0 18 18">
        {category === 'spraying' || category === 'drainage' ? (
          <Path
            d="M 9 2.5 C 9 2.5 4.5 7.6 4.5 10.6 A 4.5 4.5 0 0 0 13.5 10.6 C 13.5 7.6 9 2.5 9 2.5 Z"
            fill={colors.water}
            stroke={colors.brown}
            strokeWidth={1.4}
          />
        ) : category === 'heat' ? (
          <>
            <Circle cx={9} cy={9} r={4} fill={colors.turmeric} stroke={colors.brown} strokeWidth={1.4} />
            <Path d="M 9 1.5 V 3.5 M 9 14.5 V 16.5 M 1.5 9 H 3.5 M 14.5 9 H 16.5" stroke={accent} strokeWidth={1.6} strokeLinecap="round" />
          </>
        ) : category === 'irrigation' || category === 'harvest' ? (
          <Path
            d="M 9 15 V 6 M 9 9 C 6 9 4.5 6.8 4.5 4.5 C 7 4.5 9 6 9 9 Z M 9 11 C 12 11 13.5 8.8 13.5 6.5 C 11 6.5 9 8 9 11 Z"
            fill={colors.fieldGreen}
            stroke={colors.brown}
            strokeWidth={1.3}
            strokeLinejoin="round"
          />
        ) : (
          <>
            <Path d="M 9 2.5 L 15.5 14.5 H 2.5 Z" fill={accent} stroke={colors.brown} strokeWidth={1.4} strokeLinejoin="round" />
            <Path d="M 9 7 V 10.5 M 9 12.6 V 13" stroke={colors.white} strokeWidth={1.6} strokeLinecap="round" />
          </>
        )}
      </Svg>
    </View>
  );
}

function formatForecastTimestamp(iso: string, lang: 'ta' | 'en'): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  try {
    return date.toLocaleString(lang === 'ta' ? 'ta-IN' : 'en-IN', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso.slice(0, 16).replace('T', ' ');
  }
}

/**
 * Interactive Farm Advisory Bento: displays a compact scannable tile grid of advisories
 * paired with a live focused inspector card so all recommendations fit cleanly without scrolling.
 */
export function WeatherAlertCard({
  recommendations,
  maxItems,
  title,
  subtitle,
}: WeatherAlertCardProps) {
  const { lang } = useLanguage();
  const wt = WEATHER_STRINGS[lang];
  const reducedMotion = useReducedMotion();
  const items = typeof maxItems === 'number' ? recommendations.slice(0, maxItems) : recommendations;

  const [selectedId, setSelectedId] = useState<string | null>(items[0]?.id ?? null);

  useEffect(() => {
    if (items.length === 0) {
      setSelectedId(null);
      return;
    }
    if (!selectedId || !items.some((it) => it.id === selectedId)) {
      setSelectedId(items[0].id);
    }
  }, [items, selectedId]);

  const heading = title ?? wt.advisoriesTitle;

  if (items.length === 0) {
    return (
      <View style={styles.containerCard}>
        <Text style={styles.sectionTitle}>{heading}</Text>
        {subtitle ? <Text style={styles.sectionSubtitle}>{subtitle}</Text> : null}
        <View style={styles.emptyBox}>
          <Text style={styles.emptyText}>{wt.noAlertsGood}</Text>
        </View>
      </View>
    );
  }

  const activeItem = items.find((it) => it.id === selectedId) ?? items[0];
  const activeSev = SEVERITY_STYLE[activeItem.severity];

  return (
    <View style={styles.containerCard}>
      <View style={styles.headerRow}>
        <View style={styles.headingWrap}>
          <Text style={styles.sectionTitle}>{heading}</Text>
          {subtitle ? <Text style={styles.sectionSubtitle}>{subtitle}</Text> : null}
        </View>
        <View style={styles.countPill}>
          <Text style={styles.countPillText}>{items.length}</Text>
        </View>
      </View>

      {/* Compact 2-column advisory tiles when multiple recommendations exist */}
      {items.length > 1 ? (
        <View style={styles.tileGrid}>
          {items.map((item) => {
            const sev = SEVERITY_STYLE[item.severity];
            const isSelected = item.id === activeItem.id;
            return (
              <Pressable
                key={item.id}
                onPress={() => setSelectedId(item.id)}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                style={({ pressed }) => [
                  styles.tile,
                  {
                    backgroundColor: isSelected ? colors.skyCream : sev.cardBg,
                    borderColor: isSelected ? colors.sunset : colors.brown,
                  },
                  isSelected && styles.tileSelected,
                  pressed && styles.pressed,
                ]}
              >
                <View style={styles.tileTop}>
                  <CategoryMark category={item.category} accent={sev.accentBorder} />
                  <View style={[styles.badge, { backgroundColor: sev.badgeBg }]}>
                    <Text style={[styles.badgeText, { color: sev.badgeText }]}>
                      {wt.severity[item.severity]}
                    </Text>
                  </View>
                  <Text style={styles.tileTrigger} numberOfLines={1}>
                    {item.triggerData.value} {item.triggerData.unit}
                  </Text>
                </View>
                <Text style={styles.tileTitle} numberOfLines={2}>
                  {item.title[lang]}
                </Text>
                <Text style={styles.tileActionPreview} numberOfLines={2}>
                  {item.action[lang]}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      {/* Focused Detail Card for the active advisory */}
      <Animated.View
        key={activeItem.id}
        entering={reducedMotion ? undefined : FadeIn.duration(180)}
        style={[
          styles.detailCard,
          {
            backgroundColor: activeSev.cardBg,
            borderLeftWidth: 6,
            borderLeftColor: activeSev.accentBorder,
          },
        ]}
        accessible
      >
        <View style={styles.topRow}>
          <View style={styles.badgeGroup}>
            <CategoryMark category={activeItem.category} accent={activeSev.accentBorder} />
            <View style={[styles.badge, { backgroundColor: activeSev.badgeBg }]}>
              <Text style={[styles.badgeText, { color: activeSev.badgeText }]}>
                {wt.severity[activeItem.severity]}
              </Text>
            </View>
          </View>
          <Text style={styles.timestamp}>
            {wt.forecastTimeLabel}: {formatForecastTimestamp(activeItem.forecastTimestamp, lang)}
          </Text>
        </View>

        <Text style={styles.title}>{activeItem.title[lang]}</Text>

        <View style={styles.detailGrid}>
          <View style={styles.whyBox}>
            <Text style={styles.whyLabel}>{wt.reasonLabel}</Text>
            <Text style={styles.detailLine}>{activeItem.reason[lang]}</Text>
          </View>

          <View style={styles.actionBox}>
            <Text style={styles.actionBoxLabel}>{wt.actionLabel}</Text>
            <Text style={styles.actionBoxText}>{activeItem.action[lang]}</Text>
          </View>
        </View>

        <View style={styles.metaFooter}>
          <Text style={styles.triggerText}>
            {wt.triggerLabel}: {activeItem.triggerData.value} {activeItem.triggerData.unit} ({activeItem.triggerData.window})
          </Text>
          <Text style={styles.disclaimer}>{activeItem.disclaimer[lang]}</Text>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  containerCard: {
    width: '100%',
    backgroundColor: colors.white,
    borderWidth: border.width,
    borderColor: colors.brown,
    borderRadius: radius.md,
    padding: spacing.sm + 4,
    gap: spacing.sm,
    ...hardShadow(3),
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  headingWrap: {
    flex: 1,
    gap: 1,
  },
  sectionTitle: {
    fontFamily: fonts.headingBold,
    fontSize: 16,
    color: colors.brown,
  },
  sectionSubtitle: {
    fontFamily: fonts.bodyRegular,
    fontSize: 11.5,
    color: colors.brown,
    opacity: 0.72,
  },
  countPill: {
    minWidth: 28,
    height: 28,
    borderRadius: radius.pill,
    borderWidth: border.width,
    borderColor: colors.brown,
    backgroundColor: colors.turmeric,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  countPillText: {
    fontFamily: fonts.latinBold,
    fontSize: 12,
    color: colors.brown,
  },
  emptyBox: {
    backgroundColor: colors.waterLight,
    borderRadius: radius.sm,
    borderWidth: 1.5,
    borderColor: colors.brown,
    padding: spacing.sm,
  },
  emptyText: {
    fontFamily: fonts.body,
    fontSize: 13.5,
    color: colors.brown,
  },
  tileGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  tile: {
    flexGrow: 1,
    flexBasis: '47%',
    minWidth: 148,
    borderWidth: 1.5,
    borderRadius: radius.sm,
    padding: spacing.xs + 2,
    gap: 4,
  },
  tileSelected: {
    borderWidth: 2,
    ...hardShadow(2),
  },
  pressed: {
    opacity: 0.85,
  },
  tileTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  tileTrigger: {
    flex: 1,
    textAlign: 'right',
    fontFamily: fonts.latinBold,
    fontSize: 10.5,
    color: colors.saffron,
  },
  tileTitle: {
    fontFamily: fonts.headingBold,
    fontSize: 13,
    lineHeight: 18,
    color: colors.brown,
  },
  tileActionPreview: {
    fontFamily: fonts.bodyRegular,
    fontSize: 11,
    lineHeight: 15,
    color: colors.brown,
    opacity: 0.78,
  },
  detailCard: {
    width: '100%',
    borderWidth: border.width,
    borderColor: colors.brown,
    borderRadius: radius.sm,
    padding: spacing.sm + 2,
    gap: spacing.xs,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  badgeGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  catMark: {
    width: 24,
    height: 24,
    borderRadius: 7,
    backgroundColor: colors.cream,
    borderWidth: 1.5,
    borderColor: colors.brown,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: colors.brown,
  },
  badgeText: {
    fontFamily: fonts.headingBold,
    fontSize: 10.5,
  },
  timestamp: {
    fontFamily: fonts.bodyRegular,
    fontSize: 10.5,
    color: colors.brown,
    opacity: 0.72,
    flexShrink: 1,
    textAlign: 'right',
  },
  title: {
    fontFamily: fonts.headingBold,
    fontSize: 16,
    lineHeight: 22,
    color: colors.brown,
  },
  detailGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  whyBox: {
    flexGrow: 1,
    flexBasis: '46%',
    minWidth: 180,
    backgroundColor: colors.cream,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: colors.clothShade,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    gap: 2,
  },
  whyLabel: {
    fontFamily: fonts.headingBold,
    fontSize: 11,
    color: colors.saffron,
  },
  detailLine: {
    fontFamily: fonts.bodyRegular,
    fontSize: 13,
    lineHeight: lineHeights.body - 6,
    color: colors.brown,
  },
  actionBox: {
    flexGrow: 1,
    flexBasis: '48%',
    minWidth: 180,
    backgroundColor: colors.waterLight,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: colors.brown,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    gap: 2,
  },
  actionBoxLabel: {
    fontFamily: fonts.headingBold,
    fontSize: 11,
    color: colors.palmDark,
  },
  actionBoxText: {
    fontFamily: fonts.body,
    fontSize: 13,
    lineHeight: lineHeights.body - 6,
    color: colors.brown,
  },
  metaFooter: {
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: colors.clothShade,
    gap: 2,
  },
  triggerText: {
    fontFamily: fonts.latinBold,
    fontSize: 10.5,
    color: colors.brown,
    opacity: 0.78,
  },
  disclaimer: {
    fontFamily: fonts.bodyRegular,
    fontSize: 10.5,
    lineHeight: 15,
    color: colors.brown,
    opacity: 0.7,
  },
});

export default WeatherAlertCard;
