import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import {
  defaultMarketDataProvider,
  type CommodityId,
  type MandiPriceRecord,
} from '@/services/market';
import {
  advanceAuctionSimulationTick,
  buildListingFromDraft,
  createSeedAuctionListings,
  loadPersistedAuctionState,
  savePersistedListings,
  savePersistedRole,
  savePersistedWatchlist,
  validateBid,
  DEMO_BUYERS,
  getMinimumNextBid,
  type AuctionBid,
  type AuctionListing,
  type AuctionStatus,
  type CreateAuctionDraft,
  type MarketplaceRole,
} from '@/services/auction';

export interface PlaceBidResponse {
  ok: boolean;
  reason?: { ta: string; en: string };
}

export interface UseAuctionResult {
  loading: boolean;
  listings: AuctionListing[];
  filteredListings: AuctionListing[];
  watchlistIds: string[];
  role: MarketplaceRole;
  statusFilter: 'all' | AuctionStatus;
  commodityFilter: 'all' | CommodityId;
  searchQuery: string;
  nowMs: number;
  allMarketRecords: MandiPriceRecord[];
  setRole: (role: MarketplaceRole) => void;
  setStatusFilter: (status: 'all' | AuctionStatus) => void;
  setCommodityFilter: (c: 'all' | CommodityId) => void;
  setSearchQuery: (q: string) => void;
  toggleWatchlist: (auctionId: string) => void;
  placeDemoBid: (auctionId: string, amountPerUnit: number) => PlaceBidResponse;
  triggerRivalBid: (auctionId: string) => PlaceBidResponse;
  publishDraftAuction: (draft: CreateAuctionDraft) => AuctionListing;
  resetDemoMarketplace: () => void;
}

