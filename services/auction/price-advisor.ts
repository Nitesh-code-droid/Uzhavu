import {
  defaultMarketDataProvider,
  getCommodityById,
  getMandiById,
  type CommodityId,
  type MandiId,
  type MandiPriceRecord,
} from '../market';

import type {
  AuctionBrainInsight,
  AuctionListing,
  AuctionPriceAdvisorResult,
  CreateAuctionDraft,
  FarmerQualityGrade,
  ProduceQualityAssessment,
  QualityChecklistKey,
  ReadinessFactor,
  ReadinessScoreResult,
} from './auction-types';

const GRADE_FACTOR: Record<FarmerQualityGrade, number> = {
  A: 1.03,
  B: 0.96,
  C: 0.88,
};

/**
 * Transparent AI-assisted visual checklist for harvested produce.
 * Note: Intentionally separate from the tomato leaf disease classifier—never makes
 * unsupported claims about internal ripeness, weight, or lab pesticide residue.
 */
export function buildProduceQualityAssessment(params: {
  hasPhoto: boolean;
  imageWidth?: number;
  imageHeight?: number;
  checklist: QualityChecklistKey[];
  farmerConfirmedGrade: FarmerQualityGrade;
}): ProduceQualityAssessment {
  const { hasPhoto, imageWidth, imageHeight, checklist, farmerConfirmedGrade } = params;
  const minDim = Math.min(imageWidth ?? 0, imageHeight ?? 0);
  const imageQualityOk = hasPhoto ? (minDim === 0 ? true : minDim >= 240) : false;

  const observations = [];
  if (!hasPhoto) {
    observations.push({
      ta: 'விளைபொருள் படம் இன்னும் சேர்க்கப்படவில்லை — தெளிவான பகல் வெளிச்சப் படத்தைச் சேர்க்கவும்.',
      en: 'No produce photo attached yet — add a clear daylight photo for buyer verification.',
    });
  } else if (imageQualityOk) {
    observations.push({
      ta: 'படத்தின் தெளிவுத்திறன் அடிப்படை ஆய்வுக்கும் வாங்குபவர் பார்வைக்கும் போதுமானதாக உள்ளது.',
      en: 'Photo resolution meets basic visual inspection checks for buyer preview.',
    });
  } else {
    observations.push({
      ta: 'படத்தின் அளவு சிறிதாக உள்ளது; முடிந்தால் நெருக்கமான தெளிவான படம் எடுக்கவும்.',
      en: 'Uploaded image resolution is small; consider retaking in brighter daylight.',
    });
  }

  observations.push({
    ta: `விவசாயி உறுதிப்படுத்திய தரம்: Grade ${farmerConfirmedGrade} (${checklist.length}/4 காட்சிச் சரிபார்ப்புகள்).`,
    en: `Farmer-confirmed Grade ${farmerConfirmedGrade} with ${checklist.length}/4 visual checklist items verified.`,
  });

  return {
    hasPhoto,
    imageQualityOk,
    imageWidth,
    imageHeight,
    visualObservations: observations,
    checklist,
    farmerConfirmedGrade,
    confidenceLabel: hasPhoto
      ? {
          ta: 'படம் + விவசாயி உறுதிப்படுத்தல்',
          en: 'Checklist + Farmer Confirmation',
        }
      : {
          ta: 'விவசாயி உறுதிப்படுத்தல் மட்டும்',
          en: 'Farmer Confirmation Only',
        },
    uncertaintyNotice: {
      ta: 'இலை நோய் AI-ஐ அறுவடைப் பொருள் தரப்படுத்தலாகப் பயன்படுத்தவில்லை. எடை, உள்தன்மை அல்லது பூச்சிக்கொல்லி எச்சத்தை சாதாரண படத்திலிருந்து கணிக்க இயலாது.',
      en: 'Disclosure: No lab grading or ripeness/residue testing is performed from photos. Leaf disease models are separate from harvested produce grading.',
    },
  };
}

/**
 * Uzhavu Price Advisor: derives indicative starting bid and range directly from
 * the shared Mandi Intelligence sample dataset.
 */
