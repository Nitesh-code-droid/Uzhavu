import { getCommodityById } from '../market';

import type {
  AuctionBid,
  AuctionListing,
  BidValidationResult,
  CreateAuctionDraft,
  MarketplaceRole,
} from './auction-types';
import { buildProduceQualityAssessment } from './price-advisor';

const STORAGE_KEY_LISTINGS = 'uzhavu_direct_demo_listings_v1';
const STORAGE_KEY_WATCHLIST = 'uzhavu_direct_demo_watchlist_v1';
const STORAGE_KEY_ROLE = 'uzhavu_direct_demo_role_v1';

interface DemoParticipant {
  name: string;
  location: string;
}

export const DEMO_BUYERS: DemoParticipant[] = [
  { name: 'Kaveri Fresh Traders (Demo)', location: 'Tiruchirappalli' },
  { name: 'Kongu Agro Buyers (Demo)', location: 'Coimbatore' },
  { name: 'Madurai Farm Direct (Demo)', location: 'Madurai' },
  { name: 'Chennai Wholesale Co-op (Demo)', location: 'Chennai' },
  { name: 'Salem Spice & Produce (Demo)', location: 'Salem' },
];

export function getMinimumNextBid(listing: AuctionListing): number {
  if (listing.bids.length === 0) {
    return listing.startingBidPerUnit;
  }
  return listing.currentHighestBid + listing.minBidIncrement;
}

export function validateBid(
  listing: AuctionListing,
  amountPerUnit: number,
  nowMs: number = Date.now(),
): BidValidationResult {
  const minRequired = getMinimumNextBid(listing);

  if (listing.status === 'upcoming') {
    return {
      valid: false,
      minimumRequiredBid: minRequired,
      reason: {
        ta: 'இந்த மாதிரி ஏலம் இன்னும் தொடங்கவில்லை.',
        en: 'This simulated auction has not started yet.',
      },
    };
  }

  const endsAtMs = new Date(listing.endsAt).getTime();
  if (listing.status === 'completed' || (Number.isFinite(endsAtMs) && nowMs >= endsAtMs)) {
    return {
      valid: false,
      minimumRequiredBid: minRequired,
      reason: {
        ta: 'இந்த மாதிரி ஏலம் ஏற்கனவே முடிவடைந்துவிட்டது.',
        en: 'This simulated auction has already closed.',
      },
    };
  }

  if (!Number.isFinite(amountPerUnit) || amountPerUnit <= 0) {
    return {
      valid: false,
      minimumRequiredBid: minRequired,
      reason: {
        ta: 'சரியான தொகையை உள்ளிடவும்.',
        en: 'Enter a valid bid amount.',
      },
    };
  }

  if (amountPerUnit < minRequired) {
    return {
      valid: false,
      minimumRequiredBid: minRequired,
      reason: {
        ta: `குறைந்தபட்ச அடுத்த ஏலம் ₹${minRequired} இருக்க வேண்டும்.`,
        en: `Minimum next bid must be at least ₹${minRequired}.`,
      },
    };
  }

  return { valid: true, minimumRequiredBid: minRequired };
}

