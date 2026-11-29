import { useCallback, useEffect, useRef, useState } from 'react';
import { PRESET_CITIES, SAMPLE_SEVERE_SCENARIO } from '../data/presets';
import { fetchLiveAirQuality } from '../services/airQuality';
import type { AirQualityMetrics, CityInfo } from '../types/vayuTypes';

export interface AirQualityHookResult {
  selectedCity: CityInfo;
  metrics: AirQualityMetrics;
  aqiLoading: boolean;
  aqiError: string;
  isSampleMode: boolean;
  loadCityAirQuality: (
    cityObj: CityInfo,
    onLoaded?: (city: CityInfo, metrics: AirQualityMetrics) => void
  ) => Promise<void>;
  applySampleScenario: () => typeof SAMPLE_SEVERE_SCENARIO;
}

function isAbortSignalError(err: unknown, signal: AbortSignal): boolean {
  return signal.aborted || (err instanceof Error && err.name === 'AbortError');
}

function formatFetchErrorBanner(err: unknown): string {
  const message = err instanceof Error ? err.message : 'network error';
  return `Live Open-Meteo fetch failed (${message}). Showing fallback reading.`;
}

/**
 * Custom hook managing live Open-Meteo air quality fetching, AbortController cleanup,
 * loading/error states, and one-click sample severe smog scenario state.
 *
 * @param initialCity - Default city to load on mount.
 * @returns Air quality state and actions.
 */
export function useAirQuality(initialCity: CityInfo = PRESET_CITIES[0]): AirQualityHookResult {
  const [selectedCity, setSelectedCity] = useState<CityInfo>(initialCity);
  const [metrics, setMetrics] = useState<AirQualityMetrics>(SAMPLE_SEVERE_SCENARIO.fallbackMetrics);
  const [aqiLoading, setAqiLoading] = useState<boolean>(true);
  const [aqiError, setAqiError] = useState<string>('');
  const [isSampleMode, setIsSampleMode] = useState<boolean>(false);

  const abortRef = useRef<AbortController | null>(null);

  const loadCityAirQuality = useCallback(
    async (
      cityObj: CityInfo,
      onLoaded?: (city: CityInfo, loadedMetrics: AirQualityMetrics) => void
    ): Promise<void> => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setSelectedCity(cityObj);
      setAqiLoading(true);
      setAqiError('');
      setIsSampleMode(false);

      const finishSuccess = (live: AirQualityMetrics): void => {
        if (controller.signal.aborted) return;
        setMetrics(live);
        onLoaded?.(cityObj, live);
      };

      const finishError = (err: unknown): void => {
        if (isAbortSignalError(err, controller.signal)) return;
        setAqiError(formatFetchErrorBanner(err));
        setMetrics(SAMPLE_SEVERE_SCENARIO.fallbackMetrics);
        onLoaded?.(cityObj, SAMPLE_SEVERE_SCENARIO.fallbackMetrics);
      };

      try {
        finishSuccess(
          await fetchLiveAirQuality(cityObj.latitude, cityObj.longitude, {
            signal: controller.signal,
          })
        );
      } catch (err) {
        finishError(err);
      } finally {
        if (!controller.signal.aborted) setAqiLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    const controller = new AbortController();
    async function init(): Promise<void> {
      try {
        const live = await fetchLiveAirQuality(initialCity.latitude, initialCity.longitude, {
          signal: controller.signal,
        });
        if (!controller.signal.aborted) setMetrics(live);
      } catch (err) {
        if (!isAbortSignalError(err, controller.signal)) setAqiError(formatFetchErrorBanner(err));
      } finally {
        if (!controller.signal.aborted) setAqiLoading(false);
      }
    }
    void init();

    return () => {
      controller.abort();
      abortRef.current?.abort();
    };
  }, [initialCity]);

  const applySampleScenario = useCallback((): typeof SAMPLE_SEVERE_SCENARIO => {
    abortRef.current?.abort();
    setSelectedCity(SAMPLE_SEVERE_SCENARIO.city);
    setMetrics(SAMPLE_SEVERE_SCENARIO.fallbackMetrics);
    setAqiLoading(false);
    setAqiError('');
    setIsSampleMode(true);
    return SAMPLE_SEVERE_SCENARIO;
  }, []);

  return {
    selectedCity,
    metrics,
    aqiLoading,
    aqiError,
    isSampleMode,
    loadCityAirQuality,
    applySampleScenario,
  };
}
