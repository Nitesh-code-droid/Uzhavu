/**
 * Strings for the crop recommendation page, in Tamil and English.
 */

import type { SoilType, WaterSource, WeatherSourceKind } from '@/constants/crop-api';
import type { Lang } from '@/constants/uzhavu-i18n';

export interface CropStrings {
  title: string;
  subtitle: string;
  back: string;
  openCrop: string;

  locationTitle: string;
  locating: string;
  useGps: string;
  refreshGps: string;
  gpsAccuracy: (m: number) => string;
  gpsDenied: string;
  gpsFailed: string;
  gpsWebHint: string;
  pickDistrict: string;
  orPickDistrict: string;
  districtChosen: (name: string) => string;
  searchDistrict: string;
  inDistrict: (name: string) => string;

  dateTitle: string;
  today: string;
  inDays: (n: number) => string;
  pickDate: string;
  dateWeatherLive: string;
  dateWeatherForecast: (n: number) => string;
  dateWeatherClimate: string;
  dateWeatherPast: string;

  photoTitle: string;
  photoHint: string;
  takePhoto: string;
  uploadPhoto: string;
  removePhoto: string;
  cameraDenied: string;
  libraryDenied: string;

  waterTitle: string;
  water: Record<WaterSource, string>;

  soilTitle: string;
  soilAuto: string;
  soil: Record<SoilType, string>;

  cardTitle: string;
  cardHint: string;
  cardN: string;
  cardP: string;
  cardK: string;
  cardPh: string;
  cardInvalid: string;

  submit: string;
  submitting: string;
  needLocation: string;
  tryAgain: string;

  resultTitle: string;
  basedOn: string;
  weatherTitle: string;
  weatherSource: Record<WeatherSourceKind, string>;
  weatherWindow: (start: string, end: string) => string;
  weatherNow: (t: number, h: number) => string;
  climateYears: (years: string) => string;
  forecastPart: (n: number) => string;
  temp: string;
  humidity: string;
  rain: string;
  soilFrom: Record<'farmer' | 'photo' | 'none', string>;
  soilUnknown: string;
  confidence: (pct: number) => string;
  photoUnclear: string;
  pickSoilAndRetry: string;
  topCrops: string;
  match: string;
  rank: (n: number) => string;
  listen: string;
  stopListen: string;
  explanationTitle: string;
  checks: { gps: string; district: string; weather: string; photo: string; card: string; water: string };
  improveTitle: string;
  improve: { card: string; photo: string; water: string; outside: string; weather: string; climate: string };
  noCrops: string;
  season: string;
  outsideTn: string;
}

