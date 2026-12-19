import type { Lang } from '@/constants/uzhavu-i18n';
import type {
  CommodityCategory,
  HistoryRange,
  MarketActivityLevel,
  VolatilityLevel,
} from '@/services/market';

export interface MarketUiStrings {
  backHome: string;
  navWeather: string;
  navLeaf: string;
  navMandi: string;
  navDirect: string;

  eyebrow: string;
  pageTitle: string;
  pageSubtitle: string;
  demoBannerTitle: string;
  demoBannerBody: string;

  tabOverview: string;
  tabCompare: string;
  tabDecisions: string;

  searchPlaceholder: string;
  allCategories: string;
  categories: Record<CommodityCategory, string>;

  selectMandiLabel: string;
  indicativeModalLabel: string;
  minPriceLabel: string;
  maxPriceLabel: string;
  prevSessionLabel: string;
  activityLabel: string;
  updatedLabel: string;
  activityLevels: Record<MarketActivityLevel, string>;
  dataOriginLabel: string;

  chartTitle: string;
  ranges: Record<HistoryRange, string>;
  periodHigh: string;
  periodLow: string;
  periodAvg: string;
  periodChange: string;
  volatilityLabel: string;
  volatilityLevels: Record<VolatilityLevel, string>;
  tapPointHint: string;

  brainTitle: string;
  brainSubtitle: string;

  comparisonTitle: string;
  comparisonSubtitle: string;
  highestQuotedTag: string;
  lowestQuotedTag: string;
  bestNetTag: string;
  priceSpreadLabel: string;
  distanceInputLabel: string;
  distanceUnitKm: string;
  transportEstimateLabel: string;
  netRealizationLabel: string;
  quotedModalLabel: string;
  colMarket: string;
  colQuoted: string;
  colDistance: string;
  colTransport: string;
  colNet: string;

  sellDecisionTitle: string;
  sellDecisionSubtitle: string;
  quantityLabel: string;
  localMandiOption: string;
  bestNetMandiOption: string;
  directStartOption: string;
  grossValueLabel: string;
  estimatedNetLabel: string;
  sellDirectCta: string;

  earningsTitle: string;
  earningsSubtitle: string;
  platformFeeLabel: string;
  mandiColumn: string;
  directColumn: string;
  feeLabel: string;
  netDiffLabel: string;

  emptySearch: string;
  loadingText: string;
}

