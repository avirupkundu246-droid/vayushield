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
    description: 'Higher elevation airflow with sliding balcony and window gaps',
  },
  {
    id: 'ground-floor',
    label: 'Ground-floor / Independent House',
    description: 'Closer to street dust and morning smog pooling near doors',
  },
  {
    id: 'open-ventilation',
    label: 'Open-ventilation Home',
    description: 'Open grilles or louvers needing one sealed clean-air room',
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
    hint: 'Daily timing shifts, wet mopping, and towel door seals',
  },
  {
    id: 'budget-friendly',
    label: 'Budget-Friendly',
    hint: 'DIY box-fan filter, foam weatherstripping, and N95 masks',
  },
  {
    id: 'full-upgrade',
    label: 'Full Upgrade',
    hint: 'True HEPA H13 purifiers, PM2.5 monitor, and induction cooking',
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
  city: PRESET_CITIES[0],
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
    source: 'Sample Severe Winter Smog Scenario',
    hourly: Array.from({ length: 24 }, (_, hour) => {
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
      badgeClass: 'bg-[#ECFDF5] text-[#065F46] border-[#A7F3D0]',
      textClass: 'text-[#065F46]',
      barClass: 'bg-[#059669]',
      advice: 'Air is clean and healthy. Good conditions for outdoor play and opening windows.',
    };
  }
  if (val <= 100) {
    return {
      label: 'Moderate',
      level: 'moderate',
      badgeClass: 'bg-[#FFFBEB] text-[#92400E] border-[#FDE68A]',
      textClass: 'text-[#92400E]',
      barClass: 'bg-[#D97706]',
      advice: 'Air quality is acceptable, though sensitive groups should avoid heavy morning exertion.',
    };
  }
  if (val <= 200) {
    return {
      label: 'Poor',
      level: 'poor',
      badgeClass: 'bg-[#FFF7ED] text-[#9A3412] border-[#FED7AA]',
      textClass: 'text-[#9A3412]',
      barClass: 'bg-[#EA580C]',
      advice: 'Unhealthy air outdoors. Wear a fitted N95 mask on commutes and keep windows shut early and late.',
    };
  }
  if (val <= 300) {
    return {
      label: 'Severe',
      level: 'severe',
      badgeClass: 'bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]',
      textClass: 'text-[#991B1B]',
      barClass: 'bg-[#DC2626]',
      advice: 'High health risk. Keep doors sealed, run indoor air filtration, and move exercise indoors.',
    };
  }
  return {
    label: 'Hazardous',
    level: 'hazardous',
    badgeClass: 'bg-[#FEF2F2] text-[#991B1B] border-[#FCA5A5]',
    textClass: 'text-[#991B1B]',
    barClass: 'bg-[#B91C1C]',
    advice: 'Emergency smog levels. Stay inside a sealed clean-air room and eliminate indoor smoke sources.',
  };
}

export const SIMULATOR_ACTIONS = [
  {
    id: 'metro-commute',
    title: 'Take the Metro or bus instead of driving',
    category: 'Clean Transit',
    description: 'Cuts traffic-corridor soot inhalation and lowers daily tailpipe emissions.',
    pm25ReductionBase: 16,
    co2SavedPerDayKg: 1.9,
    hasSlider: true,
    sliderLabel: 'Daily distance shifted',
    sliderMin: 2,
    sliderMax: 30,
    sliderStep: 2,
    sliderUnit: 'km/day',
    defaultSliderValue: 10,
  },
  {
    id: 'clean-air-room',
    title: 'Seal bedroom & run a DIY or HEPA air filter',
    category: 'Clean Air Room',
    description: 'Creates a filtered sleeping zone that cuts overnight fine-particle breathing.',
    pm25ReductionBase: 34,
    co2SavedPerDayKg: 0.1,
    hasSlider: true,
    sliderLabel: 'Daily filter runtime',
    sliderMin: 4,
    sliderMax: 24,
    sliderStep: 2,
    sliderUnit: 'hrs/day',
    defaultSliderValue: 12,
  },
  {
    id: 'shift-walk-time',
    title: 'Move outdoor walks from 7 AM to 1–3 PM',
    category: 'Smart Timing',
    description: 'Avoids early-morning smog trapping near street level.',
    pm25ReductionBase: 18,
    co2SavedPerDayKg: 0,
    hasSlider: false,
  },
  {
    id: 'cooking-exhaust',
    title: 'Use kitchen exhaust or induction while cooking',
    category: 'Clean Kitchen',
    description: 'Prevents fine smoke and nitrogen dioxide spikes inside closed winter rooms.',
    pm25ReductionBase: 14,
    co2SavedPerDayKg: 0.75,
    hasSlider: false,
  },
];

export const QUICK_ASK_PROMPTS = [
  'Is it safe for my 4-year-old to play outside right now?',
  'How do I seal sliding windows on a ₹500 budget?',
  'When is the safest 20-minute window to air out our kitchen today?',
  'How do I build a DIY box-fan air filter at home?',
];