const MONTHS_TA = ['ஜன', 'பிப்', 'மார்', 'ஏப்', 'மே', 'ஜூன்', 'ஜூலை', 'ஆக', 'செப்', 'அக்', 'நவ', 'டிச'];
const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const WEEKDAYS: Record<Lang, string[]> = {
  ta: ['ஞா', 'தி', 'செ', 'பு', 'வி', 'வெ', 'ச'],
  en: ['S', 'M', 'T', 'W', 'T', 'F', 'S'],
};
export const MONTH_NAMES: Record<Lang, string[]> = {
  ta: ['ஜனவரி', 'பிப்ரவரி', 'மார்ச்', 'ஏப்ரல்', 'மே', 'ஜூன்', 'ஜூலை', 'ஆகஸ்ட்', 'செப்டம்பர்', 'அக்டோபர்', 'நவம்பர்', 'டிசம்பர்'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
};

/** "18 Dec 2026" from a YYYY-MM-DD string. */
export function formatDate(iso: string, lang: Lang): string {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${(lang === 'ta' ? MONTHS_TA : MONTHS_EN)[m - 1]} ${y}`;
}

/** WMO weather code -> short words. */
export function weatherWords(code: number | null | undefined, lang: Lang): string {
  if (code === null || code === undefined) return '';
  const ta = lang === 'ta';
  if (code === 0) return ta ? 'தெளிவான வானம்' : 'Clear sky';
  if (code <= 2) return ta ? 'ஓரளவு மேகம்' : 'Partly cloudy';
  if (code === 3) return ta ? 'மேகமூட்டம்' : 'Overcast';
  if (code === 45 || code === 48) return ta ? 'பனிமூட்டம்' : 'Fog';
  if (code >= 51 && code <= 57) return ta ? 'தூறல்' : 'Drizzle';
  if (code >= 61 && code <= 67) return ta ? 'மழை' : 'Rain';
  if (code >= 80 && code <= 82) return ta ? 'மழைச் சாரல்' : 'Rain showers';
  if (code >= 95) return ta ? 'இடியுடன் மழை' : 'Thunderstorm';
  return '';
}

export const CROP_STRINGS: Record<Lang, CropStrings> = {
  ta: {
    title: 'பயிர் பரிந்துரை',
    subtitle: 'உங்கள் நிலம், தேதி, மண் — எந்தப் பயிர் சிறந்தது?',
    back: 'பின் செல்',
    openCrop: 'பயிர் பரிந்துரை பக்கத்தைத் திற',

    locationTitle: '1. நிலத்தின் இடம்',
    locating: 'இடத்தைக் கண்டறிகிறது…',
    useGps: 'என் இடத்தைக் கண்டறி',
    refreshGps: 'மீண்டும் கண்டறி',
    gpsAccuracy: (m) => `துல்லியம் ±${m} மீ`,
    gpsDenied: 'இட அனுமதி மறுக்கப்பட்டது. கீழே மாவட்டத்தைத் தேர்வு செய்யுங்கள்.',
    gpsFailed: 'இடம் கிடைக்கவில்லை. வெளியே சென்று மீண்டும் முயலுங்கள், அல்லது மாவட்டத்தைத் தேர்வு செய்யுங்கள்.',
    gpsWebHint: 'உலாவியில் இடம் https அல்லது localhost-இல் மட்டுமே வேலை செய்யும்.',
    pickDistrict: 'மாவட்டத்தைத் தேர்வு செய்',
    orPickDistrict: 'நிலத்தில் இல்லையா? மாவட்டத்தைத் தேர்வு செய்யுங்கள்',
    districtChosen: (n) => `${n} மாவட்டத் தலைமையகம் (தோராயம்)`,
    searchDistrict: 'மாவட்டத்தைத் தேடு…',
    inDistrict: (n) => `${n} மாவட்டம்`,

    dateTitle: '2. விதைக்கும் தேதி',
    today: 'இன்று',
    inDays: (n) => `${n} நாளில்`,
    pickDate: 'தேதி தேர்வு',
    dateWeatherLive: 'கடந்த 30 நாள் நேரடி வானிலை பயன்படும்',
    dateWeatherForecast: (n) => `நேரடி வானிலை + அடுத்த ${n} நாள் முன்னறிவிப்பு பயன்படும்`,
    dateWeatherClimate: '16 நாளுக்கு மேல்: கடந்த 3 ஆண்டுகளின் அதே வாரங்களின் சராசரி வானிலை பயன்படும்',
    dateWeatherPast: 'அந்தத் தேதிக்கு முந்தைய 30 நாள் பதிவான வானிலை பயன்படும்',

    photoTitle: '3. மண் புகைப்படம்',
    photoHint: 'நெஞ்சு உயரத்தில் இருந்து, வெறும் மண்ணை நேராகக் கீழே பார்த்து எடுங்கள். புல், நிழல் வேண்டாம்.',
    takePhoto: 'கேமரா',
    uploadPhoto: 'பதிவேற்று',
    removePhoto: 'புகைப்படத்தை நீக்கு',
    cameraDenied: 'கேமரா அனுமதி இல்லை.',
    libraryDenied: 'புகைப்பட அனுமதி இல்லை.',

    waterTitle: '4. நீர் ஆதாரம்',
    water: { canal: 'கால்வாய்', borewell: 'ஆழ்துளைக் கிணறு', rainfed: 'மானாவாரி', unknown: 'தெரியாது' },

    soilTitle: '5. மண் வகை (தெரிந்தால்)',
    soilAuto: 'புகைப்படத்தில் இருந்து',
    soil: { red: 'செம்மண்', black: 'கரிசல் மண்', alluvial: 'வண்டல் மண்', clay: 'களிமண்', laterite: 'சரளை மண்' },

    cardTitle: 'மண் வள அட்டை மதிப்புகள் (விருப்பம்)',
    cardHint: 'அட்டையில் உள்ள எண்களை இடுங்கள். இவை இருந்தால் பரிந்துரை மிகவும் துல்லியமாகும்.',
    cardN: 'தழை (N) கி/எக்',
    cardP: 'மணி (P) கி/எக்',
    cardK: 'சாம்பல் (K) கி/எக்',
    cardPh: 'கார அமிலம் (pH)',
    cardInvalid: 'மண் அட்டை மதிப்புகளைச் சரிபாருங்கள் (pH 3–10.5).',

    submit: 'பயிர்களைப் பரிந்துரை செய்',
    submitting: 'கணக்கிடுகிறது…',
    needLocation: 'முதலில் இடத்தைக் கண்டறியுங்கள் அல்லது மாவட்டத்தைத் தேர்வு செய்யுங்கள்.',
    tryAgain: 'மீண்டும் முயல்',

    resultTitle: 'பரிந்துரை',
    basedOn: 'இவற்றின் அடிப்படையில்',
    weatherTitle: 'வானிலை',
    weatherSource: {
      'open-meteo': 'நேரடி அளவீடு',
      'open-meteo-archive': 'பதிவான வானிலை',
      'open-meteo-climate': 'அதே பருவ சராசரி',
      fallback: 'வானிலை கிடைக்கவில்லை — வழக்கமான மதிப்பு',
    },
    weatherWindow: (s, e) => `${s} – ${e}`,
    weatherNow: (t, h) => `இப்போது ${t}°C, ஈரப்பதம் ${h}%`,
    climateYears: (y) => `${y} ஆண்டுகளின் சராசரி`,
    forecastPart: (n) => `இதில் ${n} நாள் முன்னறிவிப்பு`,
    temp: 'வெப்பம்',
    humidity: 'ஈரப்பதம்',
    rain: 'மழை',
    soilFrom: { farmer: 'நீங்கள் சொன்னது', photo: 'புகைப்படத்தில் இருந்து', none: 'தெரியவில்லை' },
    soilUnknown: 'மண் வகை தெரியவில்லை',
    confidence: (p) => `நம்பகம் ${p}%`,
    photoUnclear: 'புகைப்படத்தில் மண் வகை உறுதியாகத் தெரியவில்லை. மண் வகையைத் தேர்வு செய்து மீண்டும் கணக்கிடுங்கள், அல்லது நெருக்கமான புகைப்படம் எடுங்கள்.',
    pickSoilAndRetry: 'மண் வகையைத் தேர்வு செய்து மீண்டும்:',
    topCrops: 'சிறந்த 3 பயிர்கள்',
    match: 'பொருத்தம்',
    rank: (n) => `#${n}`,
    listen: 'கேள்',
    stopListen: 'நிறுத்து',
    explanationTitle: 'உழவு சொல்வது',
    checks: {
      gps: 'இடம்',
      district: 'மாவட்டப் பயிர் புள்ளிவிவரம்',
      weather: 'வானிலை',
      photo: 'மண் வகை',
      card: 'மண் வள அட்டை',
      water: 'நீர் ஆதாரம்',
    },
    improveTitle: 'துல்லியத்தை உயர்த்த',
    improve: {
      card: 'மண் வள அட்டை மதிப்புகளைச் சேர்த்தால் சத்து அளவுகள் ஊகமாக இல்லாமல் உண்மையாக இருக்கும்.',
      photo: 'மண் புகைப்படம் அல்லது மண் வகையைச் சேர்த்தால் பொருத்தமான பயிர்கள் முன்னுக்கு வரும்.',
      water: 'நீர் ஆதாரத்தைச் சொன்னால் அதிக நீர் தேவைப்படும் பயிர்களைச் சரியாக வடிகட்டலாம்.',
      outside: 'இந்த இடம் தமிழ்நாட்டுக்கு வெளியே உள்ளது; மாவட்டப் பயிர் புள்ளிவிவரம் பயன்படவில்லை.',
      weather: 'வானிலைச் சேவை கிடைக்கவில்லை; வழக்கமான மதிப்புகள் பயன்பட்டன. இணையம் இருக்கும்போது மீண்டும் முயலுங்கள்.',
      climate: 'தேதி 16 நாளுக்கு மேல் இருப்பதால் கடந்த ஆண்டுகளின் சராசரி வானிலை பயன்பட்டது. விதைப்புக்கு அருகில் மீண்டும் சரிபாருங்கள்.',
    },
    noCrops: 'பொருத்தமான பயிர் எதுவும் கிடைக்கவில்லை.',
    season: 'பருவம்',
    outsideTn: 'தமிழ்நாட்டுக்கு வெளியே',
  },
  en: {
    title: 'Crop advice',
    subtitle: 'Your field, date and soil — which crop fits best?',
    back: 'Back',
    openCrop: 'Open crop advice',

    locationTitle: '1. Field location',
    locating: 'Finding your location…',
    useGps: 'Use my location',
    refreshGps: 'Locate again',
    gpsAccuracy: (m) => `Accuracy ±${m} m`,
    gpsDenied: 'Location permission was denied. Pick your district below.',
    gpsFailed: 'Could not get a location. Try in the open, or pick your district.',
    gpsWebHint: 'In a browser, location only works over https or on localhost.',
    pickDistrict: 'Pick district',
    orPickDistrict: 'Not at the field? Pick your district',
    districtChosen: (n) => `${n} district headquarters (approximate)`,
    searchDistrict: 'Search district…',
    inDistrict: (n) => `${n} district`,

    dateTitle: '2. Sowing date',
    today: 'Today',
    inDays: (n) => `In ${n} days`,
    pickDate: 'Pick date',
    dateWeatherLive: 'Uses measured weather for the last 30 days',
    dateWeatherForecast: (n) => `Uses measured weather + the next ${n} days of forecast`,
    dateWeatherClimate: 'Beyond 16 days: uses the average of the same weeks over the last 3 years',
    dateWeatherPast: 'Uses the recorded weather for the 30 days before that date',

    photoTitle: '3. Soil photo',
    photoHint: 'Hold the phone at chest height and point straight down at bare soil. No grass, no shadows.',
    takePhoto: 'Camera',
    uploadPhoto: 'Upload',
    removePhoto: 'Remove photo',
    cameraDenied: 'Camera permission is off.',
    libraryDenied: 'Photo permission is off.',

    waterTitle: '4. Water source',
    water: { canal: 'Canal', borewell: 'Borewell', rainfed: 'Rain-fed', unknown: 'Not sure' },

    soilTitle: '5. Soil type (if you know)',
    soilAuto: 'From photo',
    soil: { red: 'Red', black: 'Black', alluvial: 'Alluvial', clay: 'Clay', laterite: 'Laterite' },

    cardTitle: 'Soil Health Card values (optional)',
    cardHint: 'Enter the numbers from your card. With them the advice is much more accurate.',
    cardN: 'Nitrogen (N) kg/ha',
    cardP: 'Phosphorus (P) kg/ha',
    cardK: 'Potassium (K) kg/ha',
    cardPh: 'pH',
    cardInvalid: 'Check the soil card values (pH 3–10.5).',

    submit: 'Recommend crops',
    submitting: 'Working it out…',
    needLocation: 'Find your location or pick a district first.',
    tryAgain: 'Try again',

    resultTitle: 'Recommendation',
    basedOn: 'Based on',
    weatherTitle: 'Weather',
    weatherSource: {
      'open-meteo': 'Measured',
      'open-meteo-archive': 'Recorded',
      'open-meteo-climate': 'Seasonal average',
      fallback: 'Weather unavailable — typical values',
    },
    weatherWindow: (s, e) => `${s} – ${e}`,
    weatherNow: (t, h) => `Now ${t}°C, humidity ${h}%`,
    climateYears: (y) => `Average of ${y}`,
    forecastPart: (n) => `includes ${n} forecast days`,
    temp: 'Temp',
    humidity: 'Humidity',
    rain: 'Rain',
    soilFrom: { farmer: 'You said', photo: 'From photo', none: 'Not known' },
    soilUnknown: 'Soil type not known',
    confidence: (p) => `${p}% sure`,
    photoUnclear: 'The photo did not show the soil type clearly. Pick the soil type and run again, or take a closer photo of bare soil.',
    pickSoilAndRetry: 'Pick soil type and run again:',
    topCrops: 'Top 3 crops',
    match: 'Match',
    rank: (n) => `#${n}`,
    listen: 'Listen',
    stopListen: 'Stop',
    explanationTitle: 'Uzhavu says',
    checks: {
      gps: 'Location',
      district: 'District crop records',
      weather: 'Weather',
      photo: 'Soil type',
      card: 'Soil Health Card',
      water: 'Water source',
    },
    improveTitle: 'To make it more accurate',
    improve: {
      card: 'Add Soil Health Card values so nutrients are measured, not assumed.',
      photo: 'Add a soil photo or pick the soil type so suited crops rank higher.',
      water: 'Say your water source so thirsty crops are filtered correctly.',
      outside: 'This place is outside Tamil Nadu, so district crop records were not used.',
      weather: 'The weather service was unreachable, so typical values were used. Try again when online.',
      climate: 'The date is more than 16 days away, so past years’ average weather was used. Check again closer to sowing.',
    },
    noCrops: 'No suitable crop was found.',
    season: 'Season',
    outsideTn: 'Outside Tamil Nadu',
  },
};
