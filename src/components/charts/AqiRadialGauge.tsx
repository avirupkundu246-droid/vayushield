import type { ReactElement } from 'react';
import { AQI_THRESHOLDS, WHO_LIMITS, getAqiSeverity } from '../../constants/airQualityConstants';
import { SUBTLE_PANEL_CLASS } from '../../constants/uiClasses';

const GAUGE_RADIUS = 46;

export interface AqiRadialGaugeProps {
  aqi: number;
  pm25WhoMultiple: number;
}

/**
 * Semicircular radial AQI gauge comparing live PM2.5 against the WHO 24-hour guideline.
 */
export default function AqiRadialGauge({
  aqi,
  pm25WhoMultiple,
}: AqiRadialGaugeProps): ReactElement {
  const severity = getAqiSeverity(aqi);
  const gaugeCirc = Math.PI * GAUGE_RADIUS;
  const gaugeOffset = gaugeCirc * (1 - Math.min(1, Math.max(0.04, aqi / AQI_THRESHOLDS.gaugeMax)));

  return (
    <div className={`flex items-center gap-4 ${SUBTLE_PANEL_CLASS} p-4 lg:col-span-4`}>
      <svg
        viewBox="0 0 120 72"
        role="img"
        aria-label={`Radial AQI gauge showing US AQI ${aqi}, rated ${severity.label}`}
        className="h-20 w-32 shrink-0"
      >
        <path
          d="M 14 60 A 46 46 0 0 1 106 60"
          fill="none"
          stroke="#E4E4E7"
          strokeWidth="10"
          strokeLinecap="round"
        />
        <path
          d="M 14 60 A 46 46 0 0 1 106 60"
          fill="none"
          stroke={severity.gaugeColor}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={gaugeCirc}
          strokeDashoffset={gaugeOffset}
          className="transition-all duration-500"
        />
        <text
          x="60"
          y="50"
          textAnchor="middle"
          className="fill-[#18181B] font-mono text-[18px] font-extrabold"
        >
          {aqi}
        </text>
        <text x="60" y="64" textAnchor="middle" className="fill-[#52525B] text-[9px] font-semibold">
          {severity.label.toUpperCase()}
        </text>
      </svg>

      <div className="min-w-0">
        <p className="text-xs font-bold text-[#18181B]">Exposure Index</p>
        <p className="mt-1 text-xs leading-relaxed text-[#52525B]">
          PM2.5 is{' '}
          <span className="font-mono font-semibold text-[#18181B]">{pm25WhoMultiple}×</span> the WHO
          24-hour guideline ({WHO_LIMITS.pm25} µg/m³).
        </p>
      </div>
    </div>
  );
}
