import { type KeyboardEvent, type ReactElement, memo, useMemo, useState } from 'react';
import { CHART_SVG_HIT_CLASS, SUBTLE_PANEL_CLASS } from '../../constants/uiClasses';
import type { AirQualityMetrics, PollutantItem } from '../../types/vayuTypes';
import { computePollutantBreakdown } from '../../utils/chartMath';
import AqiRadialGauge from './AqiRadialGauge';

const DONUT_RADIUS = 38;

interface DonutSegment extends PollutantItem {
  length: number;
  offset: number;
  endPct: number;
}

export interface PollutantRingChartProps {
  metrics: AirQualityMetrics;
  family?: string[];
}

function buildDonutSegments(breakdown: PollutantItem[], donutCirc: number): DonutSegment[] {
  const initial: DonutSegment[] = [];
  return breakdown.reduce((acc, item) => {
    const prevEndPct = acc.length > 0 ? acc[acc.length - 1].endPct : 0;
    acc.push({
      ...item,
      length: (item.sharePct / 100) * donutCirc,
      offset: -(prevEndPct / 100) * donutCirc,
      endPct: prevEndPct + item.sharePct,
    });
    return acc;
  }, initial);
}

/**
 * Interactive radial AQI gauge and pollutant composition ring comparing live
 * PM2.5, PM10, NO2, and O3 against WHO guidelines.
 */
function PollutantRingChart({ metrics, family = [] }: PollutantRingChartProps): ReactElement {
  const [selectedId, setSelectedId] = useState<string>('pm25');
  const breakdown = useMemo(() => computePollutantBreakdown(metrics, family), [metrics, family]);
  const donutCirc = 2 * Math.PI * DONUT_RADIUS;
  const segments = useMemo(() => buildDonutSegments(breakdown, donutCirc), [breakdown, donutCirc]);
  const activePollutant = breakdown.find((p) => p.id === selectedId) || breakdown[0];

  const handleSegmentKeyDown = (e: KeyboardEvent<SVGCircleElement>, id: string): void => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setSelectedId(id);
    }
  };

  return (
    <div className="mt-5 grid grid-cols-1 gap-4 border-t border-[#E4E4E7] pt-4 lg:grid-cols-12">
      <AqiRadialGauge aqi={metrics.aqi} pm25WhoMultiple={breakdown[0].whoMultiple} />

      <div
        className={`flex flex-col justify-between gap-4 ${SUBTLE_PANEL_CLASS} p-4 sm:flex-row sm:items-center lg:col-span-8`}
      >
        <div className="flex items-center gap-4">
          <svg
            viewBox="0 0 100 100"
            role="img"
            aria-label="Pollutant composition ring comparing PM2.5, PM10, NO2, and O3 against WHO limits"
            className="h-24 w-24 shrink-0 -rotate-90"
          >
            <circle
              cx="50"
              cy="50"
              r={DONUT_RADIUS}
              fill="none"
              stroke="#E4E4E7"
              strokeWidth="12"
            />
            {segments.map((seg) => (
              <circle
                key={seg.id}
                cx="50"
                cy="50"
                r={DONUT_RADIUS}
                fill="none"
                stroke={seg.color}
                strokeWidth={seg.id === selectedId ? 15 : 11}
                strokeDasharray={`${seg.length} ${donutCirc}`}
                strokeDashoffset={seg.offset}
                tabIndex={0}
                role="button"
                aria-label={`Inspect ${seg.label}: ${seg.value} ${seg.unit}, ${seg.whoMultiple}x WHO limit`}
                className={CHART_SVG_HIT_CLASS}
                onMouseEnter={() => setSelectedId(seg.id)}
                onFocus={() => setSelectedId(seg.id)}
                onClick={() => setSelectedId(seg.id)}
                onKeyDown={(e) => handleSegmentKeyDown(e, seg.id)}
              />
            ))}
          </svg>

          <div className="grid grid-cols-2 gap-1.5">
            {breakdown.map((item) => {
              const active = item.id === selectedId;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedId(item.id)}
                  onMouseEnter={() => setSelectedId(item.id)}
                  className={`flex items-center gap-1.5 rounded-lg border px-2 py-1 text-left text-[11px] transition ${
                    active
                      ? 'border-[#1E5631] bg-white text-[#18181B] shadow-2xs'
                      : 'border-[#E4E4E7] bg-white/60 text-[#52525B] hover:text-[#18181B]'
                  }`}
                >
                  <svg className="h-2 w-2 shrink-0" viewBox="0 0 8 8" aria-hidden="true">
                    <circle cx="4" cy="4" r="4" fill={item.color} />
                  </svg>
                  <span className="font-semibold">{item.label}</span>
                  <span className="font-mono text-[10px]">{item.whoMultiple}×</span>
                </button>
              );
            })}
          </div>
        </div>

        <div aria-live="polite" className="flex-1 rounded-xl border border-[#E4E4E7] bg-white p-3">
          <div className="flex flex-wrap items-center justify-between gap-1">
            <span className="text-xs font-bold text-[#18181B]">
              {activePollutant.label}: {activePollutant.value} {activePollutant.unit}
            </span>
            <span className="font-mono text-[10px] font-semibold text-[#1E5631]">
              WHO Limit: {activePollutant.whoLimit} {activePollutant.unit}
            </span>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-[#52525B]">{activePollutant.guidance}</p>
        </div>
      </div>
    </div>
  );
}

export default memo(PollutantRingChart);
