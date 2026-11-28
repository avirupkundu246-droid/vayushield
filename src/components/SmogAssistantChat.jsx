import { Bot, Loader2, MessageSquare, Send, User } from 'lucide-react';
import { useRef, useState } from 'react';
import { QUICK_ASK_PROMPTS, getAqiSeverity } from '../data/presets';
import { askSmogAssistant } from '../services/geminiService';
import { sanitizeUserText } from '../utils/sanitize';

export default function SmogAssistantChat({ city, metrics, profile, apiKey }) {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: `Hello! Ask me any question about outdoor safety, window sealing, masks, or clean-air habits in ${city.name}.`,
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
        ? `Free-tier rate limit reached — please retry in ${err.retryAfterSeconds || 45}s or switch to Built-in Guide.`
        : err?.message || 'Unable to reach Gemini right now. Please try again shortly.';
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
    <section
      aria-labelledby="advisor-qa-heading"
      className="flex flex-col overflow-hidden rounded-2xl border border-[#E4E4E7] bg-white shadow-xs"
    >
      {/* Header */}
      <div className="flex flex-col justify-between gap-2 border-b border-[#F4F4F5] px-5 py-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F0F7F2] text-[#1E5631]">
            <MessageSquare className="h-4.5 w-4.5" aria-hidden="true" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 id="advisor-qa-heading" className="text-base font-bold text-[#18181B]">
                Ask the Air Quality Advisor
              </h2>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${severity.badgeClass}`}
              >
                {city.name} • AQI {metrics?.aqi ?? '—'}
              </span>
            </div>
            <p className="text-xs text-[#52525B]">
              Answers tailored to your local air quality and household profile
            </p>
          </div>
        </div>
      </div>

      {/* Quick-Ask Prompts */}
      <div className="border-b border-[#F4F4F5] bg-[#FAF9F6] px-5 py-3">
        <p className="mb-2 text-[11px] font-semibold text-[#52525B]">Common questions:</p>
        <div className="flex flex-wrap gap-1.5">
          {QUICK_ASK_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => sendQuestion(prompt)}
              className="rounded-full border border-[#E4E4E7] bg-white px-3 py-1 text-xs font-medium text-[#18181B] transition hover:border-[#1E5631] hover:bg-[#F0F7F2] hover:text-[#1E5631]"
            >
              {prompt}
            </button>
          ))}
        </div>
      </div>

      {/* Conversation History */}
      <div
        ref={scrollRef}
        aria-live="polite"
        className="min-h-[300px] max-h-[420px] space-y-3.5 overflow-y-auto p-5"
      >
        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`flex items-start gap-2.5 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
          >
            <div
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                msg.role === 'user'
                  ? 'bg-[#1E5631] text-white'
                  : 'border border-[#E4E4E7] bg-[#F0F7F2] text-[#1E5631]'
              }`}
            >
              {msg.role === 'user' ? (
                <User className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Bot className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </div>
            <div
              className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-line ${
                msg.role === 'user'
                  ? 'bg-[#1E5631] text-white'
                  : 'border border-[#E4E4E7] bg-[#FAF9F6] text-[#18181B]'
              }`}
            >
              {msg.text}
            </div>
          </div>
        ))}

        {loading && (
          <div role="status" className="flex items-center gap-2 text-xs text-[#52525B]">
            <Loader2 className="h-4 w-4 animate-spin text-[#1E5631]" aria-hidden="true" />
            <span>Checking {city.name} air quality and household guidance...</span>
          </div>
        )}
      </div>

      {/* Input Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendQuestion(input);
        }}
        className="flex items-center gap-2 border-t border-[#E4E4E7] bg-[#FAF9F6] p-3"
      >
        <input
          type="text"
          value={input}
          maxLength={500}
          aria-label="Ask the Air Quality Advisor"
          onChange={(e) => setInput(e.target.value)}
          placeholder={`Ask a question about ${city.name} air quality...`}
          className="flex-1 rounded-xl border border-[#E4E4E7] bg-white px-3.5 py-2 text-sm text-[#18181B] placeholder-[#71717A] outline-none focus:border-[#1E5631]"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          aria-label="Send message"
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#1E5631] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#164225] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Send className="h-3.5 w-3.5" aria-hidden="true" />
          Ask
        </button>
      </form>
    </section>
  );
}
