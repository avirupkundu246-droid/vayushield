import { API_CONSTANTS, UI_COPY } from '../constants/airQualityConstants';
import { GEMINI_FALLBACK_MODELS } from './geminiSchemas';

/**
 * Structured error class for Gemini API calls carrying rate-limit and availability flags.
 */
export class GeminiServiceError extends Error {
  /**
   * @param {string} message - Human-readable error message.
   * @param {{isRateLimit?: boolean, isUnavailable?: boolean, retryAfterSeconds?: number}} [options] - Error metadata.
   */
  constructor(message, { isRateLimit = false, isUnavailable = false, retryAfterSeconds = 0 } = {}) {
    super(message);
    this.name = 'GeminiServiceError';
    this.isRateLimit = isRateLimit;
    this.isUnavailable = isUnavailable;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

/**
 * Parses Gemini SDK or HTTP error payloads into clean GeminiServiceError instances.
 *
 * @param {unknown} err - Raw error thrown by @google/genai or fetch layer.
 * @returns {GeminiServiceError} Sanitized, structured error object.
 */
export function parseGeminiError(err) {
  if (err instanceof GeminiServiceError) return err;

  const raw = String(err instanceof Error ? err.message : err || '');
  let parsedJson = null;

  const jsonStart = raw.indexOf('{');
  if (jsonStart !== -1) {
    try {
      parsedJson = JSON.parse(raw.slice(jsonStart));
    } catch {
      parsedJson = null;
    }
  }

  const errObj = parsedJson?.error || parsedJson;
  const errRecord = /** @type {Record<string, any>} */ (err && typeof err === 'object' ? err : {});
  const code = Number(errRecord.status || errRecord.code || errObj?.code || 0);
  const statusStr = String(errObj?.status || errRecord.statusText || '').toUpperCase();
  const innerMessage = String(errObj?.message || raw);

  if (
    code === 429 ||
    statusStr.includes('RESOURCE_EXHAUSTED') ||
    /429|resource_exhausted|quota|rate.?limit/i.test(raw)
  ) {
    let retryAfterSeconds = API_CONSTANTS.defaultRateLimitCooldownSec;
    const details = Array.isArray(errObj?.details) ? errObj.details : [];
    const retryInfo = details.find(
      (/** @type {Record<string, any>} */ d) => typeof d?.retryDelay === 'string'
    );
    const match = String(retryInfo?.retryDelay || innerMessage).match(/(\d+(?:\.\d+)?)\s*s\b/i);
    if (match) {
      retryAfterSeconds = Math.max(
        API_CONSTANTS.minRateLimitCooldownSec,
        Math.ceil(Number(match[1]))
      );
    }
    return new GeminiServiceError(UI_COPY.rateLimitBanner, {
      isRateLimit: true,
      retryAfterSeconds,
    });
  }

  if (
    code === 503 ||
    statusStr.includes('UNAVAILABLE') ||
    /503|unavailable|high demand|overloaded|capacity/i.test(raw)
  ) {
    return new GeminiServiceError(UI_COPY.unavailableBanner, { isUnavailable: true });
  }

  if (
    code === 401 ||
    code === 403 ||
    /api.?key|permission_denied|unauthenticated|invalid.*key/i.test(innerMessage)
  ) {
    return new GeminiServiceError(UI_COPY.authErrorBanner);
  }

  const cleanText = innerMessage.replace(/\s+/g, ' ').trim();
  const shortText = cleanText.length > 110 ? `${cleanText.slice(0, 107)}...` : cleanText;
  return new GeminiServiceError(
    shortText
      ? `Gemini unavailable (${shortText}) — showing adaptive plan.`
      : 'Gemini unavailable — showing adaptive plan.'
  );
}

/**
 * Executes a Gemini invocation across GEMINI_FALLBACK_MODELS on 503/high-demand errors.
 *
 * @template T
 * @param {(modelName: string) => Promise<T>} tryModel - Async executor receiving a model name.
 * @returns {Promise<T>} Result from the first succeeding model.
 */
export async function runWithModelFallback(tryModel) {
  let lastError = null;

  for (const modelName of GEMINI_FALLBACK_MODELS) {
    try {
      return await tryModel(modelName);
    } catch (err) {
      const parsed = parseGeminiError(err);
      if (parsed.isRateLimit) throw parsed;
      if (parsed.isUnavailable) {
        lastError = parsed;
        continue;
      }
      throw parsed;
    }
  }

  throw lastError || new GeminiServiceError(UI_COPY.unavailableBanner, { isUnavailable: true });
}
