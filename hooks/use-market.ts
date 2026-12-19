import { useEffect, useMemo, useState } from 'react';

import {
  COMMODITIES,
  MANDI_MARKETS,
  computeMandiComparison,
  computePriceHistoryStats,
  defaultMarketDataProvider,
  evaluateSellNowDecision,
  generateMarketBrainInsights,
  simulateFarmerEarnings,
  type CommodityCategory,
  type CommodityId,
  type CommodityInfo,
  type EarningsSimulationResult,
  type HistoryRange,
  type MandiComparisonSummary,
  type MandiId,
  type MandiMarketInfo,
  type MandiPriceRecord,
  type MarketBrainInsight,
  type PriceHistoryStats,
  type SellDecisionComparison,
} from '@/services/market';

export interface UseMarketOptions {
  initialCommodityId?: CommodityId;
  initialMarketId?: MandiId;
}

export interface UseMarketResult {
  loading: boolean;
  commodities: CommodityInfo[];
  filteredCommodities: CommodityInfo[];
  markets: MandiMarketInfo[];
  selectedCommodity: CommodityInfo;
  selectedMarket: MandiMarketInfo;
  recordsForCommodity: MandiPriceRecord[];
  selectedRecord: MandiPriceRecord | null;
  searchQuery: string;
  selectedCategory: 'all' | CommodityCategory;
  historyRange: HistoryRange;
  historyStats: PriceHistoryStats | null;
  comparison: MandiComparisonSummary | null;
  insights: MarketBrainInsight[];
  sellDecision: SellDecisionComparison | null;
  earningsSimulation: EarningsSimulationResult | null;
  lotQuantity: number;
  manualDistanceKm: number | null;
  platformFeePct: number;
  auctionSimPricePerUnit: number;
  setSelectedCommodityId: (id: CommodityId) => void;
  setSelectedMarketId: (id: MandiId) => void;
  setSearchQuery: (q: string) => void;
  setSelectedCategory: (cat: 'all' | CommodityCategory) => void;
  setHistoryRange: (range: HistoryRange) => void;
  setLotQuantity: (qty: number) => void;
  setManualDistanceKm: (km: number | null) => void;
  setPlatformFeePct: (pct: number) => void;
  setAuctionSimPricePerUnit: (price: number) => void;
}

