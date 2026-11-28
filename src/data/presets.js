export const PRESET_CITIES = [
  {
    id: 'new-delhi',
    name: 'New Delhi',
    country: 'India',
    admin1: 'Delhi',
    latitude: 28.6139,
    longitude: 77.209,
    tag: 'Winter Inversion Hotspot',
  },
  {
    id: 'kolkata',
    name: 'Kolkata',
    country: 'India',
    admin1: 'West Bengal',
    latitude: 22.5726,
    longitude: 88.3639,
    tag: 'Gangetic Basin Smog',
  },
  {
    id: 'asansol',
    name: 'Asansol',
    country: 'India',
    admin1: 'West Bengal',
    latitude: 23.6889,
    longitude: 86.9661,
    tag: 'Industrial Coal Belt',
  },
  {
    id: 'mumbai',
    name: 'Mumbai',
    country: 'India',
    admin1: 'Maharashtra',
    latitude: 19.076,
    longitude: 72.8777,
    tag: 'Coastal Haze',
  },
  {
    id: 'lahore',
    name: 'Lahore',
    country: 'Pakistan',
    admin1: 'Punjab',
    latitude: 31.5204,
    longitude: 74.3587,
    tag: 'Severe Winter Smog',
  },
  {
    id: 'beijing',
    name: 'Beijing',
    country: 'China',
    admin1: 'Beijing',
    latitude: 39.9042,
    longitude: 116.4074,
    tag: 'Northern Plain',
  },
];

export const FAMILY_MEMBERS_OPTIONS = [
  { id: 'infants', label: 'Infants / Toddlers', riskWeight: 1.25 },
  { id: 'elderly', label: 'Elderly (65+)', riskWeight: 1.2 },
  { id: 'asthma', label: 'Asthma / Respiratory Sensitivity', riskWeight: 1.35 },
  { id: 'commuters', label: 'Outdoor Commuters', riskWeight: 1.15 },
  { id: 'pets', label: 'Pets', riskWeight: 1.05 },
];

export const HOUSING_TYPES = [
  {
    id: 'high-rise',
    label: 'High-rise Apartment',
    description: 'Better elevation dispersion, sliding balcony/window gaps',
  },
  {
    id: 'ground-floor',
    label: 'Ground-floor / Independent House',
    description: 'Direct street dust, inversion trapping, multiple entry doors',
  },
  {
    id: 'open-ventilation',
    label: 'Open-ventilation Home',
    description: 'Cross-breeze louvers/grilles requiring targeted room sealing',
  },
];

export const COMMUTE_MODES = [
  { id: 'car', label: 'Petrol / Diesel Car', co2PerKm: 0.192 },
  { id: 'two-wheeler', label: 'Two-Wheeler', co2PerKm: 0.084 },
  { id: 'metro-bus', label: 'Metro / Bus', co2PerKm: 0.032 },
  { id: 'walk-cycle', label: 'Walk / Cycle', co2PerKm: 0 },
];

export const COOKING_FUELS = [
  { id: 'lpg-png', label: 'LPG / PNG', indoorPmFactor: 1.15 },
  { id: 'induction', label: 'Induction / Electric', indoorPmFactor: 0.85 },
  { id: 'solid-fuel', label: 'Solid Fuel (Wood / Biomass)', indoorPmFactor: 2.2 },
];

export const BUDGET_TIERS = [
  {
    id: 'zero-cost',
    label: 'Zero-Cost / DIY',
    hint: 'Behavioral shifts, wet mopping, towel door seals, timing',
  },
  {
    id: 'budget-friendly',
    label: 'Budget-Friendly',
    hint: 'Corsi-Rosenthal box fan filter, weatherstripping, N95 masks',
  },
  {
    id: 'full-upgrade',
    label: 'Full Upgrade',
    hint: 'True HEPA H13 purifiers, PM2.5 monitor, induction swap',
  },
];

export const DEFAULT_PROFILE = {
  family: ['infants', 'asthma'],
  housing: 'ground-floor',
  commute: 'car',
  cookingFuel: 'lpg-png',
  budget: 'budget-friendly',
};

export const SAMPLE_SEVERE_SCENARIO = {
  city: PRESET_CITIES[0], // New Delhi
  profile: {
    family: ['infants', 'elderly', 'asthma', 'commuters'],
    housing: 'ground-floor',
    commute: 'car',
    cookingFuel: 'lpg-png',
    budget: 'budget-friendly',
  },
  fallbackMetrics: {
    aqi: 348,
    pm25: 214.6,
    pm10: 318.2,
    no2: 68.4,
    co: 1890,
    o3: 32,
    timestamp: new Date().toISOString(),
    source: 'Sample Severe Winter Inversion Scenario',
    hourly: Array.from({ length: 24 }, (_, hour) => {
      // Classic winter diurnal smog curve: severe early morning & late night, brief dip 1-4 PM
      const diurnal =
        hour >= 12 && hour <= 16
          ? 0.58 + Math.abs(hour - 14) * 0.05
          : hour >= 6 && hour <= 9
            ? 1.12
            : hour >= 20 || hour <= 4
              ? 1.08
              : 0.85;
      return {
        hour: `${String(hour).padStart(2, '0')}:00`,
        pm25: Math.round(214.6 * diurnal * 10) / 10,
        aqi: Math.round(348 * diurnal),
      };
    }),
  },
};

