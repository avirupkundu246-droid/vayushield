import { Activity, AlertTriangle, RefreshCw, Wind } from 'lucide-react';
import { getAqiSeverity } from '../data/presets';

export default function AqiOverviewBanner({ city, metrics, loading, error, onRefresh, isSampleMode }) {
  const severity = getAqiSeverity(metrics?.aqi ?? 0);
  const hourly = metrics?.hourly || [];
  const maxHourlyAqi = Math.max(...hourly.map((h) => h.aqi || 0), 100);

  return (
    <section
      aria-labelledby="aqi-city-heading"
      aria-live="polite"
      className={`relative overflow-hidden rounded-2xl border border-slate-800/90 bg-slate-900/80 p-5 shadow-xl ${severity.glowClass}`}
    >
      <div className="flex flex-col justify-between gap-5 xl:flex-row xl:items-center">
        {/* City + Severity */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 id="aqi-city-heading" className="text-xl font-bold tracking-tight text-white sm:text-2xl">
              {city.name}
              {city.country ? <span className="font-normal text-slate-300">, {city.country}</span> : null}
            </h2>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${severity.badgeClass}`}
            >
              <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
              {severity.label}
            </span>
            {isSampleMode && (
              <span className="rounded-full border border-purple-500/40 bg-purple-500/15 px-2.5 py-0.5 text-[11px] font-medium text-purple-200">
                Sample Severe Smog Scenario
              </span>
            )}
          </div>

          <p className="max-w-2xl text-sm text-slate-300">{severity.advice}</p>

          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300">
            <span className="inline-flex items-center gap-1">
              <Activity className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
              {metrics?.source || 'Open-Meteo Air Quality'}
            </span>
            <span aria-hidden="true">•</span>
            <span className="font-mono text-slate-400">
              {city.latitude.toFixed(2)}°N, {city.longitude.toFixed(2)}°E
            </span>
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              aria-label={`Refresh live air quality for ${city.name}`}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700/80 bg-slate-950/60 px-2.5 py-1 text-[11px] font-medium text-slate-200 transition hover:border-slate-600 hover:text-white disabled:opacity-50"
            >
              <RefreshCw className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
              Refresh Live AQI
            </button>
          </div>
          {loading && (
            <p role="status" className="text-xs text-emerald-300">
              Fetching live Open-Meteo telemetry for {city.name}...
            </p>
          )}
          {error && (
            <p role="status" className="text-xs text-amber-300">
              {error}
            </p>
          )}
        </div>

        {/* Core Pollutant Readout Cards */}
        <div className="grid grid-cols-3 gap-2.5 sm:gap-3 xl:min-w-[380px]">
          <div className={`rounded-xl border border-slate-800 bg-slate-950/80 p-3 ring-1 ${severity.ringClass}`}>
            <p className="text-[11px] font-medium text-slate-300">US AQI</p>
            <p className={`mt-1 font-mono text-2xl font-extrabold sm:text-3xl ${severity.textClass}`}>
              {loading ? '—' : metrics?.aqi ?? '—'}
            </p>
            <p className="mt-0.5 text-[10px] text-slate-400">Real-time index</p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3">
            <p className="text-[11px] font-medium text-slate-300">PM2.5</p>
            <p className="mt-1 font-mono text-2xl font-bold text-white sm:text-3xl">
              {loading ? '—' : metrics?.pm25 ?? '—'}
            </p>
            <p className="mt-0.5 text-[10px] text-slate-400">µg/m³ (WHO: 15)</p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3">
            <p className="text-[11px] font-medium text-slate-300">PM10</p>
            <p className="mt-1 font-mono text-2xl font-bold text-slate-200 sm:text-3xl">
              {loading ? '—' : metrics?.pm10 ?? '—'}
            </p>
            <p className="mt-0.5 text-[10px] text-slate-400">µg/m³ (Coarse)</p>
          </div>
        </div>
      </div>

      {/* 24-Hour Smog Curve Mini Visualization */}
      {hourly.length > 0 && (
        <div className="mt-5 border-t border-slate-800/80 pt-3.5">
          <div className="mb-2 flex items-center justify-between text-[11px] text-slate-400">
            <span className="flex items-center gap-1.5 font-medium text-slate-300">
              <Wind className="h-3.5 w-3.5 text-sky-400" />
              24-Hour Diurnal Smog Trend (Identifies Safe Midday Ventilation Window)
            </span>
            <span className="font-mono text-slate-500">NO₂: {metrics?.no2 ?? 0} µg/m³ • O₃: {metrics?.o3 ?? 0} µg/m³</span>
          </div>
          <div className="flex h-12 items-end gap-1">
            {hourly.map((point, idx) => {
              const heightPct = Math.max(12, Math.round(((point.aqi || 0) / maxHourlyAqi) * 100));
              const ptSeverity = getAqiSeverity(point.aqi);
              return (
                <div
                  key={`${point.hour}-${idx}`}
                  title={`${point.hour} — AQI ${point.aqi}, PM2.5 ${point.pm25} µg/m³`}
                  className="group relative flex h-full flex-1 flex-col justify-end"
                >
                  <div
                    className={`w-full rounded-t-sm transition-all group-hover:brightness-125 ${ptSeverity.barClass} opacity-80`}
                    style={{ height: `${heightPct}%` }}
                  />
                </div>
              );
            })}
          </div>
          <div className="mt-1 flex justify-between font-mono text-[10px] text-slate-500">
            <span>00:00 (Night Trap)</span>
            <span>08:00 (Morning Peak)</span>
            <span>14:00 (Solar Mixing Dip)</span>
            <span>22:00 (Inversion)</span>
          </div>
        </div>
      )}
    </section>
  );
}
