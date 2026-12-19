import { MANDI_MARKETS, getCommodityById, getMandiById } from './market-data';
import type {
  CommodityId,
  EarningsSimulationInput,
  EarningsSimulationResult,
  HistoryRange,
  MandiComparisonRow,
  MandiComparisonSummary,
  MandiId,
  MandiPriceRecord,
  MarketBrainInsight,
  PriceHistoryPoint,
  PriceHistoryStats,
  SellDecisionComparison,
  VolatilityLevel,
} from './market-types';

const DEFAULT_TRANSPORT_RATE_INR_PER_KM_UNIT = 1.65;

export function haversineKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

export function computePriceHistoryStats(
  history90d: PriceHistoryPoint[],
  range: HistoryRange,
): PriceHistoryStats {
  const sliceCount = range === '7d' ? 7 : range === '30d' ? 30 : 90;
  const points = history90d.slice(-sliceCount);
  if (points.length === 0) {
    return {
      range,
      points: [],
      high: 0,
      low: 0,
      average: 0,
      latestModal: 0,
      pctChange: 0,
      volatilityPct: 0,
      volatilityLevel: 'low',
    };
  }

  let high = -Infinity;
  let low = Infinity;
  let sum = 0;

  for (const p of points) {
    if (p.maxPrice > high) high = p.maxPrice;
    if (p.minPrice < low) low = p.minPrice;
    sum += p.modalPrice;
  }

  const average = Math.round(sum / points.length);
  const firstModal = points[0].modalPrice;
  const latestModal = points[points.length - 1].modalPrice;
  const pctChange =
    firstModal > 0 ? Math.round(((latestModal - firstModal) / firstModal) * 1000) / 10 : 0;

  // Standard deviation relative to mean modal price over the selected window
  const variance =
    points.reduce((acc, p) => acc + Math.pow(p.modalPrice - average, 2), 0) / points.length;
  const stdDev = Math.sqrt(variance);
  const volatilityPct =
    average > 0 ? Math.round((stdDev / average) * 1000) / 10 : 0;

  const volatilityLevel: VolatilityLevel =
    volatilityPct >= 6 ? 'elevated' : volatilityPct >= 3 ? 'moderate' : 'low';

  return {
    range,
    points,
    high,
    low,
    average,
    latestModal,
    pctChange,
    volatilityPct,
    volatilityLevel,
  };
}

export interface ComparisonOptions {
  /** Optional origin mandi used as reference location when GPS coordinates aren't provided. */
  originMandiId?: MandiId;
  /** Optional GPS coordinates or user-supplied origin. */
  originCoordinates?: { lat: number; lon: number } | null;
  /** Optional explicit distance override in km supplied by farmer for selected comparison target. */
  manualDistanceKm?: number | null;
  /** Transport rate assumption in INR per km per unit. */
  transportRatePerKmPerUnit?: number;
}

