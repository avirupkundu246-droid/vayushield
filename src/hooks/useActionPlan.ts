import { type Dispatch, type SetStateAction, useCallback, useEffect, useState } from 'react';
import { STORAGE_KEYS } from '../constants/airQualityConstants';
import {
  GeminiServiceError,
  buildDemoActionPlan,
  generatePersonalizedPlan,
  getActiveApiKey,
} from '../services/geminiService';
import type {
  ActionPlan,
  AirQualityMetrics,
  CityInfo,
  HouseholdProfile,
  PlanMeta,
} from '../types/vayuTypes';
import { readSafeStorageJson, writeSafeStorageJson } from '../utils/storage';

function getTodayDateKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function validateCompletedTasksPayload(parsed: unknown): string[] | null {
  if (!parsed || typeof parsed !== 'object') return null;
  const rec = parsed as Record<string, unknown>;
  if (rec.date !== getTodayDateKey() || !Array.isArray(rec.ids)) return null;
  return rec.ids.filter((id): id is string => typeof id === 'string' && id.length <= 40);
}

export interface UseActionPlanParams {
  initialCity: CityInfo;
  initialMetrics: AirQualityMetrics;
  initialProfile: HouseholdProfile;
  apiKey: string;
}

export interface UseActionPlanResult {
  plan: ActionPlan;
  planMeta: PlanMeta;
  isGenerating: boolean;
  planError: string;
  cooldownSeconds: number;
  isStaleForGemini: boolean;
  setIsStaleForGemini: Dispatch<SetStateAction<boolean>>;
  completedTaskIds: string[];
  toggleTask: (taskId: string) => void;
  applyAdaptivePlan: (
    cityObj: CityInfo,
    metricsObj: AirQualityMetrics,
    profileObj: HouseholdProfile,
    modelLabel?: string
  ) => void;
  generatePlan: (
    cityObj: CityInfo,
    metricsObj: AirQualityMetrics,
    profileObj: HouseholdProfile,
    overrideKey?: string
  ) => Promise<void>;
  setPlanError: Dispatch<SetStateAction<string>>;
}

function resolvePlanErrorMessage(err: unknown): string {
  return err instanceof Error ? err.message : 'Gemini unavailable — showing adaptive plan.';
}

function getRateLimitCooldown(err: unknown): number {
  if (err instanceof GeminiServiceError && err.isRateLimit) {
    return err.retryAfterSeconds || 45;
  }
  return 0;
}

/**
 * Custom hook managing the personalized smog action plan, daily checklist persistence,
 * adaptive fallback generation, and Gemini rate-limit retry countdown.
 *
 * @param params - Initial hook configuration.
 * @returns Action plan state and handlers.
 */
export function useActionPlan({
  initialCity,
  initialMetrics,
  initialProfile,
  apiKey,
}: UseActionPlanParams): UseActionPlanResult {
  const [completedTaskIds, setCompletedTaskIds] = useState<string[]>(() =>
    readSafeStorageJson(STORAGE_KEYS.completedTasks, validateCompletedTasksPayload, [])
  );

  const [plan, setPlan] = useState<ActionPlan>(() =>
    buildDemoActionPlan(initialCity, initialMetrics, initialProfile)
  );
  const [planMeta, setPlanMeta] = useState<PlanMeta>({
    mode: 'demo',
    modelUsed: 'Adaptive Environmental Guide (Built-in)',
  });
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [planError, setPlanError] = useState<string>('');
  const [cooldownSeconds, setCooldownSeconds] = useState<number>(0);
  const [isStaleForGemini, setIsStaleForGemini] = useState<boolean>(() =>
    Boolean(getActiveApiKey(apiKey))
  );

  useEffect(() => {
    writeSafeStorageJson(STORAGE_KEYS.completedTasks, {
      date: getTodayDateKey(),
      ids: completedTaskIds,
    });
  }, [completedTaskIds]);

  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const timer = setInterval(() => {
      setCooldownSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldownSeconds]);

  const applyAdaptivePlan = useCallback(
    (
      cityObj: CityInfo,
      metricsObj: AirQualityMetrics,
      profileObj: HouseholdProfile,
      modelLabel = 'Adaptive Environmental Guide (Built-in)'
    ): void => {
      setPlan(buildDemoActionPlan(cityObj, metricsObj, profileObj));
      setPlanMeta({ mode: 'demo', modelUsed: modelLabel });
    },
    []
  );

  const generatePlan = useCallback(
    async (
      cityObj: CityInfo,
      metricsObj: AirQualityMetrics,
      profileObj: HouseholdProfile,
      overrideKey?: string
    ): Promise<void> => {
      if (cooldownSeconds > 0) return;
      setIsGenerating(true);
      setPlanError('');
      try {
        const keyToUse = overrideKey !== undefined ? overrideKey : apiKey;
        const result = await generatePersonalizedPlan({
          city: cityObj,
          metrics: metricsObj,
          profile: profileObj,
          apiKey: keyToUse,
        });
        setPlan(result.plan);
        setPlanMeta({ mode: result.mode, modelUsed: result.modelUsed });
        setIsStaleForGemini(false);
      } catch (err) {
        setPlanError(resolvePlanErrorMessage(err));
        const cooldown = getRateLimitCooldown(err);
        if (cooldown > 0) setCooldownSeconds(cooldown);
        applyAdaptivePlan(
          cityObj,
          metricsObj,
          profileObj,
          'Adaptive Environmental Guide (Fallback)'
        );
      } finally {
        setIsGenerating(false);
      }
    },
    [apiKey, applyAdaptivePlan, cooldownSeconds]
  );

  const toggleTask = useCallback((taskId: string): void => {
    setCompletedTaskIds((prev) =>
      prev.includes(taskId) ? prev.filter((id) => id !== taskId) : [...prev, taskId]
    );
  }, []);

  return {
    plan,
    planMeta,
    isGenerating,
    planError,
    cooldownSeconds,
    isStaleForGemini,
    setIsStaleForGemini,
    completedTaskIds,
    toggleTask,
    applyAdaptivePlan,
    generatePlan,
    setPlanError,
  };
}
