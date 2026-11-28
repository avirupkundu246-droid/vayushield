import { useCallback, useEffect, useState } from 'react';
import { STORAGE_KEYS } from '../constants/airQualityConstants';
import { SIMULATOR_ACTIONS } from '../data/presets';
import {
  DEFAULT_SIMULATOR_ENABLED,
  buildInitialSliders,
  validateSimulatorState,
} from '../utils/simulatorMath';
import { readSafeStorageJson, writeSafeStorageJson } from '../utils/storage';

/**
 * Manages persisted simulator habit toggles and numeric slider state.
 *
 * @returns {{enabledSimulatorIds: string[], simulatorSliders: Record<string, number>, toggleSimulatorAction: (id: string) => void, selectAllSimulatorActions: () => void, resetSimulatorDefaults: () => void, changeSimulatorSlider: (id: string, val: number) => void}} Simulator state and handlers.
 */
export function useSimulatorState() {
  const [initialSimState] = useState(() =>
    readSafeStorageJson(STORAGE_KEYS.simulatorState, validateSimulatorState, {
      enabledIds: DEFAULT_SIMULATOR_ENABLED,
      sliderValues: buildInitialSliders(),
    })
  );
  const [enabledSimulatorIds, setEnabledSimulatorIds] = useState(initialSimState.enabledIds);
  const [simulatorSliders, setSimulatorSliders] = useState(initialSimState.sliderValues);

  useEffect(() => {
    writeSafeStorageJson(STORAGE_KEYS.simulatorState, {
      enabledIds: enabledSimulatorIds,
      sliderValues: simulatorSliders,
    });
  }, [enabledSimulatorIds, simulatorSliders]);

  const toggleSimulatorAction = useCallback(
    /** @param {string} id */
    (id) => {
      setEnabledSimulatorIds((prev) =>
        prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
      );
    },
    []
  );

  const selectAllSimulatorActions = useCallback(() => {
    setEnabledSimulatorIds(SIMULATOR_ACTIONS.map((a) => a.id));
  }, []);

  const resetSimulatorDefaults = useCallback(() => {
    setEnabledSimulatorIds(DEFAULT_SIMULATOR_ENABLED);
    setSimulatorSliders(buildInitialSliders());
  }, []);

  const changeSimulatorSlider = useCallback(
    /**
     * @param {string} id
     * @param {number} val
     */
    (id, val) => {
      setSimulatorSliders((prev) => ({ ...prev, [id]: val }));
    },
    []
  );

  return {
    enabledSimulatorIds,
    simulatorSliders,
    toggleSimulatorAction,
    selectAllSimulatorActions,
    resetSimulatorDefaults,
    changeSimulatorSlider,
  };
}
