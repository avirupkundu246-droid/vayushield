import { API_CONSTANTS, UI_COPY } from '../constants/airQualityConstants';
import { GEMINI_FALLBACK_MODELS } from './geminiSchemas';

export interface GeminiServiceErrorOptions {
  isRateLimit?: boolean;
  isUnavailable?: boolean;
  retryAfterSeconds?: number;
}

/**
 * Structured error class for Gemini API calls carrying rate-limit and availability flags.
 */
export class GeminiServiceError extends Error {
  readonly isRateLimit: boolean;
  readonly isUnavailable: boolean;
  readonly retryAfterSeconds: number;

  constructor(
    message: string,
    {
      isRateLimit = false,
      isUnavailable = false,
      retryAfterSeconds = 0,
    }: GeminiServiceErrorOptions = {}
  ) {
    super(message);
    this.name = 'GeminiServiceError';
    this.isRateLimit = isRateLimit;
    this.isUnavailable = isUnavailable;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

function tryParseJsonFragment(raw: string): Record<string, unknown> | null {
  const jsonStart = raw.indexOf('{');
  if (jsonStart === -1) return null;
  try {
    const parsed: unknown = JSON.parse(raw.slice(jsonStart));
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

function extractRetryDelaySeconds(errObj: Record<string, unknown>, innerMessage: string): number {
  const details = Array.isArray(errObj.details) ? errObj.details : [];
  const retryInfo = details.find((item): item is Record<string, unknown> =>
    Boolean(
      item &&
      typeof item === 'object' &&
      typeof (item as Record<string, unknown>).retryDelay === 'string'
    )
  );
  const match = String(retryInfo?.retryDelay || innerMessage).match(/(\d+(?:\.\d+)?)\s*s\b/i);
  if (!match) return API_CONSTANTS.defaultRateLimitCooldownSec;
  return Math.max(API_CONSTANTS.minRateLimitCooldownSec, Math.ceil(Number(match[1])));
}

interface NormalizedErrorInfo {
  raw: string;
  errObj: Record<string, unknown>;
  code: number;
  statusStr: string;
  innerMessage: string;
}

function resolveErrorObject(parsedJson: Record<string, unknown> | null): Record<string, unknown> {
  const nested = parsedJson?.error;
  if (nested && typeof nested === 'object') return nested as Record<string, unknown>;
  return parsedJson || {};
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
}

function readFirstNumber(values: unknown[]): number {
  for (const val of values) {
    const num = Number(val);
    if (num > 0) return num;
  }
  return 0;
}

function extractErrorInfo(err: unknown): NormalizedErrorInfo {
  const raw = err instanceof Error ? err.message : String(err || '');
  const errObj = resolveErrorObject(tryParseJsonFragment(raw));
  const errRecord = asRecord(err);

  return {
    raw,
    errObj,
    code: readFirstNumber([errRecord.status, errRecord.code, errObj.code]),
    statusStr: String(errObj.status ?? errRecord.statusText ?? '').toUpperCase(),
    innerMessage: String(errObj.message ?? raw),
  };
}

function isRateLimitError(code: number, statusStr: string, raw: string): boolean {
  return (
    code === 429 ||
    statusStr.includes('RESOURCE_EXHAUSTED') ||
    /429|resource_exhausted|quota|rate.?limit/i.test(raw)
  );
}

function isUnavailableError(code: number, statusStr: string, raw: string): boolean {
  return (
    code === 503 ||
    statusStr.includes('UNAVAILABLE') ||
    /503|unavailable|high demand|overloaded|capacity/i.test(raw)
  );
}

function isAuthError(code: number, innerMessage: string): boolean {
  return (
    code === 401 ||
    code === 403 ||
    /api.?key|permission_denied|unauthenticated|invalid.*key/i.test(innerMessage)
  );
}

function buildFallbackError(innerMessage: string): GeminiServiceError {
  const cleanText = innerMessage.replace(/\s+/g, ' ').trim();
  const shortText = cleanText.length > 110 ? `${cleanText.slice(0, 107)}...` : cleanText;
  return new GeminiServiceError(
    shortText
      ? `Gemini unavailable (${shortText}) — showing adaptive plan.`
      : 'Gemini unavailable — showing adaptive plan.'
  );
}

/**
 * Parses Gemini SDK or HTTP error payloads into clean GeminiServiceError instances.
 *
 * @param err - Raw error thrown by @google/genai or fetch layer.
 * @returns Sanitized, structured error object.
 */
export function parseGeminiError(err: unknown): GeminiServiceError {
  if (err instanceof GeminiServiceError) return err;

  const { raw, errObj, code, statusStr, innerMessage } = extractErrorInfo(err);
  if (isRateLimitError(code, statusStr, raw)) {
    return new GeminiServiceError(UI_COPY.rateLimitBanner, {
      isRateLimit: true,
      retryAfterSeconds: extractRetryDelaySeconds(errObj, innerMessage),
    });
  }
  if (isUnavailableError(code, statusStr, raw)) {
    return new GeminiServiceError(UI_COPY.unavailableBanner, { isUnavailable: true });
  }
  if (isAuthError(code, innerMessage)) {
    return new GeminiServiceError(UI_COPY.authErrorBanner);
  }
  return buildFallbackError(innerMessage);
}

/**
 * Executes a Gemini invocation across GEMINI_FALLBACK_MODELS on 503/high-demand errors.
 *
 * @param tryModel - Async executor receiving a model name.
 * @returns Result from the first succeeding model.
 */
export async function runWithModelFallback<T>(
  tryModel: (modelName: string) => Promise<T>
): Promise<T> {
  let lastError: GeminiServiceError | null = null;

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
