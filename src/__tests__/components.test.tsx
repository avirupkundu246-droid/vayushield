import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ActionPlanCards from '../components/ActionPlanCards';
import ApiKeyModal from '../components/ApiKeyModal';
import CityAndHouseholdBar from '../components/CityAndHouseholdBar';
import ErrorBoundary from '../components/ErrorBoundary';
import SmogAssistantChat from '../components/SmogAssistantChat';
import { DEFAULT_PROFILE, PRESET_CITIES, SAMPLE_SEVERE_SCENARIO } from '../data/presets';
import { GeminiServiceError, buildDemoActionPlan } from '../services/geminiService';

const mockSearchCities = vi.fn();
const mockAskSmogAssistant = vi.fn();

vi.mock('../services/airQuality', () => ({
  searchCities: (...args: unknown[]) => mockSearchCities(...args),
}));

vi.mock('../services/geminiService', async () => {
  const actual = await vi.importActual<typeof import('../services/geminiService')>(
    '../services/geminiService'
  );
  return {
    ...actual,
    askSmogAssistant: (...args: unknown[]) => mockAskSmogAssistant(...args),
  };
});

describe('ApiKeyModal Component', () => {
  it('saves entered API key and supports switching back to Built-in Guide', () => {
    const onSaveKey = vi.fn();
    const onClose = vi.fn();

    const { rerender } = render(
      <ApiKeyModal
        isOpen={false}
        onClose={onClose}
        apiKey=""
        onSaveKey={onSaveKey}
        envHasKey={false}
      />
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    rerender(
      <ApiKeyModal
        isOpen={true}
        onClose={onClose}
        apiKey="existing-key"
        onSaveKey={onSaveKey}
        envHasKey={true}
      />
    );

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText(/VITE_GEMINI_API_KEY/i)).toBeInTheDocument();

    const input = screen.getByLabelText(/Google AI Studio API Key/i);
    fireEvent.change(input, { target: { value: '  new-user-key  ' } });
    const form = input.closest('form');
    if (form) fireEvent.submit(form);
    expect(onSaveKey).toHaveBeenCalledWith('new-user-key');
    expect(onClose).toHaveBeenCalled();

    const resetBtn = screen.getByRole('button', { name: /Use Built-in Guide/i });
    fireEvent.click(resetBtn);
    expect(onSaveKey).toHaveBeenCalledWith('');
  });
});

describe('CityAndHouseholdBar Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('searches cities via Open-Meteo geocoding, handles empty/error states, and toggles inline filters', async () => {
    mockSearchCities
      .mockResolvedValueOnce([
        {
          id: '1',
          name: 'Patna',
          country: 'India',
          admin1: 'Bihar',
          latitude: 25.59,
          longitude: 85.13,
        },
      ])
      .mockRejectedValueOnce(new Error('Geocoding offline'));

    const onSelectCity = vi.fn();
    const onChangeProfile = vi.fn();

    render(
      <CityAndHouseholdBar
        selectedCity={PRESET_CITIES[0]}
        onSelectCity={onSelectCity}
        profile={DEFAULT_PROFILE}
        onChangeProfile={onChangeProfile}
      />
    );

    const searchInput = screen.getByLabelText(/Search city for live air quality/i);
    fireEvent.change(searchInput, { target: { value: 'Patna' } });

    await waitFor(() => {
      expect(screen.getByRole('option', { name: /Patna/i })).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole('option', { name: /Patna/i }));
    expect(onSelectCity).toHaveBeenCalledWith(expect.objectContaining({ name: 'Patna' }));

    fireEvent.change(searchInput, { target: { value: 'BadQuery' } });
    await waitFor(() => expect(mockSearchCities).toHaveBeenCalledTimes(2));
    fireEvent.change(searchInput, { target: { value: 'x' } });

    const customizeBtn = screen.getByRole('button', { name: /Customize Household/i });
    expect(customizeBtn).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(customizeBtn);
    expect(customizeBtn).toHaveAttribute('aria-expanded', 'true');

    fireEvent.change(screen.getByLabelText(/Home Type/i), { target: { value: 'high-rise' } });
    expect(onChangeProfile).toHaveBeenCalledWith(expect.objectContaining({ housing: 'high-rise' }));

    fireEvent.change(screen.getByLabelText(/Daily Commute/i), { target: { value: 'metro-bus' } });
    fireEvent.change(screen.getByLabelText(/Cooking Fuel/i), { target: { value: 'induction' } });
    fireEvent.click(screen.getByRole('button', { name: /Full Upgrade/i }));
    expect(onChangeProfile).toHaveBeenCalledWith(
      expect.objectContaining({ budget: 'full-upgrade' })
    );
  });
});

