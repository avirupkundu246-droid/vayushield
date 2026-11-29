import { SIMULATOR_CONSTANTS } from '../constants/airQualityConstants';
import type { ProjectionCurvePoint } from '../types/vayuTypes';

export interface ExposureProjectionInput {
  aqi?: number;
  pm25?: number;
  pm25ReductionPct?: number;
  annualCo2SavedKg?: number;
  completedChecklistRatio?: number;
}

export interface ExposureProjectionResult {
  baselinePm25: number;
  protectedPm25: number;
  combinedReductionPct: number;
  checklistBonusPct: number;
  curve: ProjectionCurvePoint[];
}

function resolveBaselinePm25(pm25: number, aqi: number): number {
  const numericPm25 = Number(pm25);
  if (numericPm25 > 0) return Math.max(10, numericPm25);
  return Math.max(10, Math.round(Number(aqi) * 0.6));
}

/**
 * Computes baseline vs. protected daily PM2.5 inhalation and a 12-month cumulative projection.
 *
 * @param params - Projection inputs.
 * @returns Projection summary and monthly cumulative curve.
 */
export function computeExposureProjection({
  aqi = 200,
  pm25 = 120,
  pm25ReductionPct = 0,
  annualCo2SavedKg = 0,
  completedChecklistRatio = 0,
}: ExposureProjectionInput): ExposureProjectionResult {
  const baselinePm25 = resolveBaselinePm25(pm25, aqi);
  const checklistBonusPct = Math.round(
    Math.max(0, Math.min(1, completedChecklistRatio)) * SIMULATOR_CONSTANTS.checklistBonusMaxPct
  );
  const combinedReductionPct = Math.min(
    SIMULATOR_CONSTANTS.maxCombinedReductionPct,
    Math.max(0, pm25ReductionPct + checklistBonusPct)
  );
  const protectedPm25 = Number((baselinePm25 * (1 - combinedReductionPct / 100)).toFixed(1));
  const dailyPm25AvoidedMg = Math.max(
    0,
    ((baselinePm25 - protectedPm25) * SIMULATOR_CONSTANTS.dailyAirVolumeM3) / 1000
  );
  const monthlyCo2Kg = Number(annualCo2SavedKg) / SIMULATOR_CONSTANTS.monthsPerYear;

  const curve: ProjectionCurvePoint[] = Array.from(
    { length: SIMULATOR_CONSTANTS.monthsPerYear },
    (_, idx) => {
      const m = idx + 1;
      return {
        month: m,
        label: `M${m}`,
        cumulativeCo2Kg: Math.round(monthlyCo2Kg * m),
        cumulativePm25AvoidedMg: Number(
          (dailyPm25AvoidedMg * SIMULATOR_CONSTANTS.daysPerMonth * m).toFixed(1)
        ),
      };
    }
  );

  return {
    baselinePm25: Number(baselinePm25.toFixed(1)),
    protectedPm25,
    combinedReductionPct,
    checklistBonusPct,
    curve,
  };
}
