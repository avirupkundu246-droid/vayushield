import { Flame, KeyRound, Shield } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import ActionPlanCards from './components/ActionPlanCards';
import ApiKeyModal from './components/ApiKeyModal';
import AqiOverviewBanner from './components/AqiOverviewBanner';
import ChoiceImpactSimulator from './components/ChoiceImpactSimulator';
import CityAndHouseholdBar from './components/CityAndHouseholdBar';
import SmogAssistantChat from './components/SmogAssistantChat';
import {
  DEFAULT_PROFILE,
  PRESET_CITIES,
  SAMPLE_SEVERE_SCENARIO,
  SIMULATOR_ACTIONS,
} from './data/presets';
import { useActionPlan } from './hooks/useActionPlan';
import { useAirQuality } from './hooks/useAirQuality';
import { getActiveApiKey } from './services/geminiService';
import {
  readSafeStorageJson,
  readSafeStorageString,
  writeSafeStorageJson,
  writeSafeStorageString,
} from './utils/storage';
import { computeProtectionTracker } from './utils/trackerUtils';

const STORAGE_KEY = 'vayushield_gemini_api_key';
const SIMULATOR_STORAGE_KEY = 'vayushield_simulator_state_v1';
const DEFAULT_SIMULATOR_ENABLED = ['clean-air-room', 'shift-walk-time'];
const VALID_SIMULATOR_IDS = new Set(SIMULATOR_ACTIONS.map((a) => a.id));

function buildInitialSliders() {
  const initial = {};
  SIMULATOR_ACTIONS.forEach((a) => {
    if (a.hasSlider) initial[a.id] = a.defaultSliderValue;
  });
  return initial;
}

function validateSimulatorState(parsed) {
  if (!parsed || typeof parsed !== 'object') return null;
  const enabledIds = Array.isArray(parsed.enabledIds)
    ? parsed.enabledIds.filter((id) => typeof id === 'string' && VALID_SIMULATOR_IDS.has(id))
    : DEFAULT_SIMULATOR_ENABLED;

  const baseSliders = buildInitialSliders();
  const sliderValues = { ...baseSliders };
  if (parsed.sliderValues && typeof parsed.sliderValues === 'object') {
    for (const action of SIMULATOR_ACTIONS) {
      if (!action.hasSlider) continue;
      const rawVal = Number(parsed.sliderValues[action.id]);
      if (Number.isFinite(rawVal) && rawVal >= action.sliderMin && rawVal <= action.sliderMax) {
        sliderValues[action.id] = rawVal;
      }
    }
  }

  return { enabledIds, sliderValues };
}

