import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown } from 'lucide-react';
import { ChatComposer } from './components/ChatComposer';
import { Header } from './components/Header';
import { MessageBubble } from './components/MessageBubble';
import { WelcomeScreen } from './components/WelcomeScreen';
import type { ChatMessage } from './types/chat';
import {
  buildChatPayload,
  parseSseChunk,
  QUICK_SUGGESTIONS,
} from './utils/chatHelpers';

function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export default function App() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [showScrollButton, setShowScrollButton] = useState(false);

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const shouldAutoScrollRef = useRef(true);

  useEffect(() => {
    const checkConnectivity = async () => {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setIsOnline(false);
        return;
      }
      try {
        const res = await fetch('/api/health', { cache: 'no-store' });
        setIsOnline(res.ok);
      } catch {
        setIsOnline(false);
      }
    };

    checkConnectivity();
    const handleOnline = () => void checkConnectivity();
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const scrollToBottom = useCallback((behavior: ScrollBehavior = 'smooth') => {
    const el = scrollContainerRef.current;
    if (!el) return;
    el.scrollTo({
      top: el.scrollHeight,
      behavior,
    });
  }, []);

  useEffect(() => {
    if (shouldAutoScrollRef.current && messages.length > 0) {
      scrollToBottom(isStreaming ? 'auto' : 'smooth');
    }
  }, [messages, isStreaming, scrollToBottom]);

  const handleScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const nearBottom = distanceFromBottom < 90;
    shouldAutoScrollRef.current = nearBottom;
    setShowScrollButton(!nearBottom && messages.length > 0);
  };

  const stopStreaming = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsStreaming(false);
    setMessages((prev) =>
      prev.map((msg) => (msg.isStreaming ? { ...msg, isStreaming: false } : msg))
    );
  }, []);

  const sendMessage = useCallback(
    async (rawText: string, baseHistory?: ChatMessage[]) => {
      const prompt = rawText.trim();
      if (!prompt || isStreaming) return;

      const userMessage: ChatMessage = {
        id: createId(),
        role: 'user',
        content: prompt,
        createdAt: Date.now(),
      };

      const assistantId = createId();
      const assistantPlaceholder: ChatMessage = {
        id: assistantId,
        role: 'assistant',
        content: '',
        createdAt: Date.now(),
        isStreaming: true,
      };

      const currentHistory = baseHistory ?? messages;
      const nextHistory = [...currentHistory, userMessage];

      shouldAutoScrollRef.current = true;
      setInputValue('');
      setMessages([...nextHistory, assistantPlaceholder]);
      setIsStreaming(true);

      const controller = new AbortController();
      abortControllerRef.current = controller;

      try {
        const response = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ messages: buildChatPayload(nextHistory) }),
          signal: controller.signal,
        });

        if (!response.ok || !response.body) {
          let errorText = 'تعذر إتمام الطلب حالياً. يرجى المحاولة مرة أخرى.';
          try {
            const errJson = (await response.json()) as { error?: string };
            if (errJson?.error) errorText = errJson.error;
          } catch {
            // Keep fallback error text
          }
          setMessages((prev) =>
            prev.map((msg) =>
              msg.id === assistantId
                ? { ...msg, content: errorText, isStreaming: false, isError: true }
                : msg
            )
          );
          setIsStreaming(false);
          return;
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder('utf-8');
        let sseBuffer = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          sseBuffer += decoder.decode(value, { stream: true });
          const parsed = parseSseChunk(sseBuffer);
          sseBuffer = parsed.remainder;

          for (const event of parsed.events) {
            if (event.error) {
              setMessages((prev) =>
                prev.map((msg) =>
                  msg.id === assistantId
                    ? {
                        ...msg,
                        content: event.error ?? 'حدث خطأ غير متوقع.',
                        isStreaming: false,
                        isError: true,
                      }
                    : msg
                )
              );
              setIsStreaming(false);
              return;
            }
            if (event.text) {
              setMessages((prev) =>
                prev.map((msg) =>
                  msg.id === assistantId
                    ? { ...msg, content: msg.content + event.text }
                    : msg
                )
              );
            }
            if (event.done) {
              setMessages((prev) =>
                prev.map((msg) =>
                  msg.id === assistantId ? { ...msg, isStreaming: false } : msg
                )
              );
            }
          }
        }

        // Flush any trailing chunk
        if (sseBuffer.trim().length > 0) {
          const trailing = parseSseChunk(`${sseBuffer}\n`);
          for (const event of trailing.events) {
            if (event.text) {
              setMessages((prev) =>
                prev.map((msg) =>
                  msg.id === assistantId
                    ? { ...msg, content: msg.content + event.text }
                    : msg
                )
              );
            }
          }
        }

        setMessages((prev) =>
          prev.map((msg) => {
            if (msg.id !== assistantId) return msg;
            if (!msg.content.trim() && !msg.isError) {
              return {
                ...msg,
                content: 'تعذر استلام الرد من الخادم. يرجى المحاولة مرة أخرى.',
                isStreaming: false,
                isError: true,
              };
            }
            return { ...msg, isStreaming: false };
          })
        );
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') {
          setMessages((prev) =>
            prev.map((msg) =>
              msg.id === assistantId ? { ...msg, isStreaming: false } : msg
            )
          );
        } else {
          setMessages((prev) =>
            prev.map((msg) =>
              msg.id === assistantId
                ? {
                    ...msg,
                    content: 'انقطع الاتصال بالخادم. يرجى التحقق من الشبكة والمحاولة مجدداً.',
                    isStreaming: false,
                    isError: true,
                  }
                : msg
            )
          );
        }
      } finally {
        abortControllerRef.current = null;
        setIsStreaming(false);
      }
    },
    [isStreaming, messages]
  );

  const handleNewChat = () => {
    stopStreaming();
    setMessages([]);
    setInputValue('');
    setShowScrollButton(false);
    shouldAutoScrollRef.current = true;
  };

  const handleRetryLast = () => {
    const lastUserIndex = [...messages].reverse().findIndex((m) => m.role === 'user');
    if (lastUserIndex === -1) return;
    const actualIndex = messages.length - 1 - lastUserIndex;
    const lastUserMessage = messages[actualIndex];
    const priorHistory = messages.slice(0, actualIndex);
    void sendMessage(lastUserMessage.content, priorHistory);
  };

  return (
    <div className="h-dvh w-full overflow-hidden flex flex-col bg-[#0B0D12] text-[#ECEEF4]">
      <Header
        isOnline={isOnline}
        onNewChat={handleNewChat}
        hasMessages={messages.length > 0}
      />

      <main className="relative flex-1 min-h-0 flex flex-col">
        <div
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto moody-scroll flex flex-col"
        >
          {messages.length === 0 ? (
            <WelcomeScreen
              suggestions={QUICK_SUGGESTIONS}
              onSelectSuggestion={(prompt) => void sendMessage(prompt)}
            />
          ) : (
            <div className="w-full max-w-3xl mx-auto px-3 sm:px-6 pt-5 pb-6 space-y-6">
              {messages.map((msg) => (
                <MessageBubble
                  key={msg.id}
                  message={msg}
                  onRetry={msg.isError ? handleRetryLast : undefined}
                />
              ))}
            </div>
          )}
        </div>

        {showScrollButton && (
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10">
            <button
              type="button"
              onClick={() => {
                shouldAutoScrollRef.current = true;
                scrollToBottom('smooth');
              }}
              aria-label="الانتقال إلى أحدث رسالة"
              className="w-10 h-10 rounded-full bg-[#171B26] hover:bg-[#1F2534] border border-white/[0.12] text-slate-200 flex items-center justify-center shadow-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
            >
              <ArrowDown className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </main>

      <ChatComposer
        value={inputValue}
        onChange={setInputValue}
        onSubmit={() => void sendMessage(inputValue)}
        onStop={stopStreaming}
        isStreaming={isStreaming}
      />
    </div>
  );
}
