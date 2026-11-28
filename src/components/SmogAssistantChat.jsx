import { MessageSquare, Send } from 'lucide-react';
import { memo, useRef, useState } from 'react';
import { API_CONSTANTS, getAqiSeverity } from '../constants/airQualityConstants';
import { QUICK_ASK_PROMPTS } from '../data/presets';
import { askSmogAssistant } from '../services/geminiService';
import { sanitizeUserText } from '../utils/sanitize';
import ChatMessagesList from './ChatMessagesList';

/**
 * Dedicated Q&A panel grounded in the active city's live AQI and household profile.
 *
 * @param {{city: import('../types/vayuTypes').CityInfo, metrics: import('../types/vayuTypes').AirQualityMetrics, profile: import('../types/vayuTypes').HouseholdProfile, apiKey: string}} props - Component props.
 * @returns {import('react').ReactElement} Advisor chat panel.
 */
function SmogAssistantChat({ city, metrics, profile, apiKey }) {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: `Hello! Ask me any question about outdoor safety, window sealing, masks, or clean-air habits in ${city.name}.`,
    },
  ]);

  const scrollRef = useRef(/** @type {HTMLDivElement | null} */ (null));
  const severity = getAqiSeverity(metrics?.aqi ?? 0);

  /** @param {string} questionText */
  const sendQuestion = async (questionText) => {
    const trimmed = sanitizeUserText(questionText, API_CONSTANTS.maxChatPromptLength);
    if (!trimmed || loading) return;

    const updatedHistory = [...messages, { role: 'user', text: trimmed }];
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
      const errObj = /** @type {any} */ (err);
      const msg = errObj?.isRateLimit
        ? `Free-tier rate limit reached — please retry in ${errObj.retryAfterSeconds || API_CONSTANTS.defaultRateLimitCooldownSec}s or switch to Built-in Guide.`
        : errObj?.message || 'Unable to reach Gemini right now. Please try again shortly.';
      setMessages((prev) => [...prev, { role: 'assistant', text: msg }]);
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

      <ChatMessagesList
        messages={messages}
        loading={loading}
        cityName={city.name}
        scrollRef={scrollRef}
      />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendQuestion(input);
        }}
        className="flex items-center gap-2 border-t border-[#E4E4E7] bg-[#FAF9F6] p-3"
      >
        <label htmlFor="advisor-question-input" className="sr-only">
          Your air quality question
        </label>
        <input
          id="advisor-question-input"
          type="text"
          value={input}
          maxLength={API_CONSTANTS.maxChatPromptLength}
          aria-describedby="advisor-input-hint"
          onChange={(e) => setInput(e.target.value)}
          placeholder={`Ask a question about ${city.name} air quality...`}
          className="flex-1 rounded-xl border border-[#E4E4E7] bg-white px-3.5 py-2 text-sm text-[#18181B] placeholder-[#71717A] outline-none focus:border-[#1E5631]"
        />
        <span id="advisor-input-hint" className="sr-only">
          Enter up to {API_CONSTANTS.maxChatPromptLength} characters to ask about local smog safety.
        </span>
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

export default memo(SmogAssistantChat);
