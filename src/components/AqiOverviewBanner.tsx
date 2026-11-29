import { RefreshCw } from 'lucide-react';
import { type ReactElement, memo } from 'react';
import { type AqiSeverityBand, WHO_LIMITS, getAqiSeverity } from '../constants/airQualityConstants';
import { SUBTLE_PANEL_CLASS, SURFACE_CARD_CLASS } from '../constants/uiClasses';
import type { AirQualityMetrics, CityInfo } from '../types/vayuTypes';
import HourlyForecastChart from './charts/HourlyForecastChart';
import PollutantRingChart from './charts/PollutantRingChart';

export interface AqiOverviewBannerProps {
  city: CityInfo;
  metrics: AirQualityMetrics;
  loading: boolean;
  error: string;
  onRefresh: () => void;
  isSampleMode: boolean;
  family?: string[];
}

function MetricReadoutTile({
  label,
  value,
  sublabel,
  valueClass,
}: {
  label: string;
  value: string | number;
  sublabel: string;
  valueClass: string;
}): ReactElement {
  return (
    <div className={`${SUBTLE_PANEL_CLASS} p-3.5`}>
      <p className="text-[11px] font-semibold text-[#52525B]">{label}</p>
      <p className={`mt-1 font-mono text-2xl font-bold sm:text-3xl ${valueClass}`}>{value}</p>
      <p className="mt-0.5 text-[11px] text-[#52525B]">{sublabel}</p>
    </div>
  );
}

function AqiMetricsTiles({
  loading,
  metrics,
  severity,
}: {
  loading: boolean;
  metrics: AirQualityMetrics;
  severity: AqiSeverityBand;
}): ReactElement {
  const displayValue = (val: number): string | number => (loading ? '—' : val);
  return (
    <div className="grid grid-cols-3 gap-3 lg:min-w-[360px]">
      <MetricReadoutTile
        label="US AQI"
        value={displayValue(metrics.aqi)}
        sublabel="Current level"
        valueClass={`font-extrabold ${severity.textClass}`}
      />
      <MetricReadoutTile
        label="PM2.5"
        value={displayValue(metrics.pm25)}
        sublabel={`µg/m³ (WHO: ${WHO_LIMITS.pm25})`}
        valueClass="text-[#18181B]"
      />
      <MetricReadoutTile
        label="PM10"
        value={displayValue(metrics.pm10)}
        sublabel="µg/m³ (Coarse)"
        valueClass="text-[#18181B]"
      />
    </div>
  );
}

function CityHeadlineRow({
  city,
  severity,
  isSampleMode,
}: {
  city: CityInfo;
  severity: AqiSeverityBand;
  isSampleMode: boolean;
}): ReactElement {
  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <h2
        id="aqi-city-heading"
        className="text-xl font-bold tracking-tight text-[#18181B] sm:text-2xl"
      >
        {city.name}
        {city.country && <span className="font-normal text-[#52525B]">, {city.country}</span>}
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
  );
}

function AqiFetchStatus({
  cityName,
  loading,
  error,
}: {
  cityName: string;
  loading: boolean;
  error: string;
}): ReactElement | null {
  if (loading) {
    return (
      <p role="status" className="text-xs font-medium text-[#1E5631]">
        Updating live air quality for {cityName}...
      </p>
    );
  }
  if (error) {
    return (
      <p role="status" className="text-xs font-medium text-[#92400E]">
        {error}
      </p>
    );
  }
  return null;
}

/**
 * Displays live city AQI, PM2.5, PM10 readouts, radial gauge, pollutant composition ring,
 * and 24-hour forecast chart.
 */
function AqiOverviewBanner({
  city,
  metrics,
  loading,
  error,
  onRefresh,
  isSampleMode,
  family = [],
}: AqiOverviewBannerProps): ReactElement {
  const severity = getAqiSeverity(metrics.aqi);

  return (
    <section
      aria-labelledby="aqi-city-heading"
      aria-live="polite"
      className={`${SURFACE_CARD_CLASS} sm:p-6`}
    >
      <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
        <div className="space-y-2">
          <CityHeadlineRow city={city} severity={severity} isSampleMode={isSampleMode} />

          <p className="max-w-2xl text-sm leading-relaxed text-[#52525B]">{severity.advice}</p>

          <div className="flex flex-wrap items-center gap-3 text-xs text-[#52525B]">
            <span>{metrics.source || 'Open-Meteo Air Quality'}</span>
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

          <AqiFetchStatus cityName={city.name} loading={loading} error={error} />
        </div>

        <AqiMetricsTiles loading={loading} metrics={metrics} severity={severity} />
      </div>

      <PollutantRingChart metrics={metrics} family={family} />
      <HourlyForecastChart hourly={metrics.hourly || []} />
    </section>
  );
}

export default memo(AqiOverviewBanner);
