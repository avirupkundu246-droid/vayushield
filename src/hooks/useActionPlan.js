import { useCallback, useEffect, useState } from 'react';
import {
  buildDemoActionPlan,
  generatePersonalizedPlan,
  getActiveApiKey,
} from '../services/geminiService';
import { readSafeStorageJson, writeSafeStorageJson } from '../utils/storage';

const TASKS_STORAGE_KEY = 'vayushield_completed_tasks_v1';

function getTodayDateKey() {
  return new Date().toISOString().slice(0, 10);
}

function validateCompletedTasksPayload(parsed) {
  if (!parsed || typeof parsed !== 'object') return null;
  if (parsed.date !== getTodayDateKey() || !Array.isArray(parsed.ids)) return null;
  const validIds = parsed.ids.filter((id) => typeof id === 'string' && id.length <= 40);
  return validIds;
}

/**
 * Custom hook managing the personalized smog action plan, daily checklist persistence,
 * adaptive fallback generation, and Gemini rate-limit retry countdown.
 *
 * @param {object} params - Initial hook configuration.
 * @param {object} params.initialCity - Initial selected city.
 * @param {object} params.initialMetrics - Initial air quality metrics.
 * @param {object} params.initialProfile - Initial household profile.
 * @param {string} params.apiKey - Current user-provided Gemini API key.
 * @returns {{plan: object, planMeta: object, isGenerating: boolean, planError: string, cooldownSeconds: number, isStaleForGemini: boolean, setIsStaleForGemini: Function, completedTaskIds: string[], toggleTask: Function, applyAdaptivePlan: Function, generatePlan: Function, setPlanError: Function}} Action plan state and handlers.
 */
export function useActionPlan({ initialCity, initialMetrics, initialProfile, apiKey }) {
  const [completedTaskIds, setCompletedTaskIds] = useState(() =>
    readSafeStorageJson(TASKS_STORAGE_KEY, validateCompletedTasksPayload, [])
  );

  const [plan, setPlan] = useState(() =>
    buildDemoActionPlan(initialCity, initialMetrics, initialProfile)
  );
  const [planMeta, setPlanMeta] = useState({
    mode: 'demo',
    modelUsed: 'Adaptive Environmental Guide (Built-in)',
  });
  const [isGenerating, setIsGenerating] = useState(false);
  const [planError, setPlanError] = useState('');
  const [cooldownSeconds, setCooldownSeconds] = useState(0);
  const [isStaleForGemini, setIsStaleForGemini] = useState(() =>
    Boolean(getActiveApiKey(apiKey))
  );

  useEffect(() => {
    writeSafeStorageJson(TASKS_STORAGE_KEY, {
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
    (cityObj, metricsObj, profileObj, modelLabel = 'Adaptive Environmental Guide (Built-in)') => {
      setPlan(buildDemoActionPlan(cityObj, metricsObj, profileObj));
      setPlanMeta({ mode: 'demo', modelUsed: modelLabel });
    },
    []
  );

  const generatePlan = useCallback(
    async (cityObj, metricsObj, profileObj, overrideKey) => {
      if (cooldownSeconds > 0) return;
      setIsGenerating(true);
      setPlanError('');
      try {
        const result = await generatePersonalizedPlan({
          city: cityObj,
          metrics: metricsObj,
          profile: profileObj,
          apiKey: overrideKey !== undefined ? overrideKey : apiKey,
        });
        setPlan(result.plan);
        setPlanMeta({ mode: result.mode, modelUsed: result.modelUsed });
        setIsStaleForGemini(false);
      } catch (err) {
        setPlanError(err.message || 'Gemini unavailable — showing adaptive plan.');
        if (err?.isRateLimit) {
          setCooldownSeconds(err.retryAfterSeconds || 45);
        }
        applyAdaptivePlan(cityObj, metricsObj, profileObj, 'Adaptive Environmental Guide (Fallback)');
      } finally {
        setIsGenerating(false);
      }
    },
    [apiKey, applyAdaptivePlan, cooldownSeconds]
  );

  const toggleTask = useCallback((taskId) => {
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
