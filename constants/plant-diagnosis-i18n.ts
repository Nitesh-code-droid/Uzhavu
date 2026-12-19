/**
 * Bilingual (Tamil & English) UI strings, 8 Tomato-Village disease classes,
 * and 4 CNN architecture descriptions for Uzhavu Plant Disease Diagnosis.
 *
 * Consumes the shared Lang type ('ta' | 'en') from constants/uzhavu-i18n.ts.
 */

import type { Lang } from '@/constants/uzhavu-i18n';
import type {
  CategoryType,
  DiseaseClassId,
  InferenceStage,
  ModelId,
} from '@/services/plant-diagnosis/types';

export interface BilingualDiseaseInfo {
  id: DiseaseClassId;
  englishName: string;
  name: string;
  scientificName?: string;
  type: CategoryType;
  impactLevel: 'High' | 'Medium' | 'None';
  shortDescription: string;
  fieldVisualCue: string;
  biologicalPathogen?: string;
  symptoms: string[];
}

export interface BilingualModelMeta {
  id: ModelId;
  name: string;
  architecture: string;
  accuracy: number;
  macroF1: number;
  latencyMs: number;
  params: string;
  sizeMB: number;
  badge: string;
  keyStrength: string;
  tradeOff: string;
}

export interface PlantDiagnosisStrings {
  homeShortcut: string;
  homeShortcutA11y: string;
  backToAssistant: string;
  eyebrow: string;
  title: string;
  subtitle: string;

  backendTitle: string;
  backendOnline: string;
  backendDegraded: string;
  backendOffline: string;
  connectionPillReady: string;
  connectionPillOffline: string;
  connectionDetailsBtn: string;
  modelsReadyCount: (loaded: number, total: number) => string;
  hardwareLabel: string;
  retryHealth: string;
  configureServer: string;
  serverModalTitle: string;
  serverModalHint: string;
  serverUrlPlaceholder: string;
  saveServerUrl: string;
  resetServerUrl: string;
  cancel: string;

  captureCardTitle: string;
  captureCardHint: string;
  cameraButton: string;
  galleryButton: string;
  retakeButton: string;
  removeButton: string;
  snapshotNote: string;
  cameraPermDenied: string;
  galleryPermDenied: string;

  modeTitle: string;
  singleModeLabel: string;
  singleModeSub: string;
  ensembleModeLabel: string;
  ensembleModeSub: string;
  advancedModelsToggle: string;
  hideAdvancedModelsToggle: string;
  selectArchitecture: string;
  accuracyShort: string;
  macroF1Short: string;
  speedShort: string;
  paramsShort: string;

  analyzeSingleCta: (modelName: string) => string;
  analyzeEnsembleCta: string;
  stageLabels: Record<InferenceStage, string>;
  retryAnalyze: string;

  aiPredictionNotice: string;
  singleResultEyebrow: string;
  ensembleResultEyebrow: string;
  confidenceLabel: string;
  latencyLabel: string;
  agreementLabel: string;
  averageConfLabel: string;
  fastestModelLabel: string;
  highestConfLabel: string;
  totalPassLatencyLabel: string;
  inConsensusBadge: string;
  divergentBadge: string;
  individualModelsTitle: string;
  tapModelHint: string;
  showingDistributionFor: (label: string) => string;
  consensusMeanOption: string;
  probabilitiesTitle: string;
  seeAllScoresToggle: string;
  hideAllScoresToggle: string;
  conditionOverviewTitle: string;
  fieldVisualCueLabel: string;
  pathogenLabel: string;
  symptomsTitle: string;

  gradcamTitle: string;
  gradcamSubtitle: string;
  gradcamModelTag: (modelName: string) => string;
  gradcamTabs: {
    overlay: string;
    heatmap: string;
    original: string;
    split: string;
  };
  opacityLabel: (pct: number) => string;
  splitOriginalLabel: string;
  splitOverlayLabel: string;
  gradcamLegendLow: string;
  gradcamLegendHigh: string;
  gradcamExplanation: string;
  gradcamUnavailable: string;

  prescriptionTitle: string;
  prescriptionSubtitle: string;
  severityLabel: string;
  urgencyLabel: string;
  severityMap: Record<'Mild' | 'Moderate' | 'Severe', string>;
  urgencyMap: Record<'immediate' | 'moderate' | 'routine', string>;
  chemicalTitle: string;
  biologicalTitle: string;
  culturalTitle: string;
  dosageTitle: string;
  safetyTitle: string;
  agronomicDisclaimerTitle: string;
  agronomicDisclaimerBody: string;

  exportReportBtn: string;
  reportModalTitle: string;
  printPdfBtn: string;
  shareSummaryBtn: string;
  close: string;

  historyTitle: string;
  historyPrivacyTitle: string;
  historyPrivacyBody: string;
  historyEnableBtn: string;
  historyDisableBtn: string;
  historyClearBtn: string;
  historyEmpty: string;
  historyReopenBtn: string;
  historyDeleteBtn: string;

  navWeatherTab: string;
  navDiseaseTab: string;
  tabScan: string;
  tabOverview: string;
  tabGradcam: string;
  tabPrescription: string;
  tabScores: string;
  tabHistory: string;
  editScanBtn: string;
  emptyWorkbenchTitle: string;
  emptyWorkbenchBody: string;
  supportedConditionsTitle: string;

  categoryLabels: Record<CategoryType, string>;
  errors: Record<string, string>;
  classes: Record<DiseaseClassId, BilingualDiseaseInfo>;
  models: Record<ModelId, BilingualModelMeta>;
}