export function useAuction(): UseAuctionResult {
  const [loading, setLoading] = useState(true);
  const [listings, setListings] = useState<AuctionListing[]>(() => createSeedAuctionListings());
  const [watchlistIds, setWatchlistIds] = useState<string[]>([]);
  const [role, setRoleState] = useState<MarketplaceRole>('farmer');
  const [allMarketRecords, setAllMarketRecords] = useState<MandiPriceRecord[]>([]);

  const [statusFilter, setStatusFilter] = useState<'all' | AuctionStatus>('all');
  const [commodityFilter, setCommodityFilter] = useState<'all' | CommodityId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const tickCountRef = useRef(0);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [persisted, marketRecs] = await Promise.all([
          loadPersistedAuctionState(),
          defaultMarketDataProvider.getAllLatestRecords(),
        ]);
        if (!active) return;
        setListings(persisted.listings);
        setWatchlistIds(persisted.watchlistIds);
        setRoleState(persisted.role);
        setAllMarketRecords(marketRecs);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Live 1s countdown + periodic deterministic simulated buyer bids (cleaned up cleanly on unmount)
  useEffect(() => {
    const timer = setInterval(() => {
      const currentNow = Date.now();
      setNowMs(currentNow);
      tickCountRef.current += 1;
      const shouldPlaceSimBid = tickCountRef.current % 15 === 0;

      setListings((prev) => {
        const next = advanceAuctionSimulationTick(
          prev,
          Math.floor(tickCountRef.current / 15),
          currentNow,
          shouldPlaceSimBid,
        );
        if (next !== prev) {
          void savePersistedListings(next);
        }
        return next;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const setRole = useCallback((nextRole: MarketplaceRole) => {
    setRoleState(nextRole);
    void savePersistedRole(nextRole);
  }, []);

  const toggleWatchlist = useCallback((auctionId: string) => {
    setWatchlistIds((prev) => {
      const next = prev.includes(auctionId)
        ? prev.filter((id) => id !== auctionId)
        : [auctionId, ...prev];
      void savePersistedWatchlist(next);
      return next;
    });
  }, []);

  const placeDemoBid = useCallback(
    (auctionId: string, amountPerUnit: number): PlaceBidResponse => {
      const currentNow = Date.now();
      const target = listings.find((l) => l.id === auctionId);
      if (!target) {
        return {
          ok: false,
          reason: { ta: 'ஏலம் கிடைக்கவில்லை.', en: 'Auction listing not found.' },
        };
      }

      const check = validateBid(target, amountPerUnit, currentNow);
      if (!check.valid) {
        return { ok: false, reason: check.reason };
      }

      const roundedAmount = Math.round(amountPerUnit);
      const newBid: AuctionBid = {
        id: `you-bid-${currentNow}`,
        auctionId,
        bidderName: role === 'buyer' ? 'You (Demo Buyer)' : 'You (Demo Test Bidder)',
        bidderLocation: 'Tamil Nadu',
        bidderType: 'you_demo',
        amountPerUnit: roundedAmount,
        timestamp: new Date(currentNow).toISOString(),
        isSimulated: true,
      };

      setListings((prev) => {
        const next = prev.map((l) =>
          l.id === auctionId
            ? {
                ...l,
                bids: [...l.bids, newBid],
                currentHighestBid: roundedAmount,
              }
            : l,
        );
        void savePersistedListings(next);
        return next;
      });

      return { ok: true };
    },
    [listings, role],
  );

  const triggerRivalBid = useCallback(
    (auctionId: string): PlaceBidResponse => {
      const currentNow = Date.now();
      const target = listings.find((l) => l.id === auctionId);
      if (!target) {
        return {
          ok: false,
          reason: { ta: 'ஏலம் கிடைக்கவில்லை.', en: 'Auction listing not found.' },
        };
      }
      const nextAmount = getMinimumNextBid(target);
      const check = validateBid(target, nextAmount, currentNow);
      if (!check.valid) {
        return { ok: false, reason: check.reason };
      }

      const rival =
        DEMO_BUYERS[(target.bids.length + 1) % DEMO_BUYERS.length] ?? DEMO_BUYERS[0];

      const rivalBid: AuctionBid = {
        id: `rival-bid-${currentNow}`,
        auctionId,
        bidderName: rival.name,
        bidderLocation: rival.location,
        bidderType: 'demo_participant',
        amountPerUnit: nextAmount,
        timestamp: new Date(currentNow).toISOString(),
        isSimulated: true,
      };

      setListings((prev) => {
        const next = prev.map((l) =>
          l.id === auctionId
            ? {
                ...l,
                bids: [...l.bids, rivalBid],
                currentHighestBid: nextAmount,
              }
            : l,
        );
        void savePersistedListings(next);
        return next;
      });

      return { ok: true };
    },
    [listings],
  );

  const publishDraftAuction = useCallback((draft: CreateAuctionDraft): AuctionListing => {
    const newListing = buildListingFromDraft(draft, Date.now());
    setListings((prev) => {
      const next = [newListing, ...prev];
      void savePersistedListings(next);
      return next;
    });
    return newListing;
  }, []);

  const resetDemoMarketplace = useCallback(() => {
    const fresh = createSeedAuctionListings();
    setListings(fresh);
    setWatchlistIds([]);
    void savePersistedListings(fresh);
    void savePersistedWatchlist([]);
  }, []);

  const filteredListings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return listings.filter((l) => {
      if (statusFilter !== 'all' && l.status !== statusFilter) return false;
      if (commodityFilter !== 'all' && l.commodityId !== commodityFilter) return false;
      if (!q) return true;
      return (
        l.title.en.toLowerCase().includes(q) ||
        l.title.ta.toLowerCase().includes(q) ||
        l.locationName.toLowerCase().includes(q) ||
        l.district.toLowerCase().includes(q) ||
        l.commodityId.toLowerCase().includes(q)
      );
    });
  }, [listings, statusFilter, commodityFilter, searchQuery]);

  return {
    loading,
    listings,
    filteredListings,
    watchlistIds,
    role,
    statusFilter,
    commodityFilter,
    searchQuery,
    nowMs,
    allMarketRecords,
    setRole,
    setStatusFilter,
    setCommodityFilter,
    setSearchQuery,
    toggleWatchlist,
    placeDemoBid,
    triggerRivalBid,
    publishDraftAuction,
    resetDemoMarketplace,
  };
}
