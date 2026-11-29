import { GoogleGenAI } from '@google/genai';
import { API_CONSTANTS, UI_COPY, getAqiSeverity } from '../constants/airQualityConstants';
import type {
  ActionPlan,
  AirQualityMetrics,
  ChatMessage,
  CityInfo,
  HouseholdProfile,
} from '../types/vayuTypes';
import { sanitizeUserText } from '../utils/sanitize';
import { buildDemoChatAnswer } from './demoChatBuilder';
import { buildDemoActionPlan } from './demoPlanBuilder';
import { GeminiServiceError, parseGeminiError, runWithModelFallback } from './geminiErrors';
import {
  ACTION_PLAN_SCHEMA,
  GEMINI_FALLBACK_MODELS,
  GEMINI_MODEL,
  describeProfile,
} from './geminiSchemas';

export {
  ACTION_PLAN_SCHEMA,
  GEMINI_FALLBACK_MODELS,
  GEMINI_MODEL,
  GeminiServiceError,
  buildDemoActionPlan,
  buildDemoChatAnswer,
  parseGeminiError,
};

export interface GeneratePlanResult {
  plan: ActionPlan;
  mode: 'live' | 'demo';
  modelUsed: string;
}

export interface AskAssistantResult {
  answer: string;
  mode: 'live' | 'demo';
  modelUsed?: string;
}

/**
 * Resolves the active Gemini API key from user input or VITE_GEMINI_API_KEY env var.
 *
 * @param userKey - Optional API key entered by the user in the modal.
 * @returns Sanitized API key or empty string when running in Built-in Guide mode.
 */
export function getActiveApiKey(userKey?: string): string {
  const sanitized = sanitizeUserText(userKey || '', API_CONSTANTS.maxApiKeyLength);
  if (sanitized) return sanitized;
  return sanitizeUserText(
    String(import.meta.env.VITE_GEMINI_API_KEY || ''),
    API_CONSTANTS.maxApiKeyLength
  );
}

/**
 * Generates a structured, household-tailored smog action plan using Gemini with
 * automatic fallback across GEMINI_FALLBACK_MODELS on 503/high-demand errors.
 *
 * @param params - Request parameters.
 * @returns Plan payload and metadata.
 */
export async function generatePersonalizedPlan({
  city,
  metrics,
  profile,
  apiKey,
}: {
  city: CityInfo;
  metrics: AirQualityMetrics;
  profile: HouseholdProfile;
  apiKey?: string;
}): Promise<GeneratePlanResult> {
  const resolvedKey = getActiveApiKey(apiKey);
  if (!resolvedKey) {
    return {
      plan: buildDemoActionPlan(city, metrics, profile),
      mode: 'demo',
      modelUsed: UI_COPY.builtInModelLabel,
    };
  }

  const ai = new GoogleGenAI({ apiKey: resolvedKey });
  const severity = getAqiSeverity(metrics.aqi);
  const { familyLabels, housingLabel, commuteLabel, fuelLabel, budgetLabel } =
    describeProfile(profile);
  const systemInstruction =
    'You are VayuShield, an expert environmental health specialist. Provide hyper-practical, budget-accurate guidance for severe urban smog. Never use vague platitudes.';
  const prompt = `Generate a personalized urban smog protection and sustainability plan for:
- City: ${city.name}, ${city.country || ''}
- Live Air Quality: US AQI ${metrics.aqi} (${severity.label}), PM2.5 ${metrics.pm25} µg/m³, PM10 ${metrics.pm10} µg/m³, NO2 ${metrics.no2} µg/m³
- Vulnerable Household Members: ${familyLabels}
- Housing: ${housingLabel} | Commute: ${commuteLabel} | Cooking: ${fuelLabel} | Budget: ${budgetLabel}
Return strictly valid JSON matching the requested schema.`;

  return runWithModelFallback(async (modelName) => {
    try {
      const interaction = await ai.interactions.create({
        model: modelName,
        input: prompt,
        system_instruction: systemInstruction,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: ACTION_PLAN_SCHEMA,
        } as unknown as Record<string, unknown>,
      });
      return {
        plan: JSON.parse(interaction.output_text || '') as ActionPlan,
        mode: 'live',
        modelUsed: modelName,
      };
    } catch (interactionErr) {
      const parsedErr = parseGeminiError(interactionErr);
      if (parsedErr.isRateLimit || parsedErr.isUnavailable) throw parsedErr;

      const response = await ai.models.generateContent({
        model: modelName,
        contents: prompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseJsonSchema: ACTION_PLAN_SCHEMA,
        },
      });
      return {
        plan: JSON.parse(response.text || '') as ActionPlan,
        mode: 'live',
        modelUsed: modelName,
      };
    }
  });
}

/**
 * Answers a user question in the Air Quality Advisor grounded in live AQI and household context.
 *
 * @param params - Query parameters.
 * @returns Advisor reply.
 */
export async function askSmogAssistant({
  question,
  city,
  metrics,
  profile,
  history,
  apiKey,
}: {
  question: string;
  city: CityInfo;
  metrics: AirQualityMetrics;
  profile: HouseholdProfile;
  history?: ChatMessage[];
  apiKey?: string;
}): Promise<AskAssistantResult> {
  const cleanQuestion = sanitizeUserText(question, API_CONSTANTS.maxChatPromptLength);
  if (!cleanQuestion) throw new GeminiServiceError('Please enter a valid question.');

  const resolvedKey = getActiveApiKey(apiKey);
  if (!resolvedKey) {
    return { answer: buildDemoChatAnswer(cleanQuestion, city, metrics, profile), mode: 'demo' };
  }

  const ai = new GoogleGenAI({ apiKey: resolvedKey });
  const severity = getAqiSeverity(metrics.aqi);
  const { familyLabels, housingLabel, commuteLabel, fuelLabel, budgetLabel } =
    describeProfile(profile);
  const systemInstruction = `You are VayuShield Community Smog Assistant. Answer concisely (<150 words) using bullet points grounded in LIVE data:
- Location: ${sanitizeUserText(city.name, 80)}, ${sanitizeUserText(city.country || '', 80)} | AQI: ${metrics.aqi} (${severity.label}) | PM2.5: ${metrics.pm25} µg/m³ | PM10: ${metrics.pm10} µg/m³
- Household: ${familyLabels} | Housing: ${housingLabel} | Commute: ${commuteLabel} | Cooking: ${fuelLabel} | Budget: ${budgetLabel}`;

  const recentHistory = (history || [])
    .slice(-6)
    .map(
      (msg) =>
        `${msg.role === 'user' ? 'User' : 'Assistant'}: ${sanitizeUserText(msg.text, API_CONSTANTS.maxChatPromptLength)}`
    )
    .join('\n');
  const inputPrompt = recentHistory ? `${recentHistory}\nUser: ${cleanQuestion}` : cleanQuestion;

  return runWithModelFallback(async (modelName) => {
    try {
      const interaction = await ai.interactions.create({
        model: modelName,
        input: inputPrompt,
        system_instruction: systemInstruction,
        store: false,
      });
      return {
        answer: interaction.output_text || 'Unable to generate response.',
        mode: 'live',
        modelUsed: modelName,
      };
    } catch (err) {
      const parsedErr = parseGeminiError(err);
      if (parsedErr.isRateLimit || parsedErr.isUnavailable) throw parsedErr;

      const response = await ai.models.generateContent({
        model: modelName,
        contents: inputPrompt,
        config: { systemInstruction },
      });
      return {
        answer: response.text || 'Unable to generate response.',
        mode: 'live',
        modelUsed: modelName,
      };
    }
  });
}
