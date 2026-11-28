import { memo, useMemo, useState } from 'react';
import { SIMULATOR_CONSTANTS } from '../../constants/airQualityConstants';
import { computeExposureProjection } from '../../utils/chartMath';
import CumulativeCurveSvg from './CumulativeCurveSvg';

/**
 * Animated SVG before-vs-after daily inhalation comparison and 12-month cumulative projection curve.
 *
 * @param {{aqi?: number, pm25?: number, pm25ReductionPct: number, annualCo2SavedKg: number, completedChecklistRatio?: number}} props - Component props.
 * @returns {import('react').ReactElement} Rendered SVG projection panel.
 */
function ImpactProjectionChart({
  aqi,
  pm25,
  pm25ReductionPct,
  annualCo2SavedKg,
  completedChecklistRatio = 0,
}) {
  const [focusedIdx, setFocusedIdx] = useState(SIMULATOR_CONSTANTS.monthsPerYear - 1);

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
      <div className="rounded-xl border border-[#E4E4E7] bg-[#FAF9F6] p-4">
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
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#E4E4E7]">
              <div className="h-full w-full rounded-full bg-[#DC2626] transition-all duration-500" />
            </div>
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
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#E4E4E7]">
              <div
                className="h-full rounded-full bg-[#1E5631] transition-all duration-500"
                style={{ width: `${protectedWidthPct}%` }}
              />
            </div>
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
