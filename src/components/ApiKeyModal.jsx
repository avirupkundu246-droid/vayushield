import { KeyRound, ShieldCheck, Sparkles, X } from 'lucide-react';
import { useState } from 'react';
import { API_CONSTANTS } from '../constants/airQualityConstants';
import { GEMINI_MODEL } from '../services/geminiSchemas';

/**
 * Modal dialog allowing users to configure a browser-local Gemini API key or use Built-in Guide mode.
 *
 * @param {{isOpen: boolean, onClose: () => void, apiKey: string, onSaveKey: (key: string) => void, envHasKey: boolean}} props - Component props.
 * @returns {import('react').ReactElement | null} Modal dialog or null when closed.
 */
export default function ApiKeyModal({ isOpen, onClose, apiKey, onSaveKey, envHasKey }) {
  const [draft, setDraft] = useState(apiKey || '');

  if (!isOpen) return null;

  /** @param {import('react').FormEvent<HTMLFormElement>} e */
  const handleSubmit = (e) => {
    e.preventDefault();
    onSaveKey(draft.trim());
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="api-key-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#18181B]/40 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-md rounded-2xl border border-[#E4E4E7] bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F0F7F2] text-[#1E5631]">
              <KeyRound className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 id="api-key-modal-title" className="text-lg font-semibold text-[#18181B]">
                Gemini API Configuration
              </h2>
              <p className="text-xs text-[#52525B]">
                Optional live personalization via{' '}
                <code className="font-semibold text-[#1E5631]">{GEMINI_MODEL}</code>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#52525B] transition hover:bg-[#F4F4F5] hover:text-[#18181B]"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {envHasKey && (
            <div className="flex items-center gap-2 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-2 text-xs text-[#065F46]">
              <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                <code>VITE_GEMINI_API_KEY</code> is configured in your environment. You can override
                it below or leave blank to use it.
              </span>
            </div>
          )}

          <div>
            <label
              htmlFor="gemini-api-key-input"
              className="mb-1.5 block text-xs font-semibold text-[#18181B]"
            >
              Google AI Studio API Key (saved only in this browser)
            </label>
            <input
              id="gemini-api-key-input"
              type="password"
              value={draft}
              maxLength={API_CONSTANTS.maxApiKeyLength}
              aria-describedby="gemini-key-help"
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Enter your Gemini API key"
              className="w-full rounded-xl border border-[#E4E4E7] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#18181B] placeholder-[#71717A] outline-none transition focus:border-[#1E5631] focus:bg-white"
            />
            <p id="gemini-key-help" className="mt-2 text-xs leading-relaxed text-[#52525B]">
              No key? Leave blank to use VayuShield&apos;s built-in health guide alongside live
              Open-Meteo air quality data.
            </p>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            {apiKey && (
              <button
                type="button"
                onClick={() => {
                  setDraft('');
                  onSaveKey('');
                  onClose();
                }}
                className="rounded-xl border border-[#E4E4E7] bg-[#FAF9F6] px-3.5 py-2 text-xs font-semibold text-[#52525B] transition hover:text-[#18181B]"
              >
                Use Built-in Guide
              </button>
            )}
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#1E5631] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#164225]"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Save &amp; Apply
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
