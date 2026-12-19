/**
 * Verification suite for Uzhavu 2.0 Mandi Intelligence & Uzhavu Direct Marketplace.
 * Exercises:
 *  - Centralized demo dataset (14 commodities x 8 TN mandis x 90d histories)
 *  - Cross-mandi transport & net realization comparison
 *  - Price history stats (7d/30d/90d) & Uzhavu Market Brain
 *  - Should I Sell Now & Farmer Earnings Simulator
 *  - Uzhavu Price Advisor linked to market data + Readiness Score + Quality Checklist
 *  - Auction creation, bid validation, rival simulation tick, auto-close, Auction Brain
 */

import assert from 'node:assert/strict';

import {
  COMMODITIES,
  MANDI_MARKETS,
  computeMandiComparison,
  computePriceHistoryStats,
  defaultMarketDataProvider,
  evaluateSellNowDecision,
  generateMarketBrainInsights,
  simulateFarmerEarnings,
} from '../services/market';
import {
  advanceAuctionSimulationTick,
  buildListingFromDraft,
  buildProduceQualityAssessment,
  computeAuctionReadinessScore,
  computePriceAdvisorFromRecords,
  createSeedAuctionListings,
  generateAuctionBrainInsights,
  getMinimumNextBid,
  validateBid,
  type CreateAuctionDraft,
} from '../services/auction';