export function createSeedAuctionListings(anchorNowMs: number = Date.now()): AuctionListing[] {
  const isoOffset = (minutes: number) => new Date(anchorNowMs + minutes * 60_000).toISOString();

  const tomato = getCommodityById('tomato');
  const paddy = getCommodityById('paddy');
  const turmeric = getCommodityById('turmeric');
  const onion = getCommodityById('onion');
  const banana = getCommodityById('banana');
  const groundnut = getCommodityById('groundnut');

  return [
    {
      id: 'demo-auc-tomato-oddanchatram',
      isDemo: true,
      title: {
        ta: 'நாட்டுத் தக்காளி (Grade A · மாதிரி ஏலம்)',
        en: 'Farm-Sorted Tomato Lot (Grade A · Demo)',
      },
      commodityId: 'tomato',
      imageUri: null,
      quantityUnits: 12,
      unitLabel: tomato.unitLabel,
      harvestDate: '2026-12-19',
      locationName: 'Oddanchatram Block',
      district: 'Dindigul',
      description: 'Morning harvest sorted into 25 kg plastic crates. Firm red-turning fruit.',
      quality: buildProduceQualityAssessment({
        hasPhoto: false,
        checklist: ['clean_uniform', 'minimal_blemish', 'fresh_harvest', 'sorted_lot'],
        farmerConfirmedGrade: 'A',
      }),
      referenceMandiId: 'oddanchatram',
      startingBidPerUnit: 2500,
      reservePricePerUnit: 2700,
      minBidIncrement: 50,
      pickupPreference: 'farm_pickup',
      contactPreference: 'app_demo',
      sellerName: 'Senthilkumar M. (Demo Farmer)',
      sellerVillage: 'Kallimandayam, Dindigul',
      status: 'live',
      startsAt: isoOffset(-15),
      endsAt: isoOffset(18),
      bids: [
        {
          id: 'b-t-1',
          auctionId: 'demo-auc-tomato-oddanchatram',
          bidderName: DEMO_BUYERS[0].name,
          bidderLocation: DEMO_BUYERS[0].location,
          bidderType: 'demo_participant',
          amountPerUnit: 2500,
          timestamp: isoOffset(-12),
          isSimulated: true,
        },
        {
          id: 'b-t-2',
          auctionId: 'demo-auc-tomato-oddanchatram',
          bidderName: DEMO_BUYERS[2].name,
          bidderLocation: DEMO_BUYERS[2].location,
          bidderType: 'demo_participant',
          amountPerUnit: 2600,
          timestamp: isoOffset(-7),
          isSimulated: true,
        },
        {
          id: 'b-t-3',
          auctionId: 'demo-auc-tomato-oddanchatram',
          bidderName: DEMO_BUYERS[1].name,
          bidderLocation: DEMO_BUYERS[1].location,
          bidderType: 'demo_participant',
          amountPerUnit: 2750,
          timestamp: isoOffset(-3),
          isSimulated: true,
        },
      ],
      currentHighestBid: 2750,
      winningBid: null,
    },
    {
      id: 'demo-auc-paddy-thanjavur',
      isDemo: true,
      title: {
        ta: 'பொன்னி நெல் · 30 குவிண்டால் (மாதிரி ஏலம்)',
        en: 'Cauvery Delta Ponni Paddy · 30 q (Demo)',
      },
      commodityId: 'paddy',
      imageUri: null,
      quantityUnits: 30,
      unitLabel: paddy.unitLabel,
      harvestDate: '2026-12-18',
      locationName: 'Orathanadu',
      district: 'Thanjavur',
      description: 'Sun-dried clean threshed paddy stored in 50 kg gunny bags near main road.',
      quality: buildProduceQualityAssessment({
        hasPhoto: false,
        checklist: ['clean_uniform', 'fresh_harvest', 'sorted_lot'],
        farmerConfirmedGrade: 'A',
      }),
      referenceMandiId: 'thanjavur',
      startingBidPerUnit: 2220,
      reservePricePerUnit: 2350,
      minBidIncrement: 25,
      pickupPreference: 'farm_pickup',
      contactPreference: 'app_demo',
      sellerName: 'Karthikeyan R. (Demo Farmer)',
      sellerVillage: 'Pappanadu, Thanjavur',
      status: 'live',
      startsAt: isoOffset(-20),
      endsAt: isoOffset(11),
      bids: [
        {
          id: 'b-p-1',
          auctionId: 'demo-auc-paddy-thanjavur',
          bidderName: DEMO_BUYERS[0].name,
          bidderLocation: DEMO_BUYERS[0].location,
          bidderType: 'demo_participant',
          amountPerUnit: 2245,
          timestamp: isoOffset(-10),
          isSimulated: true,
        },
        {
          id: 'b-p-2',
          auctionId: 'demo-auc-paddy-thanjavur',
          bidderName: DEMO_BUYERS[3].name,
          bidderLocation: DEMO_BUYERS[3].location,
          bidderType: 'demo_participant',
          amountPerUnit: 2295,
          timestamp: isoOffset(-4),
          isSimulated: true,
        },
      ],
      currentHighestBid: 2295,
      winningBid: null,
    },
    {
      id: 'demo-auc-turmeric-salem',
      isDemo: true,
      title: {
        ta: 'உலர்ந்த விரலி மஞ்சள் · 8 குவிண்டால் (மாதிரி)',
        en: 'Cured Finger Turmeric · 8 q (Demo)',
      },
      commodityId: 'turmeric',
      imageUri: null,
      quantityUnits: 8,
      unitLabel: turmeric.unitLabel,
      harvestDate: '2026-12-17',
      locationName: 'Attur',
      district: 'Salem',
      description: 'Polished dry finger turmeric packed in clean jute sacks.',
      quality: buildProduceQualityAssessment({
        hasPhoto: false,
        checklist: ['clean_uniform', 'minimal_blemish', 'sorted_lot'],
        farmerConfirmedGrade: 'A',
      }),
      referenceMandiId: 'salem',
      startingBidPerUnit: 13200,
      reservePricePerUnit: 13800,
      minBidIncrement: 100,
      pickupPreference: 'mandi_drop',
      contactPreference: 'app_demo',
      sellerName: 'Murugesan P. (Demo Farmer)',
      sellerVillage: 'Thalaivasal, Salem',
      status: 'live',
      startsAt: isoOffset(-9),
      endsAt: isoOffset(26),
      bids: [
        {
          id: 'b-tu-1',
          auctionId: 'demo-auc-turmeric-salem',
          bidderName: DEMO_BUYERS[4].name,
          bidderLocation: DEMO_BUYERS[4].location,
          bidderType: 'demo_participant',
          amountPerUnit: 13300,
          timestamp: isoOffset(-5),
          isSimulated: true,
        },
        {
          id: 'b-tu-2',
          auctionId: 'demo-auc-turmeric-salem',
          bidderName: DEMO_BUYERS[1].name,
          bidderLocation: DEMO_BUYERS[1].location,
          bidderType: 'demo_participant',
          amountPerUnit: 13600,
          timestamp: isoOffset(-2),
          isSimulated: true,
        },
      ],
      currentHighestBid: 13600,
      winningBid: null,
    },
    {
      id: 'demo-auc-onion-dindigul',
      isDemo: true,
      title: {
        ta: 'சின்ன வெங்காயம் · 15 குவிண்டால் (மாதிரி)',
        en: 'Cured Small Onion Lot · 15 q (Demo)',
      },
      commodityId: 'onion',
      imageUri: null,
      quantityUnits: 15,
      unitLabel: onion.unitLabel,
      harvestDate: '2026-12-19',
      locationName: 'Nilakottai',
      district: 'Dindigul',
      description: 'Well-cured red shallots bagged in 40 kg mesh sacks.',
      quality: buildProduceQualityAssessment({
        hasPhoto: false,
        checklist: ['clean_uniform', 'fresh_harvest'],
        farmerConfirmedGrade: 'B',
      }),
      referenceMandiId: 'dindigul',
      startingBidPerUnit: 3050,
      reservePricePerUnit: 3250,
      minBidIncrement: 50,
      pickupPreference: 'buyer_arranged',
      contactPreference: 'phone_demo',
      sellerName: 'Anitha V. (Demo Farmer)',
      sellerVillage: 'Batlagundu, Dindigul',
      status: 'upcoming',
      startsAt: isoOffset(30),
      endsAt: isoOffset(90),
      bids: [],
      currentHighestBid: 3050,
      winningBid: null,
    },
    {
      id: 'demo-auc-banana-trichy',
      isDemo: true,
      title: {
        ta: 'பூவன் வாழை · 20 குவிண்டால் (முடிந்த மாதிரி ஏலம்)',
        en: 'Poovan Banana Bunches · 20 q (Completed Demo)',
      },
      commodityId: 'banana',
      imageUri: null,
      quantityUnits: 20,
      unitLabel: banana.unitLabel,
      harvestDate: '2026-12-18',
      locationName: 'Lalgudi',
      district: 'Tiruchirappalli',
      description: 'Uniform green bunches harvested from riverside belt.',
      quality: buildProduceQualityAssessment({
        hasPhoto: false,
        checklist: ['clean_uniform', 'fresh_harvest', 'sorted_lot'],
        farmerConfirmedGrade: 'A',
      }),
      referenceMandiId: 'tiruchirappalli',
      startingBidPerUnit: 2800,
      reservePricePerUnit: 2950,
      minBidIncrement: 50,
      pickupPreference: 'farm_pickup',
      contactPreference: 'app_demo',
      sellerName: 'Palanivel S. (Demo Farmer)',
      sellerVillage: 'Musiri, Tiruchirappalli',
      status: 'completed',
      startsAt: isoOffset(-120),
      endsAt: isoOffset(-10),
      bids: [
        {
          id: 'b-b-1',
          auctionId: 'demo-auc-banana-trichy',
          bidderName: DEMO_BUYERS[0].name,
          bidderLocation: DEMO_BUYERS[0].location,
          bidderType: 'demo_participant',
          amountPerUnit: 2900,
          timestamp: isoOffset(-60),
          isSimulated: true,
        },
        {
          id: 'b-b-2',
          auctionId: 'demo-auc-banana-trichy',
          bidderName: DEMO_BUYERS[2].name,
          bidderLocation: DEMO_BUYERS[2].location,
          bidderType: 'demo_participant',
          amountPerUnit: 3050,
          timestamp: isoOffset(-25),
          isSimulated: true,
        },
      ],
      currentHighestBid: 3050,
      winningBid: {
        id: 'b-b-2',
        auctionId: 'demo-auc-banana-trichy',
        bidderName: DEMO_BUYERS[2].name,
        bidderLocation: DEMO_BUYERS[2].location,
        bidderType: 'demo_participant',
        amountPerUnit: 3050,
        timestamp: isoOffset(-25),
        isSimulated: true,
      },
    },
    {
      id: 'demo-auc-groundnut-dindigul',
      isDemo: true,
      title: {
        ta: 'நிலக்கடலை · 10 குவிண்டால் (முடிந்த மாதிரி ஏலம்)',
        en: 'Dry Groundnut Pods · 10 q (Completed Demo)',
      },
      commodityId: 'groundnut',
      imageUri: null,
      quantityUnits: 10,
      unitLabel: groundnut.unitLabel,
      harvestDate: '2026-12-16',
      locationName: 'Pollachi',
      district: 'Coimbatore',
      description: 'Clean sun-dried pods ready for oil mill or grading buyer.',
      quality: buildProduceQualityAssessment({
        hasPhoto: false,
        checklist: ['clean_uniform', 'sorted_lot'],
        farmerConfirmedGrade: 'B',
      }),
      referenceMandiId: 'coimbatore',
      startingBidPerUnit: 6150,
      reservePricePerUnit: 6400,
      minBidIncrement: 100,
      pickupPreference: 'buyer_arranged',
      contactPreference: 'app_demo',
      sellerName: 'Velumani K. (Demo Farmer)',
      sellerVillage: 'Kinathukadavu, Coimbatore',
      status: 'completed',
      startsAt: isoOffset(-180),
      endsAt: isoOffset(-35),
      bids: [
        {
          id: 'b-g-1',
          auctionId: 'demo-auc-groundnut-dindigul',
          bidderName: DEMO_BUYERS[1].name,
          bidderLocation: DEMO_BUYERS[1].location,
          bidderType: 'demo_participant',
          amountPerUnit: 6550,
          timestamp: isoOffset(-45),
          isSimulated: true,
        },
      ],
      currentHighestBid: 6550,
      winningBid: {
        id: 'b-g-1',
        auctionId: 'demo-auc-groundnut-dindigul',
        bidderName: DEMO_BUYERS[1].name,
        bidderLocation: DEMO_BUYERS[1].location,
        bidderType: 'demo_participant',
        amountPerUnit: 6550,
        timestamp: isoOffset(-45),
        isSimulated: true,
      },
    },
  ];
}

