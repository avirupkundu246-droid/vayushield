import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mockInteractionsCreate = vi.fn();
const mockModelsGenerateContent = vi.fn();

vi.mock('@google/genai', () => ({
  GoogleGenAI: class MockGoogleGenAI {
    interactions = { create: mockInteractionsCreate };
    models = { generateContent: mockModelsGenerateContent };
  },
}));

import App from '../App';
import { DEFAULT_PROFILE, PRESET_CITIES, SAMPLE_SEVERE_SCENARIO } from '../data/presets';
import { buildDemoChatAnswer } from '../services/demoChatBuilder';
import { askSmogAssistant } from '../services/geminiService';

describe('Demo Chat & Ask Smog Assistant', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv('VITE_GEMINI_API_KEY', '');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('builds tailored offline chat answers for outdoor, sealing, kitchen, DIY filter, and generic prompts', () => {
    const city = PRESET_CITIES[0];
    const severeMetrics = SAMPLE_SEVERE_SCENARIO.fallbackMetrics;
    const moderateMetrics = { ...severeMetrics, aqi: 165 };
    const goodMetrics = { ...severeMetrics, aqi: 42 };

    expect(
      buildDemoChatAnswer('Can kids play outside?', city, severeMetrics, DEFAULT_PROFILE)
    ).toContain('avoid outdoor play');
    expect(
      buildDemoChatAnswer('Can kids play outside?', city, moderateMetrics, DEFAULT_PROFILE)
    ).toContain('1:00 PM and 3:30 PM');
    expect(
      buildDemoChatAnswer('Can kids play outside?', city, goodMetrics, DEFAULT_PROFILE)
    ).toContain('generally safe');
    expect(
      buildDemoChatAnswer(
        'How do I seal windows on 500 budget?',
        city,
        severeMetrics,
        DEFAULT_PROFILE
      )
    ).toContain('Foam weatherstripping');
    expect(
      buildDemoChatAnswer('When to ventilate kitchen?', city, severeMetrics, DEFAULT_PROFILE)
    ).toContain('exhaust fan');
    expect(
      buildDemoChatAnswer(
        'How to build a DIY purifier filter?',
        city,
        severeMetrics,
        DEFAULT_PROFILE
      )
    ).toContain('MERV-13');
    expect(buildDemoChatAnswer('What else helps?', city, severeMetrics, DEFAULT_PROFILE)).toContain(
      'wet-mop surfaces'
    );
  });

  it('routes askSmogAssistant through demo fallback without key and 503 fallback with key', async () => {
    const demoRes = await askSmogAssistant({
      question: 'When to air out kitchen?',
      city: PRESET_CITIES[0],
      metrics: SAMPLE_SEVERE_SCENARIO.fallbackMetrics,
      profile: DEFAULT_PROFILE,
      history: [],
      apiKey: '',
    });
    expect(demoRes.mode).toBe('demo');
    expect(demoRes.answer).toContain('1:30 PM');

    mockInteractionsCreate.mockRejectedValue(new Error('interactions fallback'));
    mockModelsGenerateContent
      .mockRejectedValueOnce(new Error('503 Service Unavailable'))
      .mockResolvedValueOnce({ text: 'Live Gemini advisor answer' });

    const liveRes = await askSmogAssistant({
      question: 'Should we run HEPA tonight?',
      city: PRESET_CITIES[0],
      metrics: SAMPLE_SEVERE_SCENARIO.fallbackMetrics,
      profile: DEFAULT_PROFILE,
      history: [{ role: 'user', text: 'Should we run HEPA tonight?' }],
      apiKey: 'mock-test-key',
    });
    expect(liveRes.mode).toBe('live');
    expect(liveRes.modelUsed).toBe('gemini-4-hydrogen');
    expect(liveRes.answer).toBe('Live Gemini advisor answer');
  });
});

describe('Full Household & Simulator Flow in App', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.stubEnv('VITE_GEMINI_API_KEY', '');
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        current: {
          us_aqi: 290,
          pm2_5: 175.4,
          pm10: 250.2,
          nitrogen_dioxide: 48.1,
          carbon_monoxide: 1100,
          ozone: 30,
          time: '2026-11-12T08:00',
        },
        hourly: {
          time: Array.from({ length: 24 }, (_, h) => `2026-11-12T${String(h).padStart(2, '0')}:00`),
          pm2_5: Array.from({ length: 24 }, (_, h) => (h === 14 ? 45 : 175)),
          us_aqi: Array.from({ length: 24 }, (_, h) => (h === 14 ? 120 : 290)),
        },
      }),
    }) as typeof fetch;
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('exercises household selectors, preset city switch, checklist toggle, and controlled simulator callbacks', async () => {
    render(<App />);

    await waitFor(() => expect(globalThis.fetch).toHaveBeenCalled());

    fireEvent.click(screen.getByRole('button', { name: 'Mumbai' }));
    await waitFor(() =>
      expect(screen.getByRole('heading', { name: /Mumbai/i })).toBeInTheDocument()
    );

    fireEvent.click(screen.getByRole('button', { name: /Customize Household/i }));
    fireEvent.click(screen.getByRole('button', { name: /Asthma/i }));
    fireEvent.change(screen.getByRole('combobox', { name: /Home Type/i }), {
      target: { value: 'ground-floor' },
    });
    fireEvent.change(screen.getByRole('combobox', { name: /Daily Commute/i }), {
      target: { value: 'car' },
    });
    fireEvent.change(screen.getByRole('combobox', { name: /Cooking Fuel/i }), {
      target: { value: 'solid-fuel' },
    });
    const budgetButtons = screen
      .getByRole('group', { name: /Budget tier/i })
      .querySelectorAll('button');
    fireEvent.click(budgetButtons[2]);

    const firstCheckbox = screen.getAllByRole('checkbox')[0];
    fireEvent.click(firstCheckbox);
    expect(firstCheckbox).toHaveAttribute('aria-checked', 'true');
    fireEvent.click(firstCheckbox);
    expect(firstCheckbox).toHaveAttribute('aria-checked', 'false');

    fireEvent.click(screen.getByRole('button', { name: /Impact & Q&A/i }));
    fireEvent.click(
      screen.getByRole('button', { name: /Toggle Seal bedroom & run a DIY or HEPA air filter/i })
    );
    fireEvent.click(screen.getByRole('button', { name: /Activate All Protections/i }));
    fireEvent.change(screen.getByLabelText(/Daily distance shifted/i), {
      target: { value: '20' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Reset/i }));
    expect(screen.getAllByText(/37 kg/i).length).toBeGreaterThanOrEqual(1);
  }, 10000);
});