async function main() {
  // 1. Commodities & Mandis & Demo Labeling
  const commodities = await defaultMarketDataProvider.getCommodities();
  const markets = await defaultMarketDataProvider.getMandiMarkets();
  assert.equal(commodities.length, 14, 'Expected 14 supported commodities');
  assert.equal(markets.length, 8, 'Expected 8 Tamil Nadu mandis');

  const tomatoRecords = await defaultMarketDataProvider.getRecordsForCommodity('tomato');
  assert.equal(tomatoRecords.length, 8, 'Expected 8 mandi records for tomato');
  for (const r of tomatoRecords) {
    assert.equal(r.isDemo, true);
    assert.equal(r.history90d.length, 90);
    assert.ok(r.minPrice <= r.modalPrice && r.modalPrice <= r.maxPrice);
  }

  // 2. Mandi Comparison & Transport Calculations
  const comparison = computeMandiComparison('tomato', tomatoRecords, {
    originMandiId: 'oddanchatram',
    manualDistanceKm: 12,
  });
  assert.equal(comparison.rows.length, 8);
  assert.ok(comparison.highestQuotedRow.record.modalPrice >= comparison.lowestQuotedRow.record.modalPrice);
  assert.ok(comparison.priceSpread >= 0);
  const oddRow = comparison.rows.find((r) => r.market.id === 'oddanchatram');
  assert.ok(oddRow);
  assert.equal(oddRow.distanceKm, 12);
  assert.equal(oddRow.estimatedNetPerUnit, oddRow.record.modalPrice - (oddRow.estimatedTransportCostInr ?? 0));

  // 3. Price History Stats (7d / 30d / 90d) & Market Brain
  const oddRecord = tomatoRecords.find((r) => r.marketId === 'oddanchatram')!;
  const stats7 = computePriceHistoryStats(oddRecord.history90d, '7d');
  const stats30 = computePriceHistoryStats(oddRecord.history90d, '30d');
  const stats90 = computePriceHistoryStats(oddRecord.history90d, '90d');
  assert.equal(stats7.points.length, 7);
  assert.equal(stats30.points.length, 30);
  assert.equal(stats90.points.length, 90);

  const marketInsights = generateMarketBrainInsights('tomato', oddRecord, comparison, stats30);
  assert.ok(marketInsights.length >= 3);

  // 4. Sell Decision Assistant & Earnings Simulator
  const sellDecision = evaluateSellNowDecision('tomato', 10, oddRecord, comparison, stats30);
  assert.equal(sellDecision.quantityUnits, 10);
  assert.ok(sellDecision.auctionSuggestedStartPerUnit > 0);
  assert.ok(sellDecision.uncertaintyDisclaimer.en.toLowerCase().includes('never guaranteed'));

  const simEarnings = simulateFarmerEarnings({
    commodity: COMMODITIES[2],
    quantityUnits: 10,
    mandiPricePerUnit: oddRecord.modalPrice,
    auctionPricePerUnit: oddRecord.modalPrice + 150,
    mandiTransportCostInr: 300,
    auctionTransportCostInr: 100,
    explicitMarketplaceFeePct: 1.5,
  });
  assert.equal(simEarnings.mandiGross, oddRecord.modalPrice * 10);
  assert.equal(simEarnings.mandiNet, oddRecord.modalPrice * 10 - 300);

  // 5. Price Advisor, Quality Checklist & Readiness Score
  const advisor = computePriceAdvisorFromRecords({
    commodityId: 'tomato',
    referenceMandiId: 'oddanchatram',
    records: tomatoRecords,
    quantityUnits: 12,
    grade: 'A',
  });
  assert.equal(advisor.mandiModalPrice, oddRecord.modalPrice);
  assert.ok(advisor.suggestedStartingBid > 0);

  const qa = buildProduceQualityAssessment({
    hasPhoto: true,
    imageWidth: 800,
    imageHeight: 800,
    checklist: ['clean_uniform', 'fresh_harvest'],
    farmerConfirmedGrade: 'A',
  });
  assert.equal(qa.imageQualityOk, true);
  assert.ok(qa.uncertaintyNotice.en.includes('No lab grading'));

  const draft: CreateAuctionDraft = {
    commodityId: 'tomato',
    referenceMandiId: 'oddanchatram',
    imageUri: 'file:///demo-tomato.jpg',
    imageWidth: 800,
    imageHeight: 800,
    quantityUnits: 12,
    harvestDate: '2026-12-19',
    locationName: 'Oddanchatram',
    district: 'Dindigul',
    description: 'Packed cleanly in 25 kg crates.',
    checklist: ['clean_uniform', 'fresh_harvest', 'sorted_lot'],
    farmerConfirmedGrade: 'A',
    startingBidPerUnit: advisor.suggestedStartingBid,
    reservePricePerUnit: advisor.mandiModalPrice,
    durationMinutes: 10,
    minBidIncrement: 50,
    pickupPreference: 'farm_pickup',
    contactPreference: 'app_demo',
    sellerName: 'Test Farmer',
  };
  const readiness = computeAuctionReadinessScore(draft, advisor.mandiModalPrice);
  assert.equal(readiness.score, 100);

  // 6. Auction Creation, Bid Validation, Rival Simulation & Auto-Close
  const anchorMs = Date.parse('2026-12-19T12:00:00Z');
  const created = buildListingFromDraft(draft, anchorMs);
  assert.equal(created.status, 'live');
  assert.equal(created.bids.length, 0);

  const minFirst = getMinimumNextBid(created);
  assert.equal(minFirst, draft.startingBidPerUnit);

  const lowCheck = validateBid(created, minFirst - 10, anchorMs + 10_000);
  assert.equal(lowCheck.valid, false);

  const okCheck = validateBid(created, minFirst, anchorMs + 10_000);
  assert.equal(okCheck.valid, true);

  // Seeded upcoming / completed bid rejections
  const seed = createSeedAuctionListings(anchorMs);
  const upcoming = seed.find((l) => l.status === 'upcoming')!;
  assert.equal(validateBid(upcoming, 5000, anchorMs).valid, false);
  const completed = seed.find((l) => l.status === 'completed')!;
  assert.equal(validateBid(completed, 99999, anchorMs).valid, false);

  // Simulated tick triggers rival bid on live lot & closes expired lot
  const ticked = advanceAuctionSimulationTick([created], 0, anchorMs + 5000, true);
  assert.equal(ticked[0].bids.length, 1);
  assert.equal(ticked[0].currentHighestBid, draft.startingBidPerUnit);

  // Auction Brain insights
  const aucBrain = generateAuctionBrainInsights(ticked[0], tomatoRecords);
  assert.ok(aucBrain.length >= 2);

  // Auto-close past endsAt
  const closedList = advanceAuctionSimulationTick(ticked, 1, anchorMs + 11 * 60_000, false);
  assert.equal(closedList[0].status, 'completed');
  assert.equal(closedList[0].winningBid?.amountPerUnit, draft.startingBidPerUnit);

  assert.equal(MANDI_MARKETS[0].id, 'koyambedu');
  console.log('ALL UZHAVU 2.0 MARKETPLACE TESTS PASSED');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
