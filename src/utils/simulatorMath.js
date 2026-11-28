import { SIMULATOR_CONSTANTS } from '../constants/airQualityConstants';
import { SIMULATOR_ACTIONS } from '../data/presets';

const VALID_SIMULATOR_IDS = new Set(SIMULATOR_ACTIONS.map((a) => a.id));
export const DEFAULT_SIMULATOR_ENABLED = ['clean-air-room', 'shift-walk-time'];

/**
 * Creates the default slider value map from SIMULATOR_ACTIONS.
 *
 * @returns {Record<string, number>} Map of action IDs to default slider numbers.
 */
export function buildInitialSliders() {
  /** @type {Record<string, number>} */
  const initial = {};
  SIMULATOR_ACTIONS.forEach((a) => {
    if (a.hasSlider && typeof a.defaultSliderValue === 'number') {
      initial[a.id] = a.defaultSliderValue;
    }
  });
  return initial;
}

/**
 * Validates persisted simulator state read from localStorage.
 *
 * @param {unknown} parsed - Parsed JSON object from localStorage.
 * @returns {{enabledIds: string[], sliderValues: Record<string, number>} | null} Validated state or null.
 */
export function validateSimulatorState(parsed) {
  if (!parsed || typeof parsed !== 'object') return null;
  const record = /** @type {Record<string, any>} */ (parsed);
  const enabledIds = Array.isArray(record.enabledIds)
    ? record.enabledIds.filter((id) => typeof id === 'string' && VALID_SIMULATOR_IDS.has(id))
    : DEFAULT_SIMULATOR_ENABLED;

  const sliderValues = buildInitialSliders();
  if (record.sliderValues && typeof record.sliderValues === 'object') {
    for (const action of SIMULATOR_ACTIONS) {
      if (!action.hasSlider) continue;
      const rawVal = Number(record.sliderValues[action.id]);
      const min = Number(action.sliderMin ?? 0);
      const max = Number(action.sliderMax ?? 100);
      if (Number.isFinite(rawVal) && rawVal >= min && rawVal <= max) {
        sliderValues[action.id] = rawVal;
      }
    }
  }
  return { enabledIds, sliderValues };
}

/**
 * Computes compound PM2.5 exposure reduction, annual CO2 savings, and Lung Health Score.
 *
 * @param {string[]} enabledIds - Active simulator action IDs.
 * @param {Record<string, number>} sliderValues - Map of action ID to numeric slider setting.
 * @param {number} aqi - Active city US AQI value used to calibrate Lung Health Score.
 * @returns {{pm25ReductionPct: number, annualCo2SavedKg: number, lungScore: number, breakdown: Array<Record<string, any>>}} Computed metrics.
 */
export function calculateSimulatorMetrics(enabledIds, sliderValues, aqi) {
  const safeEnabled = Array.isArray(enabledIds) ? enabledIds : [];
  const safeSliders = sliderValues || {};

  const breakdown = SIMULATOR_ACTIONS.map((action) => {
    const active = safeEnabled.includes(action.id);
    if (!active) {
      return { ...action, active: false, rawPm25Frac: 0, effectivePm25: 0, effectiveCo2Daily: 0 };
    }

    const defaultVal = Number(action.defaultSliderValue ?? 1);
    const val = action.hasSlider ? Number(safeSliders[action.id] ?? defaultVal) : 1;
    const scale = action.hasSlider ? Math.max(0.1, val / defaultVal) : 1;

    const rawPm25Frac = Math.min(
      SIMULATOR_CONSTANTS.maxSingleActionFrac,
      (action.pm25ReductionBase / 100) * scale
    );
    const co2Daily = action.co2SavedPerDayKg * scale;

    return {
      ...action,
      active: true,
      rawPm25Frac,
      effectivePm25: Math.round(rawPm25Frac * 100),
      effectiveCo2Daily: co2Daily,
    };
  });

  const remainingExposure = breakdown.reduce(
    (acc, item) => (item.active ? acc * (1 - item.rawPm25Frac) : acc),
    1
  );
  const dailyCo2SavedKg = breakdown.reduce((sum, item) => sum + item.effectiveCo2Daily, 0);
  const pm25ReductionPct = Math.min(
    SIMULATOR_CONSTANTS.maxPm25ReductionPct,
    Math.round((1 - remainingExposure) * 100)
  );
  const annualCo2SavedKg = Math.round(dailyCo2SavedKg * SIMULATOR_CONSTANTS.daysPerYear);

  const numericAqi = Math.max(0, Number(aqi) || 0);
  const aqiPenalty = Math.min(
    SIMULATOR_CONSTANTS.maxAqiPenalty,
    Math.round(((numericAqi || 150) / 400) * SIMULATOR_CONSTANTS.maxAqiPenalty)
  );
  const baseScore = Math.max(SIMULATOR_CONSTANTS.minLungScore, 100 - aqiPenalty);
  const protectionGain = Math.round(
    (100 - baseScore) * (pm25ReductionPct / SIMULATOR_CONSTANTS.maxPm25ReductionPct)
  );
  const lungScore = Math.min(SIMULATOR_CONSTANTS.maxLungScore, baseScore + protectionGain);

  return { pm25ReductionPct, annualCo2SavedKg, lungScore, breakdown };
}
