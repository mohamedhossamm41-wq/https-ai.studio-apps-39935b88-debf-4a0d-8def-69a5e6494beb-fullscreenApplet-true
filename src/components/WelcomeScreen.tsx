import { Code2, BookOpen, PenLine, ListChecks } from 'lucide-react';
import { MoodyLogo } from './MoodyLogo';
import type { SuggestionItem } from '../types/chat';

interface WelcomeScreenProps {
  suggestions: SuggestionItem[];
  onSelectSuggestion: (prompt: string) => void;
}

function getCategoryIcon(category: SuggestionItem['category']) {
  switch (category) {
    case 'code':
      return <Code2 className="w-4 h-4 text-indigo-400 shrink-0" aria-hidden="true" />;
    case 'explain':
      return <BookOpen className="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true" />;
    case 'creative':
      return <PenLine className="w-4 h-4 text-violet-400 shrink-0" aria-hidden="true" />;
    case 'summary':
      return <ListChecks className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />;
  }
}

export function WelcomeScreen({ suggestions, onSelectSuggestion }: WelcomeScreenProps) {
  return (
    <section
      aria-label="شاشة الترحيب"
      className="flex-1 flex flex-col items-center justify-center px-4 py-6 sm:py-10 w-full max-w-2xl mx-auto"
    >
      <div className="flex flex-col items-center text-center mb-7 sm:mb-9">
        <div className="mb-4 p-1.5 rounded-2xl bg-[#141821] border border-white/[0.08] shadow-sm">
          <MoodyLogo className="w-12 h-12" />
        </div>
        <h2
          className="text-xl sm:text-2xl font-semibold text-white leading-snug max-w-md"
          style={{ textWrap: 'balance' }}
        >
          أهلاً بك في Moody AI، كيف يمكنني مساعدتك اليوم؟
        </h2>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3 w-full">
        {suggestions.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelectSuggestion(item.prompt)}
            className="group min-h-[64px] w-full text-start rounded-2xl bg-[#141821] hover:bg-[#191E2B] active:scale-[0.99] border border-white/[0.08] hover:border-indigo-400/40 px-4 py-3.5 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 flex items-start gap-3"
          >
            <div className="mt-0.5 p-2 rounded-xl bg-white/[0.04] border border-white/[0.06] group-hover:border-indigo-400/25 transition-colors">
              {getCategoryIcon(item.category)}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold text-slate-100 group-hover:text-white leading-snug">
                {item.title}
              </div>
              <div className="text-xs text-slate-400 mt-1 line-clamp-1">
                {item.subtitle}
              </div>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}
