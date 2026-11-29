import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  readSafeStorageJson,
  readSafeStorageString,
  writeSafeStorageJson,
  writeSafeStorageString,
} from '../utils/storage';

describe('Safe Storage Utilities', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns fallback on malformed JSON or failed schema validation', () => {
    localStorage.setItem('broken_json', '{bad-json');
    expect(readSafeStorageJson('broken_json', (d) => d, { ok: false })).toEqual({ ok: false });

    localStorage.setItem('invalid_schema', JSON.stringify({ ids: 'not-an-array' }));
    const result = readSafeStorageJson<unknown[]>(
      'invalid_schema',
      (d) => {
        if (!d || typeof d !== 'object') return null;
        const rec = d as Record<string, unknown>;
        return Array.isArray(rec.ids) ? rec.ids : null;
      },
      ['default']
    );
    expect(result).toEqual(['default']);
  });

  it('handles localStorage exceptions gracefully without throwing', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('SecurityError');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new Error('SecurityError');
    });

    expect(readSafeStorageString('any', 'fallback')).toBe('fallback');
    expect(readSafeStorageJson('any', (d) => d, [1, 2])).toEqual([1, 2]);
    expect(() => writeSafeStorageString('any', 'val')).not.toThrow();
    expect(() => writeSafeStorageString('any', '')).not.toThrow();
    expect(() => writeSafeStorageJson('any', { a: 1 })).not.toThrow();
  });
});
