export type Bilingual = {
  ta: string;
  en: string;
};

export type CommodityId =
  | 'paddy'
  | 'rice'
  | 'tomato'
  | 'onion'
  | 'banana'
  | 'coconut'
  | 'groundnut'
  | 'sugarcane'
  | 'cotton'
  | 'turmeric'
  | 'maize'
  | 'brinjal'
  | 'green_chilli'
  | 'potato';

export type CommodityCategory = 'grain' | 'vegetable' | 'fruit_plantation' | 'cash_spice';

export type MandiId =
  | 'koyambedu'
  | 'oddanchatram'
  | 'dindigul'
  | 'madurai'
  | 'coimbatore'
  | 'thanjavur'
  | 'salem'
  | 'tiruchirappalli';

export type MarketActivityLevel = 'high' | 'moderate' | 'steady';
export type HistoryRange = '7d' | '30d' | '90d';
export type VolatilityLevel = 'low' | 'moderate' | 'elevated';

export interface CommodityInfo {
  id: CommodityId;
  category: CommodityCategory;
  name: Bilingual;
  unitLabel: Bilingual;
  unitCode: 'quintal' | 'tonne' | '100_nuts';
  /** Typical benchmark modal range in INR per unit (used to anchor demo history). */
  baseModalInr: number;
  spreadPct: number;
  seasonalNote: Bilingual;
  keywords: string[];
}

export interface MandiMarketInfo {
  id: MandiId;
  name: Bilingual;
  district: Bilingual;
  state: Bilingual;
  coordinates: { lat: number; lon: number };
  activity: MarketActivityLevel;
  specialtyNote: Bilingual;
}

export interface PriceHistoryPoint {
  date: string; // YYYY-MM-DD
  minPrice: number;
  maxPrice: number;
  modalPrice: number;
}

export interface MandiPriceRecord {
  id: string;
  commodityId: CommodityId;
  marketId: MandiId;
  district: Bilingual;
  state: Bilingual;
  minPrice: number;
  maxPrice: number;
  modalPrice: number;
  previousModalPrice: number;
  unitLabel: Bilingual;
  date: string;
  marketActivity: MarketActivityLevel;
  isDemo: true;
  dataSourceLabel: Bilingual;
  history90d: PriceHistoryPoint[];
}

export interface MandiComparisonRow {
  market: MandiMarketInfo;
  record: MandiPriceRecord;
  sessionChangePct: number;
  distanceKm: number | null;
  estimatedTransportCostInr: number | null;
  estimatedNetPerUnit: number;
  spreadFromLowest: number;
  isHighestQuoted: boolean;
  isLowestQuoted: boolean;
  isBestNetAfterTransport: boolean;
}

export interface MandiComparisonSummary {
  commodity: CommodityInfo;
  rows: MandiComparisonRow[];
  highestQuotedRow: MandiComparisonRow;
  lowestQuotedRow: MandiComparisonRow;
  bestNetRow: MandiComparisonRow;
  priceSpread: number;
  transportRatePerKmPerUnit: number;
  fartherHigherCaution: Bilingual | null;
}

export interface PriceHistoryStats {
  range: HistoryRange;
  points: PriceHistoryPoint[];
  high: number;
  low: number;
  average: number;
  latestModal: number;
  pctChange: number;
  volatilityPct: number;
  volatilityLevel: VolatilityLevel;
}

export interface MarketBrainInsight {
  id: string;
  kind: 'trend' | 'comparison' | 'volatility' | 'selling_consideration' | 'activity';
  severity: 'info' | 'attention';
  title: Bilingual;
  explanation: Bilingual;
  supportingMetric: string;
}

export interface SellDecisionComparison {
  commodity: CommodityInfo;
  quantityUnits: number;
  selectedMarketName: Bilingual;
  selectedMandiGross: number;
  selectedMandiNet: number;
  bestNetMandiName: Bilingual;
  bestMandiGross: number;
  bestMandiNet: number;
  auctionSuggestedStartPerUnit: number;
  auctionRangeLowPerUnit: number;
  auctionRangeHighPerUnit: number;
  auctionExpectedGrossAtStart: number;
  trend30dPct: number;
  volatilityLevel: VolatilityLevel;
  summaryGuidance: Bilingual;
  uncertaintyDisclaimer: Bilingual;
}

export interface EarningsSimulationInput {
  commodity: CommodityInfo;
  quantityUnits: number;
  mandiPricePerUnit: number;
  auctionPricePerUnit: number;
  mandiTransportCostInr: number;
  auctionTransportCostInr: number;
  explicitMarketplaceFeePct: number;
}

export interface EarningsSimulationResult {
  commodity: CommodityInfo;
  quantityUnits: number;
  mandiGross: number;
  mandiTransport: number;
  mandiNet: number;
  auctionGross: number;
  auctionFee: number;
  auctionTransport: number;
  auctionNet: number;
  netDifference: number;
  assumptionsNote: Bilingual;
}

/**
 * Pluggable data provider contract so verified live feeds (e.g. AGMARKNET)
 * can replace the simulated demo provider cleanly without rewriting UI code.
 */
export interface MarketDataProvider {
  readonly isDemo: boolean;
  readonly sourceLabel: Bilingual;
  getCommodities(): Promise<CommodityInfo[]>;
  getMandiMarkets(): Promise<MandiMarketInfo[]>;
  getRecordsForCommodity(commodityId: CommodityId): Promise<MandiPriceRecord[]>;
  getAllLatestRecords(): Promise<MandiPriceRecord[]>;
}
