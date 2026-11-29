import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mockInteractionsCreate = vi.fn();
const mockModelsGenerateContent = vi.fn();

vi.mock('@google/genai', () => ({
  GoogleGenAI: class MockGoogleGenAI {
    interactions = { create: mockInteractionsCreate };
    models = { generateContent: mockModelsGenerateContent };
  },
}));

import type { AirQualityMetrics } from '../types/vayuTypes';
import { computePollutantBreakdown } from '../utils/chartMath';
import { buildHourlyGeometry } from '../utils/hourlyChartGeometry';
import { calculateSimulatorMetrics, validateSimulatorState } from '../utils/simulatorMath';
import App from '../App';
import ActionPlanCards from '../components/ActionPlanCards';
import AqiOverviewBanner from '../components/AqiOverviewBanner';
import ChecklistItemCard from '../components/ChecklistItemCard';
import CitySearchInput from '../components/CitySearchInput';
import SmogAssistantChat from '../components/SmogAssistantChat';
import CumulativeCurveSvg from '../components/charts/CumulativeCurveSvg';
import ErrorBoundary from '../components/ErrorBoundary';
import { DEFAULT_PROFILE, PRESET_CITIES, SAMPLE_SEVERE_SCENARIO } from '../data/presets';
import { useActionPlan } from '../hooks/useActionPlan';
import { useAirQuality } from '../hooks/useAirQuality';
import { useSimulatorState } from '../hooks/useSimulatorState';
import { describeProfile } from '../services/geminiSchemas';
import {
  GeminiServiceError,
  askSmogAssistant,
  buildDemoActionPlan,
} from '../services/geminiService';

