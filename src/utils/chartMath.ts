import { API_CONSTANTS, AQI_THRESHOLDS, WHO_LIMITS } from '../constants/airQualityConstants';
import type {
  AirQualityMetrics,
  HourlyPoint,
  PollutantItem,
  VentilationWindow,
} from '../types/vayuTypes';

export { WHO_LIMITS };
export { computeExposureProjection } from './projectionMath';

function windowAveragePm25(hourly: HourlyPoint[], start: number, windowSize: number): number {
  let sum = 0;
  for (let j = 0; j < windowSize; j += 1) {
    sum += Number(hourly[start + j]?.pm25 ?? 0);
  }
  return sum / windowSize;
}

function averageSliceAqi(slice: HourlyPoint[]): number {
  const total = slice.reduce((sum, pt) => sum + Number(pt.aqi ?? 0), 0);
  return Math.round(total / slice.length);
}

/**
 * Classifies hourly air quality metrics into an actionable outdoor status label.
 *
 * @param aqi - Hourly US AQI value.
 * @param pm25 - Hourly PM2.5 concentration in µg/m³.
 * @returns Recommended activity status.
 */
export function getHourlyActivityRecommendation(
  aqi: number,
  pm25: number
): 'Safe to Ventilate' | 'Mask Required' | 'Stay Indoors' {
  const numAqi = Number(aqi || 0);
  const numPm25 = Number(pm25 || 0);
  if (numAqi <= AQI_THRESHOLDS.moderateMax && numPm25 <= AQI_THRESHOLDS.safePm25HourlyMax) {
    return 'Safe to Ventilate';
  }
  if (numAqi <= AQI_THRESHOLDS.poorMax) return 'Mask Required';
  return 'Stay Indoors';
}

/**
 * Finds the contiguous lowest-PM2.5 ventilation window across an hourly forecast.
 *
 * @param hourly - 24-hour forecast entries.
 * @returns Best window summary or null.
 */
export function findBestVentilationWindow(hourly: HourlyPoint[]): VentilationWindow | null {
  if (!Array.isArray(hourly) || hourly.length === 0) return null;

  const windowSize = Math.min(API_CONSTANTS.ventilationWindowHours, hourly.length);
  let bestStart = 0;
  let lowestAvgPm25 = Infinity;

  for (let i = 0; i <= hourly.length - windowSize; i += 1) {
    const avg = windowAveragePm25(hourly, i, windowSize);
    if (avg < lowestAvgPm25) {
      lowestAvgPm25 = avg;
      bestStart = i;
    }
  }

  const endIndex = bestStart + windowSize - 1;
  return {
    startIndex: bestStart,
    endIndex,
    startHour: hourly[bestStart].hour,
    endHour: hourly[endIndex].hour,
    avgPm25: Number(lowestAvgPm25.toFixed(1)),
    avgAqi: averageSliceAqi(hourly.slice(bestStart, endIndex + 1)),
  };
}

function hasSensitiveMembers(family: string[]): boolean {
  return family.includes('infants') || family.includes('asthma') || family.includes('elderly');
}

type RawPollutantConfig = Omit<PollutantItem, 'whoMultiple' | 'sharePct'>;

function buildParticleConfigs(
  metrics: Partial<AirQualityMetrics>,
  hasSensitive: boolean
): RawPollutantConfig[] {
  return [
    {
      id: 'pm25',
      label: 'PM2.5',
      value: Number(metrics.pm25 ?? 0),
      unit: 'µg/m³',
      whoLimit: WHO_LIMITS.pm25,
      color: '#1E5631',
      guidance: hasSensitive
        ? 'Ultra-fine soot penetrates deep into infant & asthmatic airways—prioritize bedroom filtration.'
        : 'Fine particles reach deep lung tissue; N95 masks and HEPA/box-fan filters block ≥95%.',
    },
    {
      id: 'pm10',
      label: 'PM10',
      value: Number(metrics.pm10 ?? 0),
      unit: 'µg/m³',
      whoLimit: WHO_LIMITS.pm10,
      color: '#9A3412',
      guidance: hasSensitive
        ? 'Coarse road & construction dust settles near toddler floor height—wet mop daily instead of dry sweeping.'
        : 'Coarse dust irritates eyes and upper airways; keep entryways wiped and shoes outside.',
    },
  ];
}

function buildGasConfigs(
  metrics: Partial<AirQualityMetrics>,
  hasCommuters: boolean
): RawPollutantConfig[] {
  return [
    {
      id: 'no2',
      label: 'NO₂',
      value: Number(metrics.no2 ?? 0),
      unit: 'µg/m³',
      whoLimit: WHO_LIMITS.no2,
      color: '#92400E',
      guidance: hasCommuters
        ? 'Traffic exhaust & gas-stove NO₂ triggers airway inflammation—avoid arterial roads and use kitchen exhaust.'
        : 'Combustion gas from traffic and gas stoves; vent kitchens with an exhaust fan during cooking.',
    },
    {
      id: 'o3',
      label: 'O₃',
      value: Number(metrics.o3 ?? 0),
      unit: 'µg/m³',
      whoLimit: WHO_LIMITS.o3,
      color: '#065F46',
      guidance:
        'Ground-level ozone peaks under afternoon sunlight; move strenuous outdoor exercise earlier or indoors when elevated.',
    },
  ];
}

function buildPollutantConfigs(
  metrics: Partial<AirQualityMetrics> | undefined,
  hasSensitive: boolean,
  hasCommuters: boolean
): RawPollutantConfig[] {
  const safeMetrics = metrics || {};
  return [
    ...buildParticleConfigs(safeMetrics, hasSensitive),
    ...buildGasConfigs(safeMetrics, hasCommuters),
  ];
}

/**
 * Computes normalized WHO guideline exceedance shares and household guidance per pollutant.
 *
 * @param metrics - Live air quality metrics.
 * @param family - Selected household vulnerability identifiers.
 * @returns Breakdown entries comparing pollutants against WHO guidelines.
 */
export function computePollutantBreakdown(
  metrics: AirQualityMetrics,
  family: string[] = []
): PollutantItem[] {
  const safeFamily = Array.isArray(family) ? family : [];
  const rawItems = buildPollutantConfigs(
    metrics,
    hasSensitiveMembers(safeFamily),
    safeFamily.includes('commuters')
  );

  const ratios = rawItems.map((item) => Math.max(0.1, item.value / item.whoLimit));
  const totalRatio = ratios.reduce((sum, r) => sum + r, 0);

  return rawItems.map((item, idx) => ({
    ...item,
    whoMultiple: Number((item.value / item.whoLimit).toFixed(1)),
    sharePct: Math.round((ratios[idx] / totalRatio) * 100),
  }));
}
