import { type FormEvent, useEffect, useRef, useState } from 'react';
import { MessageCircle, Send, X } from 'lucide-react';
import type { ChatMessage } from '../lib/types';

const QUICK_REPLIES = ['Ready! ✳', '✌️', '😄', '❤️', 'One more?', 'So cute!'];

interface ChatRoomProps {
  partnerName: string;
  messages: ChatMessage[];
  partnerTyping: boolean;
  onSendMessage: (text: string) => void;
  onTypingChange: (isTyping: boolean) => void;
  onClose?: () => void;
}

function formatTime(ts: number): string {
  try {
    return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export function ChatRoom({
  partnerName,
  messages,
  partnerTyping,
  onSendMessage,
  onTypingChange,
  onClose,
}: ChatRoomProps) {
  const [draft, setDraft] = useState('');
  const endRef = useRef<HTMLDivElement | null>(null);
  const typingTimerRef = useRef<number | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, partnerTyping]);

  useEffect(() => {
    return () => {
      if (typingTimerRef.current) {
        window.clearTimeout(typingTimerRef.current);
      }
    };
  }, []);

  const handleDraftChange = (value: string) => {
    setDraft(value.slice(0, 400));
    onTypingChange(true);
    if (typingTimerRef.current) {
      window.clearTimeout(typingTimerRef.current);
    }
    typingTimerRef.current = window.setTimeout(() => {
      onTypingChange(false);
    }, 1200);
  };

  const submitText = (text: string) => {
    const cleaned = text.trim();
    if (!cleaned) return;
    onSendMessage(cleaned);
    setDraft('');
    onTypingChange(false);
    if (typingTimerRef.current) {
      window.clearTimeout(typingTimerRef.current);
    }
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    submitText(draft);
  };

  return (
    <section className="animate-soft-rise mt-[16px] flex flex-col rounded-[13px] border border-line bg-surface p-[13px] md:p-[16px]">
      <div className="mb-[10px] flex items-center justify-between border-b border-line pb-[9px]">
        <div className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-mat text-accent">
            <MessageCircle size={13} />
          </span>
          <div>
            <p className="m-0 font-mono text-[9px] tracking-[1.3px] text-accent">
              BOOTH CHATROOM · LIVE
            </p>
            <p className="m-0 text-[11px] text-muted">
              Chatting privately with <strong className="text-ink">{partnerName}</strong>
            </p>
          </div>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Hide chatroom"
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border-0 bg-mat text-ink hover:bg-mat-hover"
          >
            <X size={13} />
          </button>
        )}
      </div>

      {/* Messages */}
      <div className="soft-scroll flex max-h-[210px] min-h-[120px] flex-col gap-2 overflow-y-auto rounded-[7px] bg-paper/75 p-3">
        {messages.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-1 py-6 text-center text-muted">
            <span className="text-[20px] text-accent">✳</span>
            <p className="m-0 text-[12px]">Say hi to {partnerName} or plan your next pose!</p>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${msg.mine ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[82%] rounded-[10px] px-3 py-1.5 text-[12px] leading-snug ${
                  msg.mine
                    ? 'rounded-br-[3px] bg-accent text-white'
                    : 'rounded-bl-[3px] border border-line bg-surface text-ink'
                }`}
              >
                {msg.text}
              </div>
              <span className="mt-0.5 font-mono text-[9px] text-muted/80">
                {msg.mine ? 'You' : msg.sender} · {formatTime(msg.timestamp)}
              </span>
            </div>
          ))
        )}

        {partnerTyping && (
          <p className="m-0 text-[11px] text-muted italic">{partnerName} is typing…</p>
        )}
        <div ref={endRef} />
      </div>

      {/* Quick replies */}
      <div className="soft-scroll mt-2 flex gap-1.5 overflow-x-auto pb-1">
        {QUICK_REPLIES.map((chip) => (
          <button
            key={chip}
            type="button"
            onClick={() => submitText(chip)}
            className="shrink-0 cursor-pointer rounded-full border border-line bg-paper px-2.5 py-1 font-sans text-[11px] text-ink transition-colors hover:border-accent hover:text-accent"
          >
            {chip}
          </button>
        ))}
      </div>

      {/* Input */}
      <form onSubmit={handleSubmit} className="mt-2 flex items-center gap-2">
        <input
          type="text"
          value={draft}
          onChange={(e) => handleDraftChange(e.target.value)}
          placeholder={`Message ${partnerName}…`}
          aria-label="Send a chat message"
          className="min-w-0 flex-1 rounded-[6px] border border-line bg-paper px-3 py-2 font-sans text-[12px] text-ink outline-none placeholder:text-muted/75 focus:border-accent"
        />
        <button
          type="submit"
          disabled={!draft.trim()}
          aria-label="Send message"
          className="flex h-[34px] w-[34px] shrink-0 cursor-pointer items-center justify-center rounded-[6px] border-0 bg-ink text-white transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Send size={14} />
        </button>
      </form>
    </section>
  );
}
