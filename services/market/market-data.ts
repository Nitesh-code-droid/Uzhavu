import type {
  Bilingual,
  CommodityId,
  CommodityInfo,
  MandiId,
  MandiMarketInfo,
  MandiPriceRecord,
  MarketActivityLevel,
  MarketDataProvider,
  PriceHistoryPoint,
} from './market-types';

export const DEMO_DATASET_LABEL: Bilingual = {
  ta: 'மாதிரித் தரவு (நேரடி சந்தை விலை அல்ல)',
  en: 'DEMO DATA — Simulated sample records (NOT live market prices)',
};

export const DEMO_SESSION_DATE = '2026-12-19';

/** All 14 supported Indian agricultural commodities with Tamil & English metadata. */
export const COMMODITIES: CommodityInfo[] = [
  {
    id: 'paddy',
    category: 'grain',
    name: { ta: 'நெல்', en: 'Paddy' },
    unitLabel: { ta: '₹/குவிண்டால்', en: '₹/quintal' },
    unitCode: 'quintal',
    baseModalInr: 2340,
    spreadPct: 0.08,
    seasonalNote: {
      ta: 'சம்பா மற்றும் குறுவை அறுவடை வரத்து காரணமாக ஈரப்பத அடிப்படையில் விலை மாறுபடலாம்.',
      en: 'Sample indicative spread reflects moisture and variety differences across harvest arrivals.',
    },
    keywords: ['paddy', 'nel', 'நெல்', 'rice', 'grain', 'ponni'],
  },
  {
    id: 'rice',
    category: 'grain',
    name: { ta: 'அரிசி', en: 'Rice' },
    unitLabel: { ta: '₹/குவிண்டால்', en: '₹/quintal' },
    unitCode: 'quintal',
    baseModalInr: 4850,
    spreadPct: 0.1,
    seasonalNote: {
      ta: 'பழைய அரிசி மற்றும் ரகத்தைப் பொறுத்து சந்தை விலை மாறும் (மாதிரித் தரவு).',
      en: 'Demo range reflects grain age and milling grade variations across Tamil Nadu markets.',
    },
    keywords: ['rice', 'arisi', 'அரிசி', 'ponni', 'grain'],
  },
  {
    id: 'tomato',
    category: 'vegetable',
    name: { ta: 'தக்காளி', en: 'Tomato' },
    unitLabel: { ta: '₹/குவிண்டால்', en: '₹/quintal' },
    unitCode: 'quintal',
    baseModalInr: 2650,
    spreadPct: 0.22,
    seasonalNote: {
      ta: 'அறுவடை வரத்து மற்றும் மழை நிலைமைகளால் குறுகிய கால விலை ஏற்ற இறக்கம் காணப்படுகிறது.',
      en: 'Demo series illustrates short-term price sensitivity to daily arrivals and transit.',
    },
    keywords: ['tomato', 'thakkali', 'தக்காளி', 'vegetable'],
  },
  {
    id: 'onion',
    category: 'vegetable',
    name: { ta: 'வெங்காயம்', en: 'Onion' },
    unitLabel: { ta: '₹/குவிண்டால்', en: '₹/quintal' },
    unitCode: 'quintal',
    baseModalInr: 3200,
    spreadPct: 0.18,
    seasonalNote: {
      ta: 'பெல்லாரி மற்றும் சின்ன வெங்காயம் தரம் சார்ந்து விலை வேறுபடும் (மாதிரித் தகவல்).',
      en: 'Demo spread shows size-grade variation between standard cured lots and smaller grades.',
    },
    keywords: ['onion', 'vengayam', 'வெங்காயம்', 'small onion', 'bellary'],
  },
  {
    id: 'banana',
    category: 'fruit_plantation',
    name: { ta: 'வாழை', en: 'Banana' },
    unitLabel: { ta: '₹/குவிண்டால்', en: '₹/quintal' },
    unitCode: 'quintal',
    baseModalInr: 2950,
    spreadPct: 0.15,
    seasonalNote: {
      ta: 'பூவன், கற்பூரவள்ளி, ஏலக்கி ரகங்களுக்கு ஏற்றவாறு விலை மாறும்.',
      en: 'Demo spread spans cultivar tiers and bunch uniformity across Delta and western belts.',
    },
    keywords: ['banana', 'vazhai', 'வாழை', 'fruit', 'poovan'],
  },
  {
    id: 'coconut',
    category: 'fruit_plantation',
    name: { ta: 'தேங்காய்', en: 'Coconut' },
    unitLabel: { ta: '₹/100 காய்', en: '₹/100 nuts' },
    unitCode: '100_nuts',
    baseModalInr: 1850,
    spreadPct: 0.12,
    seasonalNote: {
      ta: 'கொப்பரை தேவை மற்றும் தேங்காய் பருமன் அடிப்படையில் மாதிரி விலை கணிக்கப்பட்டுள்ளது.',
      en: 'Demo benchmark fluctuates with kernel weight and regional oil-mill demand.',
    },
    keywords: ['coconut', 'thengai', 'தேங்காய்', 'copra'],
  },
  {
    id: 'groundnut',
    category: 'fruit_plantation',
    name: { ta: 'நிலக்கடலை', en: 'Groundnut' },
    unitLabel: { ta: '₹/குவிண்டால்', en: '₹/quintal' },
    unitCode: 'quintal',
    baseModalInr: 6450,
    spreadPct: 0.11,
    seasonalNote: {
      ta: 'உலர்ந்த விதை மற்றும் எண்ணெய் சத்து அடிப்படையில் மாதிரி சந்தை மதிப்பு.',
      en: 'Demo indicative range depends on kernel dryness and shell cleanliness.',
    },
    keywords: ['groundnut', 'peanut', 'nilakkadalai', 'நிலக்கடலை'],
  },
  {
    id: 'sugarcane',
    category: 'cash_spice',
    name: { ta: 'கரும்பு', en: 'Sugarcane' },
    unitLabel: { ta: '₹/டன்', en: '₹/tonne' },
    unitCode: 'tonne',
    baseModalInr: 3150,
    spreadPct: 0.06,
    seasonalNote: {
      ta: 'சர்க்கரை கட்டுமானம் மற்றும் வெல்ல ஆலை தேவையைப் பொறுத்த மாதிரி விலை.',
      en: 'Demo range reflects cane recovery benchmarks and jaggery unit off-take.',
    },
    keywords: ['sugarcane', 'karumbu', 'கரும்பு', 'jaggery'],
  },
  {
    id: 'cotton',
    category: 'cash_spice',
    name: { ta: 'பருத்தி', en: 'Cotton' },
    unitLabel: { ta: '₹/குவிண்டால்', en: '₹/quintal' },
    unitCode: 'quintal',
    baseModalInr: 7250,
    spreadPct: 0.09,
    seasonalNote: {
      ta: 'நார் நீளம் மற்றும் ஈரப்பதம் அடிப்படையில் மாதிரி விலைகள் வேறுபடும்.',
      en: 'Demo spread corresponds to staple length and lint moisture grades.',
    },
    keywords: ['cotton', 'paruthi', 'பருத்தி', 'kapas'],
  },
  {
    id: 'turmeric',
    category: 'cash_spice',
    name: { ta: 'மஞ்சள்', en: 'Turmeric' },
    unitLabel: { ta: '₹/குவிண்டால்', en: '₹/quintal' },
    unitCode: 'quintal',
    baseModalInr: 13800,
    spreadPct: 0.12,
    seasonalNote: {
      ta: 'விரலி மற்றும் கிழங்கு ரகங்கள், மெருகேற்றம் சார்ந்த மாதிரி சந்தை நிலவரம்.',
      en: 'Demo prices reflect finger vs bulb curing quality across spice trading centres.',
    },
    keywords: ['turmeric', 'manjal', 'மஞ்சள்', 'erode', 'spice'],
  },
  {
    id: 'maize',
    category: 'grain',
    name: { ta: 'மக்காச்சோளம்', en: 'Maize' },
    unitLabel: { ta: '₹/குவிண்டால்', en: '₹/quintal' },
    unitCode: 'quintal',
    baseModalInr: 2280,
    spreadPct: 0.09,
    seasonalNote: {
      ta: 'தீவன ஆலை தேவை மற்றும் தானிய ஈரப்பதம் சார்ந்த மாதிரி விலை.',
      en: 'Demo benchmark aligns with feed-mill off-take and standard dried grain lots.',
    },
    keywords: ['maize', 'corn', 'makkacholam', 'மக்காச்சோளம்'],
  },
  {
    id: 'brinjal',
    category: 'vegetable',
    name: { ta: 'கத்திரிக்காய்', en: 'Brinjal' },
    unitLabel: { ta: '₹/குவிண்டால்', en: '₹/quintal' },
    unitCode: 'quintal',
    baseModalInr: 2450,
    spreadPct: 0.18,
    seasonalNote: {
      ta: 'உள்ளூர் அறுவடை வரத்து மற்றும் மென்மைத் தரம் சார்ந்த தினசரி மாறுபாடு.',
      en: 'Demo spread shows local tender-grade differences across morning arrivals.',
    },
    keywords: ['brinjal', 'eggplant', 'kathirikkai', 'கத்திரிக்காய்'],
  },
  {
    id: 'green_chilli',
    category: 'vegetable',
    name: { ta: 'பச்சை மிளகாய்', en: 'Green Chilli' },
    unitLabel: { ta: '₹/குவிண்டால்', en: '₹/quintal' },
    unitCode: 'quintal',
    baseModalInr: 4100,
    spreadPct: 0.17,
    seasonalNote: {
      ta: 'காரம் மற்றும் வண்ணத் தன்மை அடிப்படையில் மாதிரி சந்தை நிலவரம்.',
      en: 'Demo spread reflects pod freshness and regional retail demand.',
    },
    keywords: ['chilli', 'green chilli', 'milagai', 'பச்சை மிளகாய்'],
  },
  {
    id: 'potato',
    category: 'vegetable',
    name: { ta: 'உருளைக்கிழங்கு', en: 'Potato' },
    unitLabel: { ta: '₹/குவிண்டால்', en: '₹/quintal' },
    unitCode: 'quintal',
    baseModalInr: 2780,
    spreadPct: 0.11,
    seasonalNote: {
      ta: 'குளிர்பதனக் கிடங்கு இருப்பு மற்றும் மலைப்பகுதி வரத்து சார்ந்த மாதிரி விலை.',
      en: 'Demo pricing illustrates hill-produce arrivals alongside cold-storage stock.',
    },
    keywords: ['potato', 'urulai', 'உருளைக்கிழங்கு'],
  },
];

