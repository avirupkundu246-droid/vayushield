import { useCallback, useEffect, useState } from 'react';
import { STORAGE_KEYS } from '../constants/airQualityConstants';
import { SIMULATOR_ACTIONS } from '../data/presets';
import {
  DEFAULT_SIMULATOR_ENABLED,
  buildInitialSliders,
  validateSimulatorState,
} from '../utils/simulatorMath';
import { readSafeStorageJson, writeSafeStorageJson } from '../utils/storage';

export interface SimulatorStateHookResult {
  enabledSimulatorIds: string[];
  simulatorSliders: Record<string, number>;
  toggleSimulatorAction: (id: string) => void;
  selectAllSimulatorActions: () => void;
  resetSimulatorDefaults: () => void;
  changeSimulatorSlider: (id: string, val: number) => void;
}

/**
 * Manages persisted simulator habit toggles and numeric slider state.
 *
 * @returns Simulator state and handlers.
 */
export function useSimulatorState(): SimulatorStateHookResult {
  const [initialSimState] = useState(() =>
    readSafeStorageJson(STORAGE_KEYS.simulatorState, validateSimulatorState, {
      enabledIds: DEFAULT_SIMULATOR_ENABLED,
      sliderValues: buildInitialSliders(),
    })
  );
  const [enabledSimulatorIds, setEnabledSimulatorIds] = useState<string[]>(
    initialSimState.enabledIds
  );
  const [simulatorSliders, setSimulatorSliders] = useState<Record<string, number>>(
    initialSimState.sliderValues
  );

  useEffect(() => {
    writeSafeStorageJson(STORAGE_KEYS.simulatorState, {
      enabledIds: enabledSimulatorIds,
      sliderValues: simulatorSliders,
    });
  }, [enabledSimulatorIds, simulatorSliders]);

  const toggleSimulatorAction = useCallback((id: string): void => {
    setEnabledSimulatorIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }, []);

  const selectAllSimulatorActions = useCallback((): void => {
    setEnabledSimulatorIds(SIMULATOR_ACTIONS.map((a) => a.id));
  }, []);

  const resetSimulatorDefaults = useCallback((): void => {
    setEnabledSimulatorIds(DEFAULT_SIMULATOR_ENABLED);
    setSimulatorSliders(buildInitialSliders());
  }, []);

  const changeSimulatorSlider = useCallback((id: string, val: number): void => {
    setSimulatorSliders((prev) => ({ ...prev, [id]: val }));
  }, []);

  return {
    enabledSimulatorIds,
    simulatorSliders,
    toggleSimulatorAction,
    selectAllSimulatorActions,
    resetSimulatorDefaults,
    changeSimulatorSlider,
  };
}
