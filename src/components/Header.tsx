import { Plus } from 'lucide-react';
import { MoodyLogo } from './MoodyLogo';

interface HeaderProps {
  isOnline: boolean;
  onNewChat: () => void;
  hasMessages: boolean;
}

export function Header({ isOnline, onNewChat, hasMessages }: HeaderProps) {
  return (
    <header className="shrink-0 h-14 w-full border-b border-white/[0.07] bg-[#0B0D12]/90 backdrop-blur-md z-20">
      <div className="max-w-4xl mx-auto h-full px-3 sm:px-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <MoodyLogo className="w-8 h-8 shrink-0" />
          <div className="flex items-center gap-2.5 min-w-0">
            <h1 className="font-display text-base sm:text-[17px] font-semibold tracking-tight text-white whitespace-nowrap">
              Moody AI
            </h1>
            <span className="text-slate-600 text-xs select-none" aria-hidden="true">
              ·
            </span>
            <div className="flex items-center gap-1.5 whitespace-nowrap">
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${
                  isOnline ? 'bg-emerald-400' : 'bg-amber-400'
                }`}
                aria-hidden="true"
              />
              <span className="text-xs font-medium text-slate-300">
                {isOnline ? 'متصل الآن' : 'غير متصل'}
              </span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onNewChat}
          aria-label="محادثة جديدة"
          title="محادثة جديدة"
          className={`min-h-[44px] min-w-[44px] px-2.5 sm:px-3.5 rounded-xl flex items-center justify-center gap-2 text-xs sm:text-sm font-medium transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 ${
            hasMessages
              ? 'bg-[#171B26] hover:bg-[#1F2534] text-slate-100 border border-white/[0.1]'
              : 'bg-transparent hover:bg-white/[0.06] text-slate-300 border border-white/[0.08]'
          }`}
        >
          <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className="hidden sm:inline">محادثة جديدة</span>
        </button>
      </div>
    </header>
  );
}
