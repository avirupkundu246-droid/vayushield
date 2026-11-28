import { Check, Gauge, Leaf, RotateCcw, Sliders, Wind } from 'lucide-react';
import { memo, useMemo, useState } from 'react';
import { SIMULATOR_ACTIONS } from '../data/presets';
import { calculateSimulatorMetrics } from '../utils/simulatorMath';
import ExposureProjectionChart from './charts/ExposureProjectionChart';

const DEFAULT_ENABLED = ['clean-air-room', 'shift-walk-time'];

function buildInitialSliders() {
  const initial = {};
  SIMULATOR_ACTIONS.forEach((a) => {
    if (a.hasSlider) initial[a.id] = a.defaultSliderValue;
  });
  return initial;
}

function ChoiceImpactSimulator({
  aqi,
  pm25,
  completedChecklistRatio = 0,
  enabledIds: controlledEnabledIds,
  sliderValues: controlledSliderValues,
  onToggleAction,
  onSelectAll,
  onResetDefaults,
  onChangeSlider,
}) {
  const [internalEnabledIds, setInternalEnabledIds] = useState(DEFAULT_ENABLED);
  const [internalSliderValues, setInternalSliderValues] = useState(buildInitialSliders);

  const enabledIds = controlledEnabledIds ?? internalEnabledIds;
  const sliderValues = controlledSliderValues ?? internalSliderValues;

  const toggleAction = (id) => {
    if (onToggleAction) {
      onToggleAction(id);
      return;
    }
    setInternalEnabledIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const selectAll = () => {
    if (onSelectAll) {
      onSelectAll();
      return;
    }
    setInternalEnabledIds(SIMULATOR_ACTIONS.map((a) => a.id));
  };

  const resetDefaults = () => {
    if (onResetDefaults) {
      onResetDefaults();
      return;
    }
    setInternalEnabledIds(DEFAULT_ENABLED);
    setInternalSliderValues(buildInitialSliders());
  };

  const updateSlider = (id, value) => {
    if (onChangeSlider) {
      onChangeSlider(id, value);
      return;
    }
    setInternalSliderValues((prev) => ({
      ...prev,
      [id]: value,
    }));
  };

  const metrics = useMemo(
    () => calculateSimulatorMetrics(enabledIds, sliderValues, aqi),
    [enabledIds, sliderValues, aqi]
  );

  const scoreTier =
    metrics.lungScore >= 75
      ? { label: 'Strong Protection', color: 'text-[#065F46]', bar: 'bg-[#1E5631]' }
      : metrics.lungScore >= 52
        ? { label: 'Moderate Protection', color: 'text-[#92400E]', bar: 'bg-[#D97706]' }
        : { label: 'High Exposure Risk', color: 'text-[#991B1B]', bar: 'bg-[#DC2626]' };

  return (
    <section
      aria-labelledby="simulator-heading"
      className="rounded-2xl border border-[#E4E4E7] bg-white p-5 shadow-xs"
    >
      <div className="flex flex-col justify-between gap-3 border-b border-[#F4F4F5] pb-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F0F7F2] text-[#1E5631]">
            <Sliders className="h-4.5 w-4.5" aria-hidden="true" />
          </div>
          <div>
            <h2 id="simulator-heading" className="text-base font-bold text-[#18181B]">
              Choice Impact Simulator
            </h2>
            <p className="text-xs text-[#52525B]">
              See how everyday habits reduce fine-particle exposure and emissions
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={selectAll}
            className="rounded-lg border border-[#BBF7D0] bg-[#F0F7F2] px-3 py-1.5 text-xs font-semibold text-[#1E5631] transition hover:bg-[#DCFCE7]"
          >
            Activate All Protections
          </button>
          <button
            type="button"
            onClick={resetDefaults}
            className="inline-flex items-center gap-1 rounded-lg border border-[#E4E4E7] bg-[#FAF9F6] px-2.5 py-1.5 text-xs font-medium text-[#52525B] transition hover:text-[#18181B]"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            Reset
          </button>
        </div>
      </div>

      {/* 4 Clean Toggles */}
      <div className="mt-4 space-y-2.5">
        {SIMULATOR_ACTIONS.map((action) => {
          const active = enabledIds.includes(action.id);
          const sliderVal = sliderValues[action.id] ?? action.defaultSliderValue;

          return (
            <div
              key={action.id}
              className={`rounded-xl border p-3.5 transition ${
                active
                  ? 'border-[#1E5631]/40 bg-[#F0F7F2]'
                  : 'border-[#E4E4E7] bg-[#FAF9F6] hover:border-[#D4D4D8]'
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
                      ? 'border-[#1E5631] bg-[#1E5631] text-white'
                      : 'border-[#D4D4D8] bg-white text-transparent hover:border-[#1E5631]'
                  }`}
                >
                  <Check className="h-3.5 w-3.5 stroke-[3]" aria-hidden="true" />
                </button>

                <div className="flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => toggleAction(action.id)}
                      className="text-left text-xs font-semibold text-[#18181B]"
                    >
                      {action.title}
                    </button>
                    <span className="rounded-full border border-[#E4E4E7] bg-white px-2 py-0.5 text-[10px] font-medium text-[#52525B]">
                      {action.category}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#52525B]">
                    {action.description}
                  </p>

                  {action.hasSlider && active && (
                    <div className="mt-3 rounded-lg border border-[#E4E4E7] bg-white px-3 py-2">
                      <div className="mb-1 flex items-center justify-between text-[11px]">
                        <label htmlFor={`slider-${action.id}`} className="font-medium text-[#52525B]">
                          {action.sliderLabel}
                        </label>
                        <span className="font-mono font-semibold text-[#1E5631]">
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
                        onChange={(e) => updateSlider(action.id, Number(e.target.value))}
                        className="h-1.5 w-full cursor-pointer accent-[#1E5631]"
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Live Impact Metrics */}
      <div
        aria-live="polite"
        className="mt-5 grid grid-cols-1 gap-3 rounded-2xl border border-[#E4E4E7] bg-[#FAF9F6] p-4 sm:grid-cols-3"
      >
        <div>
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#52525B]">
            <Wind className="h-3.5 w-3.5 text-[#1E5631]" aria-hidden="true" />
            PM2.5 Cut
          </div>
          <p className="mt-1 font-mono text-2xl font-extrabold text-[#18181B]">
            -{metrics.pm25ReductionPct}%
          </p>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#E4E4E7]">
            <div
              className="h-full rounded-full bg-[#1E5631] transition-all duration-300"
              style={{ width: `${metrics.pm25ReductionPct}%` }}
            />
          </div>
        </div>

        <div>
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#52525B]">
            <Leaf className="h-3.5 w-3.5 text-[#065F46]" aria-hidden="true" />
            Annual CO₂ Saved
          </div>
          <p className="mt-1 font-mono text-2xl font-extrabold text-[#065F46]">
            {metrics.annualCo2SavedKg.toLocaleString()} kg
          </p>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#E4E4E7]">
            <div
              className="h-full rounded-full bg-[#059669] transition-all duration-300"
              style={{
                width: `${Math.min(100, Math.round((metrics.annualCo2SavedKg / 2000) * 100))}%`,
              }}
            />
          </div>
        </div>

        <div>
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#52525B]">
            <Gauge className="h-3.5 w-3.5 text-[#18181B]" aria-hidden="true" />
            Lung Health Score
          </div>
          <p className={`mt-1 font-mono text-2xl font-extrabold ${scoreTier.color}`}>
            {metrics.lungScore}
            <span className="text-xs font-normal text-[#52525B]">/100</span>
          </p>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#E4E4E7]">
            <div
              className={`h-full rounded-full transition-all duration-300 ${scoreTier.bar}`}
              style={{ width: `${metrics.lungScore}%` }}
            />
          </div>
        </div>
      </div>

      {/* Dynamic Before-vs-After Inhalation & 12-Month Projection SVG Chart */}
      <ExposureProjectionChart
        aqi={aqi}
        pm25={pm25}
        pm25ReductionPct={metrics.pm25ReductionPct}
        annualCo2SavedKg={metrics.annualCo2SavedKg}
        completedChecklistRatio={completedChecklistRatio}
      />
    </section>
  );
}

export default memo(ChoiceImpactSimulator);
