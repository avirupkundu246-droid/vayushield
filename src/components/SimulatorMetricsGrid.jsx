import { Gauge, Leaf, Wind } from 'lucide-react';
import { SIMULATOR_CONSTANTS } from '../constants/airQualityConstants';

/** @param {number} lungScore */
function getScoreTier(lungScore) {
  if (lungScore >= SIMULATOR_CONSTANTS.strongScoreMin) {
    return { color: 'text-[#065F46]', bar: 'bg-[#1E5631]' };
  }
  if (lungScore >= SIMULATOR_CONSTANTS.moderateScoreMin) {
    return { color: 'text-[#92400E]', bar: 'bg-[#D97706]' };
  }
  return { color: 'text-[#991B1B]', bar: 'bg-[#DC2626]' };
}

/**
 * Displays the 3 live-updating simulator output KPI cards (PM2.5 Cut, CO2 Saved, Lung Score).
 *
 * @param {{pm25ReductionPct: number, annualCo2SavedKg: number, lungScore: number}} props - Simulator KPI metrics.
 * @returns {import('react').ReactElement} Three-column metric readout grid.
 */
export default function SimulatorMetricsGrid({ pm25ReductionPct, annualCo2SavedKg, lungScore }) {
  const scoreTier = getScoreTier(lungScore);
  const co2ProgressPct = Math.min(
    100,
    Math.round((annualCo2SavedKg / SIMULATOR_CONSTANTS.co2ChartScaleMaxKg) * 100)
  );

  return (
    <div
      aria-live="polite"
      className="mt-5 grid grid-cols-1 gap-3 rounded-2xl border border-[#E4E4E7] bg-[#FAF9F6] p-4 sm:grid-cols-3"
    >
      <div>
        <div className="flex items-center gap-1.5 text-xs font-semibold text-[#52525B]">
          <Wind className="h-3.5 w-3.5 text-[#1E5631]" aria-hidden="true" />
          PM2.5 Cut
        </div>
        <p className="mt-1 font-mono text-2xl font-extrabold text-[#18181B]">
          -{pm25ReductionPct}%
        </p>
        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#E4E4E7]">
          <div
            className="h-full rounded-full bg-[#1E5631] transition-all duration-300"
            style={{ width: `${pm25ReductionPct}%` }}
          />
        </div>
      </div>

      <div>
        <div className="flex items-center gap-1.5 text-xs font-semibold text-[#52525B]">
          <Leaf className="h-3.5 w-3.5 text-[#065F46]" aria-hidden="true" />
          Annual CO₂ Saved
        </div>
        <p className="mt-1 font-mono text-2xl font-extrabold text-[#065F46]">
          {annualCo2SavedKg.toLocaleString()} kg
        </p>
        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#E4E4E7]">
          <div
            className="h-full rounded-full bg-[#059669] transition-all duration-300"
            style={{ width: `${co2ProgressPct}%` }}
          />
        </div>
      </div>

      <div>
        <div className="flex items-center gap-1.5 text-xs font-semibold text-[#52525B]">
          <Gauge className="h-3.5 w-3.5 text-[#18181B]" aria-hidden="true" />
          Lung Health Score
        </div>
        <p className={`mt-1 font-mono text-2xl font-extrabold ${scoreTier.color}`}>
          {lungScore}
          <span className="text-xs font-normal text-[#52525B]">/100</span>
        </p>
        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#E4E4E7]">
          <div
            className={`h-full rounded-full transition-all duration-300 ${scoreTier.bar}`}
            style={{ width: `${lungScore}%` }}
          />
        </div>
      </div>
    </div>
  );
}