export const PLANT_DIAGNOSIS_STRINGS: Record<Lang, PlantDiagnosisStrings> = {
  ta: {
    homeShortcut: 'இலை சோதனை',
    homeShortcutA11y: 'தாவர நோய் வகைப்பாடு பக்கத்திற்குச் செல்',
    backToAssistant: 'உழவுக்குத் திரும்பு',
    eyebrow: 'உழவு · பயிர் நலம்',
    title: 'தாவர நோய் வகைப்பாடு',
    subtitle:
      'இலையின் தெளிவான புகைப்படத்தை எடுத்து நோய், பூச்சி அல்லது சத்து குறைபாடுகளை அறிந்து எளிய பராமரிப்பு ஆலோசனை பெறுங்கள்.',

    backendTitle: 'இலைச் சோதனை சேவை',
    backendOnline: 'தயார்',
    backendDegraded: 'பகுதி தயார்',
    backendOffline: 'இணைப்பு இல்லை',
    connectionPillReady: 'இலைச் சோதனைக்குத் தயார்',
    connectionPillOffline: 'இணைப்பு இல்லை — சரிபார்க்கவும்',
    connectionDetailsBtn: 'இணைப்பு',
    modelsReadyCount: (loaded, total) => `${loaded}/${total} AI சோதனைகள் தயார்`,
    hardwareLabel: 'சாதனம்',
    retryHealth: 'மீண்டும் சோதி',
    configureServer: 'முகவரி மாற்று',
    serverModalTitle: 'சேவையக முகவரி அமைப்பு',
    serverModalHint:
      'தொலைபேசியில் சோதனை செய்ய உங்கள் Wi-Fi கணினி முகவரியை உள்ளிடவும் (எ.கா. http://192.168.1.10:8000).',
    serverUrlPlaceholder: 'http://192.168.1.10:8000',
    saveServerUrl: 'சேமி & சோதி',
    resetServerUrl: 'இயல்புநிலை',
    cancel: 'ரத்து',

    captureCardTitle: '1. இலைப் படம் எடுக்கவும்',
    captureCardHint:
      'நல்ல பகல் வெளிச்சத்தில் பாதிக்கப்பட்ட இலையை நேராகப் பிடித்து படம் எடுக்கவும் அல்லது கேலரியிலிருந்து தேர்வு செய்யவும்.',
    cameraButton: 'கேமரா படம்',
    galleryButton: 'கேலரி தேர்வு',
    retakeButton: 'வேறு படம்',
    removeButton: 'அகற்று',
    snapshotNote:
      'குறிப்பு: துல்லியமான பரிசோதனைக்கு இலையை நடுவில் வைத்து தெளிவான புகைப்படம் எடுக்கவும்.',
    cameraPermDenied: 'கேமரா அனுமதி மறுக்கப்பட்டது. அமைப்புகளில் கேமரா அனுமதியை இயக்கவும்.',
    galleryPermDenied: 'புகைப்பட கேலரி அனுமதி மறுக்கப்பட்டது. அமைப்புகளில் அனுமதியை இயக்கவும்.',

    modeTitle: '2. சோதனை முறை',
    singleModeLabel: 'விரைவு சோதனை',
    singleModeSub: 'சிறந்த AI மூலம் விரைவு ஆய்வு',
    ensembleModeLabel: '4-முறை உறுதி சோதனை',
    ensembleModeSub: '4 நிபுணர் AI-கள் சேர்ந்து உறுதி செய்யும்',
    advancedModelsToggle: 'கூடுதல்: குறிப்பிட்ட AI மாதிரியைத் தேர்ந்தெடு',
    hideAdvancedModelsToggle: 'கூடுதல் விவரங்களை மறை',
    selectArchitecture: 'AI மாதிரியைத் தேர்ந்தெடுக்கவும்',
    accuracyShort: 'துல்லியம்',
    macroF1Short: 'சமநிலை',
    speedShort: 'வேகம்',
    paramsShort: 'அளவு',

    analyzeSingleCta: () => 'இலையைப் பரிசோதி',
    analyzeEnsembleCta: '4 முறைகளில் உறுதி செய்',
    stageLabels: {
      idle: '',
      preparing: 'படம் தயாராகிறது…',
      uploading: 'படம் அனுப்பப்படுகிறது…',
      inferencing: 'இலை அறிகுறிகளை ஆய்வு செய்கிறது…',
      complete: 'பரிசோதனை முடிந்தது',
      error: 'பரிசோதனையில் பிழை',
    },
    retryAnalyze: 'மீண்டும் முயற்சி செய்',

    aiPredictionNotice:
      'இது AI வழிகாட்டி மட்டுமே — மருந்து தெளிப்பதற்கு முன் உள்ளூர் வேளாண் அலுவலரிடம் உறுதிப்படுத்தவும்.',
    singleResultEyebrow: 'இலைப் பரிசோதனை முடிவு',
    ensembleResultEyebrow: '4-முறை கூட்டு முடிவு',
    confidenceLabel: 'பொருத்தம்',
    latencyLabel: 'நேரம்',
    agreementLabel: 'ஒப்புக்கொண்டவை',
    averageConfLabel: 'சராசரி பொருத்தம்',
    fastestModelLabel: 'விரைவானது',
    highestConfLabel: 'உயர் பொருத்தம்',
    totalPassLatencyLabel: 'மொத்த நேரம்',
    inConsensusBadge: 'ஒப்புக்கொண்டது',
    divergentBadge: 'வேறுபட்டது',
    individualModelsTitle: 'ஒவ்வொரு சோதனையின் முடிவு',
    tapModelHint: 'விவரங்களைப் பார்க்க எந்த அட்டையையும் தட்டவும்',
    showingDistributionFor: (label) => `8 நிலை மதிப்பெண்கள் · ${label}`,
    consensusMeanOption: '4-சோதனை சராசரி',
    probabilitiesTitle: 'அனைத்து 8 நிலை மதிப்பெண்கள்',
    seeAllScoresToggle: 'அனைத்து 8 நிலை மதிப்பெண்களையும் பார்',
    hideAllScoresToggle: 'மதிப்பெண் பட்டியலை மறை',
    conditionOverviewTitle: 'என்ன பாதிப்பு?',
    fieldVisualCueLabel: 'இலையில் தெரியும் அடையாளம்',
    pathogenLabel: 'காரணி',
    symptomsTitle: 'முக்கிய அறிகுறிகள்',

    gradcamTitle: 'பிரச்சனை கண்டறியப்பட்ட இடம்',
    gradcamSubtitle: 'இலையின் எந்தப் பகுதியைப் பார்த்து இந்த முடிவு எடுக்கப்பட்டது என்பதைக் காட்டுகிறது.',
    gradcamModelTag: (name) => `${name} · கவன வரைபடம்`,
    gradcamTabs: {
      overlay: 'நிறக் காட்சி',
      heatmap: 'வெப்பப் படம்',
      original: 'அசல் படம்',
      split: 'ஒப்பீடு',
    },
    opacityLabel: (pct) => `நிறக் காட்சி அளவு: ${pct}%`,
    splitOriginalLabel: 'அசல் இலை',
    splitOverlayLabel: 'பாதிப்புக் காட்சி',
    gradcamLegendLow: 'தெளிவான பகுதி',
    gradcamLegendHigh: 'பாதிக்கப்பட்ட இடம்',
    gradcamExplanation:
      'சிவப்பு மற்றும் மஞ்சள் நிறப் பகுதிகள் இலையில் நோய் புள்ளிகள் அல்லது நிறமாற்றம் கண்டறியப்பட்ட இடங்களைக் காட்டுகின்றன.',
    gradcamUnavailable: 'இந்தப் படத்திற்கு கவன வரைபடம் கிடைக்கவில்லை.',

    prescriptionTitle: 'அடுத்தகட்ட பராமரிப்பு வழிகாட்டி',
    prescriptionSubtitle: 'உங்கள் பயிருக்கான எளிய பராமரிப்பு மற்றும் சிகிச்சை முறைகள்',
    severityLabel: 'தீவிரம்',
    urgencyLabel: 'எப்போது செய்ய வேண்டும்',
    severityMap: {
      Mild: 'குறைவு',
      Moderate: 'மிதமானது',
      Severe: 'அதிகம்',
    },
    urgencyMap: {
      immediate: 'உடனே (24–48 மணி)',
      moderate: '3–5 நாட்களில்',
      routine: 'வழக்கமான பராமரிப்பு',
    },
    chemicalTitle: 'மருந்துத் தெளிப்பு வழிகாட்டி (குறிப்பு)',
    biologicalTitle: 'இயற்கை மற்றும் உயிரியல் முறை',
    culturalTitle: 'வயல் மற்றும் நீர் பராமரிப்பு',
    dosageTitle: 'தெளிப்பு அளவு மற்றும் நேரம்',
    safetyTitle: 'பாதுகாப்பு & அறுவடை இடைவெளி',
    agronomicDisclaimerTitle: 'முக்கிய பாதுகாப்பு அறிவிப்பு',
    agronomicDisclaimerBody:
      'இது கணினி வழிகாட்டி மட்டுமே; உறுதிப்படுத்தப்பட்ட ஆய்வக முடிவு அல்ல. எந்த மருந்தையும் தெளிப்பதற்கு முன் உள்ளூர் வேளாண் அலுவலர் மற்றும் மருந்து பாட்டிலில் உள்ள அளவு, அறுவடை இடைவெளியை (PHI) சரிபார்க்கவும்.',

    exportReportBtn: 'அறிக்கை & பகிர்வு',
    reportModalTitle: 'பயிர் நல ஆய்வு அறிக்கை',
    printPdfBtn: 'PDF / அச்சிடு',
    shareSummaryBtn: 'பகிர்',
    close: 'மூடு',

    historyTitle: 'முந்தைய சோதனைகள்',
    historyPrivacyTitle: 'முந்தைய சோதனைகளை இந்தத் தொலைபேசியில் சேமிக்கவா?',
    historyPrivacyBody:
      'உங்கள் ஒப்புதலுடன் இலைப் படங்களும் முடிவுகளும் உங்கள் தொலைபேசியில் மட்டுமே சேமிக்கப்படும். வெளியே எதுவும் பகிரப்படாது.',
    historyEnableBtn: 'சேமிக்க அனுமதி',
    historyDisableBtn: 'சேமிப்பை நிறுத்து',
    historyClearBtn: 'அனைத்தையும் அழி',
    historyEmpty: 'இன்னும் சேமிக்கப்பட்ட சோதனைகள் இல்லை.',
    historyReopenBtn: 'பார்',
    historyDeleteBtn: 'நீக்கு',

    navWeatherTab: 'வானிலை',
    navDiseaseTab: 'இலை சோதனை',
    tabScan: 'சோதனை',
    tabOverview: 'முடிவு',
    tabGradcam: 'கவன வரைபடம்',
    tabPrescription: 'சிகிச்சை',
    tabScores: 'மதிப்பெண்கள்',
    tabHistory: 'வரலாறு',
    editScanBtn: 'படம் மாற்று',
    emptyWorkbenchTitle: 'பயிர் நல ஆய்வு மையம்',
    emptyWorkbenchBody:
      'இலைப் படத்தை எடுத்து பரிசோதிக்கவும். முடிவு, பாதிப்பு இட வரைபடம் மற்றும் சிகிச்சை ஆலோசனை அனைத்தும் நீண்ட பட்டியல் இல்லாமல் இங்கே தாவல்களாகக் காட்டப்படும்.',
    supportedConditionsTitle: 'கண்டறியப்படும் 8 தக்காளி இலை நிலைகள்',

    categoryLabels: {
      fungal: 'பூஞ்சை நோய்',
      insect: 'பூச்சித் தாக்குதல்',
      deficiency: 'சத்துக் குறைபாடு',
      viral: 'வைரஸ் நோய்',
      healthy: 'ஆரோக்கியமான இலை',
    },
    errors: {
      NETWORK_ERROR:
        'சோதனை சேவையைத் தொடர்பு கொள்ள முடியவில்லை. சேவை இயங்குவதையும் முகவரி சரியாக உள்ளதையும் சரிபார்க்கவும்.',
      TIMEOUT: 'பதில் வர தாமதமாகிறது. இணையத்தைச் சரிபார்த்து மீண்டும் முயற்சிக்கவும்.',
      INVALID_IMAGE: 'தெளிவான இலைப் படத்தைத் தேர்ந்தெடுக்கவும் (JPG/PNG).',
      MODEL_UNAVAILABLE: 'தேர்ந்தெடுத்த சோதனை மாதிரி தயாராக இல்லை.',
      SERVER_ERROR: 'படத்தை ஆய்வு செய்வதில் சிக்கல் ஏற்பட்டது. மீண்டும் முயற்சிக்கவும்.',
      PERMISSION_DENIED: 'கேமரா அல்லது கேலரி அனுமதி இல்லை.',
      UNKNOWN: 'எதிர்பாராத பிழை ஏற்பட்டது.',
    },
    classes: {
      early_blight: {
        id: 'early_blight',
        englishName: 'Early Blight',
        name: 'முன்கூட்டிய இலைக் கருகல் (Early Blight)',
        scientificName: 'Alternaria solani',
        type: 'fungal',
        impactLevel: 'High',
        shortDescription:
          'மஞ்சள் ஒளிவட்டத்துடன் கூடிய வட்ட இலக்கு-வளைய (target-spot) பழுப்புப் புள்ளிகளை உருவாக்கும் பூஞ்சை நோய்.',
        fieldVisualCue: 'முதிர்ந்த கீழ் இலைகளில் வட்ட வளையங்களுடன் கூடிய அடர் பழுப்புப் புள்ளிகள்.',
        biologicalPathogen: 'பூஞ்சை நோய்க்கிருமி: Alternaria solani',
        symptoms: [
          'வட்ட இலக்கு வளைய வடிவ (concentric) பழுப்புப் புள்ளிகள்',
          'புள்ளிகளைச் சுற்றி மஞ்சள் ஒளிவட்டம் (chlorotic halo)',
          'கீழ் இலைகளிலிருந்து தொடங்கி முன்கூட்டியே இலை உதிர்தல்',
        ],
      },
      healthy: {
        id: 'healthy',
        englishName: 'Healthy',
        name: 'ஆரோக்கியமான இலை (Healthy)',
        type: 'healthy',
        impactLevel: 'None',
        shortDescription:
          'நோய் அல்லது ஊட்டச்சத்துக் குறைபாடு இல்லாத சீரான பச்சை நிறம் கொண்ட ஆரோக்கியமான தக்காளி இலை.',
        fieldVisualCue: 'புள்ளிகள் அல்லது மஞ்சள் நிறம் இல்லாத தெளிவான அடர் பச்சை இலைப் பரப்பு.',
        symptoms: [
          'சீரான அடர் பச்சை இலை நிறம்',
          'சிதைவு அல்லது புள்ளிகள் இல்லாத முழுமையான இலைப் பரப்பு',
          'சிறப்பான ஒளிச்சேர்க்கை ஆரோக்கியம்',
        ],
      },
      late_blight: {
        id: 'late_blight',
        englishName: 'Late Blight',
        name: 'பின்கூட்டிய இலைக் கருகல் (Late Blight)',
        scientificName: 'Phytophthora infestans',
        type: 'fungal',
        impactLevel: 'High',
        shortDescription:
          'விரைவாகப் பரவும் நீர்-ஊறிய அடர் பழுப்பு/கருப்பு அழுகல் புள்ளிகளை ஏற்படுத்தும் தீவிர நோய்க்கிருமி.',
        fieldVisualCue: 'நீர்-ஊறிய விளிம்புகளுடன் வேகமாகப் பெரிதாகும் அடர் பழுப்பு அல்லது ஊதா நிறப் புள்ளிகள்.',
        biologicalPathogen: 'Oomycete நோய்க்கிருமி: Phytophthora infestans',
        symptoms: [
          'ஒழுங்கற்ற வடிவத்தில் வேகமாகப் பரவும் நீர்-ஊறிய கருப்பு/பழுப்புப் புள்ளிகள்',
          'அதிக ஈரப்பதத்தில் இலையின் அடிப்பகுதியில் வெள்ளை பூஞ்சை வளர்ச்சி',
          'மழைக்காலத்தில் இலைத் திசுக்கள் விரைவில் அழுகுதல்',
        ],
      },
      leaf_miner: {
        id: 'leaf_miner',
        englishName: 'Leaf Miner',
        name: 'இலைத் துளைப்பான் (Leaf Miner)',
        scientificName: 'Tuta absoluta',
        type: 'insect',
        impactLevel: 'Medium',
        shortDescription:
          'இலைத் திசுவிற்குள் புழுக்கள் ஊர்ந்து உண்பதால் பாம்பு போன்ற வளைந்த வெள்ளை/மஞ்சள் தடங்களை உருவாக்கும் பூச்சித் தாக்குதல்.',
        fieldVisualCue: 'இலையின் மேல் பரப்பில் தெளிவான பாம்பு போன்ற வளைந்த உண்ணும் சுரங்கத் தடங்கள்.',
        biologicalPathogen: 'பூச்சி: Tuta absoluta (தக்காளி இலைத் துளைப்பான்)',
        symptoms: [
          'பாம்பு போன்ற ஒளிஊடுருவும் வளைந்த உண்ணும் தடங்கள்',
          'இலையின் மேல் பகுதியில் தெளிவாகத் தெரியும் வெளிறிய சுரங்கக் கோடுகள்',
          'தீவிர தாக்குதலில் காய்ந்த திட்டுப் புள்ளிகள்',
        ],
      },
      magnesium_deficiency: {
        id: 'magnesium_deficiency',
        englishName: 'Magnesium Deficiency',
        name: 'மெக்னீசியம் குறைபாடு (Magnesium Deficiency)',
        type: 'deficiency',
        impactLevel: 'Medium',
        shortDescription:
          'முதன்மை நரம்புகள் பச்சையாக இருக்க, நரம்புகளுக்கு இடையேயான திசு மட்டும் மஞ்சளாகும் (interveinal chlorosis) ஊட்டச்சத்துக் குறைபாடு.',
        fieldVisualCue: 'பச்சை நரம்புகளுக்கு இடையே மஞ்சள் திசு தோன்றும் எலும்புக்கூடு போன்ற வடிவம்.',
        symptoms: [
          'நரம்புகளுக்கு இடையே மஞ்சள் நிறம் (Interveinal chlorosis)',
          'முதன்மை மற்றும் துணை நரம்புகள் பச்சையாகவே இருத்தல்',
          'முதலில் பழைய கீழ் இலைகளில் தோன்றுதல்',
        ],
      },
      nitrogen_deficiency: {
        id: 'nitrogen_deficiency',
        englishName: 'Nitrogen Deficiency',
        name: 'நைட்ரஜன் குறைபாடு (Nitrogen Deficiency)',
        type: 'deficiency',
        impactLevel: 'Medium',
        shortDescription:
          'இலை முழுவதும் சீரான வெளிறிய மஞ்சள் நிறமாக மாறும் ஊட்டச்சத்துக் குறைபாடு.',
        fieldVisualCue: 'பச்சை நரம்பு வேறுபாடின்றி இலை முழுவதும் ஒரே சீரான வெளிறிய மஞ்சள் நிறம்.',
        symptoms: [
          'இலைப் பரப்பு முழுவதும் சீரான வெளிறிய மஞ்சள் நிறம்',
          'கீழ் இலைகளிலிருந்து தொடங்கி பொதுவான மஞ்சள் நிறமாதல்',
          'தண்டு வளர்ச்சி குன்றுதல் மற்றும் சிறிய இலைகள்',
        ],
      },
      potassium_deficiency: {
        id: 'potassium_deficiency',
        englishName: 'Potassium Deficiency',
        name: 'பொட்டாசியம் குறைபாடு (Potassium Deficiency)',
        type: 'deficiency',
        impactLevel: 'Medium',
        shortDescription:
          'இலையின் விளிம்புகளில் மஞ்சள் நிறம், பழுப்பு கருகல் (marginal scorch) மற்றும் மேல்நோக்கிச் சுருளல் ஏற்படுத்தும் குறைபாடு.',
        fieldVisualCue: 'இலையின் வெளிப்புற விளிம்பைச் சுற்றி கருகிய பழுப்பு ஓரங்களும் மஞ்சள் நிறமும்.',
        symptoms: [
          'இலை விளிம்புகளில் பழுப்பு கருகல் மற்றும் உலர்தல்',
          'இலை ஓரங்களில் குவிந்த மஞ்சள் நிறம்',
          'விளிம்புகள் மேல்நோக்கிச் சுருண்டு மொறுமொறுப்பாக மாறுதல்',
        ],
      },
      spotted_wilt_virus: {
        id: 'spotted_wilt_virus',
        englishName: 'Spotted Wilt Virus',
        name: 'புள்ளி வாடல் வைரஸ் (Spotted Wilt Virus)',
        type: 'viral',
        impactLevel: 'High',
        shortDescription:
          'வட்ட வளையப் புள்ளிகள், வெண்கல நிறமாற்றம் மற்றும் இலை வளைவை ஏற்படுத்தும் வைரஸ் தொற்று.',
        fieldVisualCue: 'இலைப் பரப்பில் தெளிவான வட்ட வளையப் புள்ளிகள் மற்றும் வெண்கல/ஊதா நிறப் பளபளப்பு.',
        biologicalPathogen: 'Tomato Spotted Wilt Orthotospovirus (TSWV)',
        symptoms: [
          'தெளிவான மஞ்சள் அல்லது அடர் வட்ட வளையப் புள்ளிகள்',
          'இலைகளில் வெண்கல நிறம் மற்றும் ஊதா நிறமாற்றம்',
          'வளர்ச்சி குன்றுதல், இலை முறுக்குதல் மற்றும் நுனி கருகல்',
        ],
      },
    },
    models: {
      efficientnet_b0: {
        id: 'efficientnet_b0',
        name: 'EfficientNet-B0',
        architecture: 'Compound Scaled MBConv Bottleneck',
        accuracy: 93.06,
        macroF1: 0.9005,
        latencyMs: 3.45,
        params: '4.02M',
        sizeMB: 15.33,
        badge: 'அதிக துல்லியம் & சிறிய அளவு',
        keyStrength: 'மிக உயர்ந்த சோதனைத் துல்லியம் (93.06%) மற்றும் மிகக் குறைந்த கோப்பு அளவு (15.33 MB).',
        tradeOff: 'ResNet18-ஐ விட சற்று அதிக நேரம் (3.45 ms), ஆனால் துல்லியத்தில் முதலிடம்.',
      },
      mobilenet_v3_large: {
        id: 'mobilenet_v3_large',
        name: 'MobileNetV3-Large',
        architecture: 'Depthwise Separable CNN + SE Attention',
        accuracy: 92.41,
        macroF1: 0.9073,
        latencyMs: 1.98,
        params: '4.21M',
        sizeMB: 16.07,
        badge: 'சிறந்த Macro F1 (சமநிலை)',
        keyStrength: 'அனைத்து 8 வகுப்புகளிலும் மிகச் சிறந்த சமநிலை Macro F1 (0.9073) மற்றும் SE கவனம்.',
        tradeOff: '2 ms-க்கும் குறைவான வேகத்துடன் நுட்பமான அறிகுறிகளை வேறுபடுத்துகிறது.',
      },
      resnet18: {
        id: 'resnet18',
        name: 'ResNet18',
        architecture: 'Deep Residual Network (Skip Connections)',
        accuracy: 91.54,
        macroF1: 0.8915,
        latencyMs: 1.3,
        params: '11.18M',
        sizeMB: 42.65,
        badge: 'அதிவேக கணிப்பு',
        keyStrength: 'மிகக் குறைந்த கணிப்பு நேரம் (1.30 ms/படம்) மற்றும் நம்பகமான அடிப்படைக் கட்டமைப்பு.',
        tradeOff: 'அதிக அளவுருக்கள் (11.18M) மற்றும் பெரிய checkpoint அளவு (42.65 MB).',
      },
      densenet121: {
        id: 'densenet121',
        name: 'DenseNet121',
        architecture: 'Densely Connected Convolutional Network',
        accuracy: 90.67,
        macroF1: 0.8853,
        latencyMs: 7.88,
        params: '6.96M',
        sizeMB: 26.56,
        badge: 'அடர் அம்ச மறுபயன்பாடு',
        keyStrength: '121 அடுக்குகளில் அம்ச வரைபடங்களைத் தொடர்ந்து இணைக்கும் அடர் இணைப்பு.',
        tradeOff: 'அதிக நினைவக இணைப்பு காரணமாக கணிப்பு நேரம் சற்று அதிகம் (7.88 ms).',
      },
    },
  },
  en: {
    homeShortcut: 'Leaf Scan',
    homeShortcutA11y: 'Open Plant Disease Classification',
    backToAssistant: 'Back to Uzhavu',
    eyebrow: 'UZHAVU · LEAF HEALTH',
    title: 'Plant Disease Classification',
    subtitle:
      'Take a clear photo of a leaf to check for diseases, pests, or nutrient shortages and get simple care steps.',

    backendTitle: 'Leaf Check Service',
    backendOnline: 'Ready',
    backendDegraded: 'Partial Ready',
    backendOffline: 'Offline',
    connectionPillReady: 'Ready to scan leaves',
    connectionPillOffline: 'Service offline — tap to check',
    connectionDetailsBtn: 'Connection',
    modelsReadyCount: (loaded, total) => `${loaded}/${total} AI checks ready`,
    hardwareLabel: 'Device',
    retryHealth: 'Check Again',
    configureServer: 'Change URL',
    serverModalTitle: 'Service Connection Address',
    serverModalHint:
      'To test on your phone over Wi-Fi, enter your computer address (e.g. http://192.168.1.10:8000).',
    serverUrlPlaceholder: 'http://192.168.1.10:8000',
    saveServerUrl: 'Save & Test',
    resetServerUrl: 'Reset Default',
    cancel: 'Cancel',

    captureCardTitle: '1. Take or Pick a Leaf Photo',
    captureCardHint:
      'Hold the leaf steady in clear daylight and take a photo, or choose one from your gallery.',
    cameraButton: 'Take Photo',
    galleryButton: 'Choose Photo',
    retakeButton: 'Change Photo',
    removeButton: 'Remove',
    snapshotNote:
      'Tip: Keep the affected leaf centered and still for the clearest check.',
    cameraPermDenied: 'Camera permission was denied. Enable camera access in device settings.',
    galleryPermDenied: 'Photo library permission was denied. Enable gallery access in device settings.',

    modeTitle: '2. How should we check it?',
    singleModeLabel: 'Quick Check',
    singleModeSub: 'Fast check with best AI',
    ensembleModeLabel: '4-Expert Check',
    ensembleModeSub: 'Checks 4 AIs together',
    advancedModelsToggle: 'Advanced: Choose AI model',
    hideAdvancedModelsToggle: 'Hide technical details',
    selectArchitecture: 'Choose AI Model',
    accuracyShort: 'Accuracy',
    macroF1Short: 'Balance',
    speedShort: 'Speed',
    paramsShort: 'Size',

    analyzeSingleCta: () => 'Check Leaf Health',
    analyzeEnsembleCta: 'Check with All 4 Experts',
    stageLabels: {
      idle: '',
      preparing: 'Preparing leaf photo…',
      uploading: 'Sending photo…',
      inferencing: 'Inspecting leaf spots…',
      complete: 'Check complete',
      error: 'Check failed',
    },
    retryAnalyze: 'Try Again',

    aiPredictionNotice:
      'Helpful guide only — please confirm with a local agricultural officer before spraying.',
    singleResultEyebrow: 'LEAF CHECK RESULT',
    ensembleResultEyebrow: '4-EXPERT CONSENSUS',
    confidenceLabel: 'Match',
    latencyLabel: 'Time',
    agreementLabel: 'Experts Agreed',
    averageConfLabel: 'Average Match',
    fastestModelLabel: 'Fastest Check',
    highestConfLabel: 'Strongest Match',
    totalPassLatencyLabel: 'Total Time',
    inConsensusBadge: 'Agreed',
    divergentBadge: 'Different',
    individualModelsTitle: 'What Each AI Found',
    tapModelHint: 'Tap any card to see its full 8-condition breakdown',
    showingDistributionFor: (label) => `8-Condition Scores · ${label}`,
    consensusMeanOption: '4-Expert Average',
    probabilitiesTitle: 'All 8 Condition Scores',
    seeAllScoresToggle: 'See all 8 condition scores',
    hideAllScoresToggle: 'Hide score breakdown',
    conditionOverviewTitle: 'What This Looks Like',
    fieldVisualCueLabel: 'What to Look For on the Leaf',
    pathogenLabel: 'Cause',
    symptomsTitle: 'Common Signs',

    gradcamTitle: 'Where the Problem Was Spotted',
    gradcamSubtitle: 'Highlighted areas show what on the leaf led to this result.',
    gradcamModelTag: (name) => `${name} · Focus Map`,
    gradcamTabs: {
      overlay: 'Highlight',
      heatmap: 'Heat View',
      original: 'Original',
      split: 'Compare',
    },
    opacityLabel: (pct) => `Highlight Strength: ${pct}%`,
    splitOriginalLabel: 'Original Leaf',
    splitOverlayLabel: 'Problem Spots',
    gradcamLegendLow: 'Healthy / Clear',
    gradcamLegendHigh: 'Affected Spot',
    gradcamExplanation:
      'Red and yellow areas mark the spots, yellowing, or leaf edges that stood out most.',
    gradcamUnavailable: 'Spot highlight map is unavailable for this photo.',

    prescriptionTitle: 'What You Can Do Next',
    prescriptionSubtitle: 'Step-by-step care, natural remedies, and spray safety tips',
    severityLabel: 'Severity',
    urgencyLabel: 'When to Act',
    severityMap: {
      Mild: 'Mild',
      Moderate: 'Moderate',
      Severe: 'Urgent',
    },
    urgencyMap: {
      immediate: 'Right away (24–48 hrs)',
      moderate: 'Within 3–5 days',
      routine: 'Regular care',
    },
    chemicalTitle: 'Recommended Sprays (Reference)',
    biologicalTitle: 'Natural & Organic Care',
    culturalTitle: 'Daily Field & Water Care',
    dosageTitle: 'How Much & When to Spray',
    safetyTitle: 'Safety & Harvest Wait Time',
    agronomicDisclaimerTitle: 'Important Safety Notice',
    agronomicDisclaimerBody:
      'This is an automated helper, not a lab diagnosis. Always verify approved medicines, exact dosages, and harvest wait times (PHI) on local product labels or with an agricultural officer.',

    exportReportBtn: 'Save / Share',
    reportModalTitle: 'Leaf Health Report',
    printPdfBtn: 'Save / Print PDF',
    shareSummaryBtn: 'Share Summary',
    close: 'Close',

    historyTitle: 'Past Leaf Checks',
    historyPrivacyTitle: 'Save past checks on this phone?',
    historyPrivacyBody:
      'If you allow it, leaf photos and results stay saved only on your phone so you can open them later. Nothing is shared outside.',
    historyEnableBtn: 'Allow Saving',
    historyDisableBtn: 'Pause Saving',
    historyClearBtn: 'Clear All',
    historyEmpty: 'No saved checks yet.',
    historyReopenBtn: 'Open',
    historyDeleteBtn: 'Delete',

    navWeatherTab: 'Weather',
    navDiseaseTab: 'Leaf Scan',
    tabScan: 'Scan',
    tabOverview: 'Overview',
    tabGradcam: 'Focus Map',
    tabPrescription: 'Treatment',
    tabScores: 'All 8 Scores',
    tabHistory: 'History',
    editScanBtn: 'Change Photo',
    emptyWorkbenchTitle: 'Crop Health Workbench',
    emptyWorkbenchBody:
      'Capture or choose a leaf photo on the scan panel. Results, lesion focus maps, and care steps open directly in tabs with zero long scrolling.',
    supportedConditionsTitle: '8 Detectable Tomato Leaf Conditions',

    categoryLabels: {
      fungal: 'Fungal Disease',
      insect: 'Pest Damage',
      deficiency: 'Nutrient Shortage',
      viral: 'Virus Infection',
      healthy: 'Healthy Leaf',
    },
    errors: {
      NETWORK_ERROR:
        'Cannot reach the leaf check service right now. Please make sure the service is running and the connection address is correct.',
      TIMEOUT: 'Taking too long to respond. Please check your connection and try again.',
      INVALID_IMAGE: 'Please pick a clear leaf photo (JPG or PNG).',
      MODEL_UNAVAILABLE: 'The selected AI check is not ready on the service.',
      SERVER_ERROR: 'Something went wrong while checking the photo. Please try again.',
      PERMISSION_DENIED: 'Camera or photo library permission was denied.',
      UNKNOWN: 'Something unexpected happened. Please try again.',
    },
    classes: {
      early_blight: {
        id: 'early_blight',
        englishName: 'Early Blight',
        name: 'Early Blight',
        scientificName: 'Alternaria solani',
        type: 'fungal',
        impactLevel: 'High',
        shortDescription:
          'Fungal infection producing target-spot necrotic lesions surrounded by chlorotic halos.',
        fieldVisualCue: 'Dark brown spots with concentric target-ring texture on mature leaves.',
        biologicalPathogen: 'Fungal pathogen Alternaria solani',
        symptoms: [
          'Concentric target-spot brown necrotic rings',
          'Chlorotic (yellowing) halos surrounding necrotic lesions',
          'Premature defoliation starting from lower foliage',
        ],
      },
      healthy: {
        id: 'healthy',
        englishName: 'Healthy',
        name: 'Healthy',
        type: 'healthy',
        impactLevel: 'None',
        shortDescription:
          'Normal tomato foliage exhibiting healthy chlorosis-free pigmentation and structure.',
        fieldVisualCue:
          'Vibrant green leaves with smooth tissue and no visible necrotic or chlorotic spots.',
        symptoms: [
          'Uniform dark-green foliage color',
          'Intact leaf blade structure without lesions',
          'Active photosynthetic leaf surface',
        ],
      },
      late_blight: {
        id: 'late_blight',
        englishName: 'Late Blight',
        name: 'Late Blight',
        scientificName: 'Phytophthora infestans',
        type: 'fungal',
        impactLevel: 'High',
        shortDescription:
          'Severe oomycete pathogen causing rapidly expanding, water-soaked dark necrotic lesions.',
        fieldVisualCue:
          'Large expanding dark brown to purplish lesions with water-soaked edges.',
        biologicalPathogen: 'Oomycete pathogen Phytophthora infestans',
        symptoms: [
          'Dark, irregular water-soaked expanding lesions',
          'Faint white fungal growth on lower leaf surfaces under high humidity',
          'Rapid collapse of foliage tissue in rainy conditions',
        ],
      },
      leaf_miner: {
        id: 'leaf_miner',
        englishName: 'Leaf Miner',
        name: 'Leaf Miner',
        scientificName: 'Tuta absoluta',
        type: 'insect',
        impactLevel: 'Medium',
        shortDescription:
          'Insect damage caused by internal larval feeding creating distinctive serpentine tracks.',
        fieldVisualCue:
          'Clear, winding serpentine tracks carved into leaf blade tissue by feeding larvae.',
        biologicalPathogen: 'Insect pest Tuta absoluta (Tomato pinworm)',
        symptoms: [
          'Serpentine (snake-like) translucent feeding channels',
          'High-contrast chlorotic leaf mines visible on upper leaf surface',
          'Blotch-like necrotic mines in severe infestations',
        ],
      },
      magnesium_deficiency: {
        id: 'magnesium_deficiency',
        englishName: 'Magnesium Deficiency',
        name: 'Magnesium Deficiency',
        type: 'deficiency',
        impactLevel: 'Medium',
        shortDescription:
          'Abiotic physiological disorder presenting interveinal chlorosis where primary veins remain green.',
        fieldVisualCue:
          'Yellow leaf tissue between prominent green veins forming a ribbed visual pattern.',
        symptoms: [
          'Interveinal chlorosis (yellowing between main veins)',
          'Primary and secondary leaf veins remain green',
          'Manifests initially on older, mature foliage',
        ],
      },
      nitrogen_deficiency: {
        id: 'nitrogen_deficiency',
        englishName: 'Nitrogen Deficiency',
        name: 'Nitrogen Deficiency',
        type: 'deficiency',
        impactLevel: 'Medium',
        shortDescription:
          'Abiotic nutrient deficit causing generalized, uniform pale-yellow chlorosis across foliage.',
        fieldVisualCue:
          'Generalized, uniform pale yellow foliage chlorosis without green vein retention.',
        symptoms: [
          'Uniform pale-yellow chlorosis across the entire leaf blade',
          'General foliage yellowing starting from lower/older leaves',
          'Stunted stem growth and reduced leaf area',
        ],
      },
      potassium_deficiency: {
        id: 'potassium_deficiency',
        englishName: 'Potassium Deficiency',
        name: 'Potassium Deficiency',
        type: 'deficiency',
        impactLevel: 'Medium',
        shortDescription:
          'Abiotic disorder manifesting as marginal leaf scorch, marginal yellowing, and upward curling.',
        fieldVisualCue:
          'Scorched brown edges and yellowing borders surrounding the leaf perimeter.',
        symptoms: [
          'Marginal leaf scorch (browning and drying at leaf edges)',
          'Yellowing (chlorosis) concentrated along leaf margins',
          'Upward leaf curling and crisp texture along edges',
        ],
      },
      spotted_wilt_virus: {
        id: 'spotted_wilt_virus',
        englishName: 'Spotted Wilt Virus',
        name: 'Spotted Wilt Virus',
        type: 'viral',
        impactLevel: 'High',
        shortDescription:
          'Viral infection producing chlorotic ring spots, foliage bronzing, and leaf deformation.',
        fieldVisualCue:
          'Conspicuous ring-shaped spots and metallic bronzing across leaf surfaces.',
        biologicalPathogen: 'Tomato Spotted Wilt Orthotospovirus (TSWV)',
        symptoms: [
          'Distinctive chlorotic or dark necrotic ring-spots',
          'Bronzing and dark purplish discoloration of leaves',
          'Stunting, leaf twisting, and apical shoot necrosis',
        ],
      },
    },
    models: {
      efficientnet_b0: {
        id: 'efficientnet_b0',
        name: 'EfficientNet-B0',
        architecture: 'Compound Scaled MBConv Bottleneck',
        accuracy: 93.06,
        macroF1: 0.9005,
        latencyMs: 3.45,
        params: '4.02M',
        sizeMB: 15.33,
        badge: 'Highest Accuracy & Smallest Size',
        keyStrength: 'Highest top-1 test accuracy (93.06%) and most compact footprint (15.33 MB).',
        tradeOff: 'Slightly higher latency (3.45 ms) than ResNet18 due to multi-scale MBConv layers.',
      },
      mobilenet_v3_large: {
        id: 'mobilenet_v3_large',
        name: 'MobileNetV3-Large',
        architecture: 'Depthwise Separable CNN + SE Attention',
        accuracy: 92.41,
        macroF1: 0.9073,
        latencyMs: 1.98,
        params: '4.21M',
        sizeMB: 16.07,
        badge: 'Best Macro F1 (Balanced)',
        keyStrength: 'Highest balanced Macro F1 (0.9073) with Squeeze-and-Excitation channel attention.',
        tradeOff: 'Sub-2 ms latency while retaining high precision across rare classes.',
      },
      resnet18: {
        id: 'resnet18',
        name: 'ResNet18',
        architecture: 'Deep Residual Network (Skip Connections)',
        accuracy: 91.54,
        macroF1: 0.8915,
        latencyMs: 1.3,
        params: '11.18M',
        sizeMB: 42.65,
        badge: 'Fastest Inference',
        keyStrength: 'Lowest forward-pass latency (1.30 ms/sample) via sequential residual skip blocks.',
        tradeOff: 'Higher parameter count (11.18M) and larger checkpoint size (42.65 MB).',
      },
      densenet121: {
        id: 'densenet121',
        name: 'DenseNet121',
        architecture: 'Densely Connected Convolutional Network',
        accuracy: 90.67,
        macroF1: 0.8853,
        latencyMs: 7.88,
        params: '6.96M',
        sizeMB: 26.56,
        badge: 'Dense Feature Reuse',
        keyStrength: 'Concatenates feature maps across 121 layers for strong gradient and feature reuse.',
        tradeOff: 'Highest inference latency (7.88 ms) due to dense feature concatenation.',
      },
    },
  },
};
