import { Bot, ChevronDown, ChevronUp, Loader2, MessageSquare, Send, Sparkles, User } from 'lucide-react';
import { useRef, useState } from 'react';
import { QUICK_ASK_PROMPTS, getAqiSeverity } from '../data/presets';
import { askSmogAssistant } from '../services/geminiService';
import { sanitizeUserText } from '../utils/sanitize';

export default function SmogAssistantChat({ city, metrics, profile, apiKey }) {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: `Hi! I'm your VayuShield Community Smog Assistant. Ask me anything about outdoor safety, budget window sealing, masks, or clean-air routines for ${city.name}.`,
    },
  ]);

  const scrollRef = useRef(null);
  const severity = getAqiSeverity(metrics?.aqi ?? 0);

  const sendQuestion = async (questionText) => {
    const trimmed = sanitizeUserText(questionText, 500);
    if (!trimmed || loading) return;

    const userMsg = { role: 'user', text: trimmed };
    const updatedHistory = [...messages, userMsg];
    setMessages(updatedHistory);
    setInput('');
    setLoading(true);
    setIsOpen(true);

    setTimeout(() => {
      scrollRef.current?.scrollTo?.({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
    }, 50);

    try {
      const res = await askSmogAssistant({
        question: trimmed,
        city,
        metrics,
        profile,
        history: updatedHistory,
        apiKey,
      });
      setMessages((prev) => [...prev, { role: 'assistant', text: res.answer, mode: res.mode }]);
    } catch (err) {
      const msg = err?.isRateLimit
        ? `Free-tier rate limit reached — please retry in ${err.retryAfterSeconds || 45}s or switch to Demo Mode.`
        : err?.message || 'Unable to reach Gemini right now. Please try again shortly or switch to Demo Mode.';
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: msg,
        },
      ]);
    } finally {
      setLoading(false);
      setTimeout(() => {
        scrollRef.current?.scrollTo?.({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
      }, 60);
    }
  };

  return (
    <aside
      aria-label="Community Smog Assistant"
      className="fixed right-4 bottom-4 left-4 z-40 mx-auto max-w-4xl lg:right-6 lg:left-auto lg:w-[460px]"
    >
      <div className="overflow-hidden rounded-2xl border border-slate-700/90 bg-slate-900/95 shadow-2xl shadow-black/60 backdrop-blur-xl">
        {/* Drawer Header / Bottom Tab Bar */}
        <button
          type="button"
          aria-expanded={isOpen}
          aria-controls="smog-assistant-panel"
          aria-label={isOpen ? 'Collapse Community Smog Assistant' : 'Expand Community Smog Assistant'}
          onClick={() => setIsOpen((prev) => !prev)}
          className="flex w-full items-center justify-between gap-3 bg-slate-900 px-4 py-3 text-left transition hover:bg-slate-800/80"
        >
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
              <MessageSquare className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-white sm:text-sm">
                  Community Smog Assistant
                </span>
                <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${severity.badgeClass}`}>
                  {city.name} • AQI {metrics?.aqi ?? '—'}
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Context-aware Q&A synced to your household profile
              </p>
            </div>
          </div>
          {isOpen ? (
            <ChevronDown className="h-5 w-5 text-slate-400" />
          ) : (
            <ChevronUp className="h-5 w-5 text-emerald-400" />
          )}
        </button>

        {/* Quick-ask bar visible when collapsed too on larger screens, or inside drawer */}
        {isOpen && (
          <div id="smog-assistant-panel" className="border-t border-slate-800">
            {/* Quick-ask suggestions */}
            <div className="flex gap-1.5 overflow-x-auto border-b border-slate-800/80 bg-slate-950/60 px-3 py-2">
              {QUICK_ASK_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => sendQuestion(prompt)}
                  className="shrink-0 rounded-full border border-slate-700/80 bg-slate-900 px-2.5 py-1 text-[11px] text-slate-200 transition hover:border-emerald-500/50 hover:text-emerald-200"
                >
                  {prompt}
                </button>
              ))}
            </div>

            {/* Messages */}
            <div ref={scrollRef} aria-live="polite" className="max-h-72 space-y-3 overflow-y-auto p-3.5">
              {messages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`flex items-start gap-2.5 ${msg.role === 'user' ? 'flex-row-reverse' : ''
                    }`}
                >
                  <div
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${msg.role === 'user'
                      ? 'bg-sky-500/20 text-sky-300'
                      : 'bg-emerald-500/15 text-emerald-400'
                      }`}
                  >
                    {msg.role === 'user' ? (
                      <User className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <Bot className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                  </div>
                  <div
                    className={`max-w-[85%] rounded-xl px-3 py-2 text-xs leading-relaxed whitespace-pre-line ${msg.role === 'user'
                      ? 'bg-sky-500/15 text-sky-100'
                      : 'border border-slate-800 bg-slate-950/80 text-slate-200'
                      }`}
                  >
                    {msg.text}
                  </div>
                </div>
              ))}

              {loading && (
                <div role="status" className="flex items-center gap-2 text-xs text-slate-300">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-400" aria-hidden="true" />
                  <span>Analyzing {city.name} live AQI & household profile...</span>
                </div>
              )}
            </div>

            {/* Input Form */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendQuestion(input);
              }}
              className="flex items-center gap-2 border-t border-slate-800 bg-slate-950/90 p-2.5"
            >
              <Sparkles className="ml-1 h-4 w-4 shrink-0 text-emerald-400/70" aria-hidden="true" />
              <input
                type="text"
                value={input}
                maxLength={500}
                aria-label="Ask the Community Smog Assistant"
                onChange={(e) => setInput(e.target.value)}
                placeholder={`Ask about ${city.name} smog safety...`}
                className="flex-1 bg-transparent text-xs text-white placeholder-slate-400 outline-none"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500 text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-40"
                aria-label="Send message"
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </form>
          </div>
        )}
      </div>
    </aside>
  );
}
