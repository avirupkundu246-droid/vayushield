import { Gauge, Leaf, Wind } from 'lucide-react';
import type { ReactElement } from 'react';
import { SIMULATOR_CONSTANTS } from '../constants/airQualityConstants';

export interface SimulatorMetricsGridProps {
  pm25ReductionPct: number;
  annualCo2SavedKg: number;
  lungScore: number;
}

function getScoreTier(lungScore: number): { color: string; fill: string } {
  if (lungScore >= SIMULATOR_CONSTANTS.strongScoreMin) {
    return { color: 'text-[#065F46]', fill: '#1E5631' };
  }
  if (lungScore >= SIMULATOR_CONSTANTS.moderateScoreMin) {
    return { color: 'text-[#92400E]', fill: '#D97706' };
  }
  return { color: 'text-[#991B1B]', fill: '#DC2626' };
}

/**
 * Displays the 3 live-updating simulator output KPI cards (PM2.5 Cut, CO2 Saved, Lung Score).
 */
export default function SimulatorMetricsGrid({
  pm25ReductionPct,
  annualCo2SavedKg,
  lungScore,
}: SimulatorMetricsGridProps): ReactElement {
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
        <svg
          className="mt-2 h-2 w-full"
          role="progressbar"
          aria-label="PM2.5 reduction progress"
          aria-valuenow={pm25ReductionPct}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <rect x="0" y="0" width="100%" height="8" rx="4" fill="#E4E4E7" />
          <rect
            x="0"
            y="0"
            width={`${pm25ReductionPct}%`}
            height="8"
            rx="4"
            fill="#1E5631"
            className="transition-all duration-300"
          />
        </svg>
      </div>

      <div>
        <div className="flex items-center gap-1.5 text-xs font-semibold text-[#52525B]">
          <Leaf className="h-3.5 w-3.5 text-[#065F46]" aria-hidden="true" />
          Annual CO₂ Saved
        </div>
        <p className="mt-1 font-mono text-2xl font-extrabold text-[#065F46]">
          {annualCo2SavedKg.toLocaleString()} kg
        </p>
        <svg
          className="mt-2 h-2 w-full"
          role="progressbar"
          aria-label="Annual CO2 savings progress"
          aria-valuenow={co2ProgressPct}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <rect x="0" y="0" width="100%" height="8" rx="4" fill="#E4E4E7" />
          <rect
            x="0"
            y="0"
            width={`${co2ProgressPct}%`}
            height="8"
            rx="4"
            fill="#059669"
            className="transition-all duration-300"
          />
        </svg>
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
        <svg
          className="mt-2 h-2 w-full"
          role="progressbar"
          aria-label="Lung Health Score progress"
          aria-valuenow={lungScore}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <rect x="0" y="0" width="100%" height="8" rx="4" fill="#E4E4E7" />
          <rect
            x="0"
            y="0"
            width={`${lungScore}%`}
            height="8"
            rx="4"
            fill={scoreTier.fill}
            className="transition-all duration-300"
          />
        </svg>
      </div>
    </div>
  );
}