export function computeMandiComparison(
  commodityId: CommodityId,
  records: MandiPriceRecord[],
  options: ComparisonOptions = {},
): MandiComparisonSummary {
  const commodity = getCommodityById(commodityId);
  const rate = options.transportRatePerKmPerUnit ?? DEFAULT_TRANSPORT_RATE_INR_PER_KM_UNIT;

  const originCoord =
    options.originCoordinates ??
    (options.originMandiId ? getMandiById(options.originMandiId).coordinates : null);

  let highestModal = -Infinity;
  let lowestModal = Infinity;
  for (const r of records) {
    if (r.modalPrice > highestModal) highestModal = r.modalPrice;
    if (r.modalPrice < lowestModal) lowestModal = r.modalPrice;
  }

  const rows: MandiComparisonRow[] = records.map((record) => {
    const market = MANDI_MARKETS.find((m) => m.id === record.marketId) ?? getMandiById(record.marketId);
    const sessionChangePct =
      record.previousModalPrice > 0
        ? Math.round(((record.modalPrice - record.previousModalPrice) / record.previousModalPrice) * 1000) / 10
        : 0;

    let distanceKm: number | null = null;
    if (
      typeof options.manualDistanceKm === 'number' &&
      Number.isFinite(options.manualDistanceKm) &&
      options.manualDistanceKm >= 0 &&
      options.originMandiId === market.id
    ) {
      distanceKm = Math.round(options.manualDistanceKm);
    } else if (originCoord) {
      distanceKm =
        options.originMandiId === market.id && !options.originCoordinates
          ? 8 // local market haul estimate
          : haversineKm(originCoord.lat, originCoord.lon, market.coordinates.lat, market.coordinates.lon);
    }

    const estimatedTransportCostInr =
      distanceKm !== null ? Math.round(distanceKm * rate) : null;
    const estimatedNetPerUnit =
      estimatedTransportCostInr !== null
        ? Math.max(0, record.modalPrice - estimatedTransportCostInr)
        : record.modalPrice;

    return {
      market,
      record,
      sessionChangePct,
      distanceKm,
      estimatedTransportCostInr,
      estimatedNetPerUnit,
      spreadFromLowest: record.modalPrice - lowestModal,
      isHighestQuoted: record.modalPrice === highestModal,
      isLowestQuoted: record.modalPrice === lowestModal,
      isBestNetAfterTransport: false,
    };
  });

  rows.sort((a, b) => b.estimatedNetPerUnit - a.estimatedNetPerUnit);
  if (rows.length > 0) {
    const bestNet = rows[0].estimatedNetPerUnit;
    for (const row of rows) {
      row.isBestNetAfterTransport = row.estimatedNetPerUnit === bestNet;
    }
  }

  const highestQuotedRow = rows.find((r) => r.isHighestQuoted) ?? rows[0];
  const lowestQuotedRow = [...rows].reverse().find((r) => r.isLowestQuoted) ?? rows[rows.length - 1];
  const bestNetRow = rows[0];
  const priceSpread = Math.max(0, highestModal - lowestModal);

  const fartherHigherCaution =
    highestQuotedRow &&
    bestNetRow &&
    highestQuotedRow.market.id !== bestNetRow.market.id &&
    highestQuotedRow.distanceKm !== null &&
    bestNetRow.distanceKm !== null &&
    highestQuotedRow.distanceKm > bestNetRow.distanceKm
      ? {
          ta: `${highestQuotedRow.market.name.ta} சந்தை அதிக விலை (₹${highestQuotedRow.record.modalPrice}) காட்டினாலும், ~${highestQuotedRow.distanceKm} கி.மீ போக்குவரத்துச் செலவிற்குப் பிறகு ${bestNetRow.market.name.ta} (நிகர ₹${bestNetRow.estimatedNetPerUnit}) அதிக வருமானம் தரலாம்.`,
          en: `${highestQuotedRow.market.name.en} shows a higher quoted price (₹${highestQuotedRow.record.modalPrice}), but after ~${highestQuotedRow.distanceKm} km estimated transport, ${bestNetRow.market.name.en} yields higher estimated net realization (₹${bestNetRow.estimatedNetPerUnit}).`,
        }
      : null;

  return {
    commodity,
    rows,
    highestQuotedRow,
    lowestQuotedRow,
    bestNetRow,
    priceSpread,
    transportRatePerKmPerUnit: rate,
    fartherHigherCaution,
  };
}

/**
 * Uzhavu Market Brain: deterministic rule-based insights grounded strictly
 * in computed demo dataset metrics (never fabricates guaranteed predictions).
 */