export default function App() {
  const [activeTab, setActiveTab] = useState('today');
  const [profile, setProfile] = useState(DEFAULT_PROFILE);

  const [apiKey, setApiKey] = useState(() => readSafeStorageString(STORAGE_KEY, ''));
  const [isKeyModalOpen, setIsKeyModalOpen] = useState(false);

  const [initialSimulatorState] = useState(() =>
    readSafeStorageJson(SIMULATOR_STORAGE_KEY, validateSimulatorState, {
      enabledIds: DEFAULT_SIMULATOR_ENABLED,
      sliderValues: buildInitialSliders(),
    })
  );

  const [enabledSimulatorIds, setEnabledSimulatorIds] = useState(
    initialSimulatorState.enabledIds
  );
  const [simulatorSliders, setSimulatorSliders] = useState(
    initialSimulatorState.sliderValues
  );

  useEffect(() => {
    writeSafeStorageJson(SIMULATOR_STORAGE_KEY, {
      enabledIds: enabledSimulatorIds,
      sliderValues: simulatorSliders,
    });
  }, [enabledSimulatorIds, simulatorSliders]);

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

  const handleSaveApiKey = (newKey) => {
    setApiKey(newKey);
    writeSafeStorageString(STORAGE_KEY, newKey);
  };

  const handleSelectCity = (cityObj) => {
    loadCityAirQuality(cityObj, (loadedCity, loadedMetrics) => {
      applyAdaptivePlan(loadedCity, loadedMetrics, profile);
      setIsStaleForGemini(true);
    });
  };

  const handleChangeProfile = (nextProfile) => {
    setProfile(nextProfile);
    if (planMeta.mode !== 'live') {
      applyAdaptivePlan(selectedCity, metrics, nextProfile);
    }
    setIsStaleForGemini(true);
  };

  const handleLoadSampleScenario = () => {
    const scenario = applySampleScenario();
    setProfile(scenario.profile);
    setPlanError('');
    applyAdaptivePlan(scenario.city, scenario.fallbackMetrics, scenario.profile);
    setIsStaleForGemini(Boolean(getActiveApiKey(apiKey)));
    setActiveTab('today');
  };

  const tracker = useMemo(
    () =>
      computeProtectionTracker({
        plan,
        completedPlanTaskIds: completedTaskIds,
        enabledSimulatorIds,
        aqi: metrics?.aqi,
      }),
    [plan, completedTaskIds, enabledSimulatorIds, metrics?.aqi]
  );

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#18181B]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-[#1E5631] focus:px-3 focus:py-2 focus:text-xs focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>

      {/* Editorial Top Header */}
      <header className="sticky top-0 z-30 border-b border-[#E4E4E7] bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1E5631] text-white">
              <Shield className="h-4.5 w-4.5" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-base font-extrabold tracking-tight text-[#18181B] sm:text-lg">
                VayuShield
              </h1>
              <p className="text-[11px] text-[#52525B]">Everyday Air Quality &amp; Smog Guide</p>
            </div>
          </div>

          {/* 2 Primary Views */}
          <nav aria-label="Main views" className="flex items-center gap-1 rounded-xl border border-[#E4E4E7] bg-[#FAF9F6] p-1">
            <button
              type="button"
              aria-current={activeTab === 'today' ? 'page' : undefined}
              onClick={() => setActiveTab('today')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                activeTab === 'today'
                  ? 'bg-[#1E5631] text-white'
                  : 'text-[#52525B] hover:text-[#18181B]'
              }`}
            >
              Today&apos;s Plan
            </button>
            <button
              type="button"
              aria-current={activeTab === 'impact' ? 'page' : undefined}
              onClick={() => setActiveTab('impact')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                activeTab === 'impact'
                  ? 'bg-[#1E5631] text-white'
                  : 'text-[#52525B] hover:text-[#18181B]'
              }`}
            >
              Impact &amp; Q&amp;A
            </button>
          </nav>

          {/* Secondary Utility Actions */}
          <nav aria-label="Primary actions" className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleLoadSampleScenario}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3 py-1.5 text-xs font-semibold text-[#991B1B] transition hover:bg-[#FEE2E2]"
            >
              <Flame className="h-3.5 w-3.5" aria-hidden="true" />
              Load Sample Severe Smog Scenario
            </button>

            <button
              type="button"
              onClick={() => setIsKeyModalOpen(true)}
              aria-label="Configure Gemini API Key"
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                hasAnyKey
                  ? 'border-[#BBF7D0] bg-[#F0F7F2] text-[#1E5631]'
                  : 'border-[#E4E4E7] bg-white text-[#52525B] hover:text-[#18181B]'
              }`}
            >
              <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
              {hasAnyKey ? 'Gemini Key Active' : 'Built-in Guide (Add Key)'}
            </button>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main id="main-content" className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
        {activeTab === 'today' && (
          <>
            <CityAndHouseholdBar
              selectedCity={selectedCity}
              onSelectCity={handleSelectCity}
              profile={profile}
              onChangeProfile={handleChangeProfile}
            />

            <AqiOverviewBanner
              city={selectedCity}
              metrics={metrics}
              loading={aqiLoading}
              error={aqiError}
              onRefresh={() => handleSelectCity(selectedCity)}
              isSampleMode={isSampleMode}
              family={profile.family}
            />

            <ActionPlanCards
              plan={plan}
              isGenerating={isGenerating}
              planMeta={planMeta}
              error={planError}
              onOpenApiModal={() => setIsKeyModalOpen(true)}
              onGeneratePlan={() => generatePlan(selectedCity, metrics, profile)}
              cooldownSeconds={cooldownSeconds}
              hasApiKey={hasAnyKey}
              isStaleForGemini={isStaleForGemini}
              completedTaskIds={completedTaskIds}
              onToggleTask={toggleTask}
              tracker={tracker}
            />
          </>
        )}

        {activeTab === 'impact' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <ChoiceImpactSimulator
                aqi={metrics?.aqi}
                pm25={metrics?.pm25}
                completedChecklistRatio={
                  tracker.totalPlanTasks > 0
                    ? tracker.completedPlanCount / tracker.totalPlanTasks
                    : 0
                }
                enabledIds={enabledSimulatorIds}
                sliderValues={simulatorSliders}
                onToggleAction={(id) =>
                  setEnabledSimulatorIds((prev) =>
                    prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
                  )
                }
                onSelectAll={() => setEnabledSimulatorIds(SIMULATOR_ACTIONS.map((a) => a.id))}
                onResetDefaults={() => {
                  setEnabledSimulatorIds(DEFAULT_SIMULATOR_ENABLED);
                  setSimulatorSliders(buildInitialSliders());
                }}
                onChangeSlider={(id, val) =>
                  setSimulatorSliders((prev) => ({ ...prev, [id]: val }))
                }
              />
            </div>

            <div className="lg:col-span-6">
              <SmogAssistantChat
                city={selectedCity}
                metrics={metrics}
                profile={profile}
                apiKey={apiKey}
              />
            </div>
          </div>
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
