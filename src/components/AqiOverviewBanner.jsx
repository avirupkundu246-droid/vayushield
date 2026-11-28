import { RefreshCw } from 'lucide-react';
import { memo } from 'react';
import { WHO_LIMITS, getAqiSeverity } from '../constants/airQualityConstants';
import HourlyForecastChart from './charts/HourlyForecastChart';
import PollutantRingChart from './charts/PollutantRingChart';

/**
 * Displays live city AQI, PM2.5, PM10 readouts, radial gauge, pollutant composition ring,
 * and 24-hour forecast chart.
 *
 * @param {{city: import('../types/vayuTypes').CityInfo, metrics: import('../types/vayuTypes').AirQualityMetrics, loading: boolean, error: string, onRefresh: () => void, isSampleMode: boolean, family?: string[]}} props - Component props.
 * @returns {import('react').ReactElement} AQI overview card.
 */
function AqiOverviewBanner({
  city,
  metrics,
  loading,
  error,
  onRefresh,
  isSampleMode,
  family = [],
}) {
  const severity = getAqiSeverity(metrics?.aqi ?? 0);
  const hourly = metrics?.hourly || [];

  return (
    <section
      aria-labelledby="aqi-city-heading"
      aria-live="polite"
      className="rounded-2xl border border-[#E4E4E7] bg-white p-5 shadow-xs sm:p-6"
    >
      <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2
              id="aqi-city-heading"
              className="text-xl font-bold tracking-tight text-[#18181B] sm:text-2xl"
            >
              {city.name}
              {city.country ? (
                <span className="font-normal text-[#52525B]">, {city.country}</span>
              ) : null}
            </h2>
            <span
              className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${severity.badgeClass}`}
            >
              {severity.label}
            </span>
            {isSampleMode && (
              <span className="rounded-full border border-[#E4E4E7] bg-[#FAF9F6] px-2.5 py-0.5 text-[11px] font-medium text-[#52525B]">
                Sample Severe Smog Scenario
              </span>
            )}
          </div>

          <p className="max-w-2xl text-sm leading-relaxed text-[#52525B]">{severity.advice}</p>

          <div className="flex flex-wrap items-center gap-3 text-xs text-[#52525B]">
            <span>{metrics?.source || 'Open-Meteo Air Quality'}</span>
            <span aria-hidden="true">•</span>
            <span className="font-mono">
              {city.latitude.toFixed(2)}°N, {city.longitude.toFixed(2)}°E
            </span>
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              aria-label={`Refresh live air quality for ${city.name}`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4E4E7] bg-[#FAF9F6] px-2.5 py-1 text-xs font-medium text-[#18181B] transition hover:border-[#1E5631] hover:text-[#1E5631] disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              Refresh
            </button>
          </div>

          {loading && (
            <p role="status" className="text-xs font-medium text-[#1E5631]">
              Updating live air quality for {city.name}...
            </p>
          )}
          {error && (
            <p role="status" className="text-xs font-medium text-[#92400E]">
              {error}
            </p>
          )}
        </div>

        <div className="grid grid-cols-3 gap-3 lg:min-w-[360px]">
          <div className="rounded-xl border border-[#E4E4E7] bg-[#FAF9F6] p-3.5">
            <p className="text-[11px] font-semibold text-[#52525B]">US AQI</p>
            <p
              className={`mt-1 font-mono text-2xl font-extrabold sm:text-3xl ${severity.textClass}`}
            >
              {loading ? '—' : (metrics?.aqi ?? '—')}
            </p>
            <p className="mt-0.5 text-[11px] text-[#52525B]">Current level</p>
          </div>

          <div className="rounded-xl border border-[#E4E4E7] bg-[#FAF9F6] p-3.5">
            <p className="text-[11px] font-semibold text-[#52525B]">PM2.5</p>
            <p className="mt-1 font-mono text-2xl font-bold text-[#18181B] sm:text-3xl">
              {loading ? '—' : (metrics?.pm25 ?? '—')}
            </p>
            <p className="mt-0.5 text-[11px] text-[#52525B]">µg/m³ (WHO: {WHO_LIMITS.pm25})</p>
          </div>

          <div className="rounded-xl border border-[#E4E4E7] bg-[#FAF9F6] p-3.5">
            <p className="text-[11px] font-semibold text-[#52525B]">PM10</p>
            <p className="mt-1 font-mono text-2xl font-bold text-[#18181B] sm:text-3xl">
              {loading ? '—' : (metrics?.pm10 ?? '—')}
            </p>
            <p className="mt-0.5 text-[11px] text-[#52525B]">µg/m³ (Coarse)</p>
          </div>
        </div>
      </div>

      <PollutantRingChart metrics={metrics} family={family} />
      <HourlyForecastChart hourly={hourly} />
    </section>
  );
}

export default memo(AqiOverviewBanner);