export function useMarket(options: UseMarketOptions = {}): UseMarketResult {
  const [loading, setLoading] = useState(true);
  const [commodities, setCommodities] = useState<CommodityInfo[]>(COMMODITIES);
  const [markets, setMarkets] = useState<MandiMarketInfo[]>(MANDI_MARKETS);
  const [allRecords, setAllRecords] = useState<MandiPriceRecord[]>([]);

  const [selectedCommodityId, setSelectedCommodityId] = useState<CommodityId>(
    options.initialCommodityId ?? 'tomato',
  );
  const [selectedMarketId, setSelectedMarketId] = useState<MandiId>(
    options.initialMarketId ?? 'oddanchatram',
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'all' | CommodityCategory>('all');
  const [historyRange, setHistoryRange] = useState<HistoryRange>('30d');

  // Decision & Earnings Simulator adjustable parameters
  const [lotQuantity, setLotQuantity] = useState<number>(10);
  const [manualDistanceKm, setManualDistanceKm] = useState<number | null>(15);
  const [platformFeePct, setPlatformFeePct] = useState<number>(1.5);
  const [auctionSimPricePerUnit, setAuctionSimPricePerUnit] = useState<number>(2750);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [cList, mList, recs] = await Promise.all([
          defaultMarketDataProvider.getCommodities(),
          defaultMarketDataProvider.getMandiMarkets(),
          defaultMarketDataProvider.getAllLatestRecords(),
        ]);
        if (!active) return;
        setCommodities(cList);
        setMarkets(mList);
        setAllRecords(recs);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const filteredCommodities = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return commodities.filter((c) => {
      if (selectedCategory !== 'all' && c.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        c.name.en.toLowerCase().includes(q) ||
        c.name.ta.toLowerCase().includes(q) ||
        c.keywords.some((kw) => kw.toLowerCase().includes(q))
      );
    });
  }, [commodities, searchQuery, selectedCategory]);

  const selectedCommodity = useMemo(
    () => commodities.find((c) => c.id === selectedCommodityId) ?? commodities[0],
    [commodities, selectedCommodityId],
  );

  const selectedMarket = useMemo(
    () => markets.find((m) => m.id === selectedMarketId) ?? markets[0],
    [markets, selectedMarketId],
  );

  const recordsForCommodity = useMemo(
    () => allRecords.filter((r) => r.commodityId === selectedCommodity.id),
    [allRecords, selectedCommodity.id],
  );

  const selectedRecord = useMemo(
    () =>
      recordsForCommodity.find((r) => r.marketId === selectedMarket.id) ??
      recordsForCommodity[0] ??
      null,
    [recordsForCommodity, selectedMarket.id],
  );

  // Sync default simulated auction price cleanly whenever commodity or selected market changes
  useEffect(() => {
    if (selectedRecord) {
      setAuctionSimPricePerUnit(Math.round((selectedRecord.modalPrice * 1.04) / 10) * 10);
    }
  }, [selectedRecord]);

  const historyStats = useMemo(() => {
    if (!selectedRecord) return null;
    return computePriceHistoryStats(selectedRecord.history90d, historyRange);
  }, [selectedRecord, historyRange]);

  const comparison = useMemo(() => {
    if (recordsForCommodity.length === 0) return null;
    return computeMandiComparison(selectedCommodity.id, recordsForCommodity, {
      originMandiId: selectedMarket.id,
      manualDistanceKm,
    });
  }, [selectedCommodity.id, recordsForCommodity, selectedMarket.id, manualDistanceKm]);

  const insights = useMemo(() => {
    if (!selectedRecord || !comparison || !historyStats) return [];
    return generateMarketBrainInsights(selectedCommodity.id, selectedRecord, comparison, historyStats);
  }, [selectedCommodity.id, selectedRecord, comparison, historyStats]);

  const sellDecision = useMemo(() => {
    if (!selectedRecord || !comparison) return null;
    const stats30d = computePriceHistoryStats(selectedRecord.history90d, '30d');
    return evaluateSellNowDecision(
      selectedCommodity.id,
      lotQuantity,
      selectedRecord,
      comparison,
      stats30d,
    );
  }, [selectedCommodity.id, lotQuantity, selectedRecord, comparison]);

  const earningsSimulation = useMemo(() => {
    if (!selectedRecord || !comparison) return null;
    const selectedRow =
      comparison.rows.find((r) => r.market.id === selectedMarket.id) ?? comparison.rows[0];
    const perUnitTransport = selectedRow?.estimatedTransportCostInr ?? 25;
    const mandiTransportCost = Math.round(perUnitTransport * Math.max(0.5, lotQuantity));
    // Direct pickup assumes ~60% lower farmer transit outlay (e.g. farm pickup or local drop)
    const directTransportCost = Math.round(mandiTransportCost * 0.4);

    return simulateFarmerEarnings({
      commodity: selectedCommodity,
      quantityUnits: lotQuantity,
      mandiPricePerUnit: selectedRecord.modalPrice,
      auctionPricePerUnit: auctionSimPricePerUnit,
      mandiTransportCostInr: mandiTransportCost,
      auctionTransportCostInr: directTransportCost,
      explicitMarketplaceFeePct: platformFeePct,
    });
  }, [
    selectedRecord,
    comparison,
    selectedMarket.id,
    selectedCommodity,
    lotQuantity,
    auctionSimPricePerUnit,
    platformFeePct,
  ]);

  return {
    loading,
    commodities,
    filteredCommodities,
    markets,
    selectedCommodity,
    selectedMarket,
    recordsForCommodity,
    selectedRecord,
    searchQuery,
    selectedCategory,
    historyRange,
    historyStats,
    comparison,
    insights,
    sellDecision,
    earningsSimulation,
    lotQuantity,
    manualDistanceKm,
    platformFeePct,
    auctionSimPricePerUnit,
    setSelectedCommodityId,
    setSelectedMarketId,
    setSearchQuery,
    setSelectedCategory,
    setHistoryRange,
    setLotQuantity,
    setManualDistanceKm,
    setPlatformFeePct,
    setAuctionSimPricePerUnit,
  };
}
