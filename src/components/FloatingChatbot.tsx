import React, { useState, useRef, useEffect } from 'react';
import { MessageSquare, X, Send, RotateCcw, Volume2, Mic, Copy, Check } from 'lucide-react';
import { ChatMessage } from '../types';
import { AudioTranscriberModal } from './AudioTranscriberModal';
import { Markdown } from './Markdown';
import { streamChat } from '../utils/chatStream';

const INITIAL_SUGGESTIONS = [
  'What services do you offer?',
  'What are your pricing tiers?',
  'Which industries do you serve?',
  'Are you hiring?',
];

export const FloatingChatbot: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [isTranscribeModalOpen, setIsTranscribeModalOpen] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesScrollRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    // Scroll the message list itself. scrollIntoView would also scroll the
    // window behind the panel, moving the page under the user.
    const el = messagesScrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
      if (messages.length === 0) {
        setIsTyping(true);
        setTimeout(() => {
          setIsTyping(false);
          setMessages([
            {
              role: 'assistant',
              content:
                "Hi! I'm the Clarivex.AI assistant. Ask me anything — our services, pricing, industries and careers, or any general question you have.",
            },
          ]);
        }, 500);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isOpen]);

  const handleSend = async (textToSend?: string) => {
    const text = (textToSend || input).trim();
    if (!text || isTyping) return;

    const userMsg: ChatMessage = { role: 'user', content: text };
    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);
    setInput('');
    setIsTyping(true);

    try {
      // Append an empty assistant turn and fill it in as deltas arrive, so the
      // answer renders progressively instead of appearing all at once.
      setMessages(prev => [...prev, { role: 'assistant', content: '' }]);

      await streamChat(
        {
          messages: updatedMessages.map(m => ({ role: m.role, content: m.content })),
          mode: 'general',
        },
        {
          onDelta: text =>
            setMessages(prev => {
              const next = [...prev];
              const last = next[next.length - 1];
              if (last?.role === 'assistant') {
                next[next.length - 1] = { ...last, content: last.content + text };
              }
              return next;
            }),
          onError: message =>
            setMessages(prev => {
              const next = [...prev];
              const last = next[next.length - 1];
              if (last?.role === 'assistant' && !last.content) {
                next[next.length - 1] = { ...last, content: message };
              }
              return next;
            }),
        }
      );
    } catch (err: any) {
      if (err?.name === 'AbortError') return;

      const detail = err?.message ? `\n\n_${err.message}_` : '';
      const failure = `I could not reach the answer service just now. Please try again in a moment.${detail}`;

      setMessages(prev => {
        const next = [...prev];
        const last = next[next.length - 1];
        // Replace the placeholder if the stream never produced any text.
        if (last?.role === 'assistant' && !last.content) {
          next[next.length - 1] = { ...last, content: failure };
          return next;
        }
        return [...next, { role: 'assistant', content: failure }];
      });
    } finally {
      setIsTyping(false);
    }
  };

  const handleCopy = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 1500);
  };

  const handleSpeak = (text: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      window.speechSynthesis.speak(utterance);
    }
  };

  const handleReset = () => {
    setMessages([
      {
        role: 'assistant',
        content: 'Conversation cleared. How can I help you today?',
      },
    ]);
  };

  return (
    <div className="fixed bottom-4 right-4 z-50 sm:bottom-6 sm:right-6">
      <AudioTranscriberModal
        isOpen={isTranscribeModalOpen}
        onClose={() => setIsTranscribeModalOpen(false)}
        onApplyTranscription={text => setInput(prev => (prev ? `${prev} ${text}` : text))}
      />

      {isOpen && (
        <div
          className="absolute bottom-16 right-0 flex h-[min(560px,calc(100dvh-7rem))] w-[min(380px,calc(100vw-2rem))] flex-col overflow-hidden rounded-[var(--radius-lg)] border border-[var(--line-strong)] bg-[var(--elevated)] shadow-[var(--shadow-lg)]"
          role="dialog"
          aria-label="Clarivex AI assistant"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-[var(--line)] bg-[var(--tint-accent)] p-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[var(--accent)] text-[11px] font-bold text-white">
                CX
              </div>
              <div className="min-w-0">
                <p className="truncate text-[13px] font-semibold text-[var(--text)]">Clarivex AI</p>
                <p className="flex items-center gap-1 text-[10px] text-[var(--accent-2)]">
                  <span className="dot-live" />
                  Online
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={handleReset}
                title="Restart conversation"
                aria-label="Restart conversation"
                className="rounded-[var(--radius-sm)] p-1.5 text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close chat"
                className="rounded-[var(--radius-sm)] p-1.5 text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div ref={messagesScrollRef} className="flex-1 space-y-3 overflow-y-auto p-3.5">
            {messages.map((msg, i) => (
              <div key={i} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                <div
                  className={`max-w-[88%] rounded-[var(--radius)] px-3.5 py-2.5 text-[12.5px] leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-[var(--accent)] text-white'
                      : 'border border-[var(--line)] bg-[var(--surface)] text-[var(--text-soft)]'
                  }`}
                >
                  {msg.role === 'assistant' ? (
                    <Markdown content={msg.content} />
                  ) : (
                    <p className="whitespace-pre-wrap break-anywhere">{msg.content}</p>
                  )}

                  {msg.role === 'assistant' && msg.content && (
                    <div className="mt-2 flex items-center gap-2.5 border-t border-[var(--line-soft)] pt-1.5 text-[10px] text-[var(--text-muted)]">
                      <button
                        type="button"
                        onClick={() => handleCopy(msg.content, i)}
                        className="flex items-center gap-1 transition-colors hover:text-[var(--text)]"
                      >
                        {copiedIndex === i ? (
                          <>
                            <Check className="h-3 w-3 text-[var(--accent-3)]" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            Copy
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSpeak(msg.content)}
                        className="flex items-center gap-1 transition-colors hover:text-[var(--text)]"
                      >
                        <Volume2 className="h-3 w-3" />
                        Speak
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}

            {isTyping && (
              <div className="flex w-16 items-center gap-1.5 rounded-[var(--radius)] border border-[var(--line)] bg-[var(--surface)] px-3.5 py-2.5">
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[var(--accent-soft)]" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[var(--accent-soft)] [animation-delay:0.2s]" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[var(--accent-soft)] [animation-delay:0.4s]" />
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Suggestions */}
          {messages.length <= 2 && (
            <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto border-t border-[var(--line)] px-3 py-2">
              {INITIAL_SUGGESTIONS.map((sug, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => handleSend(sug)}
                  className="chip chip-accent shrink-0 whitespace-nowrap"
                >
                  {sug}
                </button>
              ))}
            </div>
          )}

          {/* Composer */}
          <div className="flex items-center gap-2 border-t border-[var(--line)] bg-[var(--bg-soft)] p-2.5">
            <button
              type="button"
              onClick={() => setIsTranscribeModalOpen(true)}
              title="Voice input (on-device)"
              aria-label="Voice input"
              className="shrink-0 rounded-[var(--radius-sm)] border border-[var(--line)] bg-[var(--tint-accent)] p-2 text-[var(--accent-soft)] transition-colors hover:border-[var(--line-strong)]"
            >
              <Mic className="h-4 w-4" />
            </button>
            <input
              type="text"
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSend()}
              placeholder="Ask anything…"
              aria-label="Message"
              className="field !py-2 !text-[12.5px]"
            />
            <button
              type="button"
              onClick={() => handleSend()}
              disabled={!input.trim() || isTyping}
              aria-label="Send message"
              className="grid h-8 w-8 shrink-0 place-items-center rounded-[var(--radius-sm)] bg-[var(--accent)] text-white transition-colors hover:bg-[var(--accent-deep)] disabled:opacity-40"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="group flex h-13 w-13 cursor-pointer items-center justify-center rounded-full bg-[var(--accent)] text-white shadow-[0_18px_44px_-14px_rgba(139,108,255,0.95)] transition-transform hover:scale-105 active:scale-95"
        style={{ height: '3.25rem', width: '3.25rem' }}
        aria-label={isOpen ? 'Close AI chat' : 'Open AI chat'}
        aria-expanded={isOpen}
      >
        {isOpen ? (
          <X className="h-5 w-5" />
        ) : (
          <MessageSquare className="h-5 w-5 transition-transform group-hover:scale-110" />
        )}
      </button>
    </div>
  );
};
