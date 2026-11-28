import { useCallback, useEffect, useState } from 'react';
import {
  buildDemoActionPlan,
  generatePersonalizedPlan,
  getActiveApiKey,
} from '../services/geminiService';

const TASKS_STORAGE_KEY = 'vayushield_completed_tasks_v1';

function getTodayDateKey() {
  return new Date().toISOString().slice(0, 10);
}

export function useActionPlan({ initialCity, initialMetrics, initialProfile, apiKey }) {
  const [completedTaskIds, setCompletedTaskIds] = useState(() => {
    try {
      const raw = localStorage.getItem(TASKS_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (parsed?.date === getTodayDateKey() && Array.isArray(parsed.ids)) {
        return parsed.ids;
      }
      return [];
    } catch {
      return [];
    }
  });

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
    try {
      localStorage.setItem(
        TASKS_STORAGE_KEY,
        JSON.stringify({ date: getTodayDateKey(), ids: completedTaskIds })
      );
    } catch {
      // Ignore storage errors
    }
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
