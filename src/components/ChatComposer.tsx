import { useEffect, useRef, type KeyboardEvent } from 'react';
import { ArrowUp, Square } from 'lucide-react';
import { detectTextDirection } from '../utils/chatHelpers';

interface ChatComposerProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  onStop: () => void;
  isStreaming: boolean;
}

export function ChatComposer({
  value,
  onChange,
  onSubmit,
  onStop,
  isStreaming,
}: ChatComposerProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    const nextHeight = Math.min(el.scrollHeight, 160);
    el.style.height = `${Math.max(nextHeight, 44)}px`;
  }, [value]);

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      if (!isStreaming && value.trim().length > 0) {
        onSubmit();
      }
    }
  };

  const canSend = value.trim().length > 0;
  const inputDirection = canSend ? detectTextDirection(value) : 'rtl';

  return (
    <div className="shrink-0 w-full px-3 sm:px-6 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] bg-gradient-to-t from-[#0B0D12] via-[#0B0D12]/95 to-transparent">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (isStreaming) {
            onStop();
          } else if (canSend) {
            onSubmit();
          }
        }}
        className="max-w-3xl mx-auto"
      >
        <div className="rounded-[26px] bg-[#141821] border border-white/[0.11] focus-within:border-indigo-400/60 shadow-lg shadow-black/40 px-2.5 sm:px-3 py-1.5 flex items-end gap-2 transition-colors duration-150">
          <textarea
            ref={textareaRef}
            rows={1}
            dir={inputDirection}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="اسأل Moody AI أي شيء..."
            aria-label="اكتب رسالتك إلى Moody AI"
            className="flex-1 min-h-[44px] max-h-40 bg-transparent text-[15px] leading-relaxed text-slate-100 placeholder:text-slate-500 resize-none focus:outline-none py-2.5 px-2.5 moody-scroll"
          />

          {isStreaming ? (
            <button
              type="button"
              onClick={onStop}
              aria-label="إيقاف التوليد"
              title="إيقاف التوليد"
              className="w-11 h-11 rounded-full shrink-0 flex items-center justify-center bg-white text-[#0B0D12] hover:bg-slate-200 active:scale-95 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
            >
              <Square className="w-4 h-4 fill-current" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={!canSend}
              aria-label="إرسال الرسالة"
              title="إرسال"
              className={`w-11 h-11 rounded-full shrink-0 flex items-center justify-center transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 ${
                canSend
                  ? 'bg-indigo-500 hover:bg-indigo-400 active:scale-95 text-white shadow-sm'
                  : 'bg-white/[0.06] text-slate-500 cursor-not-allowed'
              }`}
            >
              <ArrowUp className="w-5 h-5" aria-hidden="true" />
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
