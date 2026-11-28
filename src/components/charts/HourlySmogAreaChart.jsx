import { Wind } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  WHO_LIMITS,
  findBestVentilationWindow,
  getHourlyActivityRecommendation,
} from '../../utils/chartMath';

const STATUS_PILL = {
  'Safe to Ventilate': 'bg-[#ECFDF5] text-[#065F46] border-[#A7F3D0]',
  'Mask Required': 'bg-[#FFF7ED] text-[#9A3412] border-[#FED7AA]',
  'Stay Indoors': 'bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]',
};

export default function HourlySmogAreaChart({ hourly = [] }) {
  const [activeIdx, setActiveIdx] = useState(null);

  const chartData = useMemo(() => {
    if (!hourly.length) return null;

    const width = 640;
    const height = 185;
    const padLeft = 38;
    const padRight = 14;
    const padTop = 24;
    const padBottom = 26;
    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;

    const maxPm25 = Math.max(WHO_LIMITS.pm25 * 2, ...hourly.map((h) => Number(h.pm25 || 0)));
    const yMax = Math.ceil(maxPm25 / 10) * 10;

    const getX = (idx) =>
      hourly.length === 1
        ? padLeft + plotW / 2
        : padLeft + (idx / (hourly.length - 1)) * plotW;
    const getY = (val) => padTop + plotH - (Math.min(yMax, Math.max(0, val)) / yMax) * plotH;

    const points = hourly.map((pt, idx) => ({
      ...pt,
      idx,
      x: getX(idx),
      y: getY(Number(pt.pm25 || 0)),
      status: getHourlyActivityRecommendation(pt.aqi, pt.pm25),
    }));

    const linePath = points
      .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(' ');
    const baselineY = padTop + plotH;
    const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${baselineY} L ${points[0].x.toFixed(1)} ${baselineY} Z`;

    const whoY = getY(WHO_LIMITS.pm25);
    const bestWindow = findBestVentilationWindow(hourly);
    const windowX1 = bestWindow ? getX(bestWindow.startIndex) : 0;
    const windowX2 = bestWindow ? getX(bestWindow.endIndex) : 0;

    return {
      width,
      height,
      padLeft,
      padRight,
      padTop,
      plotW,
      plotH,
      baselineY,
      yMax,
      whoY,
      points,
      linePath,
      areaPath,
      bestWindow,
      windowX1,
      windowX2,
    };
  }, [hourly]);

  if (!chartData) return null;

  const focusedPoint =
    activeIdx !== null && chartData.points[activeIdx]
      ? chartData.points[activeIdx]
      : chartData.points[Math.min(13, chartData.points.length - 1)];

  return (
    <div className="mt-5 border-t border-[#E4E4E7] pt-4">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-[#18181B]">
            <Wind className="h-3.5 w-3.5 text-[#1E5631]" aria-hidden="true" />
            Hourly Air Quality Forecast
          </span>
          {chartData.bestWindow && (
            <span className="rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] font-semibold text-[#065F46]">
              Best Window: {chartData.bestWindow.startHour}–{chartData.bestWindow.endHour} (Avg {chartData.bestWindow.avgPm25} µg/m³)
            </span>
          )}
        </div>

        {/* Live Hover / Focus Crosshair Readout */}
        {focusedPoint && (
          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[#E4E4E7] bg-[#FAF9F6] px-2.5 py-1 text-[11px]">
            <span className="font-mono font-semibold text-[#18181B]">{focusedPoint.hour}</span>
            <span className="text-[#52525B]">•</span>
            <span className="font-mono text-[#18181B]">AQI {focusedPoint.aqi}</span>
            <span className="font-mono text-[#52525B]">{focusedPoint.pm25} µg/m³</span>
            <span
              className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                STATUS_PILL[focusedPoint.status] || STATUS_PILL['Mask Required']
              }`}
            >
              {focusedPoint.status}
            </span>
          </div>
        )}
      </div>

      <div className="w-full overflow-hidden rounded-xl border border-[#E4E4E7] bg-[#FAF9F6] p-2">
        <svg
          viewBox={`0 0 ${chartData.width} ${chartData.height}`}
          role="img"
          aria-label={`24-hour PM2.5 air quality forecast chart with WHO 15 µg/m³ threshold. Best ventilation window is ${chartData.bestWindow?.startHour} to ${chartData.bestWindow?.endHour}.`}
          className="h-44 w-full select-none"
        >
          <defs>
            <linearGradient id="vayuSageFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1E5631" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#1E5631" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {/* Horizontal Gridlines & Y-axis Labels */}
          {[0, 0.5, 1].map((frac) => {
            const val = Math.round(chartData.yMax * frac);
            const y = chartData.padTop + chartData.plotH * (1 - frac);
            return (
              <g key={frac}>
                <line
                  x1={chartData.padLeft}
                  x2={chartData.width - chartData.padRight}
                  y1={y}
                  y2={y}
                  stroke="#E4E4E7"
                  strokeWidth="1"
                />
                <text
                  x={chartData.padLeft - 6}
                  y={y + 3}
                  textAnchor="end"
                  className="fill-[#52525B] font-mono text-[9px]"
                >
                  {val}
                </text>
              </g>
            );
          })}

          {/* Highlighted Best Ventilation Window Shaded Zone */}
          {chartData.bestWindow && (
            <g>
              <rect
                x={Math.max(chartData.padLeft, chartData.windowX1 - 6)}
                y={chartData.padTop}
                width={Math.max(18, chartData.windowX2 - chartData.windowX1 + 12)}
                height={chartData.plotH}
                rx="4"
                fill="#059669"
                fillOpacity="0.12"
              />
              <text
                x={(chartData.windowX1 + chartData.windowX2) / 2}
                y={chartData.padTop - 7}
                textAnchor="middle"
                className="fill-[#065F46] text-[9px] font-semibold"
              >
                Best Ventilation Window
              </text>
            </g>
          )}

          {/* WHO Safe Threshold Dashed Reference Line (PM2.5 = 15 µg/m³) */}
          <line
            x1={chartData.padLeft}
            x2={chartData.width - chartData.padRight}
            y1={chartData.whoY}
            y2={chartData.whoY}
            stroke="#065F46"
            strokeWidth="1.25"
            strokeDasharray="5 4"
          />
          <text
            x={chartData.width - chartData.padRight - 2}
            y={chartData.whoY - 4}
            textAnchor="end"
            className="fill-[#065F46] text-[9px] font-semibold"
          >
            WHO Safe (15 µg/m³)
          </text>

          {/* Area & Line */}
          <path d={chartData.areaPath} fill="url(#vayuSageFill)" />
          <path
            d={chartData.linePath}
            fill="none"
            stroke="#1E5631"
            strokeWidth="2.25"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Active Crosshair Line */}
          {focusedPoint && (
            <line
              x1={focusedPoint.x}
              x2={focusedPoint.x}
              y1={chartData.padTop}
              y2={chartData.baselineY}
              stroke="#18181B"
              strokeOpacity="0.25"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
          )}

          {/* Interactive Keyboard-Focusable Data Points */}
          {chartData.points.map((pt) => {
            const isFocused = focusedPoint?.idx === pt.idx;
            return (
              <g key={`${pt.hour}-${pt.idx}`}>
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isFocused ? 4.5 : 2.5}
                  fill={isFocused ? '#1E5631' : '#FFFFFF'}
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
                  aria-label={`${pt.hour}: AQI ${pt.aqi}, PM2.5 ${pt.pm25} µg/m³, ${pt.status}`}
                  className="cursor-pointer outline-none"
                  onMouseEnter={() => setActiveIdx(pt.idx)}
                  onFocus={() => setActiveIdx(pt.idx)}
                  onClick={() => setActiveIdx(pt.idx)}
                />
              </g>
            );
          })}

          {/* X-axis Hour Markers */}
          {chartData.points
            .filter((_, idx) => idx === 0 || idx === 6 || idx === 12 || idx === 18 || idx === chartData.points.length - 1)
            .map((pt) => (
              <text
                key={`x-${pt.idx}`}
                x={pt.x}
                y={chartData.height - 6}
                textAnchor="middle"
                className="fill-[#52525B] font-mono text-[9px]"
              >
                {pt.hour}
              </text>
            ))}
        </svg>
      </div>
    </div>
  );
}
