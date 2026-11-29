import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SAMPLE_SEVERE_SCENARIO } from '../data/presets';

const mockFetchLiveAirQuality = vi.fn();
const mockSearchCities = vi.fn();
const mockGeneratePersonalizedPlan = vi.fn();
const mockAskSmogAssistant = vi.fn();

vi.mock('../services/airQuality', () => ({
  fetchLiveAirQuality: (...args: unknown[]) => mockFetchLiveAirQuality(...args),
  searchCities: (...args: unknown[]) => mockSearchCities(...args),
}));

vi.mock('../services/geminiService', async () => {
  const actual = await vi.importActual<typeof import('../services/geminiService')>(
    '../services/geminiService'
  );
  return {
    ...actual,
    generatePersonalizedPlan: (...args: unknown[]) => mockGeneratePersonalizedPlan(...args),
    askSmogAssistant: (...args: unknown[]) => mockAskSmogAssistant(...args),
  };
});

import App from '../App';
import { GeminiServiceError, buildDemoActionPlan } from '../services/geminiService';

describe('VayuShield App Integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv('VITE_GEMINI_API_KEY', '');
    localStorage.clear();
    mockFetchLiveAirQuality.mockResolvedValue({
      aqi: 215,
      pm25: 138.2,
      pm10: 210.5,
      no2: 45.1,
      co: 1120,
      o3: 28,
      timestamp: '2026-11-28T12:00',
      source: 'Open-Meteo Live Air Quality API',
      hourly: [{ hour: '12:00', pm25: 138.2, aqi: 215 }],
    });
    mockAskSmogAssistant.mockResolvedValue({
      answer: 'Avoid outdoor play right now; AQI is elevated.',
      mode: 'demo',
    });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('renders skip-link, semantic landmarks, inline household customization, and refreshes AQI without auto-calling Gemini', async () => {
    render(<App />);

    const skipLink = screen.getByRole('link', { name: /Skip to main content/i });
    expect(skipLink).toHaveAttribute('href', '#main-content');
    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('main')).toHaveAttribute('id', 'main-content');
    expect(screen.getByRole('navigation', { name: /Main views/i })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: /Primary actions/i })).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getAllByText('215').length).toBeGreaterThanOrEqual(1);
    });

    expect(mockFetchLiveAirQuality).toHaveBeenCalledTimes(1);
    expect(mockGeneratePersonalizedPlan).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: /Refresh live air quality/i }));
    await waitFor(() => expect(mockFetchLiveAirQuality).toHaveBeenCalledTimes(2));

    const customizeBtn = screen.getByRole('button', { name: /Customize Household/i });
    fireEvent.click(customizeBtn);
    expect(screen.getByRole('button', { name: /Elderly \(65\+\)/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Kolkata' }));
    await waitFor(() => {
      expect(mockFetchLiveAirQuality).toHaveBeenCalledTimes(3);
    });
    expect(mockGeneratePersonalizedPlan).not.toHaveBeenCalled();
  });

  it('recovers cleanly when live Open-Meteo fetch fails or localStorage contains malformed data', async () => {
    localStorage.setItem('vayushield_simulator_state_v1', '{broken-json');
    localStorage.setItem('vayushield_completed_tasks_v1', '{broken-json');
    mockFetchLiveAirQuality.mockRejectedValueOnce(new Error('Network offline'));

    render(<App />);

    await waitFor(() => {
      expect(
        screen.getByText(/Live Open-Meteo fetch failed \(Network offline\)/i)
      ).toBeInTheDocument();
    });
    expect(screen.getAllByText('348').length).toBeGreaterThanOrEqual(1);
  });

  it('loads Sample Severe Smog Scenario and updates Today’s Checklist count live', async () => {
    render(<App />);
    await waitFor(() => expect(screen.getAllByText('215').length).toBeGreaterThanOrEqual(1));

    fireEvent.click(screen.getByRole('button', { name: /Load Sample Severe Smog Scenario/i }));

    await waitFor(() => {
      expect(screen.getAllByText('348').length).toBeGreaterThanOrEqual(1);
    });
    expect(screen.getByText('Hazardous')).toBeInTheDocument();
    expect(screen.getByText('Daily Routine')).toBeInTheDocument();
    expect(screen.getByText('Indoor Air Hacks')).toBeInTheDocument();
    expect(screen.getByText('Sustainable Swaps')).toBeInTheDocument();
    expect(mockGeneratePersonalizedPlan).not.toHaveBeenCalled();

    expect(screen.getByText(/2 of 15 done today/i)).toBeInTheDocument();
    const checkboxes = screen.getAllByRole('checkbox');
    fireEvent.click(checkboxes[0]);
    expect(screen.getByText(/3 of 15 done today/i)).toBeInTheDocument();
  });

  it('handles 429 rate-limit cleanly on explicit Generate click with countdown and human-readable banner', async () => {
    mockGeneratePersonalizedPlan.mockRejectedValueOnce(
      new GeminiServiceError('Free-tier rate limit reached — showing adaptive plan.', {
        isRateLimit: true,
        retryAfterSeconds: 45,
      })
    );

    render(<App />);
    await waitFor(() => expect(screen.getAllByText('215').length).toBeGreaterThanOrEqual(1));

    fireEvent.click(screen.getByRole('button', { name: /Generate Personalized AI Plan/i }));

    await waitFor(() => {
      expect(
        screen.getByText(/Free-tier rate limit reached — showing adaptive plan\. Retry in 45s\./i)
      ).toBeInTheDocument();
    });

    const retryBtn = screen.getByRole('button', { name: /Retry in 45s/i });
    expect(retryBtn).toBeDisabled();
  }, 10000);

  it('displays "Gemini Key Active" in header and ActionPlanCards whenever VITE_GEMINI_API_KEY is present in env', async () => {
    vi.stubEnv('VITE_GEMINI_API_KEY', 'env-test-key-123');
    render(<App />);
    await waitFor(() => expect(screen.getAllByText('215').length).toBeGreaterThanOrEqual(1));
    const activeButtons = screen.getAllByRole('button', { name: /Gemini Key Active/i });
    expect(activeButtons.length).toBeGreaterThanOrEqual(2);
  });

  it('switches to Impact & Q&A tab, back to Today, opens API modal, and submits a quick-ask prompt', async () => {
    mockGeneratePersonalizedPlan.mockResolvedValue({
      plan: buildDemoActionPlan(
        SAMPLE_SEVERE_SCENARIO.city,
        SAMPLE_SEVERE_SCENARIO.fallbackMetrics,
        SAMPLE_SEVERE_SCENARIO.profile
      ),
      mode: 'demo',
      modelUsed: 'Adaptive Environmental Guide (Built-in)',
    });

    render(<App />);
    await waitFor(() => expect(screen.getAllByText('215').length).toBeGreaterThanOrEqual(1));

    fireEvent.click(screen.getByRole('button', { name: /Built-in Guide \(Add Key\)/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Close modal/i }));

    fireEvent.click(screen.getByRole('button', { name: /Impact & Q&A/i }));
    expect(screen.getByText('Choice Impact Simulator')).toBeInTheDocument();
    expect(screen.getByText('Ask the Air Quality Advisor')).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', {
        name: /Is it safe for my 4-year-old to play outside right now\?/i,
      })
    );

    await waitFor(() => {
      expect(
        screen.getByText(/Avoid outdoor play right now; AQI is elevated\./i)
      ).toBeInTheDocument();
    });
    expect(mockAskSmogAssistant).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: /Today's Plan/i }));
    expect(screen.getByText(/Today's Checklist/i)).toBeInTheDocument();
  });
});
