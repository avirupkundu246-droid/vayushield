import { MessageSquare, Send } from 'lucide-react';
import { type ReactElement, memo, useRef, useState } from 'react';
import { API_CONSTANTS, getAqiSeverity } from '../constants/airQualityConstants';
import { PRIMARY_BUTTON_CLASS, SECTION_ICON_WRAPPER_CLASS } from '../constants/uiClasses';
import { QUICK_ASK_PROMPTS } from '../data/presets';
import { GeminiServiceError, askSmogAssistant } from '../services/geminiService';
import type {
  AirQualityMetrics,
  ChatMessage,
  CityInfo,
  HouseholdProfile,
} from '../types/vayuTypes';
import { sanitizeUserText } from '../utils/sanitize';
import ChatMessagesList from './ChatMessagesList';

export interface SmogAssistantChatProps {
  city: CityInfo;
  metrics: AirQualityMetrics;
  profile: HouseholdProfile;
  apiKey: string;
}

function formatAssistantError(err: unknown): string {
  if (err instanceof GeminiServiceError && err.isRateLimit) {
    const waitSeconds = err.retryAfterSeconds || API_CONSTANTS.defaultRateLimitCooldownSec;
    return `Free-tier rate limit reached — please retry in ${waitSeconds}s or switch to Built-in Guide.`;
  }
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return 'Unable to reach Gemini right now. Please try again shortly.';
}

/**
 * Dedicated Q&A panel grounded in the active city's live AQI and household profile.
 */
function SmogAssistantChat({
  city,
  metrics,
  profile,
  apiKey,
}: SmogAssistantChatProps): ReactElement {
  const [input, setInput] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      text: `Hello! Ask me any question about outdoor safety, window sealing, masks, or clean-air habits in ${city.name}.`,
    },
  ]);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const severity = getAqiSeverity(metrics.aqi);

  const scrollToBottom = (): void => {
    setTimeout(() => {
      scrollRef.current?.scrollTo?.({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
    }, 50);
  };

  const sendQuestion = async (questionText: string): Promise<void> => {
    const trimmed = sanitizeUserText(questionText, API_CONSTANTS.maxChatPromptLength);
    if (!trimmed || loading) return;

    const updatedHistory: ChatMessage[] = [...messages, { role: 'user', text: trimmed }];
    setMessages(updatedHistory);
    setInput('');
    setLoading(true);
    scrollToBottom();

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
      setMessages((prev) => [...prev, { role: 'assistant', text: formatAssistantError(err) }]);
    } finally {
      setLoading(false);
      scrollToBottom();
    }
  };

  return (
    <section
      aria-labelledby="advisor-qa-heading"
      className="flex flex-col overflow-hidden rounded-2xl border border-[#E4E4E7] bg-white shadow-xs"
    >
      <div className="flex flex-col justify-between gap-2 border-b border-[#F4F4F5] px-5 py-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <div className={SECTION_ICON_WRAPPER_CLASS}>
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
                {city.name} • AQI {metrics.aqi}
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
              onClick={() => void sendQuestion(prompt)}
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
          void sendQuestion(input);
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
          className={`${PRIMARY_BUTTON_CLASS} disabled:cursor-not-allowed disabled:opacity-40`}
        >
          <Send className="h-3.5 w-3.5" aria-hidden="true" />
          Ask
        </button>
      </form>
    </section>
  );
}

export default memo(SmogAssistantChat);