describe('ActionPlanCards Component', () => {
  it('renders generating, cooldown, stale Gemini, and live mode badges', () => {
    const plan = buildDemoActionPlan(
      SAMPLE_SEVERE_SCENARIO.city,
      SAMPLE_SEVERE_SCENARIO.fallbackMetrics,
      SAMPLE_SEVERE_SCENARIO.profile
    );

    const { rerender } = render(
      <ActionPlanCards
        plan={plan}
        isGenerating={true}
        planMeta={{ mode: 'live', modelUsed: 'gemini-3.5-flash-lite' }}
        error=""
        onOpenApiModal={vi.fn()}
        onGeneratePlan={vi.fn()}
        cooldownSeconds={0}
        hasApiKey={true}
        isStaleForGemini={true}
      />
    );

    expect(screen.getByText(/Generating\.\.\./i)).toBeInTheDocument();
    expect(screen.getByText(/Gemini \(gemini-3\.5-flash-lite\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Settings changed/i)).toBeInTheDocument();

    rerender(
      <ActionPlanCards
        plan={plan}
        isGenerating={false}
        planMeta={{ mode: 'demo', modelUsed: 'Built-in' }}
        error="Rate limited"
        onOpenApiModal={vi.fn()}
        onGeneratePlan={vi.fn()}
        cooldownSeconds={12}
        hasApiKey={false}
      />
    );
    expect(screen.getAllByText(/Retry in 12s/i).length).toBeGreaterThanOrEqual(1);
  });
});

describe('SmogAssistantChat Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('submits custom questions and handles 429 and network errors gracefully', async () => {
    mockAskSmogAssistant
      .mockResolvedValueOnce({ answer: 'Run a box-fan filter in your bedroom.', mode: 'demo' })
      .mockRejectedValueOnce(
        new GeminiServiceError('Rate limited', { isRateLimit: true, retryAfterSeconds: 30 })
      )
      .mockRejectedValueOnce(new Error('Network down'));

    render(
      <SmogAssistantChat
        city={PRESET_CITIES[0]}
        metrics={SAMPLE_SEVERE_SCENARIO.fallbackMetrics}
        profile={DEFAULT_PROFILE}
        apiKey=""
      />
    );

    const input = screen.getByLabelText(/Your air quality question/i);
    fireEvent.change(input, { target: { value: 'What filter should I use?' } });
    fireEvent.click(screen.getByRole('button', { name: /Send message/i }));

    await waitFor(() => {
      expect(screen.getByText('Run a box-fan filter in your bedroom.')).toBeInTheDocument();
    });

    fireEvent.change(input, { target: { value: 'Second question' } });
    fireEvent.click(screen.getByRole('button', { name: /Send message/i }));
    await waitFor(() => {
      expect(
        screen.getByText(/Free-tier rate limit reached — please retry in 30s/i)
      ).toBeInTheDocument();
    });

    fireEvent.change(input, { target: { value: 'Third question' } });
    fireEvent.click(screen.getByRole('button', { name: /Send message/i }));
    await waitFor(() => {
      expect(screen.getByText('Network down')).toBeInTheDocument();
    });
  });
});

describe('ErrorBoundary Component', () => {
  it('catches render errors and renders an accessible Reload VayuShield recovery card', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const onReload = vi.fn();

    function BrokenChild(): never {
      throw new Error('Render crash');
    }

    render(
      <ErrorBoundary onReload={onReload}>
        <BrokenChild />
      </ErrorBoundary>
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText(/Something went wrong/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Reload VayuShield/i }));
    expect(onReload).toHaveBeenCalledTimes(1);

    consoleSpy.mockRestore();
  });
});
