import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PRESET_CITIES, SAMPLE_SEVERE_SCENARIO } from '../data/presets';

const mockInteractionsCreate = vi.fn();
const mockModelsGenerateContent = vi.fn();

vi.mock('@google/genai', () => ({
  GoogleGenAI: class MockGoogleGenAI {
    interactions = { create: mockInteractionsCreate };
    models = { generateContent: mockModelsGenerateContent };
  },
}));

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

  it('parses 429, 503, 401/403, malformed JSON, and plain errors cleanly', () => {
    const raw429 = new Error(
      '429 {"error":{"code":429,"message":"Quota exceeded.","status":"RESOURCE_EXHAUSTED","details":[{"@type":"type.googleapis.com/google.rpc.RetryInfo","retryDelay":"43s"}]}}'
    );
    const parsed429 = parseGeminiError(raw429);
    expect(parsed429).toBeInstanceOf(GeminiServiceError);
    expect(parsed429.isRateLimit).toBe(true);
    expect(parsed429.retryAfterSeconds).toBe(43);

    const parsedFallback429 = parseGeminiError(new Error('RESOURCE_EXHAUSTED: rate limit'));
    expect(parsedFallback429.retryAfterSeconds).toBe(45);

    const parsedAuth = parseGeminiError({ status: 401, message: 'API_KEY_INVALID' });
    expect(parsedAuth.message).toContain('Invalid or unauthorized Gemini API key');

    const parsedBadJson = parseGeminiError(new Error('Bad {not-valid-json'));
    expect(parsedBadJson.message).toContain('Gemini unavailable');

    const parsedEmpty = parseGeminiError('');
    expect(parsedEmpty.message).toBe('Gemini unavailable — showing adaptive plan.');
  });

  it('personalizes built-in plans across housing, cooking fuel, budget tier, and AQI severity', () => {
    const zeroCostHighRise = buildDemoActionPlan(
      PRESET_CITIES[1],
      { aqi: 42, pm25: 10.5, pm10: 22.0, no2: 14.0, o3: 24 },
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
      { aqi: 348, pm25: 214.6, pm10: 318.2, no2: 68.4, o3: 32 },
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
    expect(mockInteractionsCreate).not.toHaveBeenCalled();
  });

  it('parses structured JSON schema output and falls back cleanly on malformed JSON', async () => {
    const mockPlan = buildDemoActionPlan(
      PRESET_CITIES[0],
      SAMPLE_SEVERE_SCENARIO.fallbackMetrics,
      SAMPLE_SEVERE_SCENARIO.profile
    );

    mockInteractionsCreate.mockResolvedValueOnce({ output_text: JSON.stringify(mockPlan) });
    const res = await generatePersonalizedPlan({
      city: PRESET_CITIES[0],
      metrics: SAMPLE_SEVERE_SCENARIO.fallbackMetrics,
      profile: SAMPLE_SEVERE_SCENARIO.profile,
      apiKey: 'test-gemini-api-key-mock',
    });
    expect(res.mode).toBe('live');
    expect(res.modelUsed).toBe('gemini-3.5-flash-lite');

    mockInteractionsCreate.mockResolvedValueOnce({ output_text: '{malformed-json' });
    mockModelsGenerateContent.mockResolvedValueOnce({ text: JSON.stringify(mockPlan) });
    const fallbackRes = await generatePersonalizedPlan({
      city: PRESET_CITIES[0],
      metrics: SAMPLE_SEVERE_SCENARIO.fallbackMetrics,
      profile: SAMPLE_SEVERE_SCENARIO.profile,
      apiKey: 'test-gemini-api-key-mock',
    });
    expect(fallbackRes.mode).toBe('live');
    expect(mockModelsGenerateContent).toHaveBeenCalledTimes(1);

    mockInteractionsCreate.mockResolvedValueOnce({ output_text: '{bad' });
    mockModelsGenerateContent.mockResolvedValueOnce({ text: '{still-bad' });
    await expect(
      generatePersonalizedPlan({
        city: PRESET_CITIES[0],
        metrics: SAMPLE_SEVERE_SCENARIO.fallbackMetrics,
        profile: SAMPLE_SEVERE_SCENARIO.profile,
        apiKey: 'test-gemini-api-key-mock',
      })
    ).rejects.toBeInstanceOf(GeminiServiceError);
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

  it('falls back to gemini-4-hydrogen on 503 and surfaces unavailable error if all models return 503', async () => {
    const mockPlan = buildDemoActionPlan(
      PRESET_CITIES[0],
      SAMPLE_SEVERE_SCENARIO.fallbackMetrics,
      SAMPLE_SEVERE_SCENARIO.profile
    );

    mockInteractionsCreate
      .mockRejectedValueOnce(new Error('503 {"error":{"code":503,"status":"UNAVAILABLE"}}'))
      .mockResolvedValueOnce({ output_text: JSON.stringify(mockPlan) });

    const res = await generatePersonalizedPlan({
      city: PRESET_CITIES[0],
      metrics: SAMPLE_SEVERE_SCENARIO.fallbackMetrics,
      profile: SAMPLE_SEVERE_SCENARIO.profile,
      apiKey: 'test-gemini-api-key-mock',
    });
    expect(res.modelUsed).toBe('gemini-4-hydrogen');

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
  });

  it('answers advisor questions via interactions API, history context, and Demo Mode', async () => {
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

    mockInteractionsCreate.mockResolvedValueOnce({ output_text: 'Keep windows sealed now.' });
    const liveChat = await askSmogAssistant({
      question: 'Should we ventilate?',
      city: PRESET_CITIES[0],
      metrics: SAMPLE_SEVERE_SCENARIO.fallbackMetrics,
      profile: SAMPLE_SEVERE_SCENARIO.profile,
      history: [
        { role: 'user', text: 'Hi' },
        { role: 'assistant', text: 'Hello' },
      ],
      apiKey: 'test-key',
    });
    expect(liveChat.mode).toBe('live');
    expect(liveChat.answer).toBe('Keep windows sealed now.');
  });
});
