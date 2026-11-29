import type { KeyboardEvent, ReactElement } from 'react';
import { WHO_LIMITS } from '../../constants/airQualityConstants';
import { CHART_SVG_HIT_CLASS, SUBTLE_PANEL_CLASS } from '../../constants/uiClasses';
import type { HourlyChartGeometry, HourlyChartPoint } from '../../types/vayuTypes';
import { HOURLY_SVG_DIM } from '../../utils/hourlyChartGeometry';

export interface HourlyForecastSvgProps {
  chart: HourlyChartGeometry;
  focusedPoint: HourlyChartPoint;
  onFocusIndex: (idx: number) => void;
  onPointKeyDown: (e: KeyboardEvent<SVGCircleElement>, idx: number) => void;
}

/**
 * Pure SVG canvas for the 24-hour PM2.5 forecast chart.
 */
export default function HourlyForecastSvg({
  chart,
  focusedPoint,
  onFocusIndex,
  onPointKeyDown,
}: HourlyForecastSvgProps): ReactElement {
  return (
    <div className={`w-full overflow-hidden ${SUBTLE_PANEL_CLASS} p-2`}>
      <svg
        viewBox={`0 0 ${HOURLY_SVG_DIM.width} ${HOURLY_SVG_DIM.height}`}
        role="img"
        aria-label={`24-hour PM2.5 air quality forecast chart with WHO ${WHO_LIMITS.pm25} µg/m³ threshold. Best ventilation window is ${chart.bestWindow?.startHour} to ${chart.bestWindow?.endHour}.`}
        className="h-44 w-full select-none"
      >
        <defs>
          <linearGradient id="vayuSageFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1E5631" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#1E5631" stopOpacity="0.02" />
          </linearGradient>
        </defs>
        {[0, 0.5, 1].map((frac) => {
          const y = HOURLY_SVG_DIM.padT + chart.plotH * (1 - frac);
          return (
            <g key={frac}>
              <line
                x1={HOURLY_SVG_DIM.padL}
                x2={HOURLY_SVG_DIM.width - HOURLY_SVG_DIM.padR}
                y1={y}
                y2={y}
                stroke="#E4E4E7"
                strokeWidth="1"
              />
              <text
                x={HOURLY_SVG_DIM.padL - 6}
                y={y + 3}
                textAnchor="end"
                className="fill-[#52525B] font-mono text-[9px]"
              >
                {Math.round(chart.yMax * frac)}
              </text>
            </g>
          );
        })}
        {chart.bestWindow && (
          <g>
            <rect
              x={Math.max(HOURLY_SVG_DIM.padL, chart.windowX1 - 6)}
              y={HOURLY_SVG_DIM.padT}
              width={Math.max(18, chart.windowX2 - chart.windowX1 + 12)}
              height={chart.plotH}
              rx="4"
              fill="#059669"
              fillOpacity="0.12"
            />
            <text
              x={(chart.windowX1 + chart.windowX2) / 2}
              y={HOURLY_SVG_DIM.padT - 7}
              textAnchor="middle"
              className="fill-[#065F46] text-[9px] font-semibold"
            >
              Best Ventilation Window
            </text>
          </g>
        )}
        <line
          x1={HOURLY_SVG_DIM.padL}
          x2={HOURLY_SVG_DIM.width - HOURLY_SVG_DIM.padR}
          y1={chart.whoY}
          y2={chart.whoY}
          stroke="#065F46"
          strokeWidth="1.25"
          strokeDasharray="5 4"
        />
        <text
          x={HOURLY_SVG_DIM.width - HOURLY_SVG_DIM.padR - 2}
          y={chart.whoY - 4}
          textAnchor="end"
          className="fill-[#065F46] text-[9px] font-semibold"
        >
          WHO Safe ({WHO_LIMITS.pm25} µg/m³)
        </text>
        <path d={chart.areaPath} fill="url(#vayuSageFill)" />
        <path
          d={chart.linePath}
          fill="none"
          stroke="#1E5631"
          strokeWidth="2.25"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {focusedPoint && (
          <line
            x1={focusedPoint.x}
            x2={focusedPoint.x}
            y1={HOURLY_SVG_DIM.padT}
            y2={chart.baseY}
            stroke="#18181B"
            strokeOpacity="0.25"
            strokeWidth="1"
            strokeDasharray="3 3"
          />
        )}
        {chart.points.map((pt) => (
          <g key={`${pt.hour}-${pt.idx}`}>
            <circle
              cx={pt.x}
              cy={pt.y}
              r={focusedPoint?.idx === pt.idx ? 4.5 : 2.5}
              fill={focusedPoint?.idx === pt.idx ? '#1E5631' : '#FFFFFF'}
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
              className={CHART_SVG_HIT_CLASS}
              onMouseEnter={() => onFocusIndex(pt.idx)}
              onFocus={() => onFocusIndex(pt.idx)}
              onClick={() => onFocusIndex(pt.idx)}
              onKeyDown={(e) => onPointKeyDown(e, pt.idx)}
            />
          </g>
        ))}
        {chart.points
          .filter(
            (_, i) => i === 0 || i === 6 || i === 12 || i === 18 || i === chart.points.length - 1
          )
          .map((pt) => (
            <text
              key={`x-${pt.idx}`}
              x={pt.x}
              y={HOURLY_SVG_DIM.height - 6}
              textAnchor="middle"
              className="fill-[#52525B] font-mono text-[9px]"
            >
              {pt.hour}
            </text>
          ))}
      </svg>
    </div>
  );
}
