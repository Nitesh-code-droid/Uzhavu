import { useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import {
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  BackendStatusBanner,
  DiagnosisWorkbench,
  DiagnosticReportModal,
  HistorySection,
  LeafImageCard,
  ModelModeSelector,
} from '@/components/plant-diagnosis';
import { BorderPattern } from '@/components/uzhavu/BorderPattern';
import { UzhavuLogo } from '@/components/uzhavu/UzhavuLogo';
import { PLANT_DIAGNOSIS_STRINGS } from '@/constants/plant-diagnosis-i18n';
import { border, colors, fonts, hardShadow, radius, spacing } from '@/constants/uzhavu-theme';
import { LanguageProvider, useLanguage } from '@/hooks/use-language';
import { usePlantDiagnosis } from '@/hooks/use-plant-diagnosis';

type RightStageTab = 'workbench' | 'history';
type MobileStageTab = 'scan' | 'result' | 'history';

export default function PlantDiagnosisRoute() {
  return (
    <LanguageProvider>
      <PlantDiagnosisScreen />
    </LanguageProvider>
  );
}

function PlantDiagnosisScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { lang, t, toggleLang } = useLanguage();
  const s = PLANT_DIAGNOSIS_STRINGS[lang];

  const scrollRef = useRef<ScrollView>(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [rightTab, setRightTab] = useState<RightStageTab>('workbench');
  const [mobileTab, setMobileTab] = useState<MobileStageTab>('scan');

  const isWide = width >= 920;

  const {
    serverUrl,
    health,
    checkingHealth,
    selectedImage,
    mode,
    selectedModelId,
    stage,
    progress,
    result,
    error,
    historyConsent,
    historyEntries,
    setMode,
    setSelectedModelId,
    refreshHealth,
    updateServerUrl,
    resetServerUrl,
    captureWithCamera,
    pickFromGallery,
    clearImage,
    runDiagnosis,
    toggleHistoryConsent,
    openHistoryEntry,
    removeHistoryEntry,
    clearAllHistory,
  } = usePlantDiagnosis();

  const isRunning =
    stage === 'preparing' || stage === 'uploading' || stage === 'inferencing';

  const activeModelName = s.models[selectedModelId].name;

  // Auto-focus result workbench whenever a fresh diagnosis finishes
  const prevResultRef = useRef(result);
  useEffect(() => {
    if (result && result !== prevResultRef.current) {
      setRightTab('workbench');
      setMobileTab('result');
    } else if (!result && prevResultRef.current && mobileTab === 'result') {
      setMobileTab('scan');
    }
    prevResultRef.current = result;
  }, [mobileTab, result]);

  return (
    <View style={styles.root}>
      <View style={{ width }} pointerEvents="none">
        <BorderPattern width={width} height={12} />
      </View>

      <View style={[styles.safe, { paddingTop: Math.max(insets.top, spacing.xs) }]}>
        {/* Top bar matching Uzhavu's identity with seamless module switcher */}
        <View style={styles.topBar}>
          <View style={styles.topLeft}>
            <Pressable
              onPress={() => {
                if (router.canGoBack()) router.back();
                else router.replace('/');
              }}
              accessibilityRole="button"
              accessibilityLabel={s.backToAssistant}
              hitSlop={8}
              style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
            >
              <Text style={styles.backText}>← {s.backToAssistant}</Text>
            </Pressable>
            <UzhavuLogo size={24} withCaption={false} />
          </View>

          <View style={styles.topRight}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.moduleSwitcher}
            >
              <Pressable
                onPress={() => router.replace('/weather-preview')}
                accessibilityRole="button"
                style={({ pressed }) => [styles.moduleSeg, pressed && styles.pressed]}
              >
                <Text style={styles.moduleSegText}>{s.navWeatherTab}</Text>
              </Pressable>
              <View style={[styles.moduleSeg, styles.moduleSegActive]}>
                <Text style={[styles.moduleSegText, styles.moduleSegTextActive]}>
                  {s.navDiseaseTab}
                </Text>
              </View>
              <Pressable
                onPress={() => router.replace('/mandi')}
                accessibilityRole="button"
                style={({ pressed }) => [styles.moduleSeg, pressed && styles.pressed]}
              >
                <Text style={styles.moduleSegText}>{lang === 'ta' ? 'மண்டி' : 'Mandi'}</Text>
              </Pressable>
              <Pressable
                onPress={() => router.replace('/direct-auction')}
                accessibilityRole="button"
                style={({ pressed }) => [styles.moduleSeg, pressed && styles.pressed]}
              >
                <Text style={styles.moduleSegText}>{lang === 'ta' ? 'நேரடி ஏலம்' : 'Direct'}</Text>
              </Pressable>
            </ScrollView>

            <LanguageToggle lang={lang} onToggle={toggleLang} label={t.langToggleLabel} />
          </View>
        </View>

        <ScrollView
          ref={scrollRef}
          style={styles.scroll}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: Math.max(insets.bottom, spacing.md) + spacing.sm },
          ]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={checkingHealth}
              onRefresh={() => void refreshHealth()}
              tintColor={colors.sunset}
              colors={[colors.sunset]}
            />
          }
        >
          <View style={[styles.inner, isWide && styles.innerWide]}>
            {/* Compact Command Bar: Title + Inline Backend Status + Workspace Switcher */}
            <View style={[styles.commandBar, isWide && styles.commandBarWide]}>
              <View style={styles.titleBlock}>
                <Text style={styles.eyebrow}>{s.eyebrow}</Text>
                <Text style={styles.pageTitle}>{s.title}</Text>
              </View>

              <View style={styles.commandRight}>
                <View style={styles.statusBannerWrap}>
                  <BackendStatusBanner
                    serverUrl={serverUrl}
                    health={health}
                    checking={checkingHealth}
                    onRefresh={() => void refreshHealth()}
                    onSaveUrl={updateServerUrl}
                    onResetUrl={resetServerUrl}
                  />
                </View>
              </View>
            </View>

            {isWide ? (
              /* Desktop Two-Column Diagnostic Studio */
              <View style={styles.studioRow}>
                <View style={styles.leftRail}>
                  <LeafImageCard
                    selectedImage={selectedImage}
                    mode={mode}
                    selectedModelName={activeModelName}
                    stage={stage}
                    progress={progress}
                    error={error}
                    onCaptureCamera={() => void captureWithCamera()}
                    onPickGallery={() => void pickFromGallery()}
                    onClearImage={clearImage}
                    onAnalyze={() => void runDiagnosis()}
                  />

                  <ModelModeSelector
                    mode={mode}
                    selectedModelId={selectedModelId}
                    disabled={isRunning}
                    onChangeMode={setMode}
                    onSelectModel={setSelectedModelId}
                  />
                </View>

                <View style={styles.rightStage}>
                  {/* Studio Stage Toggle: Active Workbench vs History */}
                  <View style={styles.stageTabs}>
                    <Pressable
                      onPress={() => setRightTab('workbench')}
                      accessibilityRole="tab"
                      accessibilityState={{ selected: rightTab === 'workbench' }}
                      style={({ pressed }) => [
                        styles.stageTabBtn,
                        rightTab === 'workbench' && styles.stageTabBtnActive,
                        pressed && styles.pressed,
                      ]}
                    >
                      <Text
                        style={[
                          styles.stageTabText,
                          rightTab === 'workbench' && styles.stageTabTextActive,
                        ]}
                      >
                        {s.tabOverview}
                      </Text>
                    </Pressable>

                    <Pressable
                      onPress={() => setRightTab('history')}
                      accessibilityRole="tab"
                      accessibilityState={{ selected: rightTab === 'history' }}
                      style={({ pressed }) => [
                        styles.stageTabBtn,
                        rightTab === 'history' && styles.stageTabBtnActive,
                        pressed && styles.pressed,
                      ]}
                    >
                      <Text
                        style={[
                          styles.stageTabText,
                          rightTab === 'history' && styles.stageTabTextActive,
                        ]}
                      >
                        {s.tabHistory} ({historyEntries.length})
                      </Text>
                    </Pressable>
                  </View>

                  {rightTab === 'workbench' ? (
                    <DiagnosisWorkbench
                      result={result}
                      selectedImageUri={selectedImage?.uri}
                      selectedModelName={activeModelName}
                      onOpenReport={() => setReportOpen(true)}
                    />
                  ) : (
                    <HistorySection
                      consentGranted={historyConsent}
                      entries={historyEntries}
                      onToggleConsent={(g) => void toggleHistoryConsent(g)}
                      onOpenEntry={(entry) => {
                        openHistoryEntry(entry);
                        setRightTab('workbench');
                      }}
                      onDeleteEntry={(id) => void removeHistoryEntry(id)}
                      onClearAll={() => void clearAllHistory()}
                    />
                  )}
                </View>
              </View>
            ) : (
              /* Mobile Tabbed Studio: Scan | Diagnosis | History (zero stacked list) */
              <View style={styles.mobileStudio}>
                <View style={styles.stageTabs}>
                  <Pressable
                    onPress={() => setMobileTab('scan')}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: mobileTab === 'scan' }}
                    style={({ pressed }) => [
                      styles.stageTabBtn,
                      mobileTab === 'scan' && styles.stageTabBtnActive,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text
                      style={[
                        styles.stageTabText,
                        mobileTab === 'scan' && styles.stageTabTextActive,
                      ]}
                      numberOfLines={1}
                    >
                      {s.tabScan}
                    </Text>
                  </Pressable>

                  {result ? (
                    <Pressable
                      onPress={() => setMobileTab('result')}
                      accessibilityRole="tab"
                      accessibilityState={{ selected: mobileTab === 'result' }}
                      style={({ pressed }) => [
                        styles.stageTabBtn,
                        mobileTab === 'result' && styles.stageTabBtnActive,
                        pressed && styles.pressed,
                      ]}
                    >
                      <Text
                        style={[
                          styles.stageTabText,
                          mobileTab === 'result' && styles.stageTabTextActive,
                        ]}
                        numberOfLines={1}
                      >
                        {s.tabOverview}
                      </Text>
                    </Pressable>
                  ) : null}

                  <Pressable
                    onPress={() => setMobileTab('history')}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: mobileTab === 'history' }}
                    style={({ pressed }) => [
                      styles.stageTabBtn,
                      mobileTab === 'history' && styles.stageTabBtnActive,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text
                      style={[
                        styles.stageTabText,
                        mobileTab === 'history' && styles.stageTabTextActive,
                      ]}
                      numberOfLines={1}
                    >
                      {s.tabHistory} ({historyEntries.length})
                    </Text>
                  </Pressable>
                </View>

                {mobileTab === 'scan' ? (
                  <View style={styles.mobilePane}>
                    <LeafImageCard
                      selectedImage={selectedImage}
                      mode={mode}
                      selectedModelName={activeModelName}
                      stage={stage}
                      progress={progress}
                      error={error}
                      onCaptureCamera={() => void captureWithCamera()}
                      onPickGallery={() => void pickFromGallery()}
                      onClearImage={clearImage}
                      onAnalyze={() => void runDiagnosis()}
                    />
                    <ModelModeSelector
                      mode={mode}
                      selectedModelId={selectedModelId}
                      disabled={isRunning}
                      onChangeMode={setMode}
                      onSelectModel={setSelectedModelId}
                    />
                  </View>
                ) : mobileTab === 'result' ? (
                  <View style={styles.mobilePane}>
                    {selectedImage ? (
                      <View style={styles.miniLeafStrip}>
                        <Image
                          source={{ uri: selectedImage.uri }}
                          style={styles.miniThumb}
                          resizeMode="cover"
                        />
                        <View style={styles.miniInfo}>
                          <Text style={styles.miniModeText} numberOfLines={1}>
                            {mode === 'ensemble' ? s.ensembleModeLabel : activeModelName}
                          </Text>
                          <Text style={styles.miniFileText} numberOfLines={1}>
                            {selectedImage.fileName}
                          </Text>
                        </View>
                        <Pressable
                          onPress={() => setMobileTab('scan')}
                          style={({ pressed }) => [styles.miniEditBtn, pressed && styles.pressed]}
                        >
                          <Text style={styles.miniEditText}>{s.editScanBtn}</Text>
                        </Pressable>
                      </View>
                    ) : null}

                    <DiagnosisWorkbench
                      result={result}
                      selectedImageUri={selectedImage?.uri}
                      selectedModelName={activeModelName}
                      onOpenReport={() => setReportOpen(true)}
                    />
                  </View>
                ) : (
                  <HistorySection
                    consentGranted={historyConsent}
                    entries={historyEntries}
                    onToggleConsent={(g) => void toggleHistoryConsent(g)}
                    onOpenEntry={(entry) => {
                      openHistoryEntry(entry);
                      setMobileTab('result');
                    }}
                    onDeleteEntry={(id) => void removeHistoryEntry(id)}
                    onClearAll={() => void clearAllHistory()}
                  />
                )}
              </View>
            )}
          </View>
        </ScrollView>
      </View>

      <View style={{ width }} pointerEvents="none">
        <BorderPattern width={width} height={12} />
      </View>
      <View style={{ height: Math.max(insets.bottom, 0), backgroundColor: colors.cream }} />

      <DiagnosticReportModal
        visible={reportOpen}
        result={result}
        imageUri={selectedImage?.uri ?? null}
        onClose={() => setReportOpen(false)}
      />
    </View>
  );
}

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
      style={({ pressed }) => [styles.langChip, pressed && styles.pressed]}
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
    minHeight: 50,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
    borderBottomWidth: 1.5,
    borderBottomColor: colors.clothShade,
  },
  topLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  topRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  backBtn: {
    paddingHorizontal: spacing.xs + 2,
    paddingVertical: 5,
    borderRadius: radius.pill,
    borderWidth: border.width,
    borderColor: colors.brown,
    backgroundColor: colors.white,
  },
  backText: {
    fontFamily: fonts.headingMedium,
    fontSize: 12,
    color: colors.brown,
  },
  moduleSwitcher: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 2,
    borderRadius: radius.pill,
    borderWidth: border.width,
    borderColor: colors.brown,
    backgroundColor: colors.white,
    minHeight: 30,
  },
  moduleSeg: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  moduleSegActive: {
    backgroundColor: colors.palm,
  },
  moduleSegText: {
    fontFamily: fonts.headingMedium,
    fontSize: 11.5,
    color: colors.brown,
  },
  moduleSegTextActive: {
    color: colors.white,
  },
  pressed: {
    opacity: 0.85,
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
  langSeg: {
    paddingHorizontal: 9,
    paddingVertical: 2,
    borderRadius: radius.pill,
    minWidth: 32,
    alignItems: 'center',
  },
  langSegOn: {
    backgroundColor: colors.sunset,
  },
  langText: {
    fontFamily: fonts.headingMedium,
    fontSize: 12.5,
    color: colors.brown,
  },
  langTextEn: {
    fontFamily: fonts.latinBold,
    fontSize: 11.5,
    letterSpacing: 0.6,
    color: colors.brown,
  },
  langTextOn: {
    color: colors.white,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    alignItems: 'center',
  },
  inner: {
    width: '100%',
    maxWidth: 640,
    gap: spacing.sm,
  },
  innerWide: {
    maxWidth: 1220,
  },
  commandBar: {
    gap: spacing.xs,
  },
  commandBarWide: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  titleBlock: {
    gap: 1,
    flexShrink: 1,
  },
  eyebrow: {
    fontFamily: fonts.latinBold,
    fontSize: 10.5,
    letterSpacing: 1.2,
    color: colors.saffron,
  },
  pageTitle: {
    fontFamily: fonts.heading,
    fontSize: 20,
    color: colors.brown,
  },
  commandRight: {
    flexShrink: 1,
    minWidth: 260,
  },
  statusBannerWrap: {
    width: '100%',
  },
  studioRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  leftRail: {
    width: '38%',
    minWidth: 320,
    maxWidth: 420,
    gap: spacing.sm,
  },
  rightStage: {
    flex: 1,
    minWidth: 0,
    gap: spacing.sm,
  },
  stageTabs: {
    flexDirection: 'row',
    backgroundColor: colors.white,
    borderWidth: border.width,
    borderColor: colors.brown,
    borderRadius: radius.pill,
    padding: 3,
    gap: 4,
    ...hardShadow(2),
  },
  stageTabBtn: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stageTabBtnActive: {
    backgroundColor: colors.palm,
  },
  stageTabText: {
    fontFamily: fonts.headingBold,
    fontSize: 12,
    color: colors.brown,
  },
  stageTabTextActive: {
    color: colors.white,
  },
  mobileStudio: {
    gap: spacing.sm,
  },
  mobilePane: {
    gap: spacing.sm,
  },
  miniLeafStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.white,
    borderWidth: border.width,
    borderColor: colors.brown,
    borderRadius: radius.sm,
    padding: spacing.xs,
    ...hardShadow(2),
  },
  miniThumb: {
    width: 40,
    height: 40,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: colors.brown,
    backgroundColor: colors.cream,
  },
  miniInfo: {
    flex: 1,
    gap: 1,
  },
  miniModeText: {
    fontFamily: fonts.headingBold,
    fontSize: 12,
    color: colors.brown,
  },
  miniFileText: {
    fontFamily: fonts.bodyRegular,
    fontSize: 10.5,
    color: colors.brown,
    opacity: 0.72,
  },
  miniEditBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.brown,
    backgroundColor: colors.turmeric,
  },
  miniEditText: {
    fontFamily: fonts.headingBold,
    fontSize: 11,
    color: colors.brown,
  },
});
