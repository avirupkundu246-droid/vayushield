import type { AirQualityMetrics, CityInfo, HouseholdProfile } from '../types/vayuTypes';

export { getAqiSeverity } from '../constants/airQualityConstants';
export { QUICK_ASK_PROMPTS, SIMULATOR_ACTIONS } from './simulatorPresets';

export interface SelectOption {
  id: string;
  label: string;
}

export const PRESET_CITIES: CityInfo[] = [
  {
    id: 'new-delhi',
    name: 'New Delhi',
    country: 'India',
    admin1: 'Delhi',
    latitude: 28.6139,
    longitude: 77.209,
  },
  {
    id: 'kolkata',
    name: 'Kolkata',
    country: 'India',
    admin1: 'West Bengal',
    latitude: 22.5726,
    longitude: 88.3639,
  },
  {
    id: 'asansol',
    name: 'Asansol',
    country: 'India',
    admin1: 'West Bengal',
    latitude: 23.6889,
    longitude: 86.9661,
  },
  {
    id: 'mumbai',
    name: 'Mumbai',
    country: 'India',
    admin1: 'Maharashtra',
    latitude: 19.076,
    longitude: 72.8777,
  },
  {
    id: 'lahore',
    name: 'Lahore',
    country: 'Pakistan',
    admin1: 'Punjab',
    latitude: 31.5204,
    longitude: 74.3587,
  },
  {
    id: 'beijing',
    name: 'Beijing',
    country: 'China',
    admin1: 'Beijing',
    latitude: 39.9042,
    longitude: 116.4074,
  },
];

export const FAMILY_MEMBERS_OPTIONS: SelectOption[] = [
  { id: 'infants', label: 'Infants / Toddlers' },
  { id: 'elderly', label: 'Elderly (65+)' },
  { id: 'asthma', label: 'Asthma / Respiratory Sensitivity' },
  { id: 'commuters', label: 'Outdoor Commuters' },
  { id: 'pets', label: 'Pets' },
];

export const HOUSING_TYPES: SelectOption[] = [
  { id: 'high-rise', label: 'High-rise Apartment' },
  { id: 'ground-floor', label: 'Ground-floor / Independent House' },
  { id: 'open-ventilation', label: 'Open-ventilation Home' },
];

export const COMMUTE_MODES: SelectOption[] = [
  { id: 'car', label: 'Petrol / Diesel Car' },
  { id: 'two-wheeler', label: 'Two-Wheeler' },
  { id: 'metro-bus', label: 'Metro / Bus' },
  { id: 'walk-cycle', label: 'Walk / Cycle' },
];

export const COOKING_FUELS: SelectOption[] = [
  { id: 'lpg-png', label: 'LPG / PNG' },
  { id: 'induction', label: 'Induction / Electric' },
  { id: 'solid-fuel', label: 'Solid Fuel (Wood / Biomass)' },
];

export const BUDGET_TIERS: SelectOption[] = [
  { id: 'zero-cost', label: 'Zero-Cost / DIY' },
  { id: 'budget-friendly', label: 'Budget-Friendly' },
  { id: 'full-upgrade', label: 'Full Upgrade' },
];

export const DEFAULT_PROFILE: HouseholdProfile = {
  family: ['infants', 'asthma'],
  housing: 'ground-floor',
  commute: 'car',
  cookingFuel: 'lpg-png',
  budget: 'budget-friendly',
};

const SAMPLE_BASE_AQI = 348;
const SAMPLE_BASE_PM25 = 214.6;

/**
 * Computes a synthetic diurnal factor for the sample winter inversion curve.
 *
 * @param hour - Hour of the day (0–23).
 * @returns Pollution multiplier.
 */
function isMorningPeakHour(hour: number): boolean {
  return hour >= 6 && hour <= 9;
}

function isNightPeakHour(hour: number): boolean {
  return hour >= 20 || hour <= 4;
}

function getSampleDiurnalFactor(hour: number): number {
  if (hour >= 12 && hour <= 16) return 0.58 + Math.abs(hour - 14) * 0.05;
  if (isMorningPeakHour(hour)) return 1.12;
  if (isNightPeakHour(hour)) return 1.08;
  return 0.85;
}

export const SAMPLE_SEVERE_SCENARIO: {
  city: CityInfo;
  profile: HouseholdProfile;
  fallbackMetrics: AirQualityMetrics;
} = {
  city: PRESET_CITIES[0],
  profile: {
    family: ['infants', 'elderly', 'asthma', 'commuters'],
    housing: 'ground-floor',
    commute: 'car',
    cookingFuel: 'lpg-png',
    budget: 'budget-friendly',
  },
  fallbackMetrics: {
    aqi: SAMPLE_BASE_AQI,
    pm25: SAMPLE_BASE_PM25,
    pm10: 318.2,
    no2: 68.4,
    co: 1890,
    o3: 32,
    timestamp: new Date().toISOString(),
    source: 'Sample Severe Winter Smog Scenario',
    hourly: Array.from({ length: 24 }, (_, hour) => {
      const factor = getSampleDiurnalFactor(hour);
      return {
        hour: `${String(hour).padStart(2, '0')}:00`,
        pm25: Math.round(SAMPLE_BASE_PM25 * factor * 10) / 10,
        aqi: Math.round(SAMPLE_BASE_AQI * factor),
      };
    }),
  },
};
