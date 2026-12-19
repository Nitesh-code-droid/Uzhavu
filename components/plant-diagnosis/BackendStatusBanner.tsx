import React, { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { PLANT_DIAGNOSIS_STRINGS } from '@/constants/plant-diagnosis-i18n';
import { border, colors, fonts, hardShadow, radius, spacing } from '@/constants/uzhavu-theme';
import { useLanguage } from '@/hooks/use-language';
import type { BackendHealthStatus } from '@/services/plant-diagnosis';

interface BackendStatusBannerProps {
  serverUrl: string;
  health: BackendHealthStatus | null;
  checking: boolean;
  onRefresh: () => void;
  onSaveUrl: (url: string) => Promise<void>;
  onResetUrl: () => Promise<void>;
}

export function BackendStatusBanner({
  serverUrl,
  health,
  checking,
  onRefresh,
  onSaveUrl,
  onResetUrl,
}: BackendStatusBannerProps) {
  const { lang } = useLanguage();
  const s = PLANT_DIAGNOSIS_STRINGS[lang];

  const [expanded, setExpanded] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [draftUrl, setDraftUrl] = useState(serverUrl);
  const [urlError, setUrlError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const status = health?.status ?? 'offline';
  const isOffline = status === 'offline';

  const badgeStyle =
    status === 'ok'
      ? { bg: colors.palm, text: colors.white, dot: colors.waterLight, label: s.connectionPillReady }
      : status === 'degraded'
        ? { bg: colors.turmeric, text: colors.brown, dot: colors.brown, label: s.backendDegraded }
        : { bg: colors.maroon, text: colors.white, dot: colors.turmeric, label: s.connectionPillOffline };

  const openEditor = () => {
    setDraftUrl(serverUrl);
    setUrlError(null);
    setModalOpen(true);
  };

  const handleSave = async () => {
    setSaving(true);
    setUrlError(null);
    try {
      await onSaveUrl(draftUrl);
      setModalOpen(false);
    } catch (err: unknown) {
      setUrlError(err instanceof Error ? err.message : 'Invalid URL');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    setSaving(true);
    setUrlError(null);
    try {
      await onResetUrl();
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const showDetails = expanded || isOffline;

  return (
    <>
      <View style={styles.stripCard}>
        <View style={styles.compactRow}>
          <View style={styles.statusLeft}>
            <View style={[styles.statusBadge, { backgroundColor: badgeStyle.bg }]}>
              <View style={[styles.dot, { backgroundColor: badgeStyle.dot }]} />
              <Text style={[styles.statusText, { color: badgeStyle.text }]} numberOfLines={1}>
                {badgeStyle.label}
              </Text>
            </View>
          </View>

          <Pressable
            onPress={() => setExpanded((v) => !v)}
            accessibilityRole="button"
            style={({ pressed }) => [styles.detailsBtn, pressed && styles.pressed]}
          >
            <Text style={styles.detailsBtnText}>{s.connectionDetailsBtn}</Text>
          </Pressable>
        </View>

        {showDetails ? (
          <View style={styles.expandedBox}>
            <View style={styles.metaCol}>
              <Text style={styles.metaText} numberOfLines={1}>
                {s.modelsReadyCount(health?.modelsLoadedCount ?? 0, health?.expectedModelsCount ?? 4)}
                {health?.device ? ` · ${s.hardwareLabel}: ${health.device.toUpperCase()}` : ''}
              </Text>
              <Text style={styles.urlText} numberOfLines={1}>
                {serverUrl}
              </Text>
            </View>

            <View style={styles.btnGroup}>
              <Pressable
                onPress={openEditor}
                accessibilityRole="button"
                accessibilityLabel={s.configureServer}
                style={({ pressed }) => [styles.smallBtn, pressed && styles.pressed]}
              >
                <Text style={styles.smallBtnText}>{s.configureServer}</Text>
              </Pressable>

              <Pressable
                onPress={onRefresh}
                disabled={checking}
                accessibilityRole="button"
                accessibilityLabel={s.retryHealth}
                style={({ pressed }) => [styles.smallBtn, styles.primarySmallBtn, pressed && styles.pressed]}
              >
                {checking ? (
                  <ActivityIndicator size="small" color={colors.white} />
                ) : (
                  <Text style={styles.primarySmallBtnText}>{s.retryHealth}</Text>
                )}
              </Pressable>
            </View>
          </View>
        ) : null}
      </View>

      <Modal
        visible={modalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setModalOpen(false)}
      >
        <View style={styles.backdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setModalOpen(false)} />
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{s.serverModalTitle}</Text>
            <Text style={styles.modalHint}>{s.serverModalHint}</Text>

            <TextInput
              value={draftUrl}
              onChangeText={setDraftUrl}
              placeholder={s.serverUrlPlaceholder}
              placeholderTextColor="#9A7A62"
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
              style={styles.input}
            />

            {urlError ? <Text style={styles.errorText}>{urlError}</Text> : null}

            <View style={styles.modalActions}>
              <Pressable
                onPress={handleReset}
                disabled={saving}
                style={({ pressed }) => [styles.modalBtn, pressed && styles.pressed]}
              >
                <Text style={styles.modalBtnText}>{s.resetServerUrl}</Text>
              </Pressable>
              <Pressable
                onPress={() => setModalOpen(false)}
                disabled={saving}
                style={({ pressed }) => [styles.modalBtn, pressed && styles.pressed]}
              >
                <Text style={styles.modalBtnText}>{s.cancel}</Text>
              </Pressable>
              <Pressable
                onPress={handleSave}
                disabled={saving}
                style={({ pressed }) => [styles.modalBtn, styles.modalBtnSave, pressed && styles.pressed]}
              >
                {saving ? (
                  <ActivityIndicator size="small" color={colors.white} />
                ) : (
                  <Text style={styles.modalBtnSaveText}>{s.saveServerUrl}</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  stripCard: {
    width: '100%',
    backgroundColor: colors.white,
    borderWidth: border.width,
    borderColor: colors.brown,
    borderRadius: radius.md,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    gap: spacing.xs,
    ...hardShadow(2),
  },
  compactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
  },
  statusLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.brown,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  statusText: {
    fontFamily: fonts.headingMedium,
    fontSize: 11,
  },
  detailsBtn: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.brown,
    backgroundColor: colors.cream,
  },
  detailsBtnText: {
    fontFamily: fonts.headingMedium,
    fontSize: 11,
    color: colors.brown,
  },
  expandedBox: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
    paddingTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.clothShade,
  },
  metaCol: {
    flex: 1,
    minWidth: 160,
  },
  metaText: {
    fontFamily: fonts.body,
    fontSize: 11,
    color: colors.brown,
  },
  urlText: {
    fontFamily: fonts.bodyRegular,
    fontSize: 11,
    color: colors.saffron,
  },
  btnGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  smallBtn: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 5,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.brown,
    backgroundColor: colors.cream,
  },
  primarySmallBtn: {
    backgroundColor: colors.palm,
  },
  smallBtnText: {
    fontFamily: fonts.headingMedium,
    fontSize: 11,
    color: colors.brown,
  },
  primarySmallBtnText: {
    fontFamily: fonts.headingMedium,
    fontSize: 11,
    color: colors.white,
  },
  pressed: {
    opacity: 0.84,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(58,26,12,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.md,
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: colors.cream,
    borderWidth: border.width,
    borderColor: colors.brown,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.sm,
    ...hardShadow(4),
  },
  modalTitle: {
    fontFamily: fonts.headingBold,
    fontSize: 17,
    color: colors.brown,
  },
  modalHint: {
    fontFamily: fonts.bodyRegular,
    fontSize: 12,
    color: colors.brown,
    opacity: 0.82,
    lineHeight: 18,
  },
  input: {
    backgroundColor: colors.white,
    borderWidth: border.width,
    borderColor: colors.brown,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    fontFamily: fonts.body,
    fontSize: 13,
    color: colors.brown,
  },
  errorText: {
    fontFamily: fonts.bodyRegular,
    fontSize: 12,
    color: colors.maroon,
  },
  modalActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    gap: spacing.xs,
  },
  modalBtn: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.brown,
    backgroundColor: colors.white,
  },
  modalBtnSave: {
    backgroundColor: colors.sunset,
  },
  modalBtnText: {
    fontFamily: fonts.headingMedium,
    fontSize: 12,
    color: colors.brown,
  },
  modalBtnSaveText: {
    fontFamily: fonts.headingBold,
    fontSize: 12,
    color: colors.white,
  },
});
