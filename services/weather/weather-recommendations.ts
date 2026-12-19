/**
 * Deterministic, rule-based agricultural weather recommendation engine.
 *
 * Translates normalized forecast data into transparent, bilingual (Tamil & English)
 * farming advisories with explicit trigger metrics, forecast timestamps, severity
 * levels, and clear disclaimers separating weather-based risk from confirmed
 * crop disease or actual soil moisture conditions.
 */

import { resolveRuleThresholds } from './weather-config';
import type {
  AgriculturalRecommendation,
  BilingualText,
  CropType,
  DailyForecastPoint,
  HourlyForecastPoint,
  RecommendationSeverity,
  WeatherAdvisorySummary,
  WeatherForecastBundle,
  WeatherRuleThresholds,
} from './weather-types';

export interface RecommendationEngineOptions {
  crop?: CropType;
  thresholds?: Partial<WeatherRuleThresholds>;
}

const SEVERITY_RANK: Record<RecommendationSeverity, number> = {
  critical: 0,
  warning: 1,
  info: 2,
};

const RISK_DISCLAIMER: BilingualText = {
  ta: 'குறிப்பு: இது வானிலை அடிப்படையிலான எச்சரிக்கை மட்டுமே; பயிர் நோய் அல்லது மண்ணின் ஈரப்பதத்தை நேரடியாக உறுதிப்படுத்தாது.',
  en: 'Note: This advisory reflects weather-based risk only and does not confirm active crop disease or field soil moisture.',
};

const CROP_LABEL: Record<CropType, BilingualText> = {
  general: { ta: 'பயிர்கள்', en: 'crops' },
  paddy: { ta: 'நெல் பயிர்', en: 'paddy' },
  banana: { ta: 'வாழைப் பயிர்', en: 'banana' },
  cotton: { ta: 'பருத்திப் பயிர்', en: 'cotton' },
  vegetables: { ta: 'காய்கறிப் பயிர்கள்', en: 'vegetables' },
};

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function pct(pop: number): number {
  return Math.round(Math.min(1, Math.max(0, pop)) * 100);
}

/**
 * Estimate average interval hours represented by each point in `hourly`.
 * Handles both 1-hour One Call 3.0 points and 3-hour 2.5 fallback points.
 */
function inferHourlyStepHours(hourly: HourlyForecastPoint[]): number {
  if (hourly.length < 2) return 1;
  const t0 = Date.parse(hourly[0].timestamp);
  const t1 = Date.parse(hourly[1].timestamp);
  if (!Number.isFinite(t0) || !Number.isFinite(t1) || t1 <= t0) return 1;
  return Math.max(1, Math.round((t1 - t0) / (60 * 60 * 1000)));
}

/**
 * Evaluate all agricultural rules deterministically against a normalized forecast bundle.
 */
