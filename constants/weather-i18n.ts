/**
 * Bilingual (Tamil & English) UI strings for Uzhavu's Weather Intelligence module.
 * Consumes the shared Lang type ('ta' | 'en') from constants/uzhavu-i18n.ts without
 * modifying voice-agent conversation content.
 */

import type { Lang } from '@/constants/uzhavu-i18n';
import type {
  CropType,
  LocationSource,
  RecommendationSeverity,
  WeatherConditionCode,
  WeatherDataSource,
  WeatherErrorCode,
} from '@/services/weather/weather-types';

export interface WeatherUiStrings {
  weatherTitle: string;
  dashboardEyebrow: string;
  dashboardTagline: string;
  todaysAdvisoryTitle: string;
  advisorySubtitle: string;
  metricsTitle: string;
  currentLabel: string;
  feelsLike: (temp: number) => string;
  feelsLikeLabel: string;
  highShort: string;
  lowShort: string;
  rainChance: string;
  expectedRain: string;
  rainfallLabel: string;
  rainfall24hLabel: string;
  humidity: string;
  wind: string;
  windSpeedLabel: string;
  windDirLabel: string;
  pressureLabel: string;
  visibilityLabel: string;
  unavailableMetric: string;
  hourlyTitle: string;
  fiveDayTitle: string;
  advisoriesTitle: string;
  officialAlertsTitle: string;
  noAlertsGood: string;
  reasonLabel: string;
  actionLabel: string;
  triggerLabel: string;
  forecastTimeLabel: string;
  staleOfflineNotice: string;
  loadingWeather: string;
  refreshLabel: string;
  refreshingLabel: string;
  changeLocationLabel: string;
  noLocationTitle: string;
  noLocationBody: string;
  gpsDeniedHint: string;
  useGpsButton: string;
  selectManuallyButton: string;
  retryButton: string;
  locationModalTitle: string;
  searchPlaceholder: string;
  searchButton: string;
  searching: string;
  noSearchResults: string;
  orCoordinates: string;
  latPlaceholder: string;
  lonPlaceholder: string;
  placeNamePlaceholder: string;
  applyCoordinates: string;
  invalidCoordsError: string;
  useCurrentGps: string;
  closeLabel: string;
  todayLabel: string;
  tomorrowLabel: string;
  cropSelectorLabel: string;
  statusTitle: string;
  statusLive: string;
  statusCached: string;
  statusOfflineStale: string;
  lastUpdatedLabel: string;
  dataSourceLabel: string;
  backToAssistant: string;
  significantRainTag: string;
  navWeatherTab: string;
  navDiseaseTab: string;
  tabAdvisory: string;
  tabForecast: string;
  tabMetrics: string;
  tabHourly: string;
  tabFiveDay: string;
  allAlertsFilter: string;
  locationSource: Record<LocationSource, string>;
  dataSource: Record<WeatherDataSource, string>;
  crops: Record<CropType, string>;
  severity: Record<RecommendationSeverity, string>;
  conditions: Record<WeatherConditionCode, string>;
  errors: Record<WeatherErrorCode, string>;
}

