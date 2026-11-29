import { afterEach, describe, expect, it, vi } from 'vitest';
import { getAqiSeverity } from '../data/presets';
import { fetchLiveAirQuality, searchCities } from '../services/airQuality';
import { sanitizeUserText } from '../utils/sanitize';

describe('AQI Severity Classification', () => {
  it('classifies all five AQI bands accurately', () => {
    expect(getAqiSeverity(35).label).toBe('Good');
    expect(getAqiSeverity(50).label).toBe('Good');
    expect(getAqiSeverity(78).label).toBe('Moderate');
    expect(getAqiSeverity(156).label).toBe('Poor');
    expect(getAqiSeverity(245).label).toBe('Severe');
    expect(getAqiSeverity(348).label).toBe('Hazardous');
    expect(getAqiSeverity(Number.NaN).label).toBe('Good');
  });
});

describe('Input Sanitization', () => {
  it('strips HTML/script tags and enforces max length', () => {
    const dirty = '  <script>alert(1)</script>New <b>Delhi</b>\u0000  ';
    expect(sanitizeUserText(dirty, 50)).toBe('New Delhi');
    expect(sanitizeUserText('A'.repeat(200), 100)).toHaveLength(100);
    expect(sanitizeUserText(null as unknown as string)).toBe('');
  });
});

describe('Open-Meteo Air Quality & Geocoding Services', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('skips geocoding fetch when sanitized query is shorter than 2 characters', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const res = await searchCities('<script>x</script>a');
    expect(res).toEqual([]);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('parses Open-Meteo geocoding results, handles empty results, and passes AbortSignal', async () => {
    const mockFetch = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        results: [
          {
            id: 1273294,
            name: 'New Delhi',
            country: 'India',
            admin1: 'Delhi',
            latitude: 28.6139,
            longitude: 77.209,
          },
          {
            name: 'Unknown Town',
            latitude: '12.5',
            longitude: '77.5',
          },
        ],
      }),
    } as Response);

    const controller = new AbortController();
    const cities = await searchCities('<b>New Delhi</b>', { signal: controller.signal });

    expect(mockFetch).toHaveBeenCalledTimes(1);
    const [calledUrl, options] = mockFetch.mock.calls[0];
    expect(String(calledUrl)).toContain('name=New+Delhi');
    expect(options?.signal).toBeInstanceOf(AbortSignal);
    expect(cities[0]).toEqual({
      id: '1273294',
      name: 'New Delhi',
      country: 'India',
      admin1: 'Delhi',
      latitude: 28.6139,
      longitude: 77.209,
    });
    expect(cities[1].id).toBe('12.5-77.5');

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: false,
      status: 502,
    } as Response);
    await expect(searchCities('Patna')).rejects.toThrow('(502)');
  });

  it('parses live Open-Meteo current and hourly air quality telemetry and fallback fields', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        timezone: 'Asia/Kolkata',
        current: {
          time: '2026-11-28T12:00',
          us_aqi: 264.4,
          pm2_5: 184.36,
          pm10: 279.12,
          nitrogen_dioxide: 54.24,
          carbon_monoxide: 1450.8,
          ozone: 38.2,
        },
        hourly: {
          time: ['2026-11-28T00:00', '01:00'],
          pm2_5: [190.5, 205.2],
          us_aqi: [280, 295],
        },
      }),
    } as Response);

    const metrics = await fetchLiveAirQuality(28.6139, 77.209);
    expect(metrics.aqi).toBe(264);
    expect(metrics.pm25).toBe(184.4);
    expect(metrics.pm10).toBe(279.1);
    expect(metrics.no2).toBe(54.2);
    expect(metrics.co).toBe(1451);
    expect(metrics.o3).toBe(38);
    expect(metrics.hourly).toEqual([
      { hour: '00:00', pm25: 190.5, aqi: 280 },
      { hour: '01:00', pm25: 205.2, aqi: 295 },
    ]);

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => ({}),
    } as Response);
    const emptyMetrics = await fetchLiveAirQuality(28.6, 77.2);
    expect(emptyMetrics.aqi).toBe(0);
    expect(emptyMetrics.hourly).toEqual([]);
  });

  it('throws cleanly on invalid coordinates, HTTP failures, or pre-aborted signals', async () => {
    await expect(fetchLiveAirQuality(Number.NaN, 77)).rejects.toThrow('Invalid coordinates');

    const controller = new AbortController();
    controller.abort(new Error('Already aborted'));
    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new Error('Aborted'));
    await expect(fetchLiveAirQuality(28.6, 77.2, { signal: controller.signal })).rejects.toThrow();

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: false,
      status: 503,
    } as Response);
    await expect(fetchLiveAirQuality(28.6, 77.2)).rejects.toThrow('(503)');
  });
});