export async function computePriceAdvisor(params: {
  commodityId: CommodityId;
  referenceMandiId: MandiId;
  quantityUnits: number;
  grade: FarmerQualityGrade;
  assumedTransportInr?: number;
}): Promise<AuctionPriceAdvisorResult> {
  const { commodityId, referenceMandiId, quantityUnits, grade, assumedTransportInr = 250 } = params;
  const records = await defaultMarketDataProvider.getRecordsForCommodity(commodityId);
  return computePriceAdvisorFromRecords({
    commodityId,
    referenceMandiId,
    records,
    quantityUnits,
    grade,
    assumedTransportInr,
  });
}

export function computePriceAdvisorFromRecords(params: {
  commodityId: CommodityId;
  referenceMandiId: MandiId;
  records: MandiPriceRecord[];
  quantityUnits: number;
  grade: FarmerQualityGrade;
  assumedTransportInr?: number;
}): AuctionPriceAdvisorResult {
  const { commodityId, referenceMandiId, records, quantityUnits, grade, assumedTransportInr = 250 } = params;
  const commodity = getCommodityById(commodityId);
  const market = getMandiById(referenceMandiId);
  const record = records.find((r) => r.marketId === referenceMandiId) ?? records[0];

  const mandiMinPrice = record?.minPrice ?? Math.round(commodity.baseModalInr * 0.9);
  const mandiModalPrice = record?.modalPrice ?? commodity.baseModalInr;
  const mandiMaxPrice = record?.maxPrice ?? Math.round(commodity.baseModalInr * 1.1);

  const gradeFactor = GRADE_FACTOR[grade];
  const indicativeRangeLow = Math.max(100, Math.round((mandiMinPrice * gradeFactor) / 10) * 10);
  const indicativeRangeHigh = Math.round((mandiMaxPrice * gradeFactor) / 10) * 10;

  // Starting bid anchored at ~95% of grade-adjusted modal price to invite active bidding
  const suggestedStartingBid = Math.max(
    100,
    Math.round((mandiModalPrice * gradeFactor * 0.95) / 10) * 10,
  );
  const minIncrementSuggested =
    suggestedStartingBid >= 6000 ? 100 : suggestedStartingBid >= 2500 ? 50 : 25;

  const qty = Math.max(0.5, quantityUnits);
  const expectedGrossAtSuggested = Math.round(suggestedStartingBid * qty);
  const estimatedNetAfterAssumedTransport = Math.max(
    0,
    expectedGrossAtSuggested - Math.max(0, Math.round(assumedTransportInr)),
  );

  return {
    commodityId,
    referenceMandiId,
    referenceMandiName: market.name,
    mandiMinPrice,
    mandiModalPrice,
    mandiMaxPrice,
    indicativeRangeLow,
    indicativeRangeHigh,
    suggestedStartingBid,
    minIncrementSuggested,
    expectedGrossAtSuggested,
    estimatedNetAfterAssumedTransport,
    calculationExplanation: {
      ta: `${market.name.ta} சந்தையின் மாதிரி விலை ₹${mandiModalPrice} உடன் Grade ${grade} (${Math.round(gradeFactor * 100)}%) மற்றும் ஏல தொடக்கத் தள்ளுபடி (95%) அடிப்படையில் கணக்கிடப்பட்டது.`,
      en: `Calculated from ${market.name.en} demo modal benchmark (₹${mandiModalPrice}) adjusted for Grade ${grade} (${Math.round(gradeFactor * 100)}%) and a 95% competitive opening factor.`,
    },
    disclaimer: {
      ta: 'உருவகப்படுத்தப்பட்ட மாதிரி விலை வழிகாட்டி மட்டுமே — விற்பனை விலைக்கு உத்தரவாதம் இல்லை.',
      en: 'Simulated benchmark guidance derived from demo mandi records — never a guaranteed auction outcome.',
    },
  };
}

/**
 * Innovation C: Smart Auction Readiness Score
 * Measures completeness & benchmark alignment transparently (never predicts guaranteed sales).
 */