export const WEATHER_STRINGS: Record<Lang, WeatherUiStrings> = {
  ta: {
    weatherTitle: 'வயல் வானிலை',
    dashboardEyebrow: 'உழவு · வானிலை நுண்ணறிவு',
    dashboardTagline: 'வானிலையைப் பார்த்து அடுத்த வயல் முடிவைத் தெளிவாக எடுங்கள்.',
    todaysAdvisoryTitle: 'இன்றைய வயல் ஆலோசனை',
    advisorySubtitle: 'தற்போதைய வானிலை கணிப்பின் அடிப்படையில் பரிந்துரைகள்',
    metricsTitle: 'வயல் வானிலை அளவுகள்',
    currentLabel: 'தற்போது',
    feelsLike: (t) => `உணர்வு ${t}°C`,
    feelsLikeLabel: 'உணர்வு வெப்பம்',
    highShort: 'உச்சம்',
    lowShort: 'குறைவு',
    rainChance: 'மழை வாய்ப்பு',
    expectedRain: 'எதிர்பார்க்கப்படும் மழை',
    rainfallLabel: 'மழை அளவு (1மணி)',
    rainfall24hLabel: 'இன்றைய மழை',
    humidity: 'ஈரப்பதம்',
    wind: 'காற்று',
    windSpeedLabel: 'காற்றின் வேகம்',
    windDirLabel: 'காற்று திசை',
    pressureLabel: 'காற்றழுத்தம்',
    visibilityLabel: 'பார்வைத் தூரம்',
    unavailableMetric: 'தகவல் இல்லை',
    hourlyTitle: 'அடுத்த மணி நேரங்கள்',
    fiveDayTitle: '5 நாள் வானிலை',
    advisoriesTitle: 'விவசாய ஆலோசனைகள்',
    officialAlertsTitle: 'வானிலை எச்சரிக்கைகள்',
    noAlertsGood: 'தற்போது கடுமையான வானிலை எச்சரிக்கைகள் இல்லை.',
    reasonLabel: 'காரணம்',
    actionLabel: 'பரிந்துரை',
    triggerLabel: 'அளவுகோல்',
    forecastTimeLabel: 'கணிப்பு நேரம்',
    staleOfflineNotice: 'இணைய இணைப்பு இல்லாததால் பழைய சேமித்த வானிலை காட்டப்படுகிறது.',
    loadingWeather: 'வானிலை விவரங்கள் பெறப்படுகின்றன…',
    refreshLabel: 'புதுப்பி',
    refreshingLabel: 'புதுப்பிக்கிறது…',
    changeLocationLabel: 'இடம் மாற்று',
    noLocationTitle: 'உங்கள் இடத்தைத் தேர்ந்தெடுக்கவும்',
    noLocationBody: 'உங்கள் வயலுக்கான வானிலை மற்றும் விவசாய ஆலோசனைகளைப் பெற இடம் தேவை.',
    gpsDeniedHint: 'இட அனுமதி மறுக்கப்பட்டது. உங்கள் ஊர் பெயர் அல்லது ஆயத்தொலைவுகளை உள்ளிடவும்.',
    useGpsButton: 'என் இடத்தைப் பயன்படுத்து',
    selectManuallyButton: 'ஊரைத் தேர்ந்தெடு',
    retryButton: 'மீண்டும் முயற்சி',
    locationModalTitle: 'வயல் இடத்தைத் தேர்ந்தெடுக்கவும்',
    searchPlaceholder: 'ஊர் அல்லது மாவட்டப் பெயர் (எ.கா. தஞ்சாவூர்)…',
    searchButton: 'தேடு',
    searching: 'தேடுகிறது…',
    noSearchResults: 'பொருத்தமான இடங்கள் கிடைக்கவில்லை.',
    orCoordinates: 'அல்லது அட்சரேகை / தீர்க்கரேகை உள்ளிடவும்',
    latPlaceholder: 'அட்சரேகை (Latitude)',
    lonPlaceholder: 'தீர்க்கரேகை (Longitude)',
    placeNamePlaceholder: 'இடத்தின் பெயர் (விருப்பம்)',
    applyCoordinates: 'இடத்தைப் பதிவு செய்',
    invalidCoordsError: 'சரியான அட்சரேகை (-90 முதல் 90) மற்றும் தீர்க்கரேகை (-180 முதல் 180) உள்ளிடவும்.',
    useCurrentGps: 'GPS வழியாக இடத்தைக் கண்டறி',
    closeLabel: 'மூடு',
    todayLabel: 'இன்று',
    tomorrowLabel: 'நாளை',
    cropSelectorLabel: 'பயிர் வகை',
    statusTitle: 'வானிலை சேவை நிலை',
    statusLive: 'நேரடித் தரவு',
    statusCached: 'சேமித்த தரவு (சமீபத்தியது)',
    statusOfflineStale: 'ஆஃப்லைன் · பழைய சேமிப்பு',
    lastUpdatedLabel: 'கடைசி புதுப்பிப்பு',
    dataSourceLabel: 'ஆதாரம்',
    backToAssistant: 'முகப்பு',
    significantRainTag: 'மழை',
    navWeatherTab: 'வானிலை',
    navDiseaseTab: 'இலை சோதனை',
    tabAdvisory: 'ஆலோசனை',
    tabForecast: 'முன்னறிவிப்பு',
    tabMetrics: 'அளவுகள்',
    tabHourly: 'மணி நேரம்',
    tabFiveDay: '5 நாட்கள்',
    allAlertsFilter: 'அனைத்தும்',
    locationSource: {
      gps: 'GPS',
      manual: 'கைமுறை',
      cache: 'சேமிப்பு',
    },
    dataSource: {
      onecall_3_0: 'OpenWeather One Call 3.0',
      forecast_2_5: 'OpenWeather Forecast 2.5',
      cache: 'உள்ளூர் சேமிப்பு',
    },
    crops: {
      general: 'பொது',
      paddy: 'நெல்',
      banana: 'வாழை',
      cotton: 'பருத்தி',
      vegetables: 'காய்கறி',
    },
    severity: {
      info: 'தகவல்',
      warning: 'கவனம்',
      critical: 'அவசரம்',
    },
    conditions: {
      clear: 'தெளிவான வானம்',
      clouds: 'மேகமூட்டம்',
      rain: 'மழை',
      drizzle: 'தூறல்',
      thunderstorm: 'இடி மின்னல் மழை',
      mist: 'மெல்லிய பனி',
      haze: 'புகைமூட்டம்',
      fog: 'அடர் பனி',
      dust: 'தூசி காற்று',
      unknown: 'வானிலை',
    },
    errors: {
      MISSING_CREDENTIALS: 'வானிலை சேவைக்கான API அமைப்பு இன்னும் சேர்க்கப்படவில்லை.',
      NETWORK_ERROR: 'இணைய இணைப்பு இல்லை. தயவுசெய்து மீண்டும் முயற்சிக்கவும்.',
      TIMEOUT: 'வானிலை சேவையிலிருந்து பதில் வர தாமதமானது. மீண்டும் முயற்சிக்கவும்.',
      RATE_LIMITED: 'அதிக அளவு கோரிக்கைகள் அனுப்பப்பட்டுள்ளன. சற்று நேரத்தில் முயற்சிக்கவும்.',
      UNAUTHORIZED: 'வானிலை API திறவுகோல் செல்லுபடியாகவில்லை.',
      API_ERROR: 'வானிலை சேவையில் தற்காலிகப் பிழை ஏற்பட்டுள்ளது.',
      INVALID_DATA: 'பெறப்பட்ட வானிலைத் தரவு முழுமையற்றதாக உள்ளது.',
      LOCATION_DENIED: 'இட அனுமதி மறுக்கப்பட்டது. உங்கள் ஊரைக் கைமுறையாகத் தேர்ந்தெடுக்கவும்.',
      LOCATION_UNAVAILABLE: 'தற்போதைய GPS இடத்தைக் கண்டறிய முடியவில்லை. ஊரைத் தேர்ந்தெடுக்கவும்.',
    },
  },
  en: {
    weatherTitle: 'Field Weather',
    dashboardEyebrow: 'UZHAVU · WEATHER INTELLIGENCE',
    dashboardTagline: 'Weather translated into clear farming decisions.',
    todaysAdvisoryTitle: "Today's Farm Advisory",
    advisorySubtitle: 'Actionable guidance derived from current & upcoming forecasts',
    metricsTitle: 'Field Weather Metrics',
    currentLabel: 'Now',
    feelsLike: (t) => `Feels like ${t}°C`,
    feelsLikeLabel: 'Feels Like',
    highShort: 'H',
    lowShort: 'L',
    rainChance: 'Rain chance',
    expectedRain: 'Expected rain',
    rainfallLabel: 'Rainfall (1h)',
    rainfall24hLabel: '24h expected',
    humidity: 'Humidity',
    wind: 'Wind',
    windSpeedLabel: 'Wind Speed',
    windDirLabel: 'Wind Direction',
    pressureLabel: 'Pressure',
    visibilityLabel: 'Visibility',
    unavailableMetric: 'Unavailable',
    hourlyTitle: 'Hourly Forecast',
    fiveDayTitle: '5-Day Forecast',
    advisoriesTitle: 'Farming Advisories',
    officialAlertsTitle: 'Weather Warnings',
    noAlertsGood: 'No severe weather warnings at this time.',
    reasonLabel: 'Why',
    actionLabel: 'Recommended action',
    triggerLabel: 'Trigger',
    forecastTimeLabel: 'Forecast time',
    staleOfflineNotice: 'Showing previously saved forecast while offline.',
    loadingWeather: 'Fetching field weather…',
    refreshLabel: 'Refresh',
    refreshingLabel: 'Refreshing…',
    changeLocationLabel: 'Change location',
    noLocationTitle: 'Choose your location',
    noLocationBody: 'Your location is needed to load local forecasts and farming recommendations.',
    gpsDeniedHint: 'Location permission is off. Search for your town or enter coordinates below.',
    useGpsButton: 'Use GPS location',
    selectManuallyButton: 'Choose location',
    retryButton: 'Try again',
    locationModalTitle: 'Select Field Location',
    searchPlaceholder: 'Search town or district (e.g. Thanjavur)…',
    searchButton: 'Search',
    searching: 'Searching…',
    noSearchResults: 'No matching places found.',
    orCoordinates: 'Or enter latitude / longitude',
    latPlaceholder: 'Latitude',
    lonPlaceholder: 'Longitude',
    placeNamePlaceholder: 'Location name (optional)',
    applyCoordinates: 'Save coordinates',
    invalidCoordsError: 'Enter valid latitude (-90 to 90) and longitude (-180 to 180).',
    useCurrentGps: 'Detect via GPS',
    closeLabel: 'Close',
    todayLabel: 'Today',
    tomorrowLabel: 'Tomorrow',
    cropSelectorLabel: 'Crop profile',
    statusTitle: 'Weather Intelligence Status',
    statusLive: 'Live forecast',
    statusCached: 'Cached (fresh)',
    statusOfflineStale: 'Offline · Saved cache',
    lastUpdatedLabel: 'Last updated',
    dataSourceLabel: 'Source',
    backToAssistant: 'Home',
    significantRainTag: 'Rain',
    navWeatherTab: 'Weather',
    navDiseaseTab: 'Leaf Scan',
    tabAdvisory: 'Advisory',
    tabForecast: 'Forecast',
    tabMetrics: 'Metrics',
    tabHourly: 'Hourly',
    tabFiveDay: '5-Day',
    allAlertsFilter: 'All',
    locationSource: {
      gps: 'GPS',
      manual: 'Manual',
      cache: 'Cached',
    },
    dataSource: {
      onecall_3_0: 'OpenWeather One Call 3.0',
      forecast_2_5: 'OpenWeather Forecast 2.5',
      cache: 'Local Cache',
    },
    crops: {
      general: 'General',
      paddy: 'Paddy',
      banana: 'Banana',
      cotton: 'Cotton',
      vegetables: 'Vegetables',
    },
    severity: {
      info: 'Info',
      warning: 'Warning',
      critical: 'Critical',
    },
    conditions: {
      clear: 'Clear sky',
      clouds: 'Cloudy',
      rain: 'Rain',
      drizzle: 'Light drizzle',
      thunderstorm: 'Thunderstorm',
      mist: 'Mist',
      haze: 'Haze',
      fog: 'Fog',
      dust: 'Dusty wind',
      unknown: 'Weather',
    },
    errors: {
      MISSING_CREDENTIALS: 'Weather API endpoint or key is not configured yet.',
      NETWORK_ERROR: 'No network connection. Please check connectivity and retry.',
      TIMEOUT: 'Weather service timed out. Please try again.',
      RATE_LIMITED: 'Weather request limit reached. Please wait a moment and retry.',
      UNAUTHORIZED: 'OpenWeather credentials were rejected.',
      API_ERROR: 'Temporary error from the weather service.',
      INVALID_DATA: 'Received incomplete weather forecast data.',
      LOCATION_DENIED: 'Location permission denied. Please choose your town manually.',
      LOCATION_UNAVAILABLE: 'Could not detect GPS location. Please choose your town manually.',
    },
  },
};
