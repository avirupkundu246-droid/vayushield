import { SIMULATOR_ACTIONS } from '../data/presets';

/**
 * Computes compound PM2.5 exposure reduction, annual CO2 savings, and Lung Health Score
 * for the Choice Impact Simulator using diminishing-returns math (capped at 86%).
 *
 * @param {string[]} enabledIds - Active simulator action IDs.
 * @param {Record<string, number>} sliderValues - Map of action ID to numeric slider setting.
 * @param {number} aqi - Active city US AQI value used to calibrate Lung Health Score.
 * @returns {{pm25ReductionPct: number, annualCo2SavedKg: number, lungScore: number, breakdown: Array<object>}} Computed metrics and per-action breakdown.
 */
export function calculateSimulatorMetrics(enabledIds, sliderValues, aqi) {
  const safeEnabled = Array.isArray(enabledIds) ? enabledIds : [];
  const safeSliders = sliderValues || {};

  const breakdown = SIMULATOR_ACTIONS.map((action) => {
    const active = safeEnabled.includes(action.id);
    if (!active) {
      return {
        ...action,
        active: false,
        rawPm25Frac: 0,
        effectivePm25: 0,
        effectiveCo2Daily: 0,
      };
    }

    const val = action.hasSlider
      ? Number(safeSliders[action.id] ?? action.defaultSliderValue)
      : 1;
    const scale = action.hasSlider ? Math.max(0.1, val / action.defaultSliderValue) : 1;

    const rawPm25Frac = Math.min(0.55, (action.pm25ReductionBase / 100) * scale);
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

  const pm25ReductionPct = Math.min(86, Math.round((1 - remainingExposure) * 100));
  const annualCo2SavedKg = Math.round(dailyCo2SavedKg * 365);

  const numericAqi = Math.max(0, Number(aqi) || 0);
  const aqiPenalty = Math.min(62, Math.round(((numericAqi || 150) / 400) * 62));
  const baseScore = Math.max(22, 100 - aqiPenalty);
  const protectionGain = Math.round((100 - baseScore) * (pm25ReductionPct / 86));
  const lungScore = Math.min(98, baseScore + protectionGain);

  return {
    pm25ReductionPct,
    annualCo2SavedKg,
    lungScore,
    breakdown,
  };
}