describe('Targeted Branch Coverage for Hooks, Schemas, and Charts', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv('VITE_GEMINI_API_KEY', '');
    localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('covers describeProfile defaults and demoPlan Metro/budget-friendly branches', () => {
    const emptyLabels = describeProfile({
      family: [],
      housing: 'custom-loft',
      commute: 'custom-ev',
      cookingFuel: 'custom-gas',
      budget: 'custom-tier',
    });
    expect(emptyLabels.familyLabels).toBe('General Adults');
    expect(emptyLabels.housingLabel).toBe('custom-loft');

    const metroPlan = buildDemoActionPlan(
      PRESET_CITIES[2],
      { aqi: 140, pm25: 55, pm10: 95, no2: 30, o3: 40 },
      {
        family: [],
        housing: 'ground-floor',
        commute: 'metro-bus',
        cookingFuel: 'induction',
        budget: 'budget-friendly',
      }
    );
    expect(metroPlan.iaqHacks[1].title).toContain('DIY Corsi-Rosenthal');
    expect(metroPlan.sustainableAlternatives[0].swapTitle).toContain('Carpool & EV Feeder');
  });

  it('covers askSmogAssistant empty response fallbacks and 429 rethrow', async () => {
    mockInteractionsCreate.mockResolvedValueOnce({ output_text: '' });
    const emptyRes = await askSmogAssistant({
      question: 'Any tips?',
      city: PRESET_CITIES[0],
      metrics: SAMPLE_SEVERE_SCENARIO.fallbackMetrics,
      profile: SAMPLE_SEVERE_SCENARIO.profile,
      apiKey: 'mock-key',
    });
    expect(emptyRes.answer).toBe('Unable to generate response.');

    mockInteractionsCreate.mockRejectedValueOnce(new Error('non-fatal fallback'));
    mockModelsGenerateContent.mockResolvedValueOnce({ text: '' });
    const emptyModelRes = await askSmogAssistant({
      question: 'Any tips?',
      city: PRESET_CITIES[0],
      metrics: SAMPLE_SEVERE_SCENARIO.fallbackMetrics,
      profile: SAMPLE_SEVERE_SCENARIO.profile,
      apiKey: 'mock-key',
    });
    expect(emptyModelRes.answer).toBe('Unable to generate response.');

    mockInteractionsCreate.mockRejectedValueOnce(
      new GeminiServiceError('Rate limited', { isRateLimit: true, retryAfterSeconds: 20 })
    );
    await expect(
      askSmogAssistant({
        question: 'Any tips?',
        city: PRESET_CITIES[0],
        metrics: SAMPLE_SEVERE_SCENARIO.fallbackMetrics,
        profile: SAMPLE_SEVERE_SCENARIO.profile,
        apiKey: 'mock-key',
      })
    ).rejects.toMatchObject({ isRateLimit: true, retryAfterSeconds: 20 });
  });

  it('covers useActionPlan persisted today tasks, live generation, 429 cooldown tick, and toggle off', async () => {
    const today = new Date().toISOString().slice(0, 10);
    localStorage.setItem(
      'vayushield_completed_tasks_v1',
      JSON.stringify({ date: today, ids: ['routine-0', 123] })
    );

    const mockPlan = buildDemoActionPlan(
      PRESET_CITIES[0],
      SAMPLE_SEVERE_SCENARIO.fallbackMetrics,
      SAMPLE_SEVERE_SCENARIO.profile
    );
    mockInteractionsCreate.mockResolvedValueOnce({ output_text: JSON.stringify(mockPlan) });

    const { result } = renderHook(() =>
      useActionPlan({
        initialCity: PRESET_CITIES[0],
        initialMetrics: SAMPLE_SEVERE_SCENARIO.fallbackMetrics,
        initialProfile: SAMPLE_SEVERE_SCENARIO.profile,
        apiKey: 'live-key',
      })
    );

    expect(result.current.completedTaskIds).toEqual(['routine-0']);
    act(() => result.current.toggleTask('routine-0'));
    expect(result.current.completedTaskIds).toEqual([]);

    await act(async () => {
      await result.current.generatePlan(
        PRESET_CITIES[0],
        SAMPLE_SEVERE_SCENARIO.fallbackMetrics,
        SAMPLE_SEVERE_SCENARIO.profile
      );
    });
    expect(result.current.planMeta.mode).toBe('live');

    vi.useFakeTimers();
    mockInteractionsCreate.mockRejectedValueOnce(
      new GeminiServiceError('429', { isRateLimit: true, retryAfterSeconds: 2 })
    );
    await act(async () => {
      await result.current.generatePlan(
        PRESET_CITIES[0],
        SAMPLE_SEVERE_SCENARIO.fallbackMetrics,
        SAMPLE_SEVERE_SCENARIO.profile
      );
    });
    expect(result.current.cooldownSeconds).toBe(2);

    await act(async () => {
      await result.current.generatePlan(
        PRESET_CITIES[0],
        SAMPLE_SEVERE_SCENARIO.fallbackMetrics,
        SAMPLE_SEVERE_SCENARIO.profile
      );
    });

    act(() => {
      vi.advanceTimersByTime(2500);
    });
    expect(result.current.cooldownSeconds).toBe(0);
  });

  it('covers useAirQuality loadCityAirQuality failure fallback and AbortError handling', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ current: { us_aqi: 150 }, hourly: {} }),
      })
      .mockRejectedValueOnce(new Error('City fetch failed'))
      .mockRejectedValueOnce(Object.assign(new Error('Aborted'), { name: 'AbortError' }));
    globalThis.fetch = fetchMock as typeof fetch;

    const { result } = renderHook(() => useAirQuality(PRESET_CITIES[0]));
    await waitFor(() => expect(result.current.aqiLoading).toBe(false));

    const onLoaded = vi.fn();
    await act(async () => {
      await result.current.loadCityAirQuality(PRESET_CITIES[1], onLoaded);
    });
    expect(result.current.aqiError).toContain('City fetch failed');
    expect(onLoaded).toHaveBeenCalledTimes(1);

    await act(async () => {
      await result.current.loadCityAirQuality(PRESET_CITIES[2]);
    });
    expect(result.current.aqiError).toBe('');
  });

  it('covers AqiOverviewBanner loading state, chart mouse/focus events, and ErrorBoundary reload fallback', () => {
    render(
      <AqiOverviewBanner
        city={{ id: 'test', name: 'Testville', latitude: 20, longitude: 70 }}
        metrics={{ aqi: 85, pm25: 25, pm10: 50, no2: 20, o3: 30 }}
        loading={true}
        error=""
        onRefresh={vi.fn()}
        isSampleMode={false}
      />
    );
    expect(screen.getByText(/Updating live air quality for Testville/i)).toBeInTheDocument();

    const onFocusIndex = vi.fn();
    render(
      <CumulativeCurveSvg
        curve={[
          { month: 1, label: 'M1', cumulativeCo2Kg: 100, cumulativePm25AvoidedMg: 10 },
          { month: 2, label: 'M2', cumulativeCo2Kg: 200, cumulativePm25AvoidedMg: 20 },
        ]}
        focusedIdx={0}
        annualCo2SavedKg={200}
        onFocusIndex={onFocusIndex}
      />
    );
    const m1Circle = screen.getByRole('button', { name: /Month 1: 100 kg CO2 saved/i });
    fireEvent.mouseEnter(m1Circle);
    fireEvent.focus(m1Circle);
    expect(onFocusIndex).toHaveBeenCalledWith(0);

    const pm10Segments = screen.getAllByRole('button', { name: /Inspect PM10/i });
    const pm10Seg = pm10Segments[pm10Segments.length - 1];
    fireEvent.mouseEnter(pm10Seg);
    fireEvent.focus(pm10Seg);
    fireEvent.click(pm10Seg);
    expect(screen.getByText(/Coarse dust irritates eyes/i)).toBeInTheDocument();

    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const reloadSpy = vi.fn();
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { ...window.location, reload: reloadSpy },
    });
    function Crash(): never {
      throw new Error('Boom');
    }
    render(
      <ErrorBoundary>
        <Crash />
      </ErrorBoundary>
    );
    fireEvent.click(screen.getByRole('button', { name: /Reload VayuShield/i }));
    expect(reloadSpy).toHaveBeenCalledTimes(1);
    consoleSpy.mockRestore();
  });

  it('covers App initial API key hydration and save/clear key flow', async () => {
    localStorage.setItem('vayushield_gemini_api_key', 'saved-browser-key');
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ current: { us_aqi: 120 }, hourly: {} }),
    }) as typeof fetch;

    render(<App />);
    await waitFor(() => expect(globalThis.fetch).toHaveBeenCalled());

    const activeButtons = screen.getAllByRole('button', { name: /Gemini Key Active/i });
    fireEvent.click(activeButtons[0]);
    fireEvent.click(screen.getByRole('button', { name: /Use Built-in Guide/i }));
    expect(localStorage.getItem('vayushield_gemini_api_key')).toBeNull();
  });

  it('covers remaining UI and hook branches (null plan, unknown routine badge, empty chat submit, dropdown focus, non-Error throws)', async () => {
    const nullPlanRender = render(
      <ActionPlanCards
        plan={null as unknown as ReturnType<typeof buildDemoActionPlan>}
        isGenerating={false}
        planMeta={{ mode: 'demo', modelUsed: 'Built-in' }}
        error=""
        onOpenApiModal={vi.fn()}
        onGeneratePlan={vi.fn()}
      />
    );
    expect(nullPlanRender.container.firstChild).toBeNull();

    render(
      <ChecklistItemCard
        taskId="r-0"
        title="Custom check"
        done={false}
        variant="routine"
        item={{
          timeBlock: '08:00',
          status: 'unknown-status',
          title: 'Custom check',
          guidance: 'Stay hydrated.',
          targetGroup: 'All',
        }}
      />
    );
    fireEvent.click(screen.getByRole('checkbox', { name: /Mark Custom check as completed/i }));
    expect(screen.getByText('Mask Advised')).toBeInTheDocument();

    localStorage.setItem(
      'vayushield_completed_tasks_v1',
      JSON.stringify({ date: '1999-01-01', ids: ['routine-0'] })
    );
    mockInteractionsCreate.mockRejectedValueOnce('plain-string-error');
    const { result: planHook } = renderHook(() =>
      useActionPlan({
        initialCity: PRESET_CITIES[0],
        initialMetrics: SAMPLE_SEVERE_SCENARIO.fallbackMetrics,
        initialProfile: DEFAULT_PROFILE,
        apiKey: 'mock-key',
      })
    );
    expect(planHook.current.completedTaskIds).toEqual([]);
    await act(async () => {
      await planHook.current.generatePlan(
        PRESET_CITIES[0],
        SAMPLE_SEVERE_SCENARIO.fallbackMetrics,
        DEFAULT_PROFILE
      );
    });
    expect(planHook.current.planError).toContain('Gemini unavailable');

    globalThis.fetch = vi.fn().mockRejectedValueOnce('non-error-failure') as typeof fetch;
    const { result: airHook } = renderHook(() => useAirQuality(PRESET_CITIES[0]));
    await waitFor(() => expect(airHook.current.aqiLoading).toBe(false));
    expect(airHook.current.aqiError).toContain('network error');

    const { result: simHook } = renderHook(() => useSimulatorState());
    act(() => simHook.current.toggleSimulatorAction('clean-air-room'));
    expect(simHook.current.enabledSimulatorIds).not.toContain('clean-air-room');

    mockInteractionsCreate.mockRejectedValueOnce(
      new GeminiServiceError('429', { isRateLimit: true, retryAfterSeconds: 0 })
    );
    render(
      <SmogAssistantChat
        city={PRESET_CITIES[0]}
        metrics={SAMPLE_SEVERE_SCENARIO.fallbackMetrics}
        profile={DEFAULT_PROFILE}
        apiKey="mock-key"
      />
    );
    const chatForm = screen.getByLabelText(/Your air quality question/i).closest('form');
    if (chatForm) fireEvent.submit(chatForm);
    fireEvent.change(screen.getByLabelText(/Your air quality question/i), {
      target: { value: 'Trigger 429 default wait' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Send message/i }));
    await waitFor(() => expect(screen.getByText(/please retry in 45s/i)).toBeInTheDocument());

    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        results: [{ id: 1, name: 'Jaipur', country: 'India', latitude: 26.9, longitude: 75.8 }],
      }),
    }) as typeof fetch;
    render(<CitySearchInput selectedCity={PRESET_CITIES[0]} onSelectCity={vi.fn()} />);
    const cityInput = screen.getByLabelText(/Search city for live air quality/i);
    fireEvent.change(cityInput, { target: { value: 'Jaipur' } });
    await waitFor(() =>
      expect(screen.getByRole('option', { name: /Jaipur/i })).toBeInTheDocument()
    );
    fireEvent.focus(cityInput);
  });

  it('covers final math/geometry/hook edge branches to exceed 90% branch coverage', () => {
    const nullMetricsBreakdown = computePollutantBreakdown(
      {} as unknown as AirQualityMetrics,
      'invalid' as unknown as string[]
    );
    expect(nullMetricsBreakdown).toHaveLength(4);

    const singlePointGeo = buildHourlyGeometry([{ hour: '12:00', pm25: 0, aqi: 0 }]);
    expect(singlePointGeo?.points).toHaveLength(1);

    const validatedCleanRoom = validateSimulatorState({
      enabledIds: ['clean-air-room'],
      sliderValues: { 'clean-air-room': 18 },
    });
    expect(validatedCleanRoom?.sliderValues['clean-air-room']).toBe(18);

    const safeMetrics = calculateSimulatorMetrics(
      'invalid' as unknown as string[],
      undefined as unknown as Record<string, number>,
      100
    );
    expect(safeMetrics.pm25ReductionPct).toBe(0);

    const { result: simHook } = renderHook(() => useSimulatorState());
    act(() => simHook.current.toggleSimulatorAction('metro-commute'));
    expect(simHook.current.enabledSimulatorIds).toContain('metro-commute');

    render(
      <CumulativeCurveSvg
        curve={[
          { month: 1, label: 'M1', cumulativeCo2Kg: 10, cumulativePm25AvoidedMg: 1 },
          { month: 2, label: 'M2', cumulativeCo2Kg: 20, cumulativePm25AvoidedMg: 2 },
        ]}
        focusedIdx={5}
        annualCo2SavedKg={20}
        onFocusIndex={vi.fn()}
      />
    );
    fireEvent.keyDown(screen.getByRole('button', { name: /Month 1:/i }), { key: 'Escape' });
  });
});