export function generateAgriculturalRecommendations(
  bundle: WeatherForecastBundle,
  options?: RecommendationEngineOptions,
): AgriculturalRecommendation[] {
  const crop: CropType = options?.crop ?? 'general';
  const thresholds = resolveRuleThresholds(crop, options?.thresholds);
  const cropName = CROP_LABEL[crop];
  const recommendations: AgriculturalRecommendation[] = [];

  const today: DailyForecastPoint | undefined = bundle.daily[0];
  const tomorrow: DailyForecastPoint | undefined = bundle.daily[1];
  const next48hHourly = bundle.hourly.slice(0, 48);
  const next24hHourly = bundle.hourly.slice(0, 24);
  const stepHours = inferHourlyStepHours(bundle.hourly);

  // ------------------------------------------------------------------
  // 1. Official severe weather warnings (One Call 3.0 alerts)
  // ------------------------------------------------------------------
  for (const alert of bundle.alerts) {
    recommendations.push({
      id: `rec-${alert.id}`,
      ruleId: 'severe_weather_warning',
      category: 'severe_weather',
      severity: alert.severity,
      crop,
      title: {
        ta: `வானிலை எச்சரிக்கை: ${alert.event}`,
        en: `Weather Warning: ${alert.event}`,
      },
      reason: {
        ta: `${alert.senderName} வெளியிட்ட அதிகாரப்பூர்வ வானிலை எச்சரிக்கை நடைமுறையில் உள்ளது.`,
        en: `Official weather alert issued by ${alert.senderName}: ${alert.description.slice(0, 140)}`,
      },
      action: {
        ta: 'வயல் வெளியில் பாதுகாப்பை உறுதிசெய்து, அவசரமற்ற மருந்து தெளிப்பு மற்றும் வேலைகளை ஒத்திவைக்கவும்.',
        en: 'Secure field equipment, pause non-urgent spraying or field work, and follow local safety advisories.',
      },
      disclaimer: RISK_DISCLAIMER,
      triggerData: {
        metric: 'official_alert',
        value: 1,
        unit: 'alert',
        threshold: 1,
        window: `${alert.start} -> ${alert.end}`,
      },
      forecastTimestamp: alert.start,
    });
  }

  // ------------------------------------------------------------------
  // 2. Heavy rainfall -> Avoid irrigation & prepare field drainage
  // ------------------------------------------------------------------
  const heavyRainTarget = [today, tomorrow]
    .filter((d): d is DailyForecastPoint => Boolean(d))
    .sort((a, b) => b.expectedRainMm - a.expectedRainMm)[0];

  if (heavyRainTarget && heavyRainTarget.expectedRainMm >= thresholds.heavyRainMm24h) {
    const isCritical = heavyRainTarget.expectedRainMm >= thresholds.criticalHeavyRainMm24h;
    const isToday = heavyRainTarget.date === today?.date;
    const whenTa = isToday ? 'இன்று' : 'நாளை';
    const whenEn = isToday ? 'today' : 'tomorrow';

    recommendations.push({
      id: `rec-heavy-rain-${heavyRainTarget.date}`,
      ruleId: 'heavy_rain_drainage',
      category: 'drainage',
      severity: isCritical ? 'critical' : 'warning',
      crop,
      title: {
        ta: isCritical ? 'கனமழை எச்சரிக்கை: வடிகால் ஏற்பாடு தேவை' : 'அதிக மழை வாய்ப்பு: பாசனத்தைத் தவிர்க்கவும்',
        en: isCritical ? 'Heavy Rainfall Alert: Prepare Drainage' : 'Heavy Rain Expected: Pause Irrigation',
      },
      reason: {
        ta: `${whenTa} சுமார் ${heavyRainTarget.expectedRainMm} மி.மீ மழை (${pct(heavyRainTarget.rainProbability)}% வாய்ப்பு) கணிக்கப்பட்டுள்ளது.`,
        en: `Approximately ${heavyRainTarget.expectedRainMm} mm of rain (${pct(heavyRainTarget.rainProbability)}% probability) is forecast ${whenEn}.`,
      },
      action: {
        ta: `${cropName.ta} வயலில் தேவையற்ற நீர்ப்பாசனத்தை நிறுத்தி, தண்ணீர் தேங்காமல் இருக்க வரப்பு மற்றும் வடிகால் கால்வாய்களைச் சரிசெய்யவும்.`,
        en: `Avoid unnecessary irrigation for ${cropName.en} and clear field drainage channels and bund outlets to prevent waterlogging.`,
      },
      disclaimer: RISK_DISCLAIMER,
      triggerData: {
        metric: 'expected_rainfall_24h',
        value: heavyRainTarget.expectedRainMm,
        unit: 'mm',
        threshold: isCritical ? thresholds.criticalHeavyRainMm24h : thresholds.heavyRainMm24h,
        window: heavyRainTarget.date,
      },
      forecastTimestamp: heavyRainTarget.timestamp,
    });
  }

  // ------------------------------------------------------------------
  // 3. Rain expected tomorrow / next 24-48h -> Postpone pesticide spraying
  // ------------------------------------------------------------------
  const upcomingRainDay = tomorrow ?? today;
  const maxNext24Pop = Math.max(
    upcomingRainDay?.rainProbability ?? 0,
    ...next24hHourly.map((h) => h.rainProbability),
  );
  const next24RainMm = round1(
    Math.max(
      upcomingRainDay?.expectedRainMm ?? 0,
      next24hHourly.reduce((sum, h) => sum + h.rainMm, 0),
    ),
  );

  if (
    maxNext24Pop >= thresholds.rainTomorrowPopMin ||
    next24RainMm >= thresholds.rainTomorrowMmMin
  ) {
    const severeWashoff = maxNext24Pop >= 0.75 || next24RainMm >= 10;
    const popPct = pct(maxNext24Pop);
    const triggerTs = upcomingRainDay?.timestamp ?? bundle.current.timestamp;

    recommendations.push({
      id: 'rec-rain-spraying',
      ruleId: 'rain_tomorrow_spraying',
      category: 'spraying',
      severity: severeWashoff ? 'warning' : 'warning',
      crop,
      title: {
        ta: 'மழை வாய்ப்பு: மருந்து தெளிப்பதைத் தள்ளிப்போடவும்',
        en: 'Rain Expected: Postpone Pesticide Spraying',
      },
      reason: {
        ta: `அடுத்த 24–48 மணி நேரத்தில் ${popPct}% மழை வாய்ப்பு (சுமார் ${next24RainMm} மி.மீ) உள்ளதால் தெளித்த மருந்து கழுவப்படக்கூடும்.`,
        en: `Forecast shows a ${popPct}% chance of rain (about ${next24RainMm} mm) in the next 24–48 hours, which could wash off sprayed chemicals.`,
      },
      action: {
        ta: 'இன்று பூச்சிக்கொல்லி அல்லது இலைவழி உரம் தெளிப்பதைத் தள்ளிப்போட்டு, மழை நின்ற பிறகு காய்ந்த நேரத்தில் தெளிப்பதைப் பரிசீலிக்கவும்.',
        en: 'Consider postponing pesticide or foliar spraying today and wait until dry weather returns after rainfall.',
      },
      disclaimer: RISK_DISCLAIMER,
      triggerData: {
        metric: 'rain_probability_48h',
        value: popPct,
        unit: '%',
        threshold: pct(thresholds.rainTomorrowPopMin),
        window: upcomingRainDay?.date ?? 'next_48h',
      },
      forecastTimestamp: triggerTs,
    });
  }

  // ------------------------------------------------------------------
  // 4. High wind speed -> Avoid spraying due to drift
  // ------------------------------------------------------------------
  const nearWindSamples = [
    { windMs: bundle.current.windSpeedMs, ts: bundle.current.timestamp },
    ...next24hHourly.slice(0, Math.ceil(12 / stepHours)).map((h) => ({
      windMs: h.windSpeedMs,
      ts: h.timestamp,
    })),
  ];
  const peakWind = nearWindSamples.sort((a, b) => b.windMs - a.windMs)[0];

  if (peakWind && peakWind.windMs >= thresholds.highWindSpeedMs) {
    const isCritical = peakWind.windMs >= thresholds.criticalWindSpeedMs;
    const peakKmh = round1(peakWind.windMs * 3.6);
    const threshKmh = round1(thresholds.highWindSpeedMs * 3.6);

    recommendations.push({
      id: 'rec-high-wind',
      ruleId: 'high_wind_spraying',
      category: 'spraying',
      severity: isCritical ? 'critical' : 'warning',
      crop,
      title: {
        ta: 'அதிக காற்று: மருந்து தெளிக்க வேண்டாம்',
        en: 'High Wind Speed: Avoid Spraying',
      },
      reason: {
        ta: `காற்றின் வேகம் மணிக்கு ${peakKmh} கி.மீ வரை உயர வாய்ப்புள்ளதால் மருந்து காற்றில் சிதறி பயன் குறையலாம்.`,
        en: `Wind speeds are forecast up to ${peakKmh} km/h (${peakWind.windMs} m/s), increasing spray drift and uneven coverage.`,
      },
      action: {
        ta: isCritical
          ? 'பூச்சிக்கொல்லி தெளிப்பதைத் தவிர்த்து, இளம் பயிர்கள் மற்றும் பந்தல் அமைப்புகளுக்குக் காற்றுப் பாதுகாப்பு உள்ளதா எனப் பார்க்கவும்.'
          : 'காற்று தணியும் அதிகாலை அல்லது மாலை நேரம் வரை பூச்சிக்கொல்லி தெளிப்பதைத் தவிர்க்கவும்.',
        en: isCritical
          ? `Avoid pesticide spraying and check tall or young ${cropName.en} stands/trellises for wind support.`
          : 'Avoid spraying pesticides until wind speeds calm down (typically early morning or late evening).',
      },
      disclaimer: RISK_DISCLAIMER,
      triggerData: {
        metric: 'wind_speed_max',
        value: peakKmh,
        unit: 'km/h',
        threshold: threshKmh,
        window: 'next_12h',
      },
      forecastTimestamp: peakWind.ts,
    });
  }

  // ------------------------------------------------------------------
  // 5. Extreme temperature -> Heat protection & cool-hour irrigation
  // ------------------------------------------------------------------
  const heatCandidates = [
    { temp: bundle.current.temperatureC, ts: bundle.current.timestamp, label: 'now' },
    ...bundle.daily.slice(0, 2).map((d) => ({ temp: d.tempMaxC, ts: d.timestamp, label: d.date })),
  ];
  const peakHeat = heatCandidates.sort((a, b) => b.temp - a.temp)[0];

  if (peakHeat && peakHeat.temp >= thresholds.extremeHeatC) {
    const isCritical = peakHeat.temp >= thresholds.criticalHeatC;
    recommendations.push({
      id: 'rec-extreme-heat',
      ruleId: 'extreme_heat_protection',
      category: 'heat',
      severity: isCritical ? 'critical' : 'warning',
      crop,
      title: {
        ta: isCritical ? 'கடும் வெப்ப எச்சரிக்கை: பயிர் பாதுகாப்பு தேவை' : 'அதிக வெப்பம்: பயிர்களைப் பாதுகாக்கவும்',
        en: isCritical ? 'Extreme Heat Alert: Protect Crops' : 'High Temperature: Heat Stress Risk',
      },
      reason: {
        ta: `வெப்பநிலை ${peakHeat.temp}°C வரை உயர வாய்ப்புள்ளதால் ${cropName.ta} பயிர்களில் நீரிழப்பு மற்றும் வெப்ப அழுத்தம் ஏற்படலாம்.`,
        en: `Temperatures are expected to reach ${peakHeat.temp}°C, which may cause moisture stress in ${cropName.en}.`,
      },
      action: {
        ta: 'மண்ணின் ஈரப்பதத்தைப் பரிசோதித்து, வெயில் குறைந்த அதிகாலை அல்லது மாலை நேரத்தில் பாசனம் செய்யவும்; இளம் நாற்றுகளுக்கு மூடாக்கு (mulching) அல்லது நிழல் வழங்கலாம்.',
        en: `Check field moisture and irrigate during cooler early-morning or evening hours; consider mulching or shade for vulnerable ${cropName.en} seedlings.`,
      },
      disclaimer: RISK_DISCLAIMER,
      triggerData: {
        metric: 'temperature_max',
        value: peakHeat.temp,
        unit: '°C',
        threshold: isCritical ? thresholds.criticalHeatC : thresholds.extremeHeatC,
        window: peakHeat.label,
      },
      forecastTimestamp: peakHeat.ts,
    });
  }

  // ------------------------------------------------------------------
  // 5b. Cold temperature advisory (cool regions / winter mornings)
  // ------------------------------------------------------------------
  const coldDay = bundle.daily.slice(0, 3).sort((a, b) => a.tempMinC - b.tempMinC)[0];
  if (coldDay && coldDay.tempMinC <= thresholds.lowTempC) {
    recommendations.push({
      id: `rec-cold-${coldDay.date}`,
      ruleId: 'cold_stress_protection',
      category: 'cold',
      severity: 'info',
      crop,
      title: {
        ta: 'குறைந்த வெப்பநிலை: குளிர் பாதுகாப்பு',
        en: 'Cool Weather Ahead: Monitor Sensitive Crops',
      },
      reason: {
        ta: `${coldDay.date} அன்று குறைந்தபட்ச வெப்பநிலை ${coldDay.tempMinC}°C வரை குறைய வாய்ப்புள்ளது.`,
        en: `Minimum temperature may drop to ${coldDay.tempMinC}°C on ${coldDay.date}.`,
      },
      action: {
        ta: 'குளிர் தாங்கும் திறன் குறைந்த நாற்றங்கால் மற்றும் இளம் பயிர்களைக் கண்காணித்து தேவையானால் லேசான பாசனம் செய்யவும்.',
        en: 'Monitor sensitive nurseries and young seedlings for cold stress.',
      },
      disclaimer: RISK_DISCLAIMER,
      triggerData: {
        metric: 'temperature_min',
        value: coldDay.tempMinC,
        unit: '°C',
        threshold: thresholds.lowTempC,
        window: coldDay.date,
      },
      forecastTimestamp: coldDay.timestamp,
    });
  }

  // ------------------------------------------------------------------
  // 6. High humidity -> Monitor crops for potential fungal disease
  // ------------------------------------------------------------------
  const highHumiditySlots = next48hHourly.filter((h) => h.humidity >= thresholds.highHumidityPct);
  const highHumidityHours = highHumiditySlots.length * stepHours;
  const highHumidityDays = bundle.daily
    .slice(0, 3)
    .filter((d) => d.humidityAvg >= thresholds.highHumidityPct || d.humidityMax >= thresholds.highHumidityPct);

  if (highHumidityHours >= thresholds.highHumidityMinHours || highHumidityDays.length >= 2) {
    const peakHumidity = Math.max(
      bundle.current.humidity,
      ...highHumiditySlots.map((h) => h.humidity),
      ...highHumidityDays.map((d) => d.humidityMax),
    );
    const triggerTs = highHumiditySlots[0]?.timestamp ?? highHumidityDays[0]?.timestamp ?? bundle.current.timestamp;

    recommendations.push({
      id: 'rec-high-humidity',
      ruleId: 'high_humidity_fungal_risk',
      category: 'disease_risk',
      severity: peakHumidity >= 90 ? 'warning' : 'info',
      crop,
      title: {
        ta: 'அதிக ஈரப்பதம்: பூஞ்சை நோய் அபாயத்தைக் கண்காணிக்கவும்',
        en: 'High Humidity: Monitor for Fungal Disease Risk',
      },
      reason: {
        ta: `காற்றின் ஈரப்பதம் ${peakHumidity}% வரை அதிகமாக நீடிப்பதால் ${cropName.ta} இலைகளில் பூஞ்சை நோய் பரவக்கூடிய வானிலை சூழல் உள்ளது.`,
        en: `Sustained high humidity (up to ${peakHumidity}%) creates weather conditions favorable for fungal leaf diseases in ${cropName.en}.`,
      },
      action: {
        ta: 'வயலில் இலைப் புள்ளி அல்லது கருகல் அறிகுறிகள் உள்ளனவா என நேரில் ஆய்வு செய்த பிறகே மருந்து பரிந்துரையைப் பின்பற்றவும்.',
        en: 'Inspect leaves and stems directly for early spots or blight symptoms before deciding on any treatment.',
      },
      disclaimer: RISK_DISCLAIMER,
      triggerData: {
        metric: 'relative_humidity_max',
        value: peakHumidity,
        unit: '%',
        threshold: thresholds.highHumidityPct,
        window: 'next_48h',
      },
      forecastTimestamp: triggerTs,
    });
  }

  // ------------------------------------------------------------------
  // 7. Extended dry conditions -> Evaluate irrigation requirements
  // ------------------------------------------------------------------
  let consecutiveDryDays = 0;
  let maxDryRun = 0;
  for (const d of bundle.daily) {
    if (d.expectedRainMm <= thresholds.dryDayMaxRainMm && d.rainProbability <= thresholds.dryDayMaxPop) {
      consecutiveDryDays += 1;
      maxDryRun = Math.max(maxDryRun, consecutiveDryDays);
    } else {
      consecutiveDryDays = 0;
    }
  }

  if (maxDryRun >= thresholds.dryDaysMin) {
    const firstDay = bundle.daily[0];
    recommendations.push({
      id: 'rec-extended-dry',
      ruleId: 'extended_dry_irrigation',
      category: 'irrigation',
      severity: maxDryRun >= 5 ? 'warning' : 'info',
      crop,
      title: {
        ta: 'தொடர் வறண்ட வானிலை: பாசனத் தேவையை ஆய்வு செய்யவும்',
        en: 'Dry Weather Ahead: Evaluate Irrigation Needs',
      },
      reason: {
        ta: `அடுத்த ${maxDryRun} நாட்களுக்குக் குறிப்பிடத்தக்க மழை வாய்ப்பு குறைவாக உள்ளது.`,
        en: `Low rainfall probability is forecast across ${maxDryRun} consecutive days.`,
      },
      action: {
        ta: `உங்கள் வயல் மண்ணின் ஈரப்பதத்தையும் ${cropName.ta} பயிரின் வளர்ச்சி நிலையையும் சரிபார்த்து பாசனத்தைத் திட்டமிடவும்.`,
        en: `Check actual field soil moisture and crop growth stage for your ${cropName.en} before scheduling irrigation.`,
      },
      disclaimer: RISK_DISCLAIMER,
      triggerData: {
        metric: 'consecutive_dry_days',
        value: maxDryRun,
        unit: 'days',
        threshold: thresholds.dryDaysMin,
        window: `${bundle.daily[0]?.date ?? ''}..${bundle.daily[bundle.daily.length - 1]?.date ?? ''}`,
      },
      forecastTimestamp: firstDay?.timestamp ?? bundle.current.timestamp,
    });
  }

  // ------------------------------------------------------------------
  // 8. Favorable field/harvest window when conditions are calm & dry
  // ------------------------------------------------------------------
  const hasBlockingHazard = recommendations.some(
    (r) =>
      r.severity === 'critical' ||
      r.category === 'spraying' ||
      r.category === 'drainage' ||
      r.category === 'heat',
  );

  if (!hasBlockingHazard && today) {
    recommendations.push({
      id: `rec-harvest-window-${today.date}`,
      ruleId: 'harvest_window_favorable',
      category: 'harvest',
      severity: 'info',
      crop,
      title: {
        ta: 'அறுவடை மற்றும் வயல் வேலைகளுக்குச் சாதகமான வானிலை',
        en: 'Favorable Weather for Field Work & Harvesting',
      },
      reason: {
        ta: `இன்று மிதமான வெப்பம் (${today.tempMaxC}°C), குறைந்த மழை வாய்ப்பு (${pct(today.rainProbability)}%) மற்றும் சீரான காற்று நிலவுகிறது.`,
        en: `Moderate temperature (high ${today.tempMaxC}°C), low rain risk (${pct(today.rainProbability)}%), and calm winds are forecast.`,
      },
      action: {
        ta: 'அறுவடை, தானியம் உலர்த்துதல் மற்றும் திட்டமிட்ட வயல் பணிகளை மேற்கொள்ள ஏற்ற நேரம்.',
        en: 'Conditions are generally suitable for harvesting, sun-drying grain, and routine field operations.',
      },
      disclaimer: RISK_DISCLAIMER,
      triggerData: {
        metric: 'rain_probability_24h',
        value: pct(today.rainProbability),
        unit: '%',
        threshold: pct(thresholds.rainTomorrowPopMin),
        window: today.date,
      },
      forecastTimestamp: today.timestamp,
    });
  }

  return recommendations.sort((a, b) => SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity]);
}