export function computeAuctionReadinessScore(
  draft: CreateAuctionDraft,
  mandiModalBenchmark: number,
): ReadinessScoreResult {
  const hasDetails =
    draft.locationName.trim().length >= 2 &&
    draft.harvestDate.trim().length >= 8 &&
    draft.sellerName.trim().length >= 2;

  const commercialQty = draft.quantityUnits >= 1;
  const qualityComplete = draft.checklist.length >= 2;

  const priceRatio = mandiModalBenchmark > 0 ? draft.startingBidPerUnit / mandiModalBenchmark : 1;
  const priceCompetitive = priceRatio >= 0.7 && priceRatio <= 1.08;

  const factors: ReadinessFactor[] = [
    {
      key: 'photo',
      label: { ta: 'தெளிவான விளைபொருள் படம்', en: 'Produce photo added' },
      points: draft.imageUri ? 25 : 5,
      maxPoints: 25,
      met: Boolean(draft.imageUri),
    },
    {
      key: 'details',
      label: { ta: 'ஊர், அறுவடைத் தேதி & விவரம்', en: 'Location, harvest date & seller details' },
      points: hasDetails ? 20 : 8,
      maxPoints: 20,
      met: hasDetails,
    },
    {
      key: 'quantity',
      label: { ta: 'தெளிவான விற்பனை அளவு', en: 'Commercial lot quantity (>= 1 unit)' },
      points: commercialQty ? 15 : 8,
      maxPoints: 15,
      met: commercialQty,
    },
    {
      key: 'quality',
      label: { ta: 'தரம் & காட்சிச் சரிபார்ப்பு', en: 'Farmer grade & checklist (>= 2 checks)' },
      points: qualityComplete ? 20 : 10,
      maxPoints: 20,
      met: qualityComplete,
    },
    {
      key: 'pricing',
      label: { ta: 'சந்தை விலைக்கு ஏற்ப தொடக்க விலை', en: 'Starting bid aligned with demo mandi range' },
      points: priceCompetitive ? 20 : 10,
      maxPoints: 20,
      met: priceCompetitive,
    },
  ];

  const score = factors.reduce((sum, f) => sum + f.points, 0);

  return {
    score,
    factors,
    note: {
      ta: 'இந்த மதிப்பெண் உங்கள் பட்டியலின் முழுமையையும் சந்தை விலை ஒப்பீட்டையும் அளவிடுகிறது; விற்பனை வெற்றியை உறுதிப்படுத்தாது.',
      en: 'Measures listing completeness and price alignment against demo benchmarks — not a prediction of auction success.',
    },
  };
}

/**
 * Uzhavu Auction Brain: deterministic listing & simulated bidding insights.
 */
