import { API_CONSTANTS, AQI_THRESHOLDS, WHO_LIMITS } from '../constants/airQualityConstants';

export { WHO_LIMITS };

/**
 * Classifies hourly air quality metrics into an actionable outdoor status label.
 *
 * @param {number} aqi - Hourly US AQI value.
 * @param {number} pm25 - Hourly PM2.5 concentration in µg/m³.
 * @returns {'Safe to Ventilate' | 'Mask Required' | 'Stay Indoors'} Recommended activity status.
 */
export function getHourlyActivityRecommendation(aqi, pm25) {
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
 * @param {import('../types/vayuTypes').HourlyPoint[]} hourly - 24-hour forecast entries.
 * @returns {{startIndex: number, endIndex: number, startHour: string, endHour: string, avgPm25: number, avgAqi: number} | null} Best window summary or null.
 */
export function findBestVentilationWindow(hourly) {
  if (!Array.isArray(hourly) || hourly.length === 0) return null;

  const windowSize = Math.min(API_CONSTANTS.ventilationWindowHours, hourly.length);
  let bestStart = 0;
  let lowestAvgPm25 = Infinity;

  for (let i = 0; i <= hourly.length - windowSize; i += 1) {
    let sumPm25 = 0;
    for (let j = 0; j < windowSize; j += 1) sumPm25 += Number(hourly[i + j]?.pm25 ?? 0);
    const avg = sumPm25 / windowSize;
    if (avg < lowestAvgPm25) {
      lowestAvgPm25 = avg;
      bestStart = i;
    }
  }

  const endIndex = bestStart + windowSize - 1;
  const slice = hourly.slice(bestStart, endIndex + 1);
  const avgAqi = Math.round(
    slice.reduce((sum, pt) => sum + Number(pt?.aqi ?? 0), 0) / slice.length
  );

  return {
    startIndex: bestStart,
    endIndex,
    startHour: hourly[bestStart]?.hour || '00:00',
    endHour: hourly[endIndex]?.hour || '00:00',
    avgPm25: Number(lowestAvgPm25.toFixed(1)),
    avgAqi,
  };
}

/**
 * Computes normalized WHO guideline exceedance shares and household guidance per pollutant.
 *
 * @param {import('../types/vayuTypes').AirQualityMetrics} metrics - Live air quality metrics.
 * @param {string[]} [family=[]] - Selected household vulnerability identifiers.
 * @returns {Array<{id: string, label: string, value: number, unit: string, whoLimit: number, color: string, guidance: string, whoMultiple: number, sharePct: number}>} Breakdown entries.
 */
export function computePollutantBreakdown(metrics, family = []) {
  const safeFamily = Array.isArray(family) ? family : [];
  const hasSensitive =
    safeFamily.includes('infants') ||
    safeFamily.includes('asthma') ||
    safeFamily.includes('elderly');

  const rawItems = [
    {
      id: 'pm25',
      label: 'PM2.5',
      value: Number(metrics?.pm25 ?? 0),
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
      value: Number(metrics?.pm10 ?? 0),
      unit: 'µg/m³',
      whoLimit: WHO_LIMITS.pm10,
      color: '#9A3412',
      guidance: hasSensitive
        ? 'Coarse road & construction dust settles near toddler floor height—wet mop daily instead of dry sweeping.'
        : 'Coarse dust irritates eyes and upper airways; keep entryways wiped and shoes outside.',
    },
    {
      id: 'no2',
      label: 'NO₂',
      value: Number(metrics?.no2 ?? 0),
      unit: 'µg/m³',
      whoLimit: WHO_LIMITS.no2,
      color: '#92400E',
      guidance: safeFamily.includes('commuters')
        ? 'Traffic exhaust & gas-stove NO₂ triggers airway inflammation—avoid arterial roads and use kitchen exhaust.'
        : 'Combustion gas from traffic and gas stoves; vent kitchens with an exhaust fan during cooking.',
    },
    {
      id: 'o3',
      label: 'O₃',
      value: Number(metrics?.o3 ?? 0),
      unit: 'µg/m³',
      whoLimit: WHO_LIMITS.o3,
      color: '#065F46',
      guidance:
        'Ground-level ozone peaks under afternoon sunlight; move strenuous outdoor exercise earlier or indoors when elevated.',
    },
  ];

  const ratios = rawItems.map((item) => Math.max(0.1, item.value / item.whoLimit));
  const totalRatio = ratios.reduce((sum, r) => sum + r, 0) || 1;

  return rawItems.map((item, idx) => ({
    ...item,
    whoMultiple: Number((item.value / item.whoLimit).toFixed(1)),
    sharePct: Math.round((ratios[idx] / totalRatio) * 100),
  }));
}

export { computeExposureProjection } from './projectionMath';