export function generateMarketBrainInsights(
  commodityId: CommodityId,
  selectedRecord: MandiPriceRecord,
  comparison: MandiComparisonSummary,
  stats: PriceHistoryStats,
): MarketBrainInsight[] {
  const commodity = getCommodityById(commodityId);
  const selectedMarket = getMandiById(selectedRecord.marketId);
  const insights: MarketBrainInsight[] = [];

  // 1. Price trend interpretation over selected horizon
  const rangeLabel = stats.range === '7d' ? '7' : stats.range === '30d' ? '30' : '90';
  if (stats.pctChange >= 3) {
    insights.push({
      id: 'trend-up',
      kind: 'trend',
      severity: 'info',
      title: {
        ta: `${rangeLabel}-நாள் மாதிரி விலை உயர்வு (+${stats.pctChange}%)`,
        en: `${rangeLabel}-Day Indicative Price Up (+${stats.pctChange}%)`,
      },
      explanation: {
        ta: `${selectedMarket.name.ta} சந்தையின் மாதிரித் தரவில் கடந்த ${rangeLabel} நாட்களில் ${commodity.name.ta} விலை ₹${stats.points[0]?.modalPrice ?? stats.low} இலிருந்து ₹${stats.latestModal} ஆக உயர்ந்துள்ளது. இது கடந்தகால மாதிரிப் போக்கு மட்டுமே; எதிர்கால விலைக்கு உத்தரவாதம் இல்லை.`,
        en: `In ${selectedMarket.name.en} demo records, ${commodity.name.en} moved from ₹${stats.points[0]?.modalPrice ?? stats.low} to ₹${stats.latestModal} over ${rangeLabel} days. Historical sample movement does not guarantee future sessions.`,
      },
      supportingMetric: `+${stats.pctChange}% · ₹${stats.latestModal}`,
    });
  } else if (stats.pctChange <= -3) {
    insights.push({
      id: 'trend-down',
      kind: 'trend',
      severity: 'attention',
      title: {
        ta: `${rangeLabel}-நாள் மாதிரி விலை குறைவு (${stats.pctChange}%)`,
        en: `${rangeLabel}-Day Indicative Price Softened (${stats.pctChange}%)`,
      },
      explanation: {
        ta: `${selectedMarket.name.ta} மாதிரிப் பதிவில் கடந்த ${rangeLabel} நாட்களில் விலை ${Math.abs(stats.pctChange)}% குறைந்துள்ளது. விற்கும் முன் அருகிலுள்ள சந்தைகளையும் நேரடி ஏல வாய்ப்பையும் ஒப்பிடலாம்.`,
        en: `In ${selectedMarket.name.en} demo records, prices softened ${Math.abs(stats.pctChange)}% across ${rangeLabel} days. Comparing nearby mandis and direct auction quotes can help you evaluate options.`,
      },
      supportingMetric: `${stats.pctChange}% · ₹${stats.latestModal}`,
    });
  } else {
    insights.push({
      id: 'trend-steady',
      kind: 'trend',
      severity: 'info',
      title: {
        ta: `${rangeLabel}-நாள் மாதிரி விலை நிலையான வரம்பில் உள்ளது`,
        en: `Prices Steady Over ${rangeLabel}-Day Sample Window`,
      },
      explanation: {
        ta: `கடந்த ${rangeLabel} நாட்களில் சராசரி மாதிரி விலை ₹${stats.average} அருகே (${stats.pctChange >= 0 ? '+' : ''}${stats.pctChange}%) நிலைத்துள்ளது.`,
        en: `Indicative modal prices hovered near the ${rangeLabel}-day average of ₹${stats.average} (${stats.pctChange >= 0 ? '+' : ''}${stats.pctChange}%).`,
      },
      supportingMetric: `Avg ₹${stats.average}`,
    });
  }

  // 2. Cross-Mandi spread & net realization check
  const spreadPct =
    comparison.lowestQuotedRow.record.modalPrice > 0
      ? Math.round((comparison.priceSpread / comparison.lowestQuotedRow.record.modalPrice) * 100)
      : 0;
  insights.push({
    id: 'mandi-spread',
    kind: 'comparison',
    severity: spreadPct >= 10 ? 'attention' : 'info',
    title: {
      ta: `சந்தைகளுக்கு இடையே ₹${comparison.priceSpread} வேறுபாடு`,
      en: `₹${comparison.priceSpread} Spread Across 8 Demo Mandis`,
    },
    explanation: comparison.fartherHigherCaution ?? {
      ta: `மாதிரித் தரவில் ${comparison.highestQuotedRow.market.name.ta} அதிக விலையும் (₹${comparison.highestQuotedRow.record.modalPrice}), ${comparison.lowestQuotedRow.market.name.ta} குறைந்த விலையும் (₹${comparison.lowestQuotedRow.record.modalPrice}) கொண்டுள்ளது. போக்குவரத்துச் செலவைக் கழித்து நிகர வருமானத்தைச் சரிபார்க்கவும்.`,
      en: `Highest demo quote is ${comparison.highestQuotedRow.market.name.en} (₹${comparison.highestQuotedRow.record.modalPrice}) vs ${comparison.lowestQuotedRow.market.name.en} (₹${comparison.lowestQuotedRow.record.modalPrice}). Always deduct transport cost before choosing a distant mandi.`,
    },
    supportingMetric: `₹${comparison.lowestQuotedRow.record.modalPrice}–₹${comparison.highestQuotedRow.record.modalPrice}`,
  });

  // 3. Volatility & selling considerations
  if (stats.volatilityLevel === 'elevated') {
    insights.push({
      id: 'volatility-elevated',
      kind: 'volatility',
      severity: 'attention',
      title: {
        ta: `விலை ஏற்ற இறக்கம் அதிகம் (${stats.volatilityPct}%)`,
        en: `Elevated Price Volatility Observed (${stats.volatilityPct}%)`,
      },
      explanation: {
        ta: `${commodity.name.ta} விலை வரம்பில் ஏற்ற இறக்கம் (${stats.volatilityPct}%) அதிகமாக உள்ளதால் ஒரே நாளில் மொத்தமாக விற்பதை விடத் தவணை முறையில் விற்பனை செய்வதையோ இருப்பு விலையை (Reserve Price) நிர்ணயிப்பதையோ பரிசீலிக்கலாம்.`,
        en: `With ${stats.volatilityPct}% sample dispersion, setting a clear reserve price on Uzhavu Direct or verifying morning arrivals before dispatch helps manage price swings.`,
      },
      supportingMetric: `σ/μ ${stats.volatilityPct}%`,
    });
  } else {
    insights.push({
      id: 'selling-consideration',
      kind: 'selling_consideration',
      severity: 'info',
      title: {
        ta: 'தரம் பிரித்து விற்பனை செய்வதற்கான ஆலோசனை',
        en: 'Grading & Direct Listing Consideration',
      },
      explanation: {
        ta: `${selectedMarket.name.ta} சந்தையில் குறைந்தபட்சம் ₹${selectedRecord.minPrice} முதல் அதிகபட்சம் ₹${selectedRecord.maxPrice} வரை இடைவெளி உள்ளது. ஒரே மாதிரியான தரமாகப் பிரித்துப் பட்டியலிடுவது சிறந்த விலைக்கு உதவலாம்.`,
        en: `${selectedMarket.name.en} shows a ₹${selectedRecord.maxPrice - selectedRecord.minPrice} min–max band today. Clean grading and sorting help buyers bid with better confidence.`,
      },
      supportingMetric: `₹${selectedRecord.minPrice}–₹${selectedRecord.maxPrice}`,
    });
  }

  return insights;
}

