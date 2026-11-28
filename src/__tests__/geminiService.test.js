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
      apiKey: 'AIzaSyTestKey1234567890',
    });

    expect(res.mode).toBe('live');
    expect(res.modelUsed).toBe('gemini-4-hydrogen');
    expect(res.plan.executiveSummary).toBe(mockPlan.executiveSummary);
    expect(mockInteractionsCreate).toHaveBeenCalledTimes(1);
  });

  it('does not double-retry models.generateContent when interactions.create hits 429', async () => {
    mockInteractionsCreate.mockRejectedValue(
      new Error('429 {"error":{"code":429,"status":"RESOURCE_EXHAUSTED","details":[{"retryDelay":"30s"}]}}')
    );

    await expect(
      generatePersonalizedPlan({
        city: PRESET_CITIES[0],
        metrics: SAMPLE_SEVERE_SCENARIO.fallbackMetrics,
        profile: SAMPLE_SEVERE_SCENARIO.profile,
        apiKey: 'AIzaSyTestKey1234567890',
      })
    ).rejects.toMatchObject({
      isRateLimit: true,
      retryAfterSeconds: 30,
      message: 'Free-tier rate limit reached — showing adaptive plan.',
    });

    expect(mockModelsGenerateContent).not.toHaveBeenCalled();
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
