import { type ReactElement, memo, useMemo, useState } from 'react';
import { SIMULATOR_CONSTANTS } from '../../constants/airQualityConstants';
import { SUBTLE_PANEL_CLASS } from '../../constants/uiClasses';
import { computeExposureProjection } from '../../utils/chartMath';
import CumulativeCurveSvg from './CumulativeCurveSvg';

export interface ImpactProjectionChartProps {
  aqi?: number;
  pm25?: number;
  pm25ReductionPct: number;
  annualCo2SavedKg: number;
  completedChecklistRatio?: number;
}

/**
 * Animated SVG before-vs-after daily inhalation comparison and 12-month cumulative projection curve.
 */
function ImpactProjectionChart({
  aqi,
  pm25,
  pm25ReductionPct,
  annualCo2SavedKg,
  completedChecklistRatio = 0,
}: ImpactProjectionChartProps): ReactElement {
  const [focusedIdx, setFocusedIdx] = useState<number>(SIMULATOR_CONSTANTS.monthsPerYear - 1);

  const projection = useMemo(
    () =>
      computeExposureProjection({
        aqi,
        pm25,
        pm25ReductionPct,
        annualCo2SavedKg,
        completedChecklistRatio,
      }),
    [aqi, pm25, pm25ReductionPct, annualCo2SavedKg, completedChecklistRatio]
  );

  const protectedWidthPct = Math.max(
    8,
    Math.round((projection.protectedPm25 / projection.baselinePm25) * 100)
  );

  return (
    <div className="mt-5 space-y-4 border-t border-[#E4E4E7] pt-4">
      <div className={`${SUBTLE_PANEL_CLASS} p-4`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-bold text-[#18181B]">
            Baseline Daily Inhalation vs. Protected Routine
          </p>
          <span className="rounded-full border border-[#BBF7D0] bg-[#ECFDF5] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#065F46]">
            -{projection.combinedReductionPct}% total exposure
          </span>
        </div>

        <div className="mt-3 space-y-2.5">
          <div>
            <div className="mb-1 flex justify-between text-[11px] text-[#52525B]">
              <span>Unprotected Outdoor/Indoor Baseline</span>
              <span className="font-mono font-semibold text-[#991B1B]">
                {projection.baselinePm25} µg/m³
              </span>
            </div>
            <svg
              className="h-2.5 w-full"
              role="progressbar"
              aria-label="Baseline PM2.5 inhalation level"
              aria-valuenow={100}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <rect x="0" y="0" width="100%" height="10" rx="5" fill="#DC2626" />
            </svg>
          </div>

          <div>
            <div className="mb-1 flex justify-between text-[11px] text-[#52525B]">
              <span>
                Protected Routine
                {projection.checklistBonusPct > 0
                  ? ` (+${projection.checklistBonusPct}% checklist bonus)`
                  : ''}
              </span>
              <span className="font-mono font-semibold text-[#1E5631]">
                {projection.protectedPm25} µg/m³
              </span>
            </div>
            <svg
              className="h-2.5 w-full"
              role="progressbar"
              aria-label="Protected PM2.5 inhalation level"
              aria-valuenow={protectedWidthPct}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <rect x="0" y="0" width="100%" height="10" rx="5" fill="#E4E4E7" />
              <rect
                x="0"
                y="0"
                width={`${protectedWidthPct}%`}
                height="10"
                rx="5"
                fill="#1E5631"
                className="transition-all duration-500"
              />
            </svg>
          </div>
        </div>
      </div>

      <CumulativeCurveSvg
        curve={projection.curve}
        focusedIdx={focusedIdx}
        annualCo2SavedKg={annualCo2SavedKg}
        onFocusIndex={setFocusedIdx}
      />
    </div>
  );
}

export default memo(ImpactProjectionChart);
