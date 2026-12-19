import React, { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { PLANT_DIAGNOSIS_STRINGS } from '@/constants/plant-diagnosis-i18n';
import { border, colors, fonts, hardShadow, radius, spacing } from '@/constants/uzhavu-theme';
import { useLanguage } from '@/hooks/use-language';

interface GradCamCardProps {
  modelName: string;
  originalInputBase64?: string;
  fallbackOriginalUri?: string;
  gradcamHeatmapBase64?: string;
  gradcamOverlayBase64?: string;
}

type ViewTab = 'overlay' | 'heatmap' | 'original' | 'split';

export function GradCamCard({
  modelName,
  originalInputBase64,
  fallbackOriginalUri,
  gradcamHeatmapBase64,
  gradcamOverlayBase64,
}: GradCamCardProps) {
  const { lang } = useLanguage();
  const s = PLANT_DIAGNOSIS_STRINGS[lang];

  const [tab, setTab] = useState<ViewTab>('overlay');
  const [opacityPct, setOpacityPct] = useState<number>(55);
  const [trackWidth, setTrackWidth] = useState<number>(240);

  const originalSrc = originalInputBase64 || fallbackOriginalUri || '';
  const hasPureHeatmap = Boolean(gradcamHeatmapBase64 && originalSrc);
  const hasAnyGradcam = Boolean(gradcamOverlayBase64 || gradcamHeatmapBase64);

  const updateOpacityFromTouch = (locationX: number) => {
    if (trackWidth <= 0) return;
    const clamped = Math.max(0, Math.min(1, locationX / trackWidth));
    setOpacityPct(Math.round(clamped * 100));
  };

  if (!hasAnyGradcam) {
    return (
      <View style={styles.card}>
        <Text style={styles.title}>{s.gradcamTitle}</Text>
        <Text style={styles.unavailable}>{s.gradcamUnavailable}</Text>
      </View>
    );
  }

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.headerText}>
          <Text style={styles.title}>{s.gradcamTitle}</Text>
          <Text style={styles.subtitle}>{s.gradcamSubtitle}</Text>
        </View>
        <View style={styles.tag}>
          <Text style={styles.tagText}>{s.gradcamModelTag(modelName)}</Text>
        </View>
      </View>

      {/* View Mode Tabs */}
      <View style={styles.tabsRow}>
        {(['overlay', 'heatmap', 'original', 'split'] as ViewTab[]).map((key) => {
          const active = tab === key;
          return (
            <Pressable
              key={key}
              onPress={() => setTab(key)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              style={[styles.tabBtn, active && styles.tabBtnActive]}
            >
              <Text style={[styles.tabText, active && styles.tabTextActive]}>
                {s.gradcamTabs[key]}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Visualization Canvas */}
      {tab === 'split' ? (
        <View style={styles.splitRow}>
          <View style={styles.splitCol}>
            <View style={styles.imageFrame}>
              <Image
                source={{ uri: originalSrc }}
                style={styles.splitImg}
                resizeMode="cover"
              />
            </View>
            <Text style={styles.splitCaption}>{s.splitOriginalLabel}</Text>
          </View>
          <View style={styles.splitCol}>
            <View style={styles.imageFrame}>
              {hasPureHeatmap ? (
                <>
                  <Image
                    source={{ uri: originalSrc }}
                    style={styles.splitImg}
                    resizeMode="cover"
                  />
                  <Image
                    source={{ uri: gradcamHeatmapBase64 }}
                    style={[
                      styles.splitImg,
                      StyleSheet.absoluteFillObject,
                      { opacity: opacityPct / 100 },
                    ]}
                    resizeMode="cover"
                  />
                </>
              ) : (
                <Image
                  source={{ uri: gradcamOverlayBase64 }}
                  style={styles.splitImg}
                  resizeMode="cover"
                />
              )}
            </View>
            <Text style={styles.splitCaption}>{s.splitOverlayLabel}</Text>
          </View>
        </View>
      ) : (
        <View style={styles.singleFrame}>
          {tab === 'original' ? (
            <Image
              source={{ uri: originalSrc }}
              style={styles.mainImg}
              resizeMode="contain"
            />
          ) : tab === 'heatmap' ? (
            <Image
              source={{ uri: gradcamHeatmapBase64 || gradcamOverlayBase64 }}
              style={styles.mainImg}
              resizeMode="contain"
            />
          ) : hasPureHeatmap ? (
            <View style={styles.overlaySquare}>
              <Image
                source={{ uri: originalSrc }}
                style={styles.mainImg}
                resizeMode="contain"
              />
              <Image
                source={{ uri: gradcamHeatmapBase64 }}
                style={[
                  styles.mainImg,
                  StyleSheet.absoluteFillObject,
                  { opacity: opacityPct / 100 },
                ]}
                resizeMode="contain"
              />
            </View>
          ) : (
            <Image
              source={{ uri: gradcamOverlayBase64 }}
              style={styles.mainImg}
              resizeMode="contain"
            />
          )}
        </View>
      )}

      {/* Adjustable Overlay Opacity Slider (when in Overlay or Split mode) */}
      {(tab === 'overlay' || tab === 'split') && hasPureHeatmap ? (
        <View style={styles.sliderBox}>
          <View style={styles.sliderHeader}>
            <Text style={styles.sliderLabel}>{s.opacityLabel(opacityPct)}</Text>
            <View style={styles.presetRow}>
              {[25, 50, 75, 100].map((val) => (
                <Pressable
                  key={val}
                  onPress={() => setOpacityPct(val)}
                  style={[
                    styles.presetBtn,
                    opacityPct === val && styles.presetBtnActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.presetText,
                      opacityPct === val && styles.presetTextActive,
                    ]}
                  >
                    {val}%
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          <View
            style={styles.sliderTrackWrap}
            onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}
            onStartShouldSetResponder={() => true}
            onMoveShouldSetResponder={() => true}
            onResponderGrant={(e) => updateOpacityFromTouch(e.nativeEvent.locationX)}
            onResponderMove={(e) => updateOpacityFromTouch(e.nativeEvent.locationX)}
          >
            <View style={styles.sliderTrack}>
              <View style={[styles.sliderFill, { width: `${opacityPct}%` }]} />
            </View>
            <View
              style={[
                styles.sliderThumb,
                { left: `${Math.max(0, Math.min(96, opacityPct - 2))}%` },
              ]}
            />
          </View>
        </View>
      ) : null}

      {/* Jet Heatmap Legend & Explanation */}
      <View style={styles.legendBox}>
        <View style={styles.legendBarRow}>
          <Text style={styles.legendText}>{s.gradcamLegendLow}</Text>
          <View style={styles.jetStrip}>
            <View style={[styles.jetStop, { backgroundColor: '#1D4ED8' }]} />
            <View style={[styles.jetStop, { backgroundColor: '#06B6D4' }]} />
            <View style={[styles.jetStop, { backgroundColor: '#22C55E' }]} />
            <View style={[styles.jetStop, { backgroundColor: '#EAB308' }]} />
            <View style={[styles.jetStop, { backgroundColor: '#DC2626' }]} />
          </View>
          <Text style={styles.legendText}>{s.gradcamLegendHigh}</Text>
        </View>
        <Text style={styles.explanation}>{s.gradcamExplanation}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    backgroundColor: colors.white,
    borderWidth: border.width,
    borderColor: colors.brown,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.sm,
    ...hardShadow(3),
  },
  headerRow: {
    gap: 6,
  },
  headerText: {
    gap: 2,
  },
  title: {
    fontFamily: fonts.headingBold,
    fontSize: 16,
    color: colors.brown,
  },
  subtitle: {
    fontFamily: fonts.bodyRegular,
    fontSize: 12,
    color: colors.brown,
    opacity: 0.78,
  },
  tag: {
    alignSelf: 'flex-start',
    backgroundColor: colors.waterLight,
    borderWidth: 1.5,
    borderColor: colors.brown,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  tagText: {
    fontFamily: fonts.latinBold,
    fontSize: 10,
    color: colors.brown,
  },
  unavailable: {
    fontFamily: fonts.bodyRegular,
    fontSize: 12,
    color: colors.brown,
    opacity: 0.75,
  },
  tabsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  tabBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.brown,
    backgroundColor: colors.cream,
  },
  tabBtnActive: {
    backgroundColor: colors.sunset,
  },
  tabText: {
    fontFamily: fonts.headingMedium,
    fontSize: 11,
    color: colors.brown,
  },
  tabTextActive: {
    color: colors.white,
    fontFamily: fonts.headingBold,
  },
  singleFrame: {
    width: '100%',
    aspectRatio: 1,
    maxHeight: 300,
    alignSelf: 'center',
    borderRadius: radius.sm,
    borderWidth: border.width,
    borderColor: colors.brown,
    backgroundColor: '#1F1B1A',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  overlaySquare: {
    width: '100%',
    height: '100%',
  },
  mainImg: {
    width: '100%',
    height: '100%',
  },
  splitRow: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  splitCol: {
    flex: 1,
    gap: 4,
    alignItems: 'center',
  },
  imageFrame: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: radius.sm,
    borderWidth: border.width,
    borderColor: colors.brown,
    backgroundColor: '#1F1B1A',
    overflow: 'hidden',
  },
  splitImg: {
    width: '100%',
    height: '100%',
  },
  splitCaption: {
    fontFamily: fonts.headingMedium,
    fontSize: 11,
    color: colors.brown,
  },
  sliderBox: {
    backgroundColor: colors.cream,
    borderWidth: 1.5,
    borderColor: colors.brown,
    borderRadius: radius.sm,
    padding: spacing.xs,
    gap: 8,
  },
  sliderHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 6,
  },
  sliderLabel: {
    fontFamily: fonts.headingMedium,
    fontSize: 12,
    color: colors.brown,
  },
  presetRow: {
    flexDirection: 'row',
    gap: 4,
  },
  presetBtn: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.brown,
    backgroundColor: colors.white,
  },
  presetBtnActive: {
    backgroundColor: colors.turmeric,
  },
  presetText: {
    fontFamily: fonts.latinBold,
    fontSize: 10,
    color: colors.brown,
  },
  presetTextActive: {
    color: colors.brown,
  },
  sliderTrackWrap: {
    height: 26,
    justifyContent: 'center',
    position: 'relative',
  },
  sliderTrack: {
    height: 10,
    borderRadius: radius.pill,
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.brown,
    overflow: 'hidden',
  },
  sliderFill: {
    height: '100%',
    backgroundColor: colors.sunset,
  },
  sliderThumb: {
    position: 'absolute',
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.turmeric,
    borderWidth: 2,
    borderColor: colors.brown,
    top: 4,
  },
  legendBox: {
    backgroundColor: colors.cream,
    borderRadius: radius.sm,
    borderWidth: 1.5,
    borderColor: colors.clothShade,
    padding: spacing.xs,
    gap: 6,
  },
  legendBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendText: {
    fontFamily: fonts.bodyRegular,
    fontSize: 10,
    color: colors.brown,
  },
  jetStrip: {
    flex: 1,
    height: 8,
    borderRadius: radius.pill,
    overflow: 'hidden',
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: colors.brown,
  },
  jetStop: {
    flex: 1,
    height: '100%',
  },
  explanation: {
    fontFamily: fonts.bodyRegular,
    fontSize: 11,
    color: colors.brown,
    opacity: 0.85,
    lineHeight: 16,
  },
});
