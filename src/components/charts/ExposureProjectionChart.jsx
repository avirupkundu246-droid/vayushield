import { useMemo, useState } from 'react';
import { computeExposureProjection } from '../../utils/chartMath';

export default function ExposureProjectionChart({
  aqi,
  pm25,
  pm25ReductionPct,
  annualCo2SavedKg,
  completedChecklistRatio = 0,
}) {
  const [focusedMonthIdx, setFocusedMonthIdx] = useState(11);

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

  const chartGeometry = useMemo(() => {
    const width = 460;
    const height = 155;
    const padLeft = 36;
    const padRight = 14;
    const padTop = 18;
    const padBottom = 24;
    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;

    const maxCo2 = Math.max(100, ...projection.curve.map((c) => c.cumulativeCo2Kg));
    const points = projection.curve.map((pt, idx) => {
      const x = padLeft + (idx / (projection.curve.length - 1)) * plotW;
      const y = padTop + plotH - (pt.cumulativeCo2Kg / maxCo2) * plotH;
      return { ...pt, idx, x, y };
    });

    const linePath = points
      .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(' ');
    const baseY = padTop + plotH;
    const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${baseY} L ${points[0].x.toFixed(1)} ${baseY} Z`;

    return { width, height, padLeft, padRight, padTop, plotH, maxCo2, points, linePath, areaPath };
  }, [projection]);

  const activePoint =
    chartGeometry.points[focusedMonthIdx] ||
    chartGeometry.points[chartGeometry.points.length - 1];

  const protectedWidthPct = Math.max(
    8,
    Math.round((projection.protectedPm25 / projection.baselinePm25) * 100)
  );

  return (
    <div className="mt-5 space-y-4 border-t border-[#E4E4E7] pt-4">
      {/* Before vs After Daily Inhalation Comparison */}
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
                Protected Routine{projection.checklistBonusPct > 0 ? ` (+${projection.checklistBonusPct}% checklist bonus)` : ''}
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

      {/* 12-Month Cumulative CO2 & PM2.5 Reduction Curve */}
      <div className="rounded-xl border border-[#E4E4E7] bg-[#FAF9F6] p-4">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-bold text-[#18181B]">
            12-Month Cumulative CO₂ &amp; PM2.5 Reduction Curve
          </p>
          {activePoint && (
            <span className="font-mono text-[11px] font-semibold text-[#1E5631]">
              Month {activePoint.month}: {activePoint.cumulativeCo2Kg} kg CO₂ •{' '}
              {activePoint.cumulativePm25AvoidedMg} mg PM2.5 avoided
            </span>
          )}
        </div>

        <svg
          viewBox={`0 0 ${chartGeometry.width} ${chartGeometry.height}`}
          role="img"
          aria-label={`12-month cumulative projection showing ${annualCo2SavedKg} kg CO2 saved and ${activePoint?.cumulativePm25AvoidedMg ?? 0} mg PM2.5 avoided by Month 12`}
          className="h-40 w-full select-none"
        >
          <defs>
            <linearGradient id="projCo2Fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1E5631" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#1E5631" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {[0, 0.5, 1].map((frac) => {
            const val = Math.round(chartGeometry.maxCo2 * frac);
            const y = chartGeometry.padTop + chartGeometry.plotH * (1 - frac);
            return (
              <g key={frac}>
                <line
                  x1={chartGeometry.padLeft}
                  x2={chartGeometry.width - chartGeometry.padRight}
                  y1={y}
                  y2={y}
                  stroke="#E4E4E7"
                  strokeWidth="1"
                />
                <text
                  x={chartGeometry.padLeft - 5}
                  y={y + 3}
                  textAnchor="end"
                  className="fill-[#52525B] font-mono text-[8.5px]"
                >
                  {val}
                </text>
              </g>
            );
          })}

          <path d={chartGeometry.areaPath} fill="url(#projCo2Fill)" />
          <path
            d={chartGeometry.linePath}
            fill="none"
            stroke="#1E5631"
            strokeWidth="2.25"
            strokeLinecap="round"
            className="transition-all duration-500"
          />

          {chartGeometry.points.map((pt) => {
            const isSelected = activePoint?.idx === pt.idx;
            return (
              <g key={pt.label}>
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isSelected ? 4.5 : 2.5}
                  fill={isSelected ? '#1E5631' : '#FFFFFF'}
                  stroke="#1E5631"
                  strokeWidth="1.75"
                />
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={10}
                  fill="transparent"
                  tabIndex={0}
                  role="button"
                  aria-label={`Month ${pt.month}: ${pt.cumulativeCo2Kg} kg CO2 saved, ${pt.cumulativePm25AvoidedMg} mg PM2.5 avoided`}
                  className="cursor-pointer outline-none"
                  onMouseEnter={() => setFocusedMonthIdx(pt.idx)}
                  onFocus={() => setFocusedMonthIdx(pt.idx)}
                  onClick={() => setFocusedMonthIdx(pt.idx)}
                />
                {(pt.idx === 0 || pt.idx === 5 || pt.idx === 11) && (
                  <text
                    x={pt.x}
                    y={chartGeometry.height - 6}
                    textAnchor="middle"
                    className="fill-[#52525B] font-mono text-[8.5px]"
                  >
                    {pt.label}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