export function buildListingFromDraft(
  draft: CreateAuctionDraft,
  nowMs: number = Date.now(),
): AuctionListing {
  const commodity = getCommodityById(draft.commodityId);
  const startsAt = new Date(nowMs).toISOString();
  const durationMin = Math.max(1, Math.min(240, draft.durationMinutes));
  const endsAt = new Date(nowMs + durationMin * 60_000).toISOString();

  return {
    id: `farmer-auc-${nowMs}-${Math.floor(Math.random() * 1000)}`,
    isDemo: true,
    title: {
      ta: `${commodity.name.ta} · ${draft.quantityUnits} (Grade ${draft.farmerConfirmedGrade} · மாதிரி)`,
      en: `${commodity.name.en} Lot · ${draft.quantityUnits} (Grade ${draft.farmerConfirmedGrade} · Demo)`,
    },
    commodityId: draft.commodityId,
    imageUri: draft.imageUri,
    quantityUnits: Math.max(0.5, draft.quantityUnits),
    unitLabel: commodity.unitLabel,
    harvestDate: draft.harvestDate,
    locationName: draft.locationName.trim() || 'Farmer Field',
    district: draft.district.trim() || 'Tamil Nadu',
    description: draft.description.trim(),
    quality: buildProduceQualityAssessment({
      hasPhoto: Boolean(draft.imageUri),
      imageWidth: draft.imageWidth,
      imageHeight: draft.imageHeight,
      checklist: draft.checklist,
      farmerConfirmedGrade: draft.farmerConfirmedGrade,
    }),
    referenceMandiId: draft.referenceMandiId,
    startingBidPerUnit: Math.round(draft.startingBidPerUnit),
    reservePricePerUnit:
      draft.reservePricePerUnit && draft.reservePricePerUnit > 0
        ? Math.round(draft.reservePricePerUnit)
        : null,
    minBidIncrement: Math.max(10, Math.round(draft.minBidIncrement)),
    pickupPreference: draft.pickupPreference,
    contactPreference: draft.contactPreference,
    sellerName: draft.sellerName.trim() || 'Demo Farmer',
    sellerVillage: draft.locationName.trim() || draft.district.trim() || 'Tamil Nadu',
    status: 'live',
    startsAt,
    endsAt,
    bids: [],
    currentHighestBid: Math.round(draft.startingBidPerUnit),
    winningBid: null,
    createdByFarmerDemo: true,
  };
}

