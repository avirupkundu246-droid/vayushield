import { SIMULATOR_CONSTANTS } from '../constants/airQualityConstants';

/**
 * Computes baseline vs. protected daily PM2.5 inhalation and a 12-month cumulative projection.
 *
 * @param {{aqi?: number, pm25?: number, pm25ReductionPct?: number, annualCo2SavedKg?: number, completedChecklistRatio?: number}} params - Projection inputs.
 * @returns {{baselinePm25: number, protectedPm25: number, combinedReductionPct: number, checklistBonusPct: number, curve: Array<{month: number, label: string, cumulativeCo2Kg: number, cumulativePm25AvoidedMg: number}>}} Projection summary.
 */
export function computeExposureProjection({
  aqi = 200,
  pm25 = 120,
  pm25ReductionPct = 0,
  annualCo2SavedKg = 0,
  completedChecklistRatio = 0,
}) {
  const baselinePm25 = Math.max(10, Number(pm25) || Math.round(Number(aqi || 150) * 0.6));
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
  const monthlyCo2Kg = (Number(annualCo2SavedKg) || 0) / SIMULATOR_CONSTANTS.monthsPerYear;

  const curve = Array.from({ length: SIMULATOR_CONSTANTS.monthsPerYear }, (_, idx) => {
    const m = idx + 1;
    return {
      month: m,
      label: `M${m}`,
      cumulativeCo2Kg: Math.round(monthlyCo2Kg * m),
      cumulativePm25AvoidedMg: Number(
        (dailyPm25AvoidedMg * SIMULATOR_CONSTANTS.daysPerMonth * m).toFixed(1)
      ),
    };
  });

  return {
    baselinePm25: Number(baselinePm25.toFixed(1)),
    protectedPm25,
    combinedReductionPct,
    checklistBonusPct,
    curve,
  };
}
