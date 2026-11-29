import { API_CONSTANTS } from '../constants/airQualityConstants';
import type { AirQualityMetrics, CityInfo, HourlyPoint } from '../types/vayuTypes';
import { sanitizeUserText } from '../utils/sanitize';

const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const AIR_QUALITY_URL = 'https://air-quality-api.open-meteo.com/v1/air-quality';

interface RawGeocodingItem {
  id?: string | number;
  name: string;
  country?: string;
  admin1?: string;
  latitude: number | string;
  longitude: number | string;
}

interface RawGeocodingResponse {
  results?: RawGeocodingItem[];
}

interface RawAirQualityResponse {
  timezone?: string;
  current?: {
    us_aqi?: number;
    pm2_5?: number;
    pm10?: number;
    nitrogen_dioxide?: number;
    carbon_monoxide?: number;
    ozone?: number;
    time?: string;
  };
  hourly?: {
    time?: string[];
    pm2_5?: number[];
    us_aqi?: number[];
  };
}

function createLinkedController(
  externalSignal: AbortSignal | undefined,
  timeoutMs: number = API_CONSTANTS.fetchTimeoutMs
): { signal: AbortSignal; cleanup: () => void } {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(new Error('Request timed out')), timeoutMs);

  const onAbort = (): void => controller.abort(externalSignal?.reason);
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort(externalSignal.reason);
    } else {
      externalSignal.addEventListener('abort', onAbort, { once: true });
    }
  }

  const cleanup = (): void => {
    clearTimeout(timeoutId);
    externalSignal?.removeEventListener('abort', onAbort);
  };

  return { signal: controller.signal, cleanup };
}

function mapGeocodingItem(item: RawGeocodingItem): CityInfo {
  const fallbackId = `${item.latitude}-${item.longitude}`;
  return {
    id: `${item.id ?? fallbackId}`,
    name: item.name,
    country: item.country || '',
    admin1: item.admin1 || '',
    latitude: Number(item.latitude),
    longitude: Number(item.longitude),
  };
}

function formatHourLabel(isoTime: string): string {
  return isoTime.includes('T') ? isoTime.split('T')[1].slice(0, 5) : isoTime;
}

function normalizeHourlySeries(hourlyData: RawAirQualityResponse['hourly'] = {}): HourlyPoint[] {
  const { time = [], pm2_5 = [], us_aqi = [] } = hourlyData;
  return time.slice(0, 24).map((isoTime, idx) => ({
    hour: formatHourLabel(isoTime),
    pm25: Number(pm2_5[idx] ?? 0),
    aqi: Number(us_aqi[idx] ?? 0),
  }));
}

function roundDecimal(value: number | undefined, decimals: number): number {
  return Number((value ?? 0).toFixed(decimals));
}

function roundInteger(value: number | undefined): number {
  return Math.round(value ?? 0);
}

function resolveTimestamp(time?: string): string {
  return time || new Date().toISOString();
}

function resolveTimezone(timezone?: string): string {
  return timezone || 'Local Time';
}

function normalizeAirQualityMetrics(data: RawAirQualityResponse): AirQualityMetrics {
  const current = data.current || {};
  return {
    aqi: roundInteger(current.us_aqi),
    pm25: roundDecimal(current.pm2_5, 1),
    pm10: roundDecimal(current.pm10, 1),
    no2: roundDecimal(current.nitrogen_dioxide, 1),
    co: roundInteger(current.carbon_monoxide),
    o3: roundInteger(current.ozone),
    timestamp: resolveTimestamp(current.time),
    timezone: resolveTimezone(data.timezone),
    source: 'Open-Meteo Live Air Quality API',
    hourly: normalizeHourlySeries(data.hourly),
  };
}

/**
 * Searches Open-Meteo Geocoding API for cities matching a sanitized query.
 *
 * @param query - Raw city search query.
 * @param options - Optional AbortSignal for request cancellation.
 * @returns Matching city locations.
 */
export async function searchCities(
  query: string,
  { signal }: { signal?: AbortSignal } = {}
): Promise<CityInfo[]> {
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
    const data = (await response.json()) as RawGeocodingResponse;
    return (data.results || []).map(mapGeocodingItem);
  } finally {
    cleanup();
  }
}

/**
 * Fetches live US AQI, PM2.5, PM10, NO2, CO, O3, and 24-hour hourly forecast from Open-Meteo.
 *
 * @param latitude - Geographic latitude in decimal degrees.
 * @param longitude - Geographic longitude in decimal degrees.
 * @param options - Optional AbortSignal for request cancellation.
 * @returns Normalized air quality telemetry.
 */
export async function fetchLiveAirQuality(
  latitude: number,
  longitude: number,
  { signal }: { signal?: AbortSignal } = {}
): Promise<AirQualityMetrics> {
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
    const data = (await response.json()) as RawAirQualityResponse;
    return normalizeAirQualityMetrics(data);
  } finally {
    cleanup();
  }
}
