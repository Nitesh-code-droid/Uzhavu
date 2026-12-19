import type { Lang } from '@/constants/uzhavu-i18n';
import type {
  AuctionStatus,
  FarmerQualityGrade,
  MarketplaceRole,
  PickupPreference,
  QualityChecklistKey,
} from '@/services/auction';

export interface AuctionUiStrings {
  backHome: string;
  navWeather: string;
  navLeaf: string;
  navMandi: string;
  navDirect: string;

  eyebrow: string;
  pageTitle: string;
  pageSubtitle: string;
  simBannerTitle: string;
  simBannerBody: string;

  roleLabel: string;
  roles: Record<MarketplaceRole, string>;

  tabMarketplace: string;
  tabCreate: string;
  tabMyActivity: string;
  tabPulse: string;

  statusFilterAll: string;
  statuses: Record<AuctionStatus, string>;
  searchPlaceholder: string;

  startingBidLabel: string;
  currentBidLabel: string;
  winningBidLabel: string;
  bidsCountLabel: (n: number) => string;
  timeLeftLabel: string;
  endedLabel: string;
  upcomingLabel: string;
  enterRoomCta: string;
  saveListingCta: string;
  savedListingCta: string;
  demoTag: string;
  simulatedBidTag: string;
  yourDemoBidTag: string;

  roomBackToList: string;
  roomBidHistoryTitle: string;
  roomMinNextBidLabel: string;
  roomPlaceBidCta: string;
  roomQuickAdd: string;
  roomCustomPlaceholder: string;
  roomReserveLabel: string;
  roomNoReserve: string;
  roomSellerLabel: string;
  roomHarvestLabel: string;
  roomPickupLabel: string;
  roomQualityTitle: string;
  roomAuctionClosedNotice: string;
  roomNoBidsYet: string;
  roomSimulateNowBtn: string;

  wizardSteps: [string, string, string, string];
  stepNext: string;
  stepBack: string;
  publishDemoBtn: string;
  publishedToast: string;

  addPhotoCamera: string;
  addPhotoGallery: string;
  removePhoto: string;
  commodityLabel: string;
  quantityLabel: string;
  harvestDateLabel: string;
  locationLabel: string;
  districtLabel: string;
  sellerNameLabel: string;
  descriptionLabel: string;

  qualityTitle: string;
  qualitySubtitle: string;
  checklistLabel: string;
  checklistItems: Record<QualityChecklistKey, string>;
  gradeLabel: string;
  grades: Record<FarmerQualityGrade, string>;

  advisorTitle: string;
  advisorMandiRef: string;
  advisorRange: string;
  advisorSuggestedStart: string;
  advisorGrossExpected: string;
  advisorNetExpected: string;
  editableStartingBid: string;
  reservePriceOptional: string;
  durationMinutesLabel: string;
  minIncrementLabel: string;
  pickupLabel: string;
  pickups: Record<PickupPreference, string>;
  readinessTitle: string;
  previewHeading: string;

  brainTitle: string;
  brainSubtitle: string;

  activityTitle: string;
  watchlistTitle: string;
  myBidsTitle: string;
  myListingsTitle: string;
  emptyWatchlist: string;
  emptyMyBids: string;
  emptyMyListings: string;

  pulseTitle: string;
  pulseSubtitle: string;
  pulseTopCommodities: string;
  pulseActiveAuctions: string;
  pulseMovers: string;
}