/**
 * Innovation A: "Should I Sell Now?" — Market Decision Assistant
 */
export function evaluateSellNowDecision(
  commodityId: CommodityId,
  quantityUnits: number,
  selectedRecord: MandiPriceRecord,
  comparison: MandiComparisonSummary,
  stats30d: PriceHistoryStats,
): SellDecisionComparison {
  const commodity = getCommodityById(commodityId);
  const selectedMarket = getMandiById(selectedRecord.marketId);
  const qty = Math.max(0.5, quantityUnits);

  const selectedRow =
    comparison.rows.find((r) => r.market.id === selectedRecord.marketId) ?? comparison.rows[0];

  const selectedMandiGross = Math.round(selectedRecord.modalPrice * qty);
  const selectedMandiNet = Math.round((selectedRow?.estimatedNetPerUnit ?? selectedRecord.modalPrice) * qty);

  const bestMandiGross = Math.round(comparison.bestNetRow.record.modalPrice * qty);
  const bestMandiNet = Math.round(comparison.bestNetRow.estimatedNetPerUnit * qty);

  // Suggest an auction starting price ~96% of local modal rounded to nearest 10 to draw bids cleanly
  const auctionSuggestedStartPerUnit = Math.max(100, Math.round((selectedRecord.modalPrice * 0.96) / 10) * 10);
  const auctionRangeLowPerUnit = Math.max(100, Math.round((selectedRecord.minPrice * 0.98) / 10) * 10);
  const auctionRangeHighPerUnit = Math.round((selectedRecord.maxPrice * 1.04) / 10) * 10;
  const auctionExpectedGrossAtStart = Math.round(auctionSuggestedStartPerUnit * qty);

  let summaryGuidance = {
    ta: `${selectedMarket.name.ta} மாதிரி விலை ₹${selectedRecord.modalPrice}/${commodity.unitLabel.ta} ஆக உள்ளது. உடனடி பணத் தேவை இருந்தால் அருகிலுள்ள சந்தையையும், நேரடி வாங்குபவர்களின் போட்டி விலைக்காக உழவு நேரடி ஏலத்தையும் ஒப்பிடலாம்.`,
    en: `${selectedMarket.name.en} demo price stands at ₹${selectedRecord.modalPrice}. Compare immediate net cash at ${comparison.bestNetRow.market.name.en} (~₹${bestMandiNet}) against testing buyer bids on Uzhavu Direct starting around ₹${auctionSuggestedStartPerUnit}.`,
  };

  if (stats30d.pctChange >= 4) {
    summaryGuidance = {
      ta: `கடந்த 30 நாளில் மாதிரி விலை +${stats30d.pctChange}% உயர்ந்துள்ளது. தற்போதைய சந்தை விலையும் நேரடி ஏலத் தொடக்க விலையும் (₹${auctionSuggestedStartPerUnit}) சாதகமான நிலையில் ஒப்பிடத் தக்கதாக உள்ளன.`,
      en: `Demo 30-day trend rose +${stats30d.pctChange}%. If your produce is harvest-ready and perishable, comparing ${comparison.bestNetRow.market.name.en} net realization (~₹${bestMandiNet}) with a reserve-protected Uzhavu Direct listing is reasonable.`,
    };
  }

  return {
    commodity,
    quantityUnits: qty,
    selectedMarketName: selectedMarket.name,
    selectedMandiGross,
    selectedMandiNet,
    bestNetMandiName: comparison.bestNetRow.market.name,
    bestMandiGross,
    bestMandiNet,
    auctionSuggestedStartPerUnit,
    auctionRangeLowPerUnit,
    auctionRangeHighPerUnit,
    auctionExpectedGrossAtStart,
    trend30dPct: stats30d.pctChange,
    volatilityLevel: stats30d.volatilityLevel,
    summaryGuidance,
    uncertaintyDisclaimer: {
      ta: 'கவனத்திற்கு: இவை மாதிரித் தரவு மற்றும் கணக்கீட்டு மதிப்பீடுகள் மட்டுமே. எதிர்கால சந்தை விலையோ ஏல விற்பனையோ உத்தரவாதம் செய்யப்படவில்லை.',
      en: 'Uncertainty Notice: Comparisons use simulated demo data and user-adjusted transport assumptions. Future market prices and auction clearing bids are never guaranteed.',
    },
  };
}