export function getAqiSeverity(aqi) {
  const val = Number(aqi) || 0;
  if (val <= 50) {
    return {
      label: 'Good',
      level: 'good',
      badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
      ringClass: 'ring-emerald-500/30',
      textClass: 'text-emerald-400',
      barClass: 'bg-emerald-500',
      glowClass: 'shadow-emerald-500/10',
      advice: 'Air is clean. Safe for normal outdoor exercise and cross-ventilation.',
    };
  }
  if (val <= 100) {
    return {
      label: 'Moderate',
      level: 'moderate',
      badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
      ringClass: 'ring-amber-500/30',
      textClass: 'text-amber-400',
      barClass: 'bg-amber-500',
      glowClass: 'shadow-amber-500/10',
      advice: 'Sensitive groups (asthma, infants, elderly) should limit intense morning exertion.',
    };
  }
  if (val <= 200) {
    return {
      label: 'Poor',
      level: 'poor',
      badgeClass: 'bg-orange-500/15 text-orange-300 border-orange-500/40',
      ringClass: 'ring-orange-500/30',
      textClass: 'text-orange-400',
      barClass: 'bg-orange-500',
      glowClass: 'shadow-orange-500/10',
      advice: 'Unhealthy air. Wear N95 masks outdoors and restrict ventilation to midday dips.',
    };
  }
  if (val <= 300) {
    return {
      label: 'Severe',
      level: 'severe',
      badgeClass: 'bg-red-500/15 text-red-300 border-red-500/40',
      ringClass: 'ring-red-500/30',
      textClass: 'text-red-400',
      barClass: 'bg-red-500',
      glowClass: 'shadow-red-500/15',
      advice: 'High respiratory hazard. Keep windows sealed, run filtration, avoid outdoor workouts.',
    };
  }
  return {
    label: 'Hazardous',
    level: 'hazardous',
    badgeClass: 'bg-rose-600/20 text-rose-200 border-rose-500/60',
    ringClass: 'ring-rose-500/40',
    textClass: 'text-rose-400',
    barClass: 'bg-rose-600',
    glowClass: 'shadow-rose-600/20',
    advice: 'Emergency smog conditions. Create a sealed clean-air room and eliminate all indoor smoke.',
  };
}

export const SIMULATOR_ACTIONS = [
  {
    id: 'metro-commute',
    title: 'Switch daily car/two-wheeler trip to Metro or Bus',
    category: 'Clean Mobility',
    description: 'Eliminates tailpipe exhaust exposure in traffic canyons and lowers urban NO2.',
    pm25ReductionBase: 14,
    co2SavedPerDayKg: 1.9,
    hasSlider: true,
    sliderLabel: 'Daily commute distance shifted',
    sliderMin: 2,
    sliderMax: 30,
    sliderStep: 2,
    sliderUnit: 'km/day',
    defaultSliderValue: 10,
  },
  {
    id: 'clean-air-room',
    title: 'Seal bedroom doors/windows + run DIY Corsi-Rosenthal or HEPA filter',
    category: 'Indoor Shield',
    description: 'Turns sleeping quarters into a positive-pressure clean-air recovery zone for 8+ hours.',
    pm25ReductionBase: 32,
    co2SavedPerDayKg: 0.1,
    hasSlider: true,
    sliderLabel: 'Daily purifier runtime',
    sliderMin: 4,
    sliderMax: 24,
    sliderStep: 2,
    sliderUnit: 'hrs/day',
    defaultSliderValue: 12,
  },
  {
    id: 'shift-walk-time',
    title: 'Shift outdoor walk/errands from 7 AM inversion peak to 1–3 PM',
    category: 'Smart Timing',
    description: 'Avoids morning thermal inversion trapping when ground-level PM2.5 is 1.5x–2x higher.',
    pm25ReductionBase: 16,
    co2SavedPerDayKg: 0,
    hasSlider: false,
  },
  {
    id: 'wet-mopping',
    title: 'Replace dry sweeping with damp mopping + entryway shoe mat',
    category: 'Zero-Cost IAQ',
    description: 'Prevents settled coarse PM10 & heavy-metal dust from resuspending into toddler breathing height.',
    pm25ReductionBase: 9,
    co2SavedPerDayKg: 0,
    hasSlider: false,
  },
  {
    id: 'cooking-exhaust',
    title: 'Use high-suction exhaust / switch heavy simmering to induction',
    category: 'Clean Cooking',
    description: 'Cuts indoor ultrafine particles and NO2 spikes during winter closed-window cooking.',
    pm25ReductionBase: 12,
    co2SavedPerDayKg: 0.75,
    hasSlider: false,
  },
  {
    id: 'n95-commute',
    title: 'Fit-checked N95 / KN95 mask for all outdoor commutes',
    category: 'Personal Barrier',
    description: 'Filters ≥95% of 0.3µm–2.5µm airborne soot when stepping outside.',
    pm25ReductionBase: 18,
    co2SavedPerDayKg: 0,
    hasSlider: false,
  },
  {
    id: 'stop-burning',
    title: 'Report & prevent open leaf/waste burning in RWA / community',
    category: 'Community Action',
    description: 'Eliminates acute local dioxin, PAH, and PM2.5 plumes affecting the entire block.',
    pm25ReductionBase: 8,
    co2SavedPerDayKg: 1.4,
    hasSlider: false,
  },
];

export const QUICK_ASK_PROMPTS = [
  'Is it safe for my 4-year-old to play outside right now?',
  'How do I seal sliding windows on a ₹500 budget?',
  'When is the safest 30-minute window to air out our kitchen today?',
  'How do I build a DIY Corsi-Rosenthal air purifier at home?',
];
