import { Bot, Loader2, User } from 'lucide-react';
import type { ReactElement, RefObject } from 'react';
import type { ChatMessage } from '../types/vayuTypes';

export interface ChatMessagesListProps {
  messages: ChatMessage[];
  loading: boolean;
  cityName: string;
  scrollRef: RefObject<HTMLDivElement | null>;
}

/**
 * Scrollable conversation feed for the Air Quality Advisor chat.
 */
export default function ChatMessagesList({
  messages,
  loading,
  cityName,
  scrollRef,
}: ChatMessagesListProps): ReactElement {
  return (
    <div
      ref={scrollRef}
      aria-live="polite"
      className="min-h-[300px] max-h-[420px] space-y-3.5 overflow-y-auto p-5"
    >
      {messages.map((msg, idx) => {
        const isUser = msg.role === 'user';
        const avatarClass = isUser
          ? 'bg-[#1E5631] text-white'
          : 'border border-[#E4E4E7] bg-[#F0F7F2] text-[#1E5631]';
        const bubbleClass = isUser
          ? 'bg-[#1E5631] text-white'
          : 'border border-[#E4E4E7] bg-[#FAF9F6] text-[#18181B]';

        return (
          <div key={idx} className={`flex items-start gap-2.5 ${isUser ? 'flex-row-reverse' : ''}`}>
            <div
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${avatarClass}`}
            >
              {isUser ? (
                <User className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Bot className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </div>
            <div
              className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-line ${bubbleClass}`}
            >
              {msg.text}
            </div>
          </div>
        );
      })}

      {loading && (
        <div role="status" className="flex items-center gap-2 text-xs text-[#52525B]">
          <Loader2 className="h-4 w-4 animate-spin text-[#1E5631]" aria-hidden="true" />
          <span>Checking {cityName} air quality and household guidance...</span>
        </div>
      )}
    </div>
  );
}