/**
 * Innovation B: Farmer Earnings Simulator (Mandi vs Uzhavu Direct)
 */
export function simulateFarmerEarnings(input: EarningsSimulationInput): EarningsSimulationResult {
  const qty = Math.max(0.5, input.quantityUnits);
  const mandiGross = Math.round(input.mandiPricePerUnit * qty);
  const mandiTransport = Math.max(0, Math.round(input.mandiTransportCostInr));
  const mandiNet = Math.max(0, mandiGross - mandiTransport);

  const auctionGross = Math.round(input.auctionPricePerUnit * qty);
  const feePct = Math.max(0, Math.min(20, input.explicitMarketplaceFeePct));
  const auctionFee = Math.round(auctionGross * (feePct / 100));
  const auctionTransport = Math.max(0, Math.round(input.auctionTransportCostInr));
  const auctionNet = Math.max(0, auctionGross - auctionFee - auctionTransport);

  const netDifference = auctionNet - mandiNet;

  return {
    commodity: input.commodity,
    quantityUnits: qty,
    mandiGross,
    mandiTransport,
    mandiNet,
    auctionGross,
    auctionFee,
    auctionTransport,
    auctionNet,
    netDifference,
    assumptionsNote: {
      ta: `அனுமானங்கள்: மாதிரிப் போக்குவரத்துச் செலவு (மண்டி ₹${mandiTransport}, நேரடி ₹${auctionTransport}) மற்றும் நேரடி சேவைக் கட்டணம் ${feePct}%. உண்மையான ஏல விலை வாங்குபவரின் போட்டியைப் பொறுத்து மாறுபடும்.`,
      en: `Simulated assumptions: Transport (Mandi ₹${mandiTransport}, Direct ₹${auctionTransport}) + explicit platform fee (${feePct}%). Direct auction outcomes depend on buyer demand and may be lower or higher than mandi quotes.`,
    },
  };
}