/**
 * Produce a concise bilingual summary suitable for future LLM / voice-agent consumption.
 */
export function buildWeatherAdvisorySummary(
  bundle: WeatherForecastBundle,
  recommendations: AgriculturalRecommendation[],
): WeatherAdvisorySummary {
  const top = recommendations[0];
  const temp = Math.round(bundle.current.temperatureC);
  const pop = pct(bundle.current.rainProbability);
  const loc = bundle.location.name;

  const taPrefix = loc ? `${loc}: ` : '';
  const enPrefix = loc ? `${loc}: ` : '';

  const summaryText: BilingualText = top
    ? {
        ta: `${taPrefix}தற்போது ${temp}°C, மழை வாய்ப்பு ${pop}%. ${top.title.ta}. ${top.action.ta}`,
        en: `${enPrefix}Currently ${temp}°C with ${pop}% rain chance. ${top.title.en}. ${top.action.en}`,
      }
    : {
        ta: `${taPrefix}தற்போது ${temp}°C, மழை வாய்ப்பு ${pop}%.`,
        en: `${enPrefix}Currently ${temp}°C with ${pop}% rain chance.`,
      };

  return {
    locationName: loc,
    generatedAt: new Date().toISOString(),
    current: bundle.current,
    alerts: bundle.alerts,
    recommendations,
    summaryText,
  };
}
