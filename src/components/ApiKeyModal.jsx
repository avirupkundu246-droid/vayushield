import { KeyRound, ShieldCheck, Sparkles, X } from 'lucide-react';
import { useState } from 'react';

export default function ApiKeyModal({ isOpen, onClose, apiKey, onSaveKey, envHasKey }) {
  const [draft, setDraft] = useState(apiKey || '');

  if (!isOpen) return null;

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
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-700/80 bg-slate-900 p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
              <KeyRound className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 id="api-key-modal-title" className="text-lg font-semibold text-white">
                Gemini API Configuration
              </h2>
              <p className="text-xs text-slate-400">
                Powers live structured plans & Q&A via <code className="text-emerald-300">gemini-4-hydrogen</code>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {envHasKey && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span>
                <code>VITE_GEMINI_API_KEY</code> is already configured in your environment. You can override it below or leave blank to use it.
              </span>
            </div>
          )}

          <div>
            <label htmlFor="gemini-api-key-input" className="mb-1.5 block text-xs font-medium text-slate-300">
              Google AI Studio API Key (stored locally in browser)
            </label>
            <input
              id="gemini-api-key-input"
              type="password"
              value={draft}
              maxLength={120}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="AIzaSy..."
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-400 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
            />
            <p className="mt-2 text-xs leading-relaxed text-slate-400">
              No key? Leave it blank to use VayuShield&apos;s built-in{' '}
              <span className="font-medium text-slate-200">Adaptive Demo Mode</span> with live Open-Meteo AQI data.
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
                className="rounded-xl border border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-300 transition hover:bg-slate-800"
              >
                Use Demo Mode
              </button>
            )}
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Save & Apply
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
