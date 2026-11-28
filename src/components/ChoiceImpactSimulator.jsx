import { Check, Gauge, Leaf, RotateCcw, ShieldCheck, Sliders, Wind } from 'lucide-react';
import { useMemo, useState } from 'react';
import { SIMULATOR_ACTIONS } from '../data/presets';
import { calculateSimulatorMetrics } from '../utils/simulatorMath';

export default function ChoiceImpactSimulator({ aqi }) {
  const [enabledIds, setEnabledIds] = useState(['clean-air-room', 'shift-walk-time', 'wet-mopping']);
  const [sliderValues, setSliderValues] = useState(() => {
    const initial = {};
    SIMULATOR_ACTIONS.forEach((a) => {
      if (a.hasSlider) initial[a.id] = a.defaultSliderValue;
    });
    return initial;
  });

  const toggleAction = (id) => {
    setEnabledIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const selectAll = () => setEnabledIds(SIMULATOR_ACTIONS.map((a) => a.id));
  const resetDefaults = () => {
    setEnabledIds(['clean-air-room', 'shift-walk-time', 'wet-mopping']);
    const initial = {};
    SIMULATOR_ACTIONS.forEach((a) => {
      if (a.hasSlider) initial[a.id] = a.defaultSliderValue;
    });
    setSliderValues(initial);
  };

  const metrics = useMemo(
    () => calculateSimulatorMetrics(enabledIds, sliderValues, aqi),
    [enabledIds, sliderValues, aqi]
  );

  const scoreTier =
    metrics.lungScore >= 75
      ? { label: 'Strong Shield', color: 'text-emerald-400', bar: 'bg-emerald-500' }
      : metrics.lungScore >= 52
        ? { label: 'Moderate Defense', color: 'text-amber-400', bar: 'bg-amber-500' }
        : { label: 'High Exposure Risk', color: 'text-rose-400', bar: 'bg-rose-500' };

  return (
    <section
      aria-labelledby="simulator-heading"
      className="rounded-2xl border border-slate-800/90 bg-slate-900/75 p-5 shadow-xl"
    >
      <div className="flex flex-col justify-between gap-3 border-b border-slate-800 pb-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-400">
            <Sliders className="h-4.5 w-4.5" aria-hidden="true" />
          </div>
          <div>
            <h3 id="simulator-heading" className="text-base font-bold text-white">
              Choice Impact Simulator
            </h3>
            <p className="text-xs text-slate-400">
              Toggle habits & adjust sliders to model real-time PM2.5 protection and CO₂ savings
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={selectAll}
            className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/20"
          >
            Activate All Protections
          </button>
          <button
            type="button"
            onClick={resetDefaults}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-950/60 px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:text-white"
          >
            <RotateCcw className="h-3 w-3" />
            Reset
          </button>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Interactive Checklist & Sliders */}
        <div className="space-y-2.5 lg:col-span-7">
          {SIMULATOR_ACTIONS.map((action) => {
            const active = enabledIds.includes(action.id);
            const sliderVal = sliderValues[action.id] ?? action.defaultSliderValue;

            return (
              <div
                key={action.id}
                className={`rounded-xl border p-3.5 transition ${
                  active
                    ? 'border-emerald-500/45 bg-emerald-500/5'
                    : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                }`}
              >
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    onClick={() => toggleAction(action.id)}
                    aria-pressed={active}
                    aria-label={`Toggle ${action.title}`}
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
                      active
                        ? 'border-emerald-400 bg-emerald-500 text-slate-950'
                        : 'border-slate-600 bg-slate-900 text-transparent hover:border-slate-400'
                    }`}
                  >
                    <Check className="h-3.5 w-3.5 stroke-[3]" aria-hidden="true" />
                  </button>

                  <div className="flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => toggleAction(action.id)}
                        className="text-left text-xs font-semibold text-white"
                      >
                        {action.title}
                      </button>
                      <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] font-medium text-slate-300">
                        {action.category}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed text-slate-300">
                      {action.description}
                    </p>

                    {action.hasSlider && active && (
                      <div className="mt-3 rounded-lg border border-slate-800/90 bg-slate-950/80 px-3 py-2">
                        <div className="mb-1 flex items-center justify-between text-[11px]">
                          <label htmlFor={`slider-${action.id}`} className="text-slate-300">
                            {action.sliderLabel}
                          </label>
                          <span className="font-mono font-semibold text-emerald-300">
                            {sliderVal} {action.sliderUnit}
                          </span>
                        </div>
                        <input
                          id={`slider-${action.id}`}
                          type="range"
                          min={action.sliderMin}
                          max={action.sliderMax}
                          step={action.sliderStep}
                          value={sliderVal}
                          aria-label={action.sliderLabel}
                          onChange={(e) =>
                            setSliderValues((prev) => ({
                              ...prev,
                              [action.id]: Number(e.target.value),
                            }))
                          }
                          className="h-1.5 w-full cursor-pointer accent-emerald-400"
                        />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Live Telemetry & Progress Charts */}
        <div
          aria-live="polite"
          className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-950/80 p-5 lg:col-span-5"
        >
          <div className="space-y-5">
            <div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-xs font-semibold text-slate-300">
                  <Wind className="h-4 w-4 text-sky-400" />
                  Daily PM2.5 Exposure Reduction
                </span>
                <span className="font-mono text-2xl font-extrabold text-sky-400">
                  -{metrics.pm25ReductionPct}%
                </span>
              </div>
              <div className="mt-2 h-3 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-sky-500 to-emerald-400 transition-all duration-500"
                  style={{ width: `${metrics.pm25ReductionPct}%` }}
                />
              </div>
              <p className="mt-1.5 text-[11px] text-slate-400">
                Compound protective reduction across indoor breathing & transit windows.
              </p>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-xs font-semibold text-slate-300">
                  <Leaf className="h-4 w-4 text-emerald-400" />
                  Annual CO₂ Saved
                </span>
                <span className="font-mono text-2xl font-extrabold text-emerald-400">
                  {metrics.annualCo2SavedKg.toLocaleString()} kg
                </span>
              </div>
              <div className="mt-2 h-3 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-300 transition-all duration-500"
                  style={{ width: `${Math.min(100, Math.round((metrics.annualCo2SavedKg / 2000) * 100))}%` }}
                />
              </div>
              <p className="mt-1.5 text-[11px] text-slate-400">
                Equivalent to planting ~{Math.max(1, Math.round(metrics.annualCo2SavedKg / 21))} mature urban trees/year.
              </p>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-xs font-semibold text-slate-300">
                  <Gauge className="h-4 w-4 text-amber-400" />
                  Lung Health Protection Score
                </span>
                <div className="text-right">
                  <span className={`font-mono text-2xl font-extrabold ${scoreTier.color}`}>
                    {metrics.lungScore}
                  </span>
                  <span className="text-xs text-slate-500">/100</span>
                </div>
              </div>
              <div className="mt-2 h-3 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${scoreTier.bar}`}
                  style={{ width: `${metrics.lungScore}%` }}
                />
              </div>
              <div className="mt-1.5 flex items-center justify-between text-[11px]">
                <span className={`font-semibold ${scoreTier.color}`}>{scoreTier.label}</span>
                <span className="text-slate-400">Calibrated to AQI {aqi ?? '—'}</span>
              </div>
            </div>
          </div>

          {/* Active Contribution Breakdown */}
          <div className="border-t border-slate-800 pt-4">
            <p className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold text-slate-300">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              Active Shield Contributions ({enabledIds.length}/{SIMULATOR_ACTIONS.length})
            </p>
            <div className="space-y-2">
              {metrics.breakdown
                .filter((item) => item.active)
                .map((item) => (
                  <div key={item.id} className="flex items-center gap-2 text-[11px]">
                    <span className="w-24 shrink-0 truncate text-slate-400">{item.category}</span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="h-full rounded-full bg-emerald-400/80"
                        style={{ width: `${Math.min(100, item.effectivePm25 * 2)}%` }}
                      />
                    </div>
                    <span className="w-12 shrink-0 text-right font-mono text-emerald-300">
                      -{item.effectivePm25}%
                    </span>
                  </div>
                ))}
              {enabledIds.length === 0 && (
                <p className="text-xs text-slate-500">
                  Select at least one protection habit on the left to model impact.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