/** Eight major Tamil Nadu agricultural market centres. */
export const MANDI_MARKETS: MandiMarketInfo[] = [
  {
    id: 'koyambedu',
    name: { ta: 'கோயம்பேடு', en: 'Koyambedu' },
    district: { ta: 'சென்னை', en: 'Chennai' },
    state: { ta: 'தமிழ்நாடு', en: 'Tamil Nadu' },
    coordinates: { lat: 13.0694, lon: 80.1948 },
    activity: 'high',
    specialtyNote: {
      ta: 'பெரிய மொத்த காய்கறி மற்றும் பழ சந்தை',
      en: 'Major wholesale fruit & vegetable terminal',
    },
  },
  {
    id: 'oddanchatram',
    name: { ta: 'ஒட்டன்சத்திரம்', en: 'Oddanchatram' },
    district: { ta: 'திண்டுக்கல்', en: 'Dindigul' },
    state: { ta: 'தமிழ்நாடு', en: 'Tamil Nadu' },
    coordinates: { lat: 10.4833, lon: 77.75 },
    activity: 'high',
    specialtyNote: {
      ta: 'தென் தமிழகத்தின் முக்கிய காய்கறி மையம்',
      en: 'Key southern Tamil Nadu vegetable trading hub',
    },
  },
  {
    id: 'dindigul',
    name: { ta: 'திண்டுக்கல்', en: 'Dindigul' },
    district: { ta: 'திண்டுக்கல்', en: 'Dindigul' },
    state: { ta: 'தமிழ்நாடு', en: 'Tamil Nadu' },
    coordinates: { lat: 10.3624, lon: 77.9695 },
    activity: 'moderate',
    specialtyNote: {
      ta: 'வெங்காயம், நிலக்கடலை மற்றும் தானிய சந்தை',
      en: 'Onion, groundnut, and regional produce mandi',
    },
  },
  {
    id: 'madurai',
    name: { ta: 'மதுரை', en: 'Madurai' },
    district: { ta: 'மதுரை', en: 'Madurai' },
    state: { ta: 'தமிழ்நாடு', en: 'Tamil Nadu' },
    coordinates: { lat: 9.9252, lon: 78.1198 },
    activity: 'high',
    specialtyNote: {
      ta: 'தென் மாவட்ட வாழை, நெல் மற்றும் மசாலா சந்தை',
      en: 'Southern regional centre for banana, paddy & spices',
    },
  },
  {
    id: 'coimbatore',
    name: { ta: 'கோயம்புத்தூர்', en: 'Coimbatore' },
    district: { ta: 'கோயம்புத்தூர்', en: 'Coimbatore' },
    state: { ta: 'தமிழ்நாடு', en: 'Tamil Nadu' },
    coordinates: { lat: 11.0168, lon: 76.9558 },
    activity: 'high',
    specialtyNote: {
      ta: 'கொங்கு மண்டல தேங்காய், பருத்தி, மஞ்சள் & காய்கறி',
      en: 'Kongu belt hub for coconut, cotton, turmeric & vegetables',
    },
  },
  {
    id: 'thanjavur',
    name: { ta: 'தஞ்சாவூர்', en: 'Thanjavur' },
    district: { ta: 'தஞ்சாவூர்', en: 'Thanjavur' },
    state: { ta: 'தமிழ்நாடு', en: 'Tamil Nadu' },
    coordinates: { lat: 10.787, lon: 79.1378 },
    activity: 'high',
    specialtyNote: {
      ta: 'காவிரி டெல்டா நெல், அரிசி மற்றும் கரும்பு மையம்',
      en: 'Cauvery Delta paddy, rice & cane market hub',
    },
  },
  {
    id: 'salem',
    name: { ta: 'சேலம்', en: 'Salem' },
    district: { ta: 'சேலம்', en: 'Salem' },
    state: { ta: 'தமிழ்நாடு', en: 'Tamil Nadu' },
    coordinates: { lat: 11.6643, lon: 78.146 },
    activity: 'moderate',
    specialtyNote: {
      ta: 'மஞ்சள், மக்காச்சோளம் மற்றும் மரவள்ளி / காய்கறி',
      en: 'Turmeric, maize & agricultural trading centre',
    },
  },
  {
    id: 'tiruchirappalli',
    name: { ta: 'திருச்சிராப்பள்ளி', en: 'Tiruchirappalli' },
    district: { ta: 'திருச்சிராப்பள்ளி', en: 'Tiruchirappalli' },
    state: { ta: 'தமிழ்நாடு', en: 'Tamil Nadu' },
    coordinates: { lat: 10.7905, lon: 78.7047 },
    activity: 'moderate',
    specialtyNote: {
      ta: 'மத்திய தமிழக வாழை, நெல் மற்றும் வெங்காய சந்தை',
      en: 'Central Tamil Nadu banana, paddy & onion market',
    },
  },
];

