/**
 * Safely reads a plain string value from localStorage with validation.
 *
 * @param {string} key - localStorage key name.
 * @param {string} [fallback=''] - Default value returned on error or invalid data.
 * @returns {string} Validated stored string or fallback.
 */
export function readSafeStorageString(key, fallback = '') {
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
 * @param {string} key - localStorage key name.
 * @param {string} value - String value to persist; empty strings remove the key.
 * @returns {void}
 */
export function writeSafeStorageString(key, value) {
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
 * @template T
 * @param {string} key - localStorage key name.
 * @param {(parsed: unknown) => T | null} validate - Schema validator returning valid T or null.
 * @param {T} fallback - Default value returned when missing, malformed, or invalid.
 * @returns {T} Validated parsed data or fallback.
 */
export function readSafeStorageJson(key, validate, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    const validated = validate(parsed);
    return validated !== null ? validated : fallback;
  } catch {
    return fallback;
  }
}

/**
 * Safely serializes and writes JSON data to localStorage.
 *
 * @param {string} key - localStorage key name.
 * @param {unknown} value - Serializable payload to persist.
 * @returns {void}
 */
export function writeSafeStorageJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or restricted context errors
  }
}
