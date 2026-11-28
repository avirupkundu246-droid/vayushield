import { RotateCcw, Sliders } from 'lucide-react';
import { memo, useMemo, useState } from 'react';
import { SIMULATOR_ACTIONS } from '../data/presets';
import { calculateSimulatorMetrics } from '../utils/simulatorMath';
import ImpactProjectionChart from './charts/ImpactProjectionChart';
import SimulatorActionItem from './SimulatorActionItem';
import SimulatorMetricsGrid from './SimulatorMetricsGrid';

const DEFAULT_ENABLED = ['clean-air-room', 'shift-walk-time'];

/** @returns {Record<string, number>} */
function buildInitialSliders() {
  /** @type {Record<string, number>} */
  const initial = {};
  SIMULATOR_ACTIONS.forEach((a) => {
    if (a.hasSlider && typeof a.defaultSliderValue === 'number') {
      initial[a.id] = a.defaultSliderValue;
    }
  });
  return initial;
}

/**
 * Interactive habit simulator calculating PM2.5 exposure reduction, annual CO2 savings,
 * Lung Health Score, and 12-month impact projection curves.
 *
 * @param {{aqi: number, pm25: number, completedChecklistRatio?: number, enabledIds?: string[], sliderValues?: Record<string, number>, onToggleAction?: (id: string) => void, onSelectAll?: () => void, onResetDefaults?: () => void, onChangeSlider?: (id: string, value: number) => void}} props - Component props.
 * @returns {import('react').ReactElement} Simulator section.
 */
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

  /** @param {string} id */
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

  /**
   * @param {string} id
   * @param {number} value
   */
  const updateSlider = (id, value) => {
    if (onChangeSlider) {
      onChangeSlider(id, value);
      return;
    }
    setInternalSliderValues((prev) => ({ ...prev, [id]: value }));
  };

  const metrics = useMemo(
    () => calculateSimulatorMetrics(enabledIds, sliderValues, aqi),
    [enabledIds, sliderValues, aqi]
  );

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

      <div className="mt-4 space-y-2.5">
        {SIMULATOR_ACTIONS.map((action) => (
          <SimulatorActionItem
            key={action.id}
            action={action}
            active={enabledIds.includes(action.id)}
            sliderVal={sliderValues[action.id] ?? action.defaultSliderValue ?? 0}
            onToggle={toggleAction}
            onChangeSlider={updateSlider}
          />
        ))}
      </div>

      <SimulatorMetricsGrid
        pm25ReductionPct={metrics.pm25ReductionPct}
        annualCo2SavedKg={metrics.annualCo2SavedKg}
        lungScore={metrics.lungScore}
      />

      <ImpactProjectionChart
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
