import { API_CONSTANTS } from '../constants/airQualityConstants';
import { sanitizeUserText } from '../utils/sanitize';

const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const AIR_QUALITY_URL = 'https://air-quality-api.open-meteo.com/v1/air-quality';

/**
 * @param {AbortSignal | undefined} externalSignal
 * @param {number} [timeoutMs]
 * @returns {{signal: AbortSignal, cleanup: () => void}}
 */
function createLinkedController(externalSignal, timeoutMs = API_CONSTANTS.fetchTimeoutMs) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(new Error('Request timed out')), timeoutMs);

  const onAbort = () => controller.abort(externalSignal?.reason);
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort(externalSignal.reason);
    } else {
      externalSignal.addEventListener('abort', onAbort, { once: true });
    }
  }

  const cleanup = () => {
    clearTimeout(timeoutId);
    if (externalSignal) {
      externalSignal.removeEventListener('abort', onAbort);
    }
  };

  return { signal: controller.signal, cleanup };
}

/**
 * Searches Open-Meteo Geocoding API for cities matching a sanitized query.
 *
 * @param {string} query - Raw city search query.
 * @param {{signal?: AbortSignal}} [options] - Optional AbortSignal for request cancellation.
 * @returns {Promise<Array<{id: string, name: string, country: string, admin1: string, latitude: number, longitude: number}>>} Matching city locations.
 */
export async function searchCities(query, { signal } = {}) {
  const sanitized = sanitizeUserText(query, API_CONSTANTS.maxSearchQueryLength);
  if (sanitized.length < API_CONSTANTS.minSearchChars) return [];

  const url = new URL(GEOCODING_URL);
  url.searchParams.set('name', sanitized);
  url.searchParams.set('count', '6');
  url.searchParams.set('language', 'en');
  url.searchParams.set('format', 'json');

  const { signal: linkedSignal, cleanup } = createLinkedController(signal);
  try {
    const response = await fetch(url.toString(), { signal: linkedSignal });
    if (!response.ok) {
      throw new Error(`Geocoding request failed (${response.status})`);
    }

    const data = await response.json();
    return (data.results || []).map((/** @type {any} */ item) => ({
      id: `${item.id || `${item.latitude}-${item.longitude}`}`,
      name: item.name,
      country: item.country || '',
      admin1: item.admin1 || '',
      latitude: Number(item.latitude),
      longitude: Number(item.longitude),
    }));
  } finally {
    cleanup();
  }
}

/**
 * Fetches live US AQI, PM2.5, PM10, NO2, CO, O3, and 24-hour hourly forecast from Open-Meteo.
 *
 * @param {number} latitude - Geographic latitude in decimal degrees.
 * @param {number} longitude - Geographic longitude in decimal degrees.
 * @param {{signal?: AbortSignal}} [options] - Optional AbortSignal for request cancellation.
 * @returns {Promise<{aqi: number, pm25: number, pm10: number, no2: number, co: number, o3: number, timestamp: string, timezone: string, source: string, hourly: Array<{hour: string, pm25: number, aqi: number}>}>} Normalized air quality telemetry.
 */
export async function fetchLiveAirQuality(latitude, longitude, { signal } = {}) {
  const lat = Number(latitude);
  const lon = Number(longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    throw new Error('Invalid coordinates for air quality lookup.');
  }

  const url = new URL(AIR_QUALITY_URL);
  url.searchParams.set('latitude', String(lat));
  url.searchParams.set('longitude', String(lon));
  url.searchParams.set(
    'current',
    'us_aqi,pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone'
  );
  url.searchParams.set('hourly', 'pm2_5,us_aqi');
  url.searchParams.set('timezone', 'auto');
  url.searchParams.set('forecast_days', '1');

  const { signal: linkedSignal, cleanup } = createLinkedController(signal);
  try {
    const response = await fetch(url.toString(), { signal: linkedSignal });
    if (!response.ok) {
      throw new Error(`Open-Meteo Air Quality request failed (${response.status})`);
    }

    const data = await response.json();
    const current = data.current || {};
    const hourlyTimes = data.hourly?.time || [];
    const hourlyPm25 = data.hourly?.pm2_5 || [];
    const hourlyAqi = data.hourly?.us_aqi || [];

    const hourly = hourlyTimes
      .slice(0, 24)
      .map((/** @type {string} */ isoTime, /** @type {number} */ idx) => {
        const hourLabel = isoTime.includes('T') ? isoTime.split('T')[1].slice(0, 5) : isoTime;
        return {
          hour: hourLabel,
          pm25: Number(hourlyPm25[idx] ?? 0),
          aqi: Number(hourlyAqi[idx] ?? 0),
        };
      });

    return {
      aqi: Math.round(current.us_aqi ?? 0),
      pm25: Number((current.pm2_5 ?? 0).toFixed(1)),
      pm10: Number((current.pm10 ?? 0).toFixed(1)),
      no2: Number((current.nitrogen_dioxide ?? 0).toFixed(1)),
      co: Math.round(current.carbon_monoxide ?? 0),
      o3: Math.round(current.ozone ?? 0),
      timestamp: current.time || new Date().toISOString(),
      timezone: data.timezone || 'Local Time',
      source: 'Open-Meteo Live Air Quality API',
      hourly,
    };
  } finally {
    cleanup();
  }
}
