export interface AqiSeverityBand {
  max: number;
  label: string;
  level: string;
  badgeClass: string;
  textClass: string;
  barClass: string;
  gaugeColor: string;
  advice: string;
}

export const WHO_LIMITS = {
  pm25: 15,
  pm10: 45,
  no2: 25,
  o3: 100,
} as const;

export const AQI_THRESHOLDS = {
  goodMax: 50,
  moderateMax: 100,
  poorMax: 200,
  severeMax: 300,
  gaugeMax: 400,
  safePm25HourlyMax: 35,
} as const;

export const SIMULATOR_CONSTANTS = {
  maxPm25ReductionPct: 86,
  maxSingleActionFrac: 0.55,
  maxCombinedReductionPct: 88,
  checklistBonusMaxPct: 18,
  daysPerYear: 365,
  daysPerMonth: 30,
  monthsPerYear: 12,
  dailyAirVolumeM3: 16,
  co2ChartScaleMaxKg: 2000,
  co2PerTreeKg: 21,
  minLungScore: 22,
  maxLungScore: 98,
  maxAqiPenalty: 62,
  strongScoreMin: 75,
  moderateScoreMin: 52,
} as const;

export const API_CONSTANTS = {
  fetchTimeoutMs: 10000,
  maxSearchQueryLength: 100,
  maxChatPromptLength: 500,
  maxApiKeyLength: 120,
  defaultRateLimitCooldownSec: 45,
  minRateLimitCooldownSec: 5,
  searchDebounceMs: 320,
  minSearchChars: 2,
  ventilationWindowHours: 3,
} as const;

export const STORAGE_KEYS = {
  geminiApiKey: 'vayushield_gemini_api_key',
  completedTasks: 'vayushield_completed_tasks_v1',
  simulatorState: 'vayushield_simulator_state_v1',
} as const;

export const UI_COPY = {
  appName: 'VayuShield',
  appTagline: 'Everyday Air Quality & Smog Guide',
  builtInModelLabel: 'Adaptive Environmental Guide (Built-in)',
  fallbackModelLabel: 'Adaptive Environmental Guide (Fallback)',
  rateLimitBanner: 'Free-tier rate limit reached — showing adaptive plan.',
  unavailableBanner: 'Gemini models are experiencing high demand — showing adaptive plan.',
  authErrorBanner: 'Invalid or unauthorized Gemini API key — showing adaptive plan.',
} as const;

export const AQI_SEVERITY_BANDS: AqiSeverityBand[] = [
  {
    max: AQI_THRESHOLDS.goodMax,
    label: 'Good',
    level: 'good',
    badgeClass: 'bg-[#ECFDF5] text-[#065F46] border-[#A7F3D0]',
    textClass: 'text-[#065F46]',
    barClass: 'bg-[#059669]',
    gaugeColor: '#059669',
    advice: 'Air is clean and healthy. Good conditions for outdoor play and opening windows.',
  },
  {
    max: AQI_THRESHOLDS.moderateMax,
    label: 'Moderate',
    level: 'moderate',
    badgeClass: 'bg-[#FFFBEB] text-[#92400E] border-[#FDE68A]',
    textClass: 'text-[#92400E]',
    barClass: 'bg-[#D97706]',
    gaugeColor: '#D97706',
    advice:
      'Air quality is acceptable, though sensitive groups should avoid heavy morning exertion.',
  },
  {
    max: AQI_THRESHOLDS.poorMax,
    label: 'Poor',
    level: 'poor',
    badgeClass: 'bg-[#FFF7ED] text-[#9A3412] border-[#FED7AA]',
    textClass: 'text-[#9A3412]',
    barClass: 'bg-[#EA580C]',
    gaugeColor: '#EA580C',
    advice:
      'Unhealthy air outdoors. Wear a fitted N95 mask on commutes and keep windows shut early and late.',
  },
  {
    max: AQI_THRESHOLDS.severeMax,
    label: 'Severe',
    level: 'severe',
    badgeClass: 'bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]',
    textClass: 'text-[#991B1B]',
    barClass: 'bg-[#DC2626]',
    gaugeColor: '#DC2626',
    advice:
      'High health risk. Keep doors sealed, run indoor air filtration, and move exercise indoors.',
  },
  {
    max: Infinity,
    label: 'Hazardous',
    level: 'hazardous',
    badgeClass: 'bg-[#FEF2F2] text-[#991B1B] border-[#FCA5A5]',
    textClass: 'text-[#991B1B]',
    barClass: 'bg-[#B91C1C]',
    gaugeColor: '#B91C1C',
    advice:
      'Emergency smog levels. Stay inside a sealed clean-air room and eliminate indoor smoke sources.',
  },
];

/**
 * Resolves the editorial severity metadata for a numeric US AQI reading.
 *
 * @param aqi - Numeric US AQI score.
 * @returns Matching severity descriptor.
 */
export function getAqiSeverity(aqi: number): AqiSeverityBand {
  const val = Math.max(0, Number(aqi) || 0);
  return AQI_SEVERITY_BANDS.find((band) => val <= band.max) ?? AQI_SEVERITY_BANDS[4];
}
