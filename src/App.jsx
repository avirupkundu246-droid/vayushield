import { Flame, KeyRound, Shield } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import ActionPlanCards from './components/ActionPlanCards';
import ApiKeyModal from './components/ApiKeyModal';
import AqiOverviewBanner from './components/AqiOverviewBanner';
import ChoiceImpactSimulator from './components/ChoiceImpactSimulator';
import HouseholdProfiler from './components/HouseholdProfiler';
import SmogAssistantChat from './components/SmogAssistantChat';
import {
  DEFAULT_PROFILE,
  PRESET_CITIES,
  SAMPLE_SEVERE_SCENARIO,
} from './data/presets';
import { fetchLiveAirQuality } from './services/airQuality';
import {
  buildDemoActionPlan,
  generatePersonalizedPlan,
  getActiveApiKey,
} from './services/geminiService';

const STORAGE_KEY = 'vayushield_gemini_api_key';

export default function App() {
  const [selectedCity, setSelectedCity] = useState(PRESET_CITIES[0]);
  const [profile, setProfile] = useState(DEFAULT_PROFILE);
  const [metrics, setMetrics] = useState(SAMPLE_SEVERE_SCENARIO.fallbackMetrics);
  const [aqiLoading, setAqiLoading] = useState(true);
  const [aqiError, setAqiError] = useState('');
  const [isSampleMode, setIsSampleMode] = useState(false);

  const [apiKey, setApiKey] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });
  const [isKeyModalOpen, setIsKeyModalOpen] = useState(false);

  const [plan, setPlan] = useState(() =>
    buildDemoActionPlan(PRESET_CITIES[0], SAMPLE_SEVERE_SCENARIO.fallbackMetrics, DEFAULT_PROFILE)
  );
  const [planMeta, setPlanMeta] = useState({
    mode: 'demo',
    modelUsed: 'Adaptive Environmental Rule Engine (Demo Mode)',
  });
  const [isGenerating, setIsGenerating] = useState(false);
  const [planError, setPlanError] = useState('');
  const [cooldownSeconds, setCooldownSeconds] = useState(0);
  const [isStaleForGemini, setIsStaleForGemini] = useState(false);

  const envHasKey = Boolean((import.meta.env.VITE_GEMINI_API_KEY || '').trim());
  const hasAnyKey = Boolean(getActiveApiKey(apiKey));
  const aqiAbortRef = useRef(null);

  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const timer = setInterval(() => {
      setCooldownSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldownSeconds]);

  const handleSaveApiKey = (newKey) => {
    setApiKey(newKey);
    try {
      if (newKey) localStorage.setItem(STORAGE_KEY, newKey);
      else localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors in restricted contexts
    }
  };

  const applyAdaptivePlan = useCallback((cityObj, metricsObj, profileObj, modeLabel = 'Adaptive Environmental Rule Engine (Demo Mode)') => {
    setPlan(buildDemoActionPlan(cityObj, metricsObj, profileObj));
    setPlanMeta({ mode: 'demo', modelUsed: modeLabel });
  }, []);

  const runPlanGeneration = useCallback(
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
        applyAdaptivePlan(cityObj, metricsObj, profileObj, 'Adaptive Environmental Rule Engine (Fallback)');
      } finally {
        setIsGenerating(false);
      }
    },
    [apiKey, applyAdaptivePlan, cooldownSeconds]
  );

  const loadCityAirQuality = useCallback(
    async (cityObj, currentProfile) => {
      aqiAbortRef.current?.abort();
      const controller = new AbortController();
      aqiAbortRef.current = controller;

      setAqiLoading(true);
      setAqiError('');
      setIsSampleMode(false);
      try {
        const live = await fetchLiveAirQuality(cityObj.latitude, cityObj.longitude, {
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        setMetrics(live);
        applyAdaptivePlan(cityObj, live, currentProfile);
        setIsStaleForGemini(true);
      } catch (err) {
        if (err?.name === 'AbortError' || controller.signal.aborted) return;
        setAqiError(`Live Open-Meteo fetch failed (${err.message}). Showing fallback baseline.`);
        setMetrics(SAMPLE_SEVERE_SCENARIO.fallbackMetrics);
        applyAdaptivePlan(cityObj, SAMPLE_SEVERE_SCENARIO.fallbackMetrics, currentProfile);
        setIsStaleForGemini(true);
      } finally {
        if (!controller.signal.aborted) setAqiLoading(false);
      }
    },
    [applyAdaptivePlan]
  );

  useEffect(() => {
    const controller = new AbortController();
    async function init() {
      try {
        const live = await fetchLiveAirQuality(PRESET_CITIES[0].latitude, PRESET_CITIES[0].longitude, {
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        setMetrics(live);
        applyAdaptivePlan(PRESET_CITIES[0], live, DEFAULT_PROFILE);
        setIsStaleForGemini(Boolean(getActiveApiKey(apiKey)));
      } catch (err) {
        if (err?.name === 'AbortError' || controller.signal.aborted) return;
        setAqiError(`Live Open-Meteo fetch failed (${err.message}). Showing fallback baseline.`);
      } finally {
        if (!controller.signal.aborted) setAqiLoading(false);
      }
    }
    init();
    return () => {
      controller.abort();
      aqiAbortRef.current?.abort();
    };
    // Run once on initial mount to load live New Delhi AQI without auto-calling Gemini
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSelectCity = (city) => {
    setSelectedCity(city);
    loadCityAirQuality(city, profile);
  };

  const handleChangeProfile = (nextProfile) => {
    setProfile(nextProfile);
    if (planMeta.mode !== 'live') {
      applyAdaptivePlan(selectedCity, metrics, nextProfile);
    }
    setIsStaleForGemini(true);
  };

  const handleLoadSampleScenario = () => {
    const { city, profile: sampleProfile, fallbackMetrics } = SAMPLE_SEVERE_SCENARIO;
    setSelectedCity(city);
    setProfile(sampleProfile);
    setMetrics(fallbackMetrics);
    setAqiLoading(false);
    setAqiError('');
    setPlanError('');
    setIsSampleMode(true);
    applyAdaptivePlan(city, fallbackMetrics, sampleProfile);
    setIsStaleForGemini(Boolean(getActiveApiKey(apiKey)));
  };

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-slate-900 via-slate-950 to-slate-950 pb-24 text-slate-100">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-emerald-500 focus:px-3 focus:py-2 focus:text-xs focus:font-bold focus:text-slate-950"
      >
        Skip to main dashboard
      </a>

      {/* Sticky Top Header */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 text-slate-950 shadow-lg shadow-emerald-500/20">
              <Shield className="h-5 w-5 stroke-[2.5]" aria-hidden="true" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-extrabold tracking-tight text-white">VayuShield</h1>
                <span className="hidden rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-300 sm:inline-block">
                  Urban Air & Winter Smog AI
                </span>
              </div>
              <p className="text-[11px] text-slate-300">
                Hyper-local AQI defense, household routines & impact modeling
              </p>
            </div>
          </div>

          <nav aria-label="Primary actions" className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleLoadSampleScenario}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/15 px-3 py-2 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/25"
            >
              <Flame className="h-3.5 w-3.5 text-rose-400" aria-hidden="true" />
              Load Sample Severe Smog Scenario
            </button>

            <button
              type="button"
              onClick={() => setIsKeyModalOpen(true)}
              aria-label="Configure Gemini API Key"
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                hasAnyKey
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
                  : 'border-slate-700 bg-slate-900 text-slate-200 hover:border-slate-600 hover:text-white'
              }`}
            >
              <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
              {hasAnyKey ? 'Gemini Key Active' : 'Demo Mode (Add Key)'}
            </button>
          </nav>
        </div>
      </header>

      {/* Main Responsive Layout */}
      <main id="main-content" className="mx-auto mt-6 max-w-7xl px-4 sm:px-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Sidebar: Hyper-Local & Household Profiler */}
          <div className="lg:col-span-4 xl:col-span-3">
            <div className="lg:sticky lg:top-20">
              <HouseholdProfiler
                selectedCity={selectedCity}
                onSelectCity={handleSelectCity}
                profile={profile}
                onChangeProfile={handleChangeProfile}
                onGeneratePlan={() => runPlanGeneration(selectedCity, metrics, profile)}
                isGenerating={isGenerating}
                cooldownSeconds={cooldownSeconds}
              />
            </div>
          </div>

          {/* Right Workspace: Live AQI + 3 AI Cards + Simulator */}
          <div className="space-y-6 lg:col-span-8 xl:col-span-9">
            <AqiOverviewBanner
              city={selectedCity}
              metrics={metrics}
              loading={aqiLoading}
              error={aqiError}
              onRefresh={() => loadCityAirQuality(selectedCity, profile)}
              isSampleMode={isSampleMode}
            />

            <ActionPlanCards
              plan={plan}
              isGenerating={isGenerating}
              planMeta={planMeta}
              error={planError}
              onOpenApiModal={() => setIsKeyModalOpen(true)}
              onGeneratePlan={() => runPlanGeneration(selectedCity, metrics, profile)}
              cooldownSeconds={cooldownSeconds}
              hasApiKey={hasAnyKey}
              isStaleForGemini={isStaleForGemini}
            />

            <ChoiceImpactSimulator aqi={metrics?.aqi} />
          </div>
        </div>
      </main>

      {/* Floating Drawer / Bottom Tab Chat */}
      <SmogAssistantChat
        city={selectedCity}
        metrics={metrics}
        profile={profile}
        apiKey={apiKey}
      />

      {/* API Key Modal */}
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
