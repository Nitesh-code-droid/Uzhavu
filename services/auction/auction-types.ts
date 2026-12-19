import type { Bilingual, CommodityId, MandiId } from '../market';

export type MarketplaceRole = 'farmer' | 'buyer';
export type AuctionStatus = 'live' | 'upcoming' | 'completed';
export type FarmerQualityGrade = 'A' | 'B' | 'C';

export type QualityChecklistKey =
  | 'clean_uniform'
  | 'minimal_blemish'
  | 'fresh_harvest'
  | 'sorted_lot';

export type PickupPreference = 'farm_pickup' | 'mandi_drop' | 'buyer_arranged';
export type ContactPreference = 'app_demo' | 'phone_demo';

export interface AuctionBid {
  id: string;
  auctionId: string;
  bidderName: string;
  bidderLocation: string;
  bidderType: 'demo_participant' | 'you_demo';
  amountPerUnit: number;
  timestamp: string;
  isSimulated: true;
}

export interface ProduceQualityAssessment {
  hasPhoto: boolean;
  imageQualityOk: boolean;
  imageWidth?: number;
  imageHeight?: number;
  visualObservations: Bilingual[];
  checklist: QualityChecklistKey[];
  farmerConfirmedGrade: FarmerQualityGrade;
  confidenceLabel: Bilingual;
  uncertaintyNotice: Bilingual;
}

export interface AuctionPriceAdvisorResult {
  commodityId: CommodityId;
  referenceMandiId: MandiId;
  referenceMandiName: Bilingual;
  mandiMinPrice: number;
  mandiModalPrice: number;
  mandiMaxPrice: number;
  indicativeRangeLow: number;
  indicativeRangeHigh: number;
  suggestedStartingBid: number;
  minIncrementSuggested: number;
  expectedGrossAtSuggested: number;
  estimatedNetAfterAssumedTransport: number;
  calculationExplanation: Bilingual;
  disclaimer: Bilingual;
}

export interface AuctionListing {
  id: string;
  isDemo: true;
  title: Bilingual;
  commodityId: CommodityId;
  imageUri: string | null;
  quantityUnits: number;
  unitLabel: Bilingual;
  harvestDate: string;
  locationName: string;
  district: string;
  description: string;
  quality: ProduceQualityAssessment;
  referenceMandiId: MandiId;
  startingBidPerUnit: number;
  reservePricePerUnit: number | null;
  minBidIncrement: number;
  pickupPreference: PickupPreference;
  contactPreference: ContactPreference;
  sellerName: string;
  sellerVillage: string;
  status: AuctionStatus;
  startsAt: string;
  endsAt: string;
  bids: AuctionBid[];
  currentHighestBid: number;
  winningBid: AuctionBid | null;
  createdByFarmerDemo?: boolean;
}

export interface CreateAuctionDraft {
  commodityId: CommodityId;
  referenceMandiId: MandiId;
  imageUri: string | null;
  imageWidth?: number;
  imageHeight?: number;
  quantityUnits: number;
  harvestDate: string;
  locationName: string;
  district: string;
  description: string;
  checklist: QualityChecklistKey[];
  farmerConfirmedGrade: FarmerQualityGrade;
  startingBidPerUnit: number;
  reservePricePerUnit: number | null;
  durationMinutes: number;
  minBidIncrement: number;
  pickupPreference: PickupPreference;
  contactPreference: ContactPreference;
  sellerName: string;
}

export interface ReadinessFactor {
  key: string;
  label: Bilingual;
  points: number;
  maxPoints: number;
  met: boolean;
}

export interface ReadinessScoreResult {
  score: number;
  factors: ReadinessFactor[];
  note: Bilingual;
}

export interface AuctionBrainInsight {
  id: string;
  kind: 'demand' | 'reserve' | 'mandi_compare' | 'improvement';
  severity: 'info' | 'positive' | 'attention';
  title: Bilingual;
  detail: Bilingual;
}

export interface BidValidationResult {
  valid: boolean;
  reason?: Bilingual;
  minimumRequiredBid: number;
}

/**
 * Abstraction for real-time bidding transport so the local deterministic demo
 * simulator can later be replaced cleanly by WebSockets / managed realtime sync.
 */
export interface AuctionRealtimeTransport {
  readonly mode: 'demo_simulator' | 'websocket';
  start(): void;
  stop(): void;
}
