import { useState } from 'react';
import { Check, Copy, RotateCcw } from 'lucide-react';
import type { ChatMessage } from '../types/chat';
import { detectTextDirection } from '../utils/chatHelpers';
import { MarkdownRenderer } from './MarkdownRenderer';
import { MoodyLogo } from './MoodyLogo';

interface MessageBubbleProps {
  message: ChatMessage;
  onRetry?: () => void;
}

export function MessageBubble({ message, onRetry }: MessageBubbleProps) {
  const [copiedReply, setCopiedReply] = useState(false);
  const direction = detectTextDirection(message.content);

  if (message.role === 'user') {
    return (
      <div className="flex justify-start w-full" data-testid="user-message">
        <div
          dir={direction}
          className="max-w-[88%] sm:max-w-[75%] rounded-2xl bg-[#1A1F2D] border border-white/[0.09] px-4 py-3 text-[15px] leading-[1.65] text-slate-100 whitespace-pre-wrap break-words shadow-sm"
        >
          {message.content}
        </div>
      </div>
    );
  }

  const isWaitingForFirstToken = message.isStreaming && message.content.trim().length === 0;

  const handleCopyFullReply = async () => {
    if (!message.content) return;
    try {
      await navigator.clipboard.writeText(message.content);
      setCopiedReply(true);
      window.setTimeout(() => setCopiedReply(false), 1800);
    } catch {
      // Ignore clipboard failure silently
    }
  };

  return (
    <article className="w-full" data-testid="assistant-message">
      <div className="flex items-center gap-2.5 mb-2">
        <MoodyLogo className="w-7 h-7 shrink-0" />
        <span className="font-display text-xs font-semibold text-slate-300 tracking-wide">
          Moody AI
        </span>
      </div>

      <div className="ps-0 sm:ps-9">
        {message.isError ? (
          <div className="rounded-2xl bg-rose-500/10 border border-rose-500/25 px-4 py-3 text-sm text-rose-200 flex flex-wrap items-center justify-between gap-3">
            <span>{message.content}</span>
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-100 text-xs font-medium flex items-center gap-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>إعادة المحاولة</span>
              </button>
            )}
          </div>
        ) : isWaitingForFirstToken ? (
          <div
            className="inline-flex items-center gap-2 py-2 text-xs text-slate-400"
            aria-live="polite"
            aria-label="Moody AI يكتب الرد"
          >
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-indigo-400 moody-typing-dot" />
              <span className="w-2 h-2 rounded-full bg-indigo-400 moody-typing-dot" />
              <span className="w-2 h-2 rounded-full bg-indigo-400 moody-typing-dot" />
            </span>
            <span>جاري التفكير والكتابة...</span>
          </div>
        ) : (
          <>
            <MarkdownRenderer content={message.content} dir={direction} />

            {message.isStreaming ? (
              <div className="mt-2 inline-flex items-center gap-1.5 text-xs text-slate-400" aria-live="polite">
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 moody-typing-dot" />
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 moody-typing-dot" />
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 moody-typing-dot" />
              </div>
            ) : message.content.trim().length > 0 ? (
              <div className="mt-2.5 flex items-center">
                <button
                  type="button"
                  onClick={handleCopyFullReply}
                  aria-label="نسخ الرد كاملاً"
                  className="min-h-[34px] px-2.5 py-1 rounded-lg flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-200 hover:bg-white/[0.06] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
                >
                  {copiedReply ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                      <span className="text-emerald-300">تم النسخ</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>نسخ</span>
                    </>
                  )}
                </button>
              </div>
            ) : null}
          </>
        )}
      </div>
    </article>
  );
}