export const AUCTION_STRINGS: Record<Lang, AuctionUiStrings> = {
  ta: {
    backHome: 'முகப்பு',
    navWeather: 'வானிலை',
    navLeaf: 'இலை சோதனை',
    navMandi: 'மண்டி விலை',
    navDirect: 'நேரடி ஏலம்',

    eyebrow: 'உழவு நேரடி · AI விவசாய ஏலச் சந்தை',
    pageTitle: 'விவசாயி நேரடி ஏலச் சந்தை (Uzhavu Direct)',
    pageSubtitle: 'இடைத்தரகர் இன்றி வாங்குபவர்களுடன் நேரடியாக இணைக்கும் உருவகப்படுத்தப்பட்ட ஏலத் தளம்',
    simBannerTitle: 'உருவகப்படுத்தப்பட்ட ஏலச் செயல்விளக்கம் (DEMO SIMULATION)',
    simBannerBody:
      'இதில் உள்ள ஏலங்களும் வாங்குபவர் விலைகளும் சோதனைக்காக உருவாக்கப்பட்டவை; உண்மையான பணப் பரிவர்த்தனை அல்லது சட்ட ஒப்பந்தம் இல்லை.',

    roleLabel: 'பயன்பாட்டு முறை',
    roles: {
      farmer: 'விவசாயி',
      buyer: 'வாங்குபவர்',
    },

    tabMarketplace: 'நேரடி ஏலங்கள்',
    tabCreate: '+ ஏலம் உருவாக்கு',
    tabMyActivity: 'என் செயல்பாடு',
    tabPulse: 'சந்தை துடிப்பு',

    statusFilterAll: 'அனைத்தும்',
    statuses: {
      live: 'நடைபெறுகிறது',
      upcoming: 'வரவிருக்கும்',
      completed: 'முடிந்தது',
    },
    searchPlaceholder: 'பொருள் அல்லது ஊர் தேடு…',

    startingBidLabel: 'தொடக்க விலை',
    currentBidLabel: 'தற்போதைய உச்ச ஏலம்',
    winningBidLabel: 'மாதிரி வென்ற ஏலம்',
    bidsCountLabel: (n) => `${n} ஏலங்கள்`,
    timeLeftLabel: 'மீதமுள்ள நேரம்',
    endedLabel: 'ஏலம் முடிந்தது',
    upcomingLabel: 'விரைவில் தொடங்கும்',
    enterRoomCta: 'ஏல அறைக்குள் செல்',
    saveListingCta: 'சேமி',
    savedListingCta: 'சேமிக்கப்பட்டது',
    demoTag: 'மாதிரி',
    simulatedBidTag: 'உருவகப்படுத்தப்பட்ட ஏலம்',
    yourDemoBidTag: 'உங்கள் மாதிரி ஏலம்',

    roomBackToList: 'ஏலப் பட்டியலுக்குத் திரும்பு',
    roomBidHistoryTitle: 'ஏல வரலாறு (மாதிரி நிகழ்வு)',
    roomMinNextBidLabel: 'குறைந்தபட்ச அடுத்த ஏலம்',
    roomPlaceBidCta: 'மாதிரி ஏலம் போடு',
    roomQuickAdd: 'விரைவு உயர்வு',
    roomCustomPlaceholder: 'தொகை உள்ளிடு (₹)',
    roomReserveLabel: 'பாதுகாப்பு விலை',
    roomNoReserve: 'இலக்கு விலை இல்லை',
    roomSellerLabel: 'விவசாயி',
    roomHarvestLabel: 'அறுவடை',
    roomPickupLabel: 'எடுத்துச் செல்லல்',
    roomQualityTitle: 'விவசாயி உறுதிப்படுத்திய தரம்',
    roomAuctionClosedNotice: 'இந்த உருவகப்படுத்தப்பட்ட ஏலம் நிறைவடைந்துள்ளது.',
    roomNoBidsYet: 'இன்னும் மாதிரி ஏலங்கள் இல்லை — முதல் ஏலத்தைப் போடலாம்.',
    roomSimulateNowBtn: 'மாதிரி போட்டி ஏலத்தை இயக்கு',

    wizardSteps: ['1. விளைபொருள்', '2. தரம் சரிபார்ப்பு', '3. AI விலை ஆலோசனை', '4. அமைப்பு & வெளியீடு'],
    stepNext: 'அடுத்த படி →',
    stepBack: '← முந்தைய படி',
    publishDemoBtn: 'மாதிரி ஏலத்தைத் தொடங்கு',
    publishedToast: 'உங்கள் மாதிரி ஏலம் நேரடிப் பட்டியலில் சேர்க்கப்பட்டது!',

    addPhotoCamera: 'கேமரா படம்',
    addPhotoGallery: 'கேலரி தேர்வு',
    removePhoto: 'படம் அகற்று',
    commodityLabel: 'விளைபொருள் (மண்டி தரவுடன் இணைக்கப்பட்டது)',
    quantityLabel: 'அளவு',
    harvestDateLabel: 'அறுவடைத் தேதி',
    locationLabel: 'ஊர் / கிராமம்',
    districtLabel: 'மாவட்டம்',
    sellerNameLabel: 'விவசாயி பெயர்',
    descriptionLabel: 'பயிர் / பேக்கிங் குறிப்பு (விருப்பம்)',

    qualityTitle: 'AI உதவி காட்சித் தரம் & விவசாயி உறுதிப்படுத்தல்',
    qualitySubtitle:
      'சாதாரண படத்திலிருந்து எடை, பழுப்பு அளவு அல்லது பூச்சிக்கொல்லி எச்சத்தை கணிக்க முடியாது; காட்சிச் சரிபார்ப்பின் அடிப்படையில் நீங்களே தரத்தை உறுதிப்படுத்தலாம்.',
    checklistLabel: 'காட்சிச் சரிபார்ப்புகள்',
    checklistItems: {
      clean_uniform: 'சுத்தமான & சீரான அளவு',
      minimal_blemish: 'புள்ளிகள் / சேதம் மிகக் குறைவு',
      fresh_harvest: 'புதிய அறுவடைப் பொலிவு',
      sorted_lot: 'தரம் பிரித்து அடுக்கப்பட்டது',
    },
    gradeLabel: 'விவசாயி உறுதிப்படுத்தும் தரம்',
    grades: {
      A: 'தரம் A (உயர் தரம்)',
      B: 'தரம் B (சாதாரண நல்ல தரம்)',
      C: 'தரம் C (கலப்பு / இரண்டாம் தரம்)',
    },

    advisorTitle: 'உழவு விலை ஆலோசகர் (Price Advisor)',
    advisorMandiRef: 'மண்டி ஒப்பீட்டுச் சந்தை',
    advisorRange: 'மாதிரி சந்தை வரம்பு',
    advisorSuggestedStart: 'பரிந்துரைக்கப்பட்ட தொடக்க ஏலம்',
    advisorGrossExpected: 'எதிர்பார்க்கப்படும் மொத்த மதிப்பு',
    advisorNetExpected: 'போக்குவரத்திற்குப் பிறகான மதிப்பீடு',
    editableStartingBid: 'தொடக்க ஏல விலை (திருத்தலாம்)',
    reservePriceOptional: 'பாதுகாப்பு விலை (விருப்பம்)',
    durationMinutesLabel: 'ஏல நேரம் (நிமிடங்கள்)',
    minIncrementLabel: 'குறைந்தபட்ச உயர்வு (₹)',
    pickupLabel: 'பொருள் வழங்கும் முறை',
    pickups: {
      farm_pickup: 'வயலிலிருந்து நேரடி எடுத்துச்செல்லல்',
      mandi_drop: 'அருகிலுள்ள மையத்தில் ஒப்படைப்பு',
      buyer_arranged: 'வாங்குபவர் வாகன ஏற்பாடு',
    },
    readinessTitle: 'ஸ்மார்ட் ஏலத் தயார்நிலை மதிப்பெண்',
    previewHeading: 'வெளியிடும் முன் முன்னோட்டம்',

    brainTitle: 'உழவு ஏல மூளை (Auction Brain)',
    brainSubtitle: 'உருவகப்படுத்தப்பட்ட ஏலப் போட்டி & மண்டி விலை ஒப்பீட்டு நுண்ணறிவு',

    activityTitle: 'என் மாதிரி செயல்பாடுகள்',
    watchlistTitle: 'சேமித்த ஏலங்கள்',
    myBidsTitle: 'நான் போட்ட மாதிரி ஏலங்கள்',
    myListingsTitle: 'நான் உருவாக்கிய மாதிரி ஏலங்கள்',
    emptyWatchlist: 'நீங்கள் இன்னும் எந்த ஏலத்தையும் சேமிக்கவில்லை.',
    emptyMyBids: 'நீங்கள் இன்னும் எந்த மாதிரி ஏலமும் போடவில்லை.',
    emptyMyListings: 'நீங்கள் இன்னும் எந்த மாதிரி ஏலமும் வெளியிடவில்லை.',

    pulseTitle: 'சமூக சந்தை துடிப்பு (Community Market Pulse)',
    pulseSubtitle: 'மாதிரி ஏல இயக்கம் & தமிழ்நாடு சந்தை விலை அசைவுகள்',
    pulseTopCommodities: 'அதிகம் பார்க்கப்படும் பயிர்கள் (மாதிரி)',
    pulseActiveAuctions: 'செயலில் உள்ள மாதிரி ஏலங்கள்',
    pulseMovers: 'மாதிரி சந்தை மாற்றங்கள்',
  },
  en: {
    backHome: 'Home',
    navWeather: 'Weather',
    navLeaf: 'Leaf Scan',
    navMandi: 'Mandi',
    navDirect: 'Direct',

    eyebrow: 'UZHAVU DIRECT · AI FARMER MARKETPLACE',
    pageTitle: 'Direct Farm-to-Buyer Live Auctions',
    pageSubtitle: 'Simulated live auctions connecting Tamil Nadu farmers directly with buyers',
    simBannerTitle: 'DEMO SIMULATION — NO REAL MONEY OR BINDING CONTRACTS',
    simBannerBody:
      'All listings, participants, and bids shown here are simulated for demonstration. No real payments or verified transactions occur.',

    roleLabel: 'Mode',
    roles: {
      farmer: 'Farmer Mode',
      buyer: 'Buyer Mode',
    },

    tabMarketplace: 'Live Marketplace',
    tabCreate: '+ Create Auction',
    tabMyActivity: 'My Activity',
    tabPulse: 'Market Pulse',

    statusFilterAll: 'All',
    statuses: {
      live: 'Live',
      upcoming: 'Upcoming',
      completed: 'Completed',
    },
    searchPlaceholder: 'Search commodity or village…',

    startingBidLabel: 'Starting Bid',
    currentBidLabel: 'Current High Bid',
    winningBidLabel: 'Demo Winning Bid',
    bidsCountLabel: (n) => `${n} demo bids`,
    timeLeftLabel: 'Time Left',
    endedLabel: 'Closed',
    upcomingLabel: 'Starts Soon',
    enterRoomCta: 'Enter Bidding Room',
    saveListingCta: 'Save',
    savedListingCta: 'Saved',
    demoTag: 'DEMO',
    simulatedBidTag: 'Simulated Bid',
    yourDemoBidTag: 'Your Demo Bid',

    roomBackToList: '← Back to Listings',
    roomBidHistoryTitle: 'Simulated Bid Feed',
    roomMinNextBidLabel: 'Minimum Next Bid',
    roomPlaceBidCta: 'Place Demo Bid',
    roomQuickAdd: 'Quick Bid',
    roomCustomPlaceholder: 'Enter ₹ amount',
    roomReserveLabel: 'Reserve Price',
    roomNoReserve: 'No Reserve Set',
    roomSellerLabel: 'Seller',
    roomHarvestLabel: 'Harvested',
    roomPickupLabel: 'Handover',
    roomQualityTitle: 'Quality Checklist & Grade',
    roomAuctionClosedNotice: 'This simulated auction has closed.',
    roomNoBidsYet: 'No simulated bids placed yet — be the first demo bidder.',
    roomSimulateNowBtn: 'Trigger Demo Rival Bid',

    wizardSteps: ['1. Produce', '2. Quality Check', '3. Price Advisor', '4. Settings & Publish'],
    stepNext: 'Next Step →',
    stepBack: '← Back',
    publishDemoBtn: 'Publish Demo Auction',
    publishedToast: 'Demo auction published to the live marketplace!',

    addPhotoCamera: 'Take Photo',
    addPhotoGallery: 'Pick Photo',
    removePhoto: 'Remove',
    commodityLabel: 'Commodity (linked to Mandi dataset)',
    quantityLabel: 'Lot Quantity',
    harvestDateLabel: 'Harvest Date',
    locationLabel: 'Village / Block',
    districtLabel: 'District',
    sellerNameLabel: 'Farmer Name',
    descriptionLabel: 'Packing / Lot Notes (optional)',

    qualityTitle: 'AI-Assisted Visual Checklist & Farmer Grade',
    qualitySubtitle:
      'Photos alone cannot verify weight, internal ripeness, or pesticide residue. Confirm visual lot condition below — separate from leaf disease AI.',
    checklistLabel: 'Visual Lot Checks',
    checklistItems: {
      clean_uniform: 'Clean & uniform size',
      minimal_blemish: 'Minimal visible blemishes',
      fresh_harvest: 'Fresh harvest appearance',
      sorted_lot: 'Sorted / graded lot',
    },
    gradeLabel: 'Farmer-Confirmed Grade',
    grades: {
      A: 'Grade A (Uniform Prime)',
      B: 'Grade B (Standard Good)',
      C: 'Grade C (Mixed / Second)',
    },

    advisorTitle: 'Uzhavu Price Advisor',
    advisorMandiRef: 'Benchmark Mandi',
    advisorRange: 'Demo Mandi Band',
    advisorSuggestedStart: 'Suggested Starting Bid',
    advisorGrossExpected: 'Expected Gross at Start',
    advisorNetExpected: 'Est. Net After Transport',
    editableStartingBid: 'Starting Bid (Editable ₹)',
    reservePriceOptional: 'Reserve Price (Optional ₹)',
    durationMinutesLabel: 'Auction Duration (mins)',
    minIncrementLabel: 'Min Bid Increment (₹)',
    pickupLabel: 'Pickup / Delivery',
    pickups: {
      farm_pickup: 'Direct Farm Pickup',
      mandi_drop: 'Local Collection Centre Drop',
      buyer_arranged: 'Buyer Arranged Transport',
    },
    readinessTitle: 'Smart Auction Readiness Score',
    previewHeading: 'Pre-Publish Summary',

    brainTitle: 'Uzhavu Auction Brain',
    brainSubtitle: 'Deterministic demand, reserve & mandi comparison intelligence',

    activityTitle: 'My Demo Marketplace Activity',
    watchlistTitle: 'Saved Watchlist',
    myBidsTitle: 'My Demo Bids',
    myListingsTitle: 'My Published Demo Lots',
    emptyWatchlist: 'No saved auctions yet. Bookmark any lot to track it here.',
    emptyMyBids: 'You have not placed any demo bids yet.',
    emptyMyListings: 'You have not published a demo auction yet.',

    pulseTitle: 'Community Market Pulse',
    pulseSubtitle: 'Simulated auction activity alongside demo mandi movements',
    pulseTopCommodities: 'Popular Demo Commodities',
    pulseActiveAuctions: 'Most Active Demo Auctions',
    pulseMovers: 'Indicative Mandi Movements (Demo)',
  },
};
