import { useMemo } from 'react';

const SVG_DIM = { width: 460, height: 155, padL: 36, padR: 14, padT: 18, padB: 24 };

/** @param {Array<{month: number, label: string, cumulativeCo2Kg: number, cumulativePm25AvoidedMg: number}>} curve */
function buildCurveGeometry(curve) {
  const plotW = SVG_DIM.width - SVG_DIM.padL - SVG_DIM.padR;
  const plotH = SVG_DIM.height - SVG_DIM.padT - SVG_DIM.padB;
  const maxCo2 = Math.max(100, ...curve.map((c) => c.cumulativeCo2Kg));

  const points = curve.map((pt, idx) => ({
    ...pt,
    idx,
    x: SVG_DIM.padL + (idx / (curve.length - 1)) * plotW,
    y: SVG_DIM.padT + plotH - (pt.cumulativeCo2Kg / maxCo2) * plotH,
  }));

  const linePath = points
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
  const baseY = SVG_DIM.padT + plotH;
  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${baseY} L ${points[0].x.toFixed(1)} ${baseY} Z`;

  return { plotH, maxCo2, points, linePath, areaPath };
}

/**
 * Interactive 12-month cumulative CO2 and PM2.5 avoided SVG curve.
 *
 * @param {{curve: Array<{month: number, label: string, cumulativeCo2Kg: number, cumulativePm25AvoidedMg: number}>, focusedIdx: number, annualCo2SavedKg: number, onFocusIndex: (idx: number) => void}} props - Curve props.
 * @returns {import('react').ReactElement} SVG projection curve panel.
 */
export default function CumulativeCurveSvg({ curve, focusedIdx, annualCo2SavedKg, onFocusIndex }) {
  const chart = useMemo(() => buildCurveGeometry(curve), [curve]);
  const activePoint = chart.points[focusedIdx] || chart.points[chart.points.length - 1];

  /**
   * @param {import('react').KeyboardEvent<SVGCircleElement>} e
   * @param {number} idx
   */
  const handlePointKeyDown = (e, idx) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onFocusIndex(idx);
    }
  };

  return (
    <div className="rounded-xl border border-[#E4E4E7] bg-[#FAF9F6] p-4">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-bold text-[#18181B]">
          12-Month Cumulative CO₂ &amp; PM2.5 Reduction Curve
        </p>
        {activePoint && (
          <span aria-live="polite" className="font-mono text-[11px] font-semibold text-[#1E5631]">
            Month {activePoint.month}: {activePoint.cumulativeCo2Kg} kg CO₂ •{' '}
            {activePoint.cumulativePm25AvoidedMg} mg PM2.5 avoided
          </span>
        )}
      </div>

      <svg
        viewBox={`0 0 ${SVG_DIM.width} ${SVG_DIM.height}`}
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
          const y = SVG_DIM.padT + chart.plotH * (1 - frac);
          return (
            <g key={frac}>
              <line
                x1={SVG_DIM.padL}
                x2={SVG_DIM.width - SVG_DIM.padR}
                y1={y}
                y2={y}
                stroke="#E4E4E7"
                strokeWidth="1"
              />
              <text
                x={SVG_DIM.padL - 5}
                y={y + 3}
                textAnchor="end"
                className="fill-[#52525B] font-mono text-[8.5px]"
              >
                {Math.round(chart.maxCo2 * frac)}
              </text>
            </g>
          );
        })}

        <path d={chart.areaPath} fill="url(#projCo2Fill)" />
        <path
          d={chart.linePath}
          fill="none"
          stroke="#1E5631"
          strokeWidth="2.25"
          strokeLinecap="round"
          className="transition-all duration-500"
        />

        {chart.points.map((pt) => {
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
                onMouseEnter={() => onFocusIndex(pt.idx)}
                onFocus={() => onFocusIndex(pt.idx)}
                onClick={() => onFocusIndex(pt.idx)}
                onKeyDown={(e) => handlePointKeyDown(e, pt.idx)}
              />
              {(pt.idx === 0 || pt.idx === 5 || pt.idx === 11) && (
                <text
                  x={pt.x}
                  y={SVG_DIM.height - 6}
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
  );
}
