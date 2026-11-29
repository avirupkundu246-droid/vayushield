/**
 * Safely reads a plain string value from localStorage with validation.
 *
 * @param key - localStorage key name.
 * @param fallback - Default value returned on error or invalid data.
 * @returns Validated stored string or fallback.
 */
export function readSafeStorageString(key: string, fallback = ''): string {
  try {
    const val = localStorage.getItem(key);
    return typeof val === 'string' ? val : fallback;
  } catch {
    return fallback;
  }
}

/**
 * Safely writes a string value to localStorage.
 *
 * @param key - localStorage key name.
 * @param value - String value to persist; empty strings remove the key.
 */
export function writeSafeStorageString(key: string, value: string): void {
  try {
    if (value) localStorage.setItem(key, value);
    else localStorage.removeItem(key);
  } catch {
    // Ignore storage quota or restricted context errors
  }
}

/**
 * Safely reads, parses, and schema-validates JSON from localStorage.
 *
 * @param key - localStorage key name.
 * @param validate - Schema validator returning valid T or null.
 * @param fallback - Default value returned when missing, malformed, or invalid.
 * @returns Validated parsed data or fallback.
 */
export function readSafeStorageJson<T>(
  key: string,
  validate: (parsed: unknown) => T | null,
  fallback: T
): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed: unknown = JSON.parse(raw);
    const validated = validate(parsed);
    return validated !== null ? validated : fallback;
  } catch {
    return fallback;
  }
}

/**
 * Safely serializes and writes JSON data to localStorage.
 *
 * @param key - localStorage key name.
 * @param value - Serializable payload to persist.
 */
export function writeSafeStorageJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or restricted context errors
  }
}
