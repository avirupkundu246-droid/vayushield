import { useMemo, useState } from 'react';
import { getAqiSeverity } from '../../data/presets';
import { computePollutantBreakdown } from '../../utils/chartMath';

export default function PollutantGaugeDonut({ metrics, family = [] }) {
  const [selectedId, setSelectedId] = useState('pm25');

  const breakdown = useMemo(
    () => computePollutantBreakdown(metrics, family),
    [metrics, family]
  );

  const aqi = Number(metrics?.aqi ?? 0);
  const severity = getAqiSeverity(aqi);

  // Radial gauge semi-circle geometry (0..400+ AQI)
  const gaugeRadius = 46;
  const gaugeCircumference = Math.PI * gaugeRadius;
  const aqiRatio = Math.min(1, Math.max(0.04, aqi / 400));
  const gaugeDashOffset = gaugeCircumference * (1 - aqiRatio);

  // Composition donut ring geometry
  const donutRadius = 38;
  const donutCircumference = 2 * Math.PI * donutRadius;

  const segments = useMemo(() => {
    return breakdown.reduce((acc, item) => {
      const prevEndPct =
        acc.length > 0 ? acc[acc.length - 1].endPct : 0;
      const length = (item.sharePct / 100) * donutCircumference;
      const offset = -(prevEndPct / 100) * donutCircumference;
      acc.push({
        ...item,
        length,
        offset,
        endPct: prevEndPct + item.sharePct,
      });
      return acc;
    }, []);
  }, [breakdown, donutCircumference]);

  const activePollutant = breakdown.find((p) => p.id === selectedId) || breakdown[0];

  const gaugeColor =
    aqi <= 50
      ? '#059669'
      : aqi <= 100
        ? '#D97706'
        : aqi <= 200
          ? '#EA580C'
          : '#DC2626';

  return (
    <div className="mt-5 grid grid-cols-1 gap-4 border-t border-[#E4E4E7] pt-4 lg:grid-cols-12">
      {/* Left: Radial AQI Gauge */}
      <div className="flex items-center gap-4 rounded-xl border border-[#E4E4E7] bg-[#FAF9F6] p-4 lg:col-span-4">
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
            stroke={gaugeColor}
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={gaugeCircumference}
            strokeDashoffset={gaugeDashOffset}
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
          <text
            x="60"
            y="64"
            textAnchor="middle"
            className="fill-[#52525B] text-[9px] font-semibold"
          >
            {severity.label.toUpperCase()}
          </text>
        </svg>

        <div className="min-w-0">
          <p className="text-xs font-bold text-[#18181B]">Exposure Index</p>
          <p className="mt-1 text-xs leading-relaxed text-[#52525B]">
            PM2.5 is{' '}
            <span className="font-mono font-semibold text-[#18181B]">
              {breakdown[0]?.whoMultiple ?? 0}×
            </span>{' '}
            the WHO 24-hour guideline (15 µg/m³).
          </p>
        </div>
      </div>

      {/* Right: Interactive Pollutant Composition Donut + Household Callout */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-[#E4E4E7] bg-[#FAF9F6] p-4 sm:flex-row sm:items-center lg:col-span-8">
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
              r={donutRadius}
              fill="none"
              stroke="#E4E4E7"
              strokeWidth="12"
            />
            {segments.map((seg) => {
              const isSelected = seg.id === selectedId;
              return (
                <circle
                  key={seg.id}
                  cx="50"
                  cy="50"
                  r={donutRadius}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth={isSelected ? 15 : 11}
                  strokeDasharray={`${seg.length} ${donutCircumference}`}
                  strokeDashoffset={seg.offset}
                  tabIndex={0}
                  role="button"
                  aria-label={`Inspect ${seg.label}: ${seg.value} ${seg.unit}, ${seg.whoMultiple}x WHO limit`}
                  className="cursor-pointer outline-none transition-all duration-300"
                  onMouseEnter={() => setSelectedId(seg.id)}
                  onFocus={() => setSelectedId(seg.id)}
                  onClick={() => setSelectedId(seg.id)}
                />
              );
            })}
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
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: item.color }}
                    aria-hidden="true"
                  />
                  <span className="font-semibold">{item.label}</span>
                  <span className="font-mono text-[10px]">{item.whoMultiple}×</span>
                </button>
              );
            })}
          </div>
        </div>

        {activePollutant && (
          <div
            aria-live="polite"
            className="flex-1 rounded-xl border border-[#E4E4E7] bg-white p-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-1">
              <span className="text-xs font-bold text-[#18181B]">
                {activePollutant.label}: {activePollutant.value} {activePollutant.unit}
              </span>
              <span className="font-mono text-[10px] font-semibold text-[#1E5631]">
                WHO Limit: {activePollutant.whoLimit} {activePollutant.unit}
              </span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#52525B]">
              {activePollutant.guidance}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
