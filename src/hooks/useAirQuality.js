import { useCallback, useEffect, useRef, useState } from 'react';
import { PRESET_CITIES, SAMPLE_SEVERE_SCENARIO } from '../data/presets';
import { fetchLiveAirQuality } from '../services/airQuality';

/**
 * Custom hook managing live Open-Meteo air quality fetching, AbortController cleanup,
 * loading/error states, and one-click sample severe smog scenario state.
 *
 * @param {object} [initialCity=PRESET_CITIES[0]] - Default city to load on mount.
 * @returns {{selectedCity: object, metrics: object, aqiLoading: boolean, aqiError: string, isSampleMode: boolean, loadCityAirQuality: Function, applySampleScenario: Function}} Air quality state and actions.
 */
export function useAirQuality(initialCity = PRESET_CITIES[0]) {
  const [selectedCity, setSelectedCity] = useState(initialCity);
  const [metrics, setMetrics] = useState(SAMPLE_SEVERE_SCENARIO.fallbackMetrics);
  const [aqiLoading, setAqiLoading] = useState(true);
  const [aqiError, setAqiError] = useState('');
  const [isSampleMode, setIsSampleMode] = useState(false);

  const abortRef = useRef(null);

  const loadCityAirQuality = useCallback(async (cityObj, onLoaded) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setSelectedCity(cityObj);
    setAqiLoading(true);
    setAqiError('');
    setIsSampleMode(false);

    try {
      const live = await fetchLiveAirQuality(cityObj.latitude, cityObj.longitude, {
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      setMetrics(live);
      onLoaded?.(cityObj, live);
    } catch (err) {
      if (err?.name === 'AbortError' || controller.signal.aborted) return;
      setAqiError(`Live Open-Meteo fetch failed (${err.message}). Showing fallback reading.`);
      setMetrics(SAMPLE_SEVERE_SCENARIO.fallbackMetrics);
      onLoaded?.(cityObj, SAMPLE_SEVERE_SCENARIO.fallbackMetrics);
    } finally {
      if (!controller.signal.aborted) setAqiLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    async function init() {
      try {
        const live = await fetchLiveAirQuality(initialCity.latitude, initialCity.longitude, {
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        setMetrics(live);
      } catch (err) {
        if (err?.name === 'AbortError' || controller.signal.aborted) return;
        setAqiError(`Live Open-Meteo fetch failed (${err.message}). Showing fallback reading.`);
      } finally {
        if (!controller.signal.aborted) setAqiLoading(false);
      }
    }
    init();

    return () => {
      controller.abort();
      abortRef.current?.abort();
    };
  }, [initialCity]);

  const applySampleScenario = useCallback(() => {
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
