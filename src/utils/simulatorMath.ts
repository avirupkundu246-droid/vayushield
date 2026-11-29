import { SIMULATOR_CONSTANTS } from '../constants/airQualityConstants';
import { SIMULATOR_ACTIONS } from '../data/presets';
import type {
  SimulatorAction,
  SimulatorBreakdownItem,
  SimulatorStatePayload,
} from '../types/vayuTypes';

const VALID_SIMULATOR_IDS = new Set(SIMULATOR_ACTIONS.map((a) => a.id));
export const DEFAULT_SIMULATOR_ENABLED: string[] = ['clean-air-room', 'shift-walk-time'];

/**
 * Creates the default slider value map from SIMULATOR_ACTIONS.
 *
 * @returns Map of action IDs to default slider numbers.
 */
export function buildInitialSliders(): Record<string, number> {
  const initial: Record<string, number> = {};
  for (const action of SIMULATOR_ACTIONS) {
    if (action.hasSlider && typeof action.defaultSliderValue === 'number') {
      initial[action.id] = action.defaultSliderValue;
    }
  }
  return initial;
}

function parseValidatedSliderValue(
  rawSliders: Record<string, unknown>,
  action: SimulatorAction
): number | null {
  const rawVal = Number(rawSliders[action.id]);
  const min = action.sliderMin ?? 0;
  const max = action.sliderMax ?? 100;
  return Number.isFinite(rawVal) && rawVal >= min && rawVal <= max ? rawVal : null;
}

function mergeValidatedSliders(rawInput: unknown): Record<string, number> {
  const sliderValues = buildInitialSliders();
  if (!rawInput || typeof rawInput !== 'object') return sliderValues;

  const rawSliders = rawInput as Record<string, unknown>;
  for (const action of SIMULATOR_ACTIONS) {
    if (!action.hasSlider) continue;
    const valid = parseValidatedSliderValue(rawSliders, action);
    if (valid !== null) sliderValues[action.id] = valid;
  }
  return sliderValues;
}

/**
 * Validates persisted simulator state read from localStorage.
 *
 * @param parsed - Parsed JSON object from localStorage.
 * @returns Validated state or null.
 */
export function validateSimulatorState(parsed: unknown): SimulatorStatePayload | null {
  if (!parsed || typeof parsed !== 'object') return null;
  const record = parsed as Record<string, unknown>;
  const enabledIds = Array.isArray(record.enabledIds)
    ? record.enabledIds.filter(
        (id): id is string => typeof id === 'string' && VALID_SIMULATOR_IDS.has(id)
      )
    : DEFAULT_SIMULATOR_ENABLED;

  return { enabledIds, sliderValues: mergeValidatedSliders(record.sliderValues) };
}

function computeActionItem(
  action: SimulatorAction,
  active: boolean,
  safeSliders: Record<string, number>
): SimulatorBreakdownItem {
  if (!active) {
    return { ...action, active: false, rawPm25Frac: 0, effectivePm25: 0, effectiveCo2Daily: 0 };
  }

  const defaultVal = action.defaultSliderValue ?? 1;
  const val = action.hasSlider ? Number(safeSliders[action.id] ?? defaultVal) : 1;
  const scale = action.hasSlider ? Math.max(0.1, val / defaultVal) : 1;
  const rawPm25Frac = Math.min(
    SIMULATOR_CONSTANTS.maxSingleActionFrac,
    (action.pm25ReductionBase / 100) * scale
  );

  return {
    ...action,
    active: true,
    rawPm25Frac,
    effectivePm25: Math.round(rawPm25Frac * 100),
    effectiveCo2Daily: action.co2SavedPerDayKg * scale,
  };
}

/**
 * Computes compound PM2.5 exposure reduction, annual CO2 savings, and Lung Health Score.
 *
 * @param enabledIds - Active simulator action IDs.
 * @param sliderValues - Map of action ID to numeric slider setting.
 * @param aqi - Active city US AQI value used to calibrate Lung Health Score.
 * @returns Computed metrics and breakdown.
 */
export function calculateSimulatorMetrics(
  enabledIds: string[],
  sliderValues: Record<string, number>,
  aqi: number
): {
  pm25ReductionPct: number;
  annualCo2SavedKg: number;
  lungScore: number;
  breakdown: SimulatorBreakdownItem[];
} {
  const safeEnabled = Array.isArray(enabledIds) ? enabledIds : [];
  const safeSliders = sliderValues || {};

  const breakdown = SIMULATOR_ACTIONS.map((action) =>
    computeActionItem(action, safeEnabled.includes(action.id), safeSliders)
  );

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

  return {
    pm25ReductionPct,
    annualCo2SavedKg,
    lungScore: Math.min(SIMULATOR_CONSTANTS.maxLungScore, baseScore + protectionGain),
    breakdown,
  };
}
