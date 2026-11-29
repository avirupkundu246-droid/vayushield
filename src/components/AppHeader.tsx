import { Flame, KeyRound, Shield } from 'lucide-react';
import { type ReactElement, memo } from 'react';
import { UI_COPY } from '../constants/airQualityConstants';

export interface AppHeaderProps {
  activeTab: 'today' | 'impact';
  onChangeTab: (tab: 'today' | 'impact') => void;
  onLoadSample: () => void;
  onOpenKeyModal: () => void;
  hasAnyKey: boolean;
}

function getTabButtonClass(isActive: boolean): string {
  return isActive ? 'bg-[#1E5631] text-white' : 'text-[#52525B] hover:text-[#18181B]';
}

function getKeyButtonClass(hasAnyKey: boolean): string {
  return hasAnyKey
    ? 'border-[#BBF7D0] bg-[#F0F7F2] text-[#1E5631]'
    : 'border-[#E4E4E7] bg-white text-[#52525B] hover:text-[#18181B]';
}

/**
 * Sticky editorial top header with 2-tab navigation and utility actions.
 */
function AppHeader({
  activeTab,
  onChangeTab,
  onLoadSample,
  onOpenKeyModal,
  hasAnyKey,
}: AppHeaderProps): ReactElement {
  return (
    <header className="sticky top-0 z-30 border-b border-[#E4E4E7] bg-white/95 backdrop-blur-xs">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1E5631] text-white">
            <Shield className="h-4.5 w-4.5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-base font-extrabold tracking-tight text-[#18181B] sm:text-lg">
              {UI_COPY.appName}
            </h1>
            <p className="text-[11px] text-[#52525B]">{UI_COPY.appTagline}</p>
          </div>
        </div>

        <nav
          aria-label="Main views"
          className="flex items-center gap-1 rounded-xl border border-[#E4E4E7] bg-[#FAF9F6] p-1"
        >
          <button
            type="button"
            aria-current={activeTab === 'today' ? 'page' : undefined}
            onClick={() => onChangeTab('today')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${getTabButtonClass(activeTab === 'today')}`}
          >
            Today&apos;s Plan
          </button>
          <button
            type="button"
            aria-current={activeTab === 'impact' ? 'page' : undefined}
            onClick={() => onChangeTab('impact')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${getTabButtonClass(activeTab === 'impact')}`}
          >
            Impact &amp; Q&amp;A
          </button>
        </nav>

        <nav aria-label="Primary actions" className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onLoadSample}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3 py-1.5 text-xs font-semibold text-[#991B1B] transition hover:bg-[#FEE2E2]"
          >
            <Flame className="h-3.5 w-3.5" aria-hidden="true" />
            Load Sample Severe Smog Scenario
          </button>

          <button
            type="button"
            onClick={onOpenKeyModal}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${getKeyButtonClass(hasAnyKey)}`}
          >
            <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
            {hasAnyKey ? 'Gemini Key Active' : 'Built-in Guide (Add Key)'}
          </button>
        </nav>
      </div>
    </header>
  );
}

export default memo(AppHeader);
