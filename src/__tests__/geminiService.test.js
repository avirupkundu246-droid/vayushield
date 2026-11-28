import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PRESET_CITIES, SAMPLE_SEVERE_SCENARIO } from '../data/presets';

const mockInteractionsCreate = vi.fn();
const mockModelsGenerateContent = vi.fn();

vi.mock('@google/genai', () => {
  return {
    GoogleGenAI: class MockGoogleGenAI {
      constructor() {
        this.interactions = { create: mockInteractionsCreate };
        this.models = { generateContent: mockModelsGenerateContent };
      }
    },
  };
});

import {
  GeminiServiceError,
  askSmogAssistant,
  buildDemoActionPlan,
  generatePersonalizedPlan,
  parseGeminiError,
} from '../services/geminiService';

describe('Gemini Service & Error Handling', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv('VITE_GEMINI_API_KEY', '');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('parses 429 RESOURCE_EXHAUSTED raw JSON errors cleanly with retryDelay', () => {
    const rawError = new Error(
      '429 {"error":{"code":429,"message":"You exceeded your current quota.","status":"RESOURCE_EXHAUSTED","details":[{"@type":"type.googleapis.com/google.rpc.RetryInfo","retryDelay":"43s"}]}}'
    );
    const parsed = parseGeminiError(rawError);

    expect(parsed).toBeInstanceOf(GeminiServiceError);
    expect(parsed.isRateLimit).toBe(true);
    expect(parsed.retryAfterSeconds).toBe(43);
    expect(parsed.message).toBe('Free-tier rate limit reached — showing adaptive plan.');
    expect(parsed.message).not.toContain('{');
  });

  it('falls back to 45s cooldown when 429 error omits retryDelay', () => {
    const parsed = parseGeminiError(new Error('RESOURCE_EXHAUSTED: rate limit exceeded'));
    expect(parsed.isRateLimit).toBe(true);
    expect(parsed.retryAfterSeconds).toBe(45);
  });

  it('personalizes built-in plans across housing, cooking fuel, budget tier, and AQI severity', () => {
    const zeroCostHighRise = buildDemoActionPlan(
      PRESET_CITIES[1],
      { aqi: 42, pm25: 10.5, pm10: 22.0, no2: 14.0 },
      {
        family: ['pets'],
        housing: 'high-rise',
        commute: 'two-wheeler',
        cookingFuel: 'solid-fuel',
        budget: 'zero-cost',
      }
    );

    expect(zeroCostHighRise.dailyRoutine[0].status).toBe('caution');
    expect(zeroCostHighRise.iaqHacks[0].title).toContain('Sliding Balcony');
    expect(zeroCostHighRise.iaqHacks[1].estimatedCost).toBe('₹0');
    expect(zeroCostHighRise.iaqHacks[2].title).toContain('Smokeless Cooking');

    const fullUpgradeSevere = buildDemoActionPlan(
      PRESET_CITIES[0],
      { aqi: 348, pm25: 214.6, pm10: 318.2, no2: 68.4 },
      {
        family: ['infants', 'asthma'],
        housing: 'ground-floor',
        commute: 'car',
        cookingFuel: 'lpg-png',
        budget: 'full-upgrade',
      }
    );

    expect(fullUpgradeSevere.dailyRoutine[0].status).toBe('avoid');
    expect(fullUpgradeSevere.iaqHacks[1].title).toContain('True HEPA H13');
    fullUpgradeSevere.sustainableAlternatives.forEach((alt) => {
      expect(alt.pm25Impact).toMatch(/PM2\.5|%/i);
      expect(alt.co2Impact).toMatch(/CO2/i);
    });
  });

  it('returns adaptive Demo Mode plan when no API key is provided', async () => {
    const res = await generatePersonalizedPlan({
      city: PRESET_CITIES[0],
      metrics: SAMPLE_SEVERE_SCENARIO.fallbackMetrics,
      profile: SAMPLE_SEVERE_SCENARIO.profile,
      apiKey: '',
    });

    expect(res.mode).toBe('demo');
    expect(res.plan.dailyRoutine.length).toBeGreaterThanOrEqual(4);
    expect(res.plan.iaqHacks.length).toBeGreaterThanOrEqual(3);
    expect(res.plan.sustainableAlternatives.length).toBeGreaterThanOrEqual(3);
    expect(mockInteractionsCreate).not.toHaveBeenCalled();
  });

  it('parses structured JSON schema output from Gemini when API key is provided', async () => {
    const mockPlan = buildDemoActionPlan(
      PRESET_CITIES[0],
      SAMPLE_SEVERE_SCENARIO.fallbackMetrics,
      SAMPLE_SEVERE_SCENARIO.profile
    );
    mockInteractionsCreate.mockResolvedValue({
      output_text: JSON.stringify(mockPlan),
    });

    const res = await generatePersonalizedPlan({
      city: PRESET_CITIES[0],
      metrics: SAMPLE_SEVERE_SCENARIO.fallbackMetrics,
      profile: SAMPLE_SEVERE_SCENARIO.profile,
      apiKey: 'test-gemini-api-key-mock',
    });

    expect(res.mode).toBe('live');
    expect(res.modelUsed).toBe('gemini-3.5-flash-lite');
    expect(res.plan.executiveSummary).toBe(mockPlan.executiveSummary);
    expect(mockInteractionsCreate).toHaveBeenCalledTimes(1);
  });

  it('does not double-retry models.generateContent when interactions.create hits 429', async () => {
    mockInteractionsCreate.mockRejectedValue(
      new Error(
        '429 {"error":{"code":429,"status":"RESOURCE_EXHAUSTED","details":[{"retryDelay":"30s"}]}}'
      )
    );

    await expect(
      generatePersonalizedPlan({
        city: PRESET_CITIES[0],
        metrics: SAMPLE_SEVERE_SCENARIO.fallbackMetrics,
        profile: SAMPLE_SEVERE_SCENARIO.profile,
        apiKey: 'test-gemini-api-key-mock',
      })
    ).rejects.toMatchObject({
      isRateLimit: true,
      retryAfterSeconds: 30,
      message: 'Free-tier rate limit reached — showing adaptive plan.',
    });

    expect(mockModelsGenerateContent).not.toHaveBeenCalled();
  });

  it('falls back to gemini-4-hydrogen when primary lite model returns 503 high demand', async () => {
    const mockPlan = buildDemoActionPlan(
      PRESET_CITIES[0],
      SAMPLE_SEVERE_SCENARIO.fallbackMetrics,
      SAMPLE_SEVERE_SCENARIO.profile
    );

    mockInteractionsCreate
      .mockRejectedValueOnce(
        new Error(
          '503 {"error":{"code":503,"message":"This model is currently experiencing high demand.","status":"UNAVAILABLE"}}'
        )
      )
      .mockResolvedValueOnce({ output_text: JSON.stringify(mockPlan) });

    const res = await generatePersonalizedPlan({
      city: PRESET_CITIES[0],
      metrics: SAMPLE_SEVERE_SCENARIO.fallbackMetrics,
      profile: SAMPLE_SEVERE_SCENARIO.profile,
      apiKey: 'test-gemini-api-key-mock',
    });

    expect(mockInteractionsCreate).toHaveBeenCalledTimes(2);
    expect(mockInteractionsCreate.mock.calls[0][0].model).toBe('gemini-3.5-flash-lite');
    expect(mockInteractionsCreate.mock.calls[1][0].model).toBe('gemini-4-hydrogen');
    expect(res.mode).toBe('live');
    expect(res.modelUsed).toBe('gemini-4-hydrogen');
  });

  it('throws clean unavailable error when all fallback models return 503', async () => {
    mockInteractionsCreate.mockRejectedValue(new Error('503 UNAVAILABLE: high demand'));

    await expect(
      generatePersonalizedPlan({
        city: PRESET_CITIES[0],
        metrics: SAMPLE_SEVERE_SCENARIO.fallbackMetrics,
        profile: SAMPLE_SEVERE_SCENARIO.profile,
        apiKey: 'test-gemini-api-key-mock',
      })
    ).rejects.toMatchObject({
      isUnavailable: true,
      message: 'Gemini models are experiencing high demand — showing adaptive plan.',
    });

    expect(mockInteractionsCreate).toHaveBeenCalledTimes(2);
  });

  it('answers community smog assistant questions in Demo Mode and rejects empty sanitized input', async () => {
    await expect(
      askSmogAssistant({
        question: '<script>evil()</script>',
        city: PRESET_CITIES[0],
        metrics: SAMPLE_SEVERE_SCENARIO.fallbackMetrics,
        profile: SAMPLE_SEVERE_SCENARIO.profile,
        history: [],
        apiKey: '',
      })
    ).rejects.toThrow('Please enter a valid question.');

    const chatRes = await askSmogAssistant({
      question: 'Is it safe for my 4-year-old to play outside right now?',
      city: PRESET_CITIES[0],
      metrics: SAMPLE_SEVERE_SCENARIO.fallbackMetrics,
      profile: SAMPLE_SEVERE_SCENARIO.profile,
      history: [],
      apiKey: '',
    });

    expect(chatRes.mode).toBe('demo');
    expect(chatRes.answer).toContain('New Delhi');
    expect(chatRes.answer).toContain('348');
  });
});
