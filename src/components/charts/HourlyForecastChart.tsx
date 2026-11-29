import { Wind } from 'lucide-react';
import { type KeyboardEvent, type ReactElement, memo, useMemo, useState } from 'react';
import type { HourlyChartPoint, HourlyPoint } from '../../types/vayuTypes';
import { buildHourlyGeometry } from '../../utils/hourlyChartGeometry';
import HourlyForecastSvg from './HourlyForecastSvg';

const STATUS_PILL: Record<string, string> = {
  'Safe to Ventilate': 'bg-[#ECFDF5] text-[#065F46] border-[#A7F3D0]',
  'Mask Required': 'bg-[#FFF7ED] text-[#9A3412] border-[#FED7AA]',
  'Stay Indoors': 'bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]',
};

export interface HourlyForecastChartProps {
  hourly: HourlyPoint[];
}

function getFocusedPoint(points: HourlyChartPoint[], activeIdx: number | null): HourlyChartPoint {
  if (activeIdx !== null && points[activeIdx]) return points[activeIdx];
  return points[Math.min(13, points.length - 1)];
}

/**
 * Interactive 24-hour PM2.5 line/area chart with WHO reference line and keyboard crosshair.
 */
function HourlyForecastChart({ hourly = [] }: HourlyForecastChartProps): ReactElement | null {
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const chart = useMemo(() => buildHourlyGeometry(hourly), [hourly]);
  if (!chart) return null;

  const focusedPoint = getFocusedPoint(chart.points, activeIdx);

  const handlePointKeyDown = (e: KeyboardEvent<SVGCircleElement>, idx: number): void => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setActiveIdx(idx);
    }
  };

  return (
    <div className="mt-5 border-t border-[#E4E4E7] pt-4">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-[#18181B]">
            <Wind className="h-3.5 w-3.5 text-[#1E5631]" aria-hidden="true" />
            Hourly Air Quality Forecast
          </span>
          {chart.bestWindow && (
            <span className="rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] font-semibold text-[#065F46]">
              Best Window: {chart.bestWindow.startHour}–{chart.bestWindow.endHour} (Avg{' '}
              {chart.bestWindow.avgPm25} µg/m³)
            </span>
          )}
        </div>
        <div
          aria-live="polite"
          className="flex flex-wrap items-center gap-2 rounded-lg border border-[#E4E4E7] bg-[#FAF9F6] px-2.5 py-1 text-[11px]"
        >
          <span className="font-mono font-semibold text-[#18181B]">{focusedPoint.hour}</span>
          <span className="text-[#52525B]" aria-hidden="true">
            •
          </span>
          <span className="font-mono text-[#18181B]">AQI {focusedPoint.aqi}</span>
          <span className="font-mono text-[#52525B]">{focusedPoint.pm25} µg/m³</span>
          <span
            className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${STATUS_PILL[focusedPoint.status]}`}
          >
            {focusedPoint.status}
          </span>
        </div>
      </div>

      <HourlyForecastSvg
        chart={chart}
        focusedPoint={focusedPoint}
        onFocusIndex={setActiveIdx}
        onPointKeyDown={handlePointKeyDown}
      />
    </div>
  );
}

export default memo(HourlyForecastChart);
