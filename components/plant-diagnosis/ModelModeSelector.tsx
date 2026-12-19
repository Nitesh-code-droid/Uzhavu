import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { PLANT_DIAGNOSIS_STRINGS } from '@/constants/plant-diagnosis-i18n';
import { border, colors, fonts, hardShadow, radius, spacing } from '@/constants/uzhavu-theme';
import { useLanguage } from '@/hooks/use-language';
import type { DiagnosisMode, ModelId } from '@/services/plant-diagnosis';

const MODEL_ORDER: ModelId[] = [
  'efficientnet_b0',
  'mobilenet_v3_large',
  'resnet18',
  'densenet121',
];

interface ModelModeSelectorProps {
  mode: DiagnosisMode;
  selectedModelId: ModelId;
  disabled?: boolean;
  onChangeMode: (mode: DiagnosisMode) => void;
  onSelectModel: (id: ModelId) => void;
}

export function ModelModeSelector({
  mode,
  selectedModelId,
  disabled,
  onChangeMode,
  onSelectModel,
}: ModelModeSelectorProps) {
  const { lang } = useLanguage();
  const s = PLANT_DIAGNOSIS_STRINGS[lang];
  const [showAdvanced, setShowAdvanced] = useState(false);

  const activeMeta = s.models[selectedModelId];

  return (
    <View style={styles.card}>
      <Text style={styles.sectionTitle}>{s.modeTitle}</Text>

      {/* Farmer-friendly 2-button choice */}
      <View style={styles.modeRow}>
        <Pressable
          onPress={() => onChangeMode('single')}
          disabled={disabled}
          accessibilityRole="button"
          accessibilityState={{ selected: mode === 'single' }}
          style={({ pressed }) => [
            styles.modeBox,
            mode === 'single' && styles.modeBoxSingleActive,
            pressed && styles.pressed,
          ]}
        >
          <Text style={[styles.modeTitle, mode === 'single' && styles.modeTitleActive]}>
            {s.singleModeLabel}
          </Text>
          <Text style={[styles.modeSub, mode === 'single' && styles.modeSubActive]}>
            {s.singleModeSub}
          </Text>
        </Pressable>

        <Pressable
          onPress={() => onChangeMode('ensemble')}
          disabled={disabled}
          accessibilityRole="button"
          accessibilityState={{ selected: mode === 'ensemble' }}
          style={({ pressed }) => [
            styles.modeBox,
            mode === 'ensemble' && styles.modeBoxEnsembleActive,
            pressed && styles.pressed,
          ]}
        >
          <Text style={[styles.modeTitle, mode === 'ensemble' && styles.modeTitleActive]}>
            {s.ensembleModeLabel}
          </Text>
          <Text style={[styles.modeSub, mode === 'ensemble' && styles.modeSubActive]}>
            {s.ensembleModeSub}
          </Text>
        </Pressable>
      </View>

      {/* Progressive disclosure: advanced model picker & technical specs */}
      {mode === 'single' ? (
        <View style={styles.advancedWrap}>
          <Pressable
            onPress={() => setShowAdvanced((v) => !v)}
            accessibilityRole="button"
            style={({ pressed }) => [styles.advancedToggle, pressed && styles.pressed]}
          >
            <Text style={styles.advancedToggleText}>
              {showAdvanced ? s.hideAdvancedModelsToggle : s.advancedModelsToggle}
            </Text>
            <Text style={styles.advancedModelChip}>{activeMeta.name}</Text>
          </Pressable>

          {showAdvanced ? (
            <View style={styles.modelPickerWrap}>
              <Text style={styles.subLabel}>{s.selectArchitecture}</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.pillRow}
              >
                {MODEL_ORDER.map((id) => {
                  const meta = s.models[id];
                  const active = id === selectedModelId;
                  return (
                    <Pressable
                      key={id}
                      onPress={() => onSelectModel(id)}
                      disabled={disabled}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      style={({ pressed }) => [
                        styles.modelPill,
                        active && styles.modelPillActive,
                        pressed && styles.pressed,
                      ]}
                    >
                      <Text style={styles.modelPillName}>{meta.name}</Text>
                      <Text style={[styles.modelPillAcc, active && styles.modelPillAccActive]}>
                        {meta.accuracy}%
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              <View style={styles.specBox}>
                <View style={styles.specHeader}>
                  <Text style={styles.specName}>{activeMeta.name}</Text>
                  <View style={styles.specBadge}>
                    <Text style={styles.specBadgeText}>{activeMeta.badge}</Text>
                  </View>
                </View>
                <Text style={styles.specStrength}>{activeMeta.keyStrength}</Text>
                <View style={styles.specMetrics}>
                  <View style={styles.metricChip}>
                    <Text style={styles.metricKey}>{s.accuracyShort}</Text>
                    <Text style={styles.metricVal}>{activeMeta.accuracy}%</Text>
                  </View>
                  <View style={styles.metricChip}>
                    <Text style={styles.metricKey}>{s.macroF1Short}</Text>
                    <Text style={styles.metricVal}>{activeMeta.macroF1.toFixed(3)}</Text>
                  </View>
                  <View style={styles.metricChip}>
                    <Text style={styles.metricKey}>{s.speedShort}</Text>
                    <Text style={styles.metricVal}>{activeMeta.latencyMs.toFixed(2)} ms</Text>
                  </View>
                  <View style={styles.metricChip}>
                    <Text style={styles.metricKey}>{s.paramsShort}</Text>
                    <Text style={styles.metricVal}>{activeMeta.params}</Text>
                  </View>
                </View>
              </View>
            </View>
          ) : null}
        </View>
      ) : null}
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
  sectionTitle: {
    fontFamily: fonts.headingBold,
    fontSize: 16,
    color: colors.brown,
  },
  modeRow: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  modeBox: {
    flex: 1,
    padding: spacing.sm,
    borderRadius: radius.sm,
    borderWidth: border.width,
    borderColor: colors.brown,
    backgroundColor: colors.cream,
    gap: 3,
  },
  modeBoxSingleActive: {
    backgroundColor: colors.sunset,
  },
  modeBoxEnsembleActive: {
    backgroundColor: colors.palm,
  },
  modeTitle: {
    fontFamily: fonts.headingBold,
    fontSize: 14,
    color: colors.brown,
  },
  modeTitleActive: {
    color: colors.white,
  },
  modeSub: {
    fontFamily: fonts.bodyRegular,
    fontSize: 11,
    color: colors.brown,
    opacity: 0.78,
  },
  modeSubActive: {
    color: colors.white,
    opacity: 0.95,
  },
  advancedWrap: {
    gap: spacing.xs,
  },
  advancedToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: radius.sm,
    backgroundColor: colors.cream,
    borderWidth: 1,
    borderColor: colors.clothShade,
  },
  advancedToggleText: {
    fontFamily: fonts.body,
    fontSize: 11,
    color: colors.saffron,
  },
  advancedModelChip: {
    fontFamily: fonts.latinBold,
    fontSize: 11,
    color: colors.brown,
  },
  modelPickerWrap: {
    gap: spacing.xs,
    paddingTop: 2,
  },
  subLabel: {
    fontFamily: fonts.headingMedium,
    fontSize: 12,
    color: colors.brown,
  },
  pillRow: {
    gap: spacing.xs,
    paddingVertical: 2,
  },
  modelPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.sm,
    paddingVertical: 7,
    borderRadius: radius.pill,
    borderWidth: border.width,
    borderColor: colors.brown,
    backgroundColor: colors.cream,
  },
  modelPillActive: {
    backgroundColor: colors.turmeric,
  },
  modelPillName: {
    fontFamily: fonts.headingBold,
    fontSize: 12,
    color: colors.brown,
  },
  modelPillAcc: {
    fontFamily: fonts.latinBold,
    fontSize: 11,
    color: colors.saffron,
  },
  modelPillAccActive: {
    color: colors.brown,
  },
  specBox: {
    backgroundColor: colors.cream,
    borderWidth: 1.5,
    borderColor: colors.brown,
    borderRadius: radius.sm,
    padding: spacing.sm,
    gap: 6,
  },
  specHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  specName: {
    fontFamily: fonts.headingBold,
    fontSize: 14,
    color: colors.brown,
  },
  specBadge: {
    backgroundColor: colors.waterLight,
    borderWidth: 1,
    borderColor: colors.brown,
    borderRadius: radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  specBadgeText: {
    fontFamily: fonts.headingMedium,
    fontSize: 10,
    color: colors.brown,
  },
  specStrength: {
    fontFamily: fonts.bodyRegular,
    fontSize: 12,
    color: colors.brown,
    lineHeight: 17,
  },
  specMetrics: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 2,
  },
  metricChip: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.clothShade,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    minWidth: 70,
  },
  metricKey: {
    fontFamily: fonts.bodyRegular,
    fontSize: 10,
    color: colors.brown,
    opacity: 0.7,
  },
  metricVal: {
    fontFamily: fonts.latinBold,
    fontSize: 12,
    color: colors.brown,
  },
  pressed: {
    opacity: 0.85,
  },
});