/**
 * Advances auction statuses (upcoming -> live, live -> completed with winningBid)
 * and deterministically triggers a simulated participant bid when appropriate.
 */
export function advanceAuctionSimulationTick(
  listings: AuctionListing[],
  tickIndex: number,
  nowMs: number = Date.now(),
  triggerSimulatedBid: boolean = false,
): AuctionListing[] {
  let simulatedBidPlacedThisTick = false;

  return listings.map((listing, idx) => {
    const startMs = new Date(listing.startsAt).getTime();
    const endMs = new Date(listing.endsAt).getTime();

    if (listing.status === 'upcoming' && Number.isFinite(startMs) && nowMs >= startMs) {
      return { ...listing, status: 'live' };
    }

    if (listing.status === 'live' && Number.isFinite(endMs) && nowMs >= endMs) {
      const winner = listing.bids.length > 0 ? listing.bids[listing.bids.length - 1] : null;
      return {
        ...listing,
        status: 'completed',
        winningBid: winner,
      };
    }

    // Deterministic simulated bid on 1 live listing per simulation pulse (cap below absurd escalation)
    if (
      triggerSimulatedBid &&
      !simulatedBidPlacedThisTick &&
      listing.status === 'live' &&
      (tickIndex + idx) % listings.length === idx &&
      listing.bids.length < 9
    ) {
      const ceiling =
        listing.reservePricePerUnit !== null
          ? Math.round(listing.reservePricePerUnit * 1.15)
          : Math.round(listing.startingBidPerUnit * 1.25);

      const nextAmount = getMinimumNextBid(listing);
      if (nextAmount <= ceiling) {
        const lastBidder = listing.bids[listing.bids.length - 1]?.bidderName;
        const participant =
          DEMO_BUYERS[(tickIndex + idx) % DEMO_BUYERS.length] ?? DEMO_BUYERS[0];
        if (participant.name !== lastBidder) {
          simulatedBidPlacedThisTick = true;
          const newBid: AuctionBid = {
            id: `sim-bid-${nowMs}-${idx}`,
            auctionId: listing.id,
            bidderName: participant.name,
            bidderLocation: participant.location,
            bidderType: 'demo_participant',
            amountPerUnit: nextAmount,
            timestamp: new Date(nowMs).toISOString(),
            isSimulated: true,
          };
          return {
            ...listing,
            bids: [...listing.bids, newBid],
            currentHighestBid: nextAmount,
          };
        }
      }
    }

    return listing;
  });
}