export const MARKET_STRINGS: Record<Lang, MarketUiStrings> = {
  ta: {
    backHome: 'முகப்பு',
    navWeather: 'வானிலை',
    navLeaf: 'இலை சோதனை',
    navMandi: 'மண்டி விலை',
    navDirect: 'நேரடி ஏலம்',

    eyebrow: 'உழவு 2.0 · மண்டி நுண்ணறிவு',
    pageTitle: 'ஸ்மார்ட் விவசாய சந்தை விலை & பகுப்பாய்வு',
    pageSubtitle: 'தமிழ்நாடு சந்தைகளின் மாதிரி விலை ஒப்பீடு, 90 நாள் போக்கு & விற்பனை வழிகாட்டி',
    demoBannerTitle: 'மாதிரித் தரவு — நேரடி சந்தை விலை அல்ல',
    demoBannerBody:
      'சோதனை மற்றும் செயல் விளக்கத்திற்கான உருவகப்படுத்தப்பட்ட மாதிரி விலைகள் (AGMARKNET நேரடி விலை அல்ல).',

    tabOverview: 'விலை & போக்கு',
    tabCompare: 'சந்தை ஒப்பீடு',
    tabDecisions: 'விற்பனை & வருமானம்',

    searchPlaceholder: 'விளைபொருள் தேடு (எ.கா. தக்காளி, நெல்)…',
    allCategories: 'அனைத்தும்',
    categories: {
      grain: 'தானியங்கள்',
      vegetable: 'காய்கறிகள்',
      fruit_plantation: 'பழம் & எண்ணெய்',
      cash_spice: 'பணப்பயிர் & மசாலா',
    },

    selectMandiLabel: 'சந்தை தேர்வு',
    indicativeModalLabel: 'மாதிரி சந்தை விலை',
    minPriceLabel: 'குறைந்தபட்சம்',
    maxPriceLabel: 'அதிகபட்சம்',
    prevSessionLabel: 'முந்தைய அமர்வு',
    activityLabel: 'வரத்து நிலை',
    updatedLabel: 'பட்டியல் தேதி',
    activityLevels: {
      high: 'அதிக வரத்து',
      moderate: 'மிதமான வரத்து',
      steady: 'சீரான வரத்து',
    },
    dataOriginLabel: 'ஆதாரம்: உருவகப்படுத்தப்பட்ட மாதிரித் தரவு',

    chartTitle: 'விலை வரலாறு & போக்கு',
    ranges: {
      '7d': '7 நாட்கள்',
      '30d': '30 நாட்கள்',
      '90d': '90 நாட்கள்',
    },
    periodHigh: 'உச்சம்',
    periodLow: 'குறைவு',
    periodAvg: 'சராசரி',
    periodChange: 'மாற்றம்',
    volatilityLabel: 'ஏற்ற இறக்கம்',
    volatilityLevels: {
      low: 'குறைவு',
      moderate: 'மிதமானது',
      elevated: 'அதிகம்',
    },
    tapPointHint: 'புள்ளியைத் தட்டினால் தேதி வாரியான மாதிரி விலையைப் பார்க்கலாம்',

    brainTitle: 'உழவு சந்தை மூளை (Market Brain)',
    brainSubtitle: 'மாதிரி விலை மற்றும் வரம்பு அடிப்படையிலான விதிமுறை நுண்ணறிவுகள்',

    comparisonTitle: '8 தமிழ்நாடு சந்தைகள் ஒப்பீடு',
    comparisonSubtitle: 'தூரம் மற்றும் போக்குவரத்துச் செலவிற்குப் பிறகான நிகர மதிப்பு ஒப்பீடு',
    highestQuotedTag: 'அதிக விலை',
    lowestQuotedTag: 'குறைந்த விலை',
    bestNetTag: 'சிறந்த நிகரம்',
    priceSpreadLabel: 'விலை இடைவெளி',
    distanceInputLabel: 'உங்கள் சந்தை தூரம் (கி.மீ)',
    distanceUnitKm: 'கி.மீ',
    transportEstimateLabel: 'மாதிரி போக்குவரத்து',
    netRealizationLabel: 'மதிப்பிடப்பட்ட நிகரம்',
    quotedModalLabel: 'மாதிரி விலை',
    colMarket: 'சந்தை',
    colQuoted: 'மாதிரி விலை',
    colDistance: 'தூரம்',
    colTransport: 'போக்குவரத்து',
    colNet: 'நிகர மதிப்பு',

    sellDecisionTitle: 'இப்போது விற்கலாமா? — முடிவு வழிகாட்டி',
    sellDecisionSubtitle: 'மண்டி நிகர வருமானம் vs உழவு நேரடி ஏல தொடக்க விலை (உத்தரவாதம் இல்லை)',
    quantityLabel: 'அளவு (யூனிட்)',
    localMandiOption: 'தேர்ந்தெடுத்த சந்தை',
    bestNetMandiOption: 'சிறந்த நிகர சந்தை',
    directStartOption: 'உழவு நேரடி தொடக்கம்',
    grossValueLabel: 'மொத்த மதிப்பு',
    estimatedNetLabel: 'மதிப்பிடப்பட்ட நிகரம்',
    sellDirectCta: 'உழவு நேரடி ஏலத்தில் பட்டியலிடு →',

    earningsTitle: 'விவசாயி வருமான ஒப்பீட்டாளர் (Simulator)',
    earningsSubtitle: 'மண்டி விற்பனை vs நேரடி ஏலம் (உருவகப்படுத்தப்பட்ட மதிப்பீடு)',
    platformFeeLabel: 'நேரடி சேவைக் கட்டணம் (%)',
    mandiColumn: 'மண்டி விற்பனை',
    directColumn: 'உழவு நேரடி ஏலம்',
    feeLabel: 'சேவைக் கட்டணம்',
    netDiffLabel: 'மதிப்பிடப்பட்ட வித்தியாசம்',

    emptySearch: 'தேடிய விளைபொருள் கிடைக்கவில்லை.',
    loadingText: 'மாதிரி சந்தை விலை ஏற்றப்படுகிறது…',
  },
  en: {
    backHome: 'Home',
    navWeather: 'Weather',
    navLeaf: 'Leaf Scan',
    navMandi: 'Mandi',
    navDirect: 'Direct',

    eyebrow: 'UZHAVU 2.0 · MANDI INTELLIGENCE',
    pageTitle: 'Smart Agricultural Market Prices & Insights',
    pageSubtitle: 'Tamil Nadu demo mandi comparison, 90-day trend charts & net realization tools',
    demoBannerTitle: 'DEMO DATA — NOT LIVE MARKET PRICES',
    demoBannerBody:
      'Simulated demonstration records for evaluation only — not verified live AGMARKNET quotations.',

    tabOverview: 'Overview & Charts',
    tabCompare: 'Compare 8 Mandis',
    tabDecisions: 'Sell Decision & Net',

    searchPlaceholder: 'Search commodity (e.g. Tomato, Paddy)…',
    allCategories: 'All',
    categories: {
      grain: 'Grains',
      vegetable: 'Vegetables',
      fruit_plantation: 'Fruits & Oils',
      cash_spice: 'Cash & Spices',
    },

    selectMandiLabel: 'Selected Mandi',
    indicativeModalLabel: 'Indicative Modal Price',
    minPriceLabel: 'Min Price',
    maxPriceLabel: 'Max Price',
    prevSessionLabel: 'Prev Session',
    activityLabel: 'Market Activity',
    updatedLabel: 'Session Date',
    activityLevels: {
      high: 'High Arrivals',
      moderate: 'Moderate Activity',
      steady: 'Steady Activity',
    },
    dataOriginLabel: 'Source: Simulated demonstration data',

    chartTitle: 'Price History & Trend Intelligence',
    ranges: {
      '7d': '7D',
      '30d': '30D',
      '90d': '90D',
    },
    periodHigh: 'High',
    periodLow: 'Low',
    periodAvg: 'Avg',
    periodChange: 'Change',
    volatilityLabel: 'Volatility',
    volatilityLevels: {
      low: 'Low',
      moderate: 'Moderate',
      elevated: 'Elevated',
    },
    tapPointHint: 'Tap any point to inspect recorded demo min/modal/max prices',

    brainTitle: 'Uzhavu Market Brain',
    brainSubtitle: 'Deterministic rule-based market insights from sample data',

    comparisonTitle: '8-Mandi Price & Net Comparison',
    comparisonSubtitle: 'Estimated net realization after distance & transport assumptions',
    highestQuotedTag: 'Highest Quote',
    lowestQuotedTag: 'Lowest Quote',
    bestNetTag: 'Best Est. Net',
    priceSpreadLabel: 'Cross-Mandi Spread',
    distanceInputLabel: 'Distance to selected mandi (km)',
    distanceUnitKm: 'km',
    transportEstimateLabel: 'Est. Transport',
    netRealizationLabel: 'Est. Net / Unit',
    quotedModalLabel: 'Demo Modal',
    colMarket: 'Market',
    colQuoted: 'Quote',
    colDistance: 'Dist.',
    colTransport: 'Transport',
    colNet: 'Est. Net',

    sellDecisionTitle: 'Should I Sell Now? — Decision Assistant',
    sellDecisionSubtitle: 'Compares mandi quotes, trends & direct auction opening guidance (never guaranteed)',
    quantityLabel: 'Lot Quantity',
    localMandiOption: 'Selected Mandi',
    bestNetMandiOption: 'Best Net Mandi',
    directStartOption: 'Direct Auction Start',
    grossValueLabel: 'Gross Value',
    estimatedNetLabel: 'Est. Net',
    sellDirectCta: 'List in Uzhavu Direct Auction →',

    earningsTitle: 'Farmer Earnings Simulator',
    earningsSubtitle: 'Transparent gross vs transport & explicit fee assumptions (simulated)',
    platformFeeLabel: 'Direct Fee Assumption (%)',
    mandiColumn: 'Selected Mandi Sale',
    directColumn: 'Uzhavu Direct Auction',
    feeLabel: 'Platform Fee',
    netDiffLabel: 'Simulated Difference',

    emptySearch: 'No matching commodities found.',
    loadingText: 'Loading simulated mandi dataset…',
  },
};
