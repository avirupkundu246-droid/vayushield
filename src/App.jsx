import { useCallback, useMemo, useState } from 'react';
import ApiKeyModal from './components/ApiKeyModal';
import AppHeader from './components/AppHeader';
import ImpactAndAdvisorView from './components/ImpactAndAdvisorView';
import TodayDashboardView from './components/TodayDashboardView';
import { STORAGE_KEYS } from './constants/airQualityConstants';
import { DEFAULT_PROFILE, PRESET_CITIES, SAMPLE_SEVERE_SCENARIO } from './data/presets';
import { useActionPlan } from './hooks/useActionPlan';
import { useAirQuality } from './hooks/useAirQuality';
import { useSimulatorState } from './hooks/useSimulatorState';
import { getActiveApiKey } from './services/geminiService';
import { readSafeStorageString, writeSafeStorageString } from './utils/storage';
import { computeProtectionTracker } from './utils/trackerUtils';

/**
 * Root VayuShield application organizing Today's Plan and Impact & Q&A views.
 *
 * @returns {import('react').ReactElement} Root application layout.
 */
export default function App() {
  const [activeTab, setActiveTab] = useState('today');
  const [profile, setProfile] = useState(
    /** @type {import('./types/vayuTypes').HouseholdProfile} */ (DEFAULT_PROFILE)
  );
  const [apiKey, setApiKey] = useState(() => readSafeStorageString(STORAGE_KEYS.geminiApiKey, ''));
  const [isKeyModalOpen, setIsKeyModalOpen] = useState(false);

  const sim = useSimulatorState();
  const {
    selectedCity,
    metrics,
    aqiLoading,
    aqiError,
    isSampleMode,
    loadCityAirQuality,
    applySampleScenario,
  } = useAirQuality(PRESET_CITIES[0]);

  const {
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
  } = useActionPlan({
    initialCity: PRESET_CITIES[0],
    initialMetrics: SAMPLE_SEVERE_SCENARIO.fallbackMetrics,
    initialProfile: DEFAULT_PROFILE,
    apiKey,
  });

  const envHasKey = Boolean(String(import.meta.env.VITE_GEMINI_API_KEY || '').trim());
  const hasAnyKey = envHasKey || Boolean(getActiveApiKey(apiKey));

  const handleSaveApiKey = useCallback(
    /** @param {string} newKey */
    (newKey) => {
      setApiKey(newKey);
      writeSafeStorageString(STORAGE_KEYS.geminiApiKey, newKey);
    },
    []
  );

  const handleSelectCity = useCallback(
    /** @param {import('./types/vayuTypes').CityInfo} cityObj */
    (cityObj) => {
      loadCityAirQuality(cityObj, (loadedCity, loadedMetrics) => {
        applyAdaptivePlan(loadedCity, loadedMetrics, profile);
        setIsStaleForGemini(true);
      });
    },
    [applyAdaptivePlan, loadCityAirQuality, profile, setIsStaleForGemini]
  );

  const handleChangeProfile = useCallback(
    /** @param {import('./types/vayuTypes').HouseholdProfile} nextProfile */
    (nextProfile) => {
      setProfile(nextProfile);
      if (planMeta.mode !== 'live') applyAdaptivePlan(selectedCity, metrics, nextProfile);
      setIsStaleForGemini(true);
    },
    [applyAdaptivePlan, metrics, planMeta.mode, selectedCity, setIsStaleForGemini]
  );

  const handleLoadSampleScenario = useCallback(() => {
    const scenario = applySampleScenario();
    setProfile(scenario.profile);
    setPlanError('');
    applyAdaptivePlan(scenario.city, scenario.fallbackMetrics, scenario.profile);
    setIsStaleForGemini(Boolean(getActiveApiKey(apiKey)));
    setActiveTab('today');
  }, [apiKey, applyAdaptivePlan, applySampleScenario, setIsStaleForGemini, setPlanError]);

  const tracker = useMemo(
    () =>
      computeProtectionTracker({
        plan,
        completedPlanTaskIds: completedTaskIds,
        enabledSimulatorIds: sim.enabledSimulatorIds,
        aqi: metrics?.aqi,
      }),
    [plan, completedTaskIds, sim.enabledSimulatorIds, metrics?.aqi]
  );
  const checklistRatio =
    tracker.totalPlanTasks > 0 ? tracker.completedPlanCount / tracker.totalPlanTasks : 0;

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#18181B]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-[#1E5631] focus:px-3 focus:py-2 focus:text-xs focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>

      <AppHeader
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        onLoadSample={handleLoadSampleScenario}
        onOpenKeyModal={() => setIsKeyModalOpen(true)}
        hasAnyKey={hasAnyKey}
      />

      <main id="main-content" className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
        {activeTab === 'today' ? (
          <TodayDashboardView
            selectedCity={selectedCity}
            onSelectCity={handleSelectCity}
            profile={profile}
            onChangeProfile={handleChangeProfile}
            metrics={metrics}
            aqiLoading={aqiLoading}
            aqiError={aqiError}
            isSampleMode={isSampleMode}
            plan={plan}
            isGenerating={isGenerating}
            planMeta={planMeta}
            planError={planError}
            onOpenApiModal={() => setIsKeyModalOpen(true)}
            onGeneratePlan={() => generatePlan(selectedCity, metrics, profile)}
            cooldownSeconds={cooldownSeconds}
            hasAnyKey={hasAnyKey}
            isStaleForGemini={isStaleForGemini}
            completedTaskIds={completedTaskIds}
            onToggleTask={toggleTask}
            tracker={tracker}
          />
        ) : (
          <ImpactAndAdvisorView
            city={selectedCity}
            metrics={metrics}
            profile={profile}
            apiKey={apiKey}
            checklistRatio={checklistRatio}
            sim={sim}
          />
        )}
      </main>

      <ApiKeyModal
        isOpen={isKeyModalOpen}
        onClose={() => setIsKeyModalOpen(false)}
        apiKey={apiKey}
        onSaveKey={handleSaveApiKey}
        envHasKey={envHasKey}
      />
    </div>
  );
}