/**
 * Market bias factor per commodity/mandi so regional price differentials are realistic
 * (e.g., higher transit cost markets like Koyambedu slightly elevated vs production centres).
 */
const MARKET_MULTIPLIER: Record<MandiId, number> = {
  koyambedu: 1.07,
  oddanchatram: 0.96,
  dindigul: 0.97,
  madurai: 1.01,
  coimbatore: 1.04,
  thanjavur: 0.95,
  salem: 0.99,
  tiruchirappalli: 1.0,
};

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function isoDaysBefore(endIso: string, daysAgo: number): string {
  const base = new Date(`${endIso}T00:00:00Z`);
  base.setUTCDate(base.getUTCDate() - daysAgo);
  return base.toISOString().slice(0, 10);
}

function buildDeterministicHistory(
  commodity: CommodityInfo,
  market: MandiMarketInfo,
): PriceHistoryPoint[] {
  const seed = hashSeed(`${commodity.id}:${market.id}`);
  const mFactor = MARKET_MULTIPLIER[market.id];

  // Commodity-specific directional wave so different crops show distinct trend shapes
  const trendSlope = ((seed % 19) - 8) / 1000; // between -0.008 and +0.010 per week
  const amp = commodity.spreadPct * 0.55;
  const phase = (seed % 360) * (Math.PI / 180);

  const points: PriceHistoryPoint[] = [];
  for (let daysAgo = 89; daysAgo >= 0; daysAgo -= 1) {
    const idx = 89 - daysAgo;
    const wave =
      Math.sin(idx * 0.21 + phase) * amp * 0.65 +
      Math.cos(idx * 0.08 + phase * 0.5) * amp * 0.35;
    const drift = (idx - 45) * trendSlope * 0.22;
    const modalRaw = commodity.baseModalInr * mFactor * (1 + wave + drift);
    const modalPrice = Math.max(200, Math.round(modalRaw / 10) * 10);
    const halfBand = Math.max(40, Math.round((modalPrice * commodity.spreadPct * 0.52) / 10) * 10);
    const minPrice = Math.max(150, modalPrice - halfBand);
    const maxPrice = modalPrice + halfBand;

    points.push({
      date: isoDaysBefore(DEMO_SESSION_DATE, daysAgo),
      minPrice,
      maxPrice,
      modalPrice,
    });
  }
  return points;
}