async function getStorage(): Promise<{
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, val: string) => Promise<void>;
} | null> {
  try {
    const mod = await import('@react-native-async-storage/async-storage');
    return mod.default ?? (mod as unknown as {
      getItem: (k: string) => Promise<string | null>;
      setItem: (k: string, v: string) => Promise<void>;
    });
  } catch {
    return null;
  }
}

export async function loadPersistedAuctionState(): Promise<{
  listings: AuctionListing[];
  watchlistIds: string[];
  role: MarketplaceRole;
}> {
  const seed = createSeedAuctionListings();
  try {
    const storage = await getStorage();
    if (!storage) {
      return { listings: seed, watchlistIds: [], role: 'farmer' };
    }
    const [rawListings, rawWatchlist, rawRole] = await Promise.all([
      storage.getItem(STORAGE_KEY_LISTINGS),
      storage.getItem(STORAGE_KEY_WATCHLIST),
      storage.getItem(STORAGE_KEY_ROLE),
    ]);

    let listings = seed;
    if (rawListings) {
      const parsed = JSON.parse(rawListings) as AuctionListing[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        listings = parsed;
      }
    }

    const watchlistIds = rawWatchlist ? (JSON.parse(rawWatchlist) as string[]) : [];
    const role: MarketplaceRole = rawRole === 'buyer' ? 'buyer' : 'farmer';

    return {
      listings: advanceAuctionSimulationTick(listings, 0, Date.now(), false),
      watchlistIds: Array.isArray(watchlistIds) ? watchlistIds : [],
      role,
    };
  } catch {
    return { listings: seed, watchlistIds: [], role: 'farmer' };
  }
}

export async function savePersistedListings(listings: AuctionListing[]): Promise<void> {
  try {
    const storage = await getStorage();
    if (storage) await storage.setItem(STORAGE_KEY_LISTINGS, JSON.stringify(listings));
  } catch {
    // Non-fatal persistence failure
  }
}

export async function savePersistedWatchlist(ids: string[]): Promise<void> {
  try {
    const storage = await getStorage();
    if (storage) await storage.setItem(STORAGE_KEY_WATCHLIST, JSON.stringify(ids));
  } catch {
    // Non-fatal persistence failure
  }
}

export async function savePersistedRole(role: MarketplaceRole): Promise<void> {
  try {
    const storage = await getStorage();
    if (storage) await storage.setItem(STORAGE_KEY_ROLE, role);
  } catch {
    // Non-fatal persistence failure
  }
}