export function generateAuctionBrainInsights(
  listing: AuctionListing,
  mandiRecords: MandiPriceRecord[],
): AuctionBrainInsight[] {
  const insights: AuctionBrainInsight[] = [];
  const bidCount = listing.bids.length;
  const highestMarketModal = mandiRecords.reduce((max, r) => Math.max(max, r.modalPrice), 0);
  const localRecord = mandiRecords.find((r) => r.marketId === listing.referenceMandiId);
  const localModal = localRecord?.modalPrice ?? listing.startingBidPerUnit;

  // 1. Simulated demand indicator
  if (bidCount >= 4) {
    insights.push({
      id: 'demand-active',
      kind: 'demand',
      severity: 'positive',
      title: {
        ta: `அதிக உருவகப்படுத்தப்பட்ட ஏலப் போட்டி (${bidCount} ஏலங்கள்)`,
        en: `Active Simulated Bidding (${bidCount} demo bids)`,
      },
      detail: {
        ta: `தற்போதைய உயர்ந்த ஏலம் ₹${listing.currentHighestBid} தொடக்க விலையை விட ${Math.round(((listing.currentHighestBid - listing.startingBidPerUnit) / Math.max(1, listing.startingBidPerUnit)) * 100)}% மேல் உள்ளது (மாதிரி நிகழ்வு).`,
        en: `Current demo top bid (₹${listing.currentHighestBid}) sits ${Math.round(((listing.currentHighestBid - listing.startingBidPerUnit) / Math.max(1, listing.startingBidPerUnit)) * 100)}% above opening bid.`,
      },
    });
  } else {
    insights.push({
      id: 'demand-early',
      kind: 'demand',
      severity: 'info',
      title: {
        ta: `ஆரம்ப நிலை உருவகப்படுத்தப்பட்ட ஆர்வம் (${bidCount} ஏலங்கள்)`,
        en: `Developing Demo Interest (${bidCount} demo bids)`,
      },
      detail: {
        ta: 'தெளிவான அறுவடைப் படமும் போக்குவரத்து விருப்பங்களும் வாங்குபவரின் நம்பிக்கையை அதிகரிக்கும்.',
        en: 'Clear lot descriptions and pickup transparency help buyers evaluate offers confidently.',
      },
    });
  }

  // 2. Reserve price check
  if (listing.reservePricePerUnit !== null) {
    const reserve = listing.reservePricePerUnit;
    if (listing.currentHighestBid >= reserve) {
      insights.push({
        id: 'reserve-met',
        kind: 'reserve',
        severity: 'positive',
        title: {
          ta: `குறைந்தபட்ச இலக்கு விலை (₹${reserve}) எட்டப்பட்டது`,
          en: `Reserve Price Reached (₹${reserve})`,
        },
        detail: {
          ta: `உருவகப்படுத்தப்பட்ட தற்போதைய ஏலம் ₹${listing.currentHighestBid} உங்கள் பாதுகாப்பு விலையை விட அதிகமாக உள்ளது.`,
          en: `Current simulated top bid (₹${listing.currentHighestBid}) meets or exceeds the configured reserve.`,
        },
      });
    } else {
      const gap = reserve - listing.currentHighestBid;
      insights.push({
        id: 'reserve-gap',
        kind: 'reserve',
        severity: 'attention',
        title: {
          ta: `இலக்கு விலையை அடைய ₹${gap} தேவை`,
          en: `₹${gap} Below Reserve Price (₹${reserve})`,
        },
        detail: {
          ta: 'தற்போதைய உயர்ந்த ஏலம் இன்னும் பாதுகாப்பு விலையை எட்டவில்லை.',
          en: 'Simulated top bid has not yet reached the farmer reserve price.',
        },
      });
    }
  }

  // 3. Cross-Mandi benchmark comparison
  const diffVsLocal = listing.currentHighestBid - localModal;
  insights.push({
    id: 'mandi-bench',
    kind: 'mandi_compare',
    severity: diffVsLocal >= 0 ? 'positive' : 'info',
    title: {
      ta:
        diffVsLocal >= 0
          ? `உள்ளூர் சந்தை விலையை விட +₹${diffVsLocal} மேல்`
          : `சந்தை மாதிரி விலை ₹${localModal} உடன் ஒப்பீடு`,
      en:
        diffVsLocal >= 0
          ? `+₹${diffVsLocal} Above Local Demo Mandi Modal`
          : `Compared Against ₹${localModal} Demo Mandi Modal`,
    },
    detail: {
      ta: `தேர்ந்தெடுத்த சந்தை மாதிரி விலை ₹${localModal}; அதிகபட்ச தமிழ்நாடு மாதிரி விலை ₹${highestMarketModal}.`,
      en: `Selected mandi demo modal is ₹${localModal}; highest demo quote across Tamil Nadu mandis is ₹${highestMarketModal}.`,
    },
  });

  // 4. Listing improvement tip if missing photo or short description
  if (!listing.quality.hasPhoto || listing.description.trim().length < 15) {
    insights.push({
      id: 'improve-listing',
      kind: 'improvement',
      severity: 'attention',
      title: {
        ta: 'பட்டியல் மேம்பாட்டுப் பரிந்துரை',
        en: 'Suggested Listing Improvement',
      },
      detail: {
        ta: 'உண்மையான அறுவடைப் படத்தையும் பேக்கிங் / எடை விவரங்களையும் சேர்ப்பது வாங்குபவர் ஆர்வத்தைத் தூண்டும்.',
        en: 'Adding a real produce photo and harvest packing notes improves listing clarity for buyers.',
      },
    });
  }

  return insights;
}