function resolveActivity(commodity: CommodityInfo, market: MandiMarketInfo): MarketActivityLevel {
  if (market.id === 'koyambedu' && commodity.category === 'vegetable') return 'high';
  if (market.id === 'oddanchatram' && commodity.category === 'vegetable') return 'high';
  if (market.id === 'thanjavur' && (commodity.id === 'paddy' || commodity.id === 'rice')) return 'high';
  if (market.id === 'coimbatore' && (commodity.id === 'coconut' || commodity.id === 'turmeric')) return 'high';
  return market.activity;
}

const DEMO_RECORDS_CACHE: MandiPriceRecord[] = (() => {
  const list: MandiPriceRecord[] = [];
  for (const commodity of COMMODITIES) {
    for (const market of MANDI_MARKETS) {
      const history90d = buildDeterministicHistory(commodity, market);
      const latest = history90d[history90d.length - 1];
      const prev = history90d[history90d.length - 2] ?? latest;
      list.push({
        id: `${commodity.id}-${market.id}-${DEMO_SESSION_DATE}`,
        commodityId: commodity.id,
        marketId: market.id,
        district: market.district,
        state: market.state,
        minPrice: latest.minPrice,
        maxPrice: latest.maxPrice,
        modalPrice: latest.modalPrice,
        previousModalPrice: prev.modalPrice,
        unitLabel: commodity.unitLabel,
        date: latest.date,
        marketActivity: resolveActivity(commodity, market),
        isDemo: true,
        dataSourceLabel: DEMO_DATASET_LABEL,
        history90d,
      });
    }
  }
  return list;
})();

export function getCommodityById(id: string | undefined): CommodityInfo {
  return COMMODITIES.find((c) => c.id === id) ?? COMMODITIES[2]; // default tomato
}

export function getMandiById(id: string | undefined): MandiMarketInfo {
  return MANDI_MARKETS.find((m) => m.id === id) ?? MANDI_MARKETS[1]; // default oddanchatram
}

export class DemoMarketDataProvider implements MarketDataProvider {
  readonly isDemo = true;
  readonly sourceLabel = DEMO_DATASET_LABEL;

  async getCommodities(): Promise<CommodityInfo[]> {
    return COMMODITIES;
  }

  async getMandiMarkets(): Promise<MandiMarketInfo[]> {
    return MANDI_MARKETS;
  }

  async getRecordsForCommodity(commodityId: CommodityId): Promise<MandiPriceRecord[]> {
    return DEMO_RECORDS_CACHE.filter((r) => r.commodityId === commodityId);
  }

  async getAllLatestRecords(): Promise<MandiPriceRecord[]> {
    return DEMO_RECORDS_CACHE;
  }
}

export const defaultMarketDataProvider: MarketDataProvider = new DemoMarketDataProvider();
