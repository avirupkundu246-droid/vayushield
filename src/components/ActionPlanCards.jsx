import {
  CheckCircle2,
  Clock,
  Home,
  Leaf,
  Loader2,
  ShieldAlert,
  Sparkles,
  TrendingDown,
} from 'lucide-react';

const STATUS_BADGES = {
  avoid: {
    label: 'Avoid Outdoors',
    className: 'border-rose-500/40 bg-rose-500/15 text-rose-300',
  },
  caution: {
    label: 'Caution / Mask',
    className: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
  },
  safe: {
    label: 'Best Window',
    className: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
  },
};

export default function ActionPlanCards({
  plan,
  isGenerating,
  planMeta,
  error,
  onOpenApiModal,
  onGeneratePlan,
  cooldownSeconds = 0,
  hasApiKey = false,
  isStaleForGemini = false,
}) {
  if (isGenerating && !plan) {
    return (
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {[1, 2, 3].map((idx) => (
          <div
            key={idx}
            className="h-96 animate-pulse rounded-2xl border border-slate-800 bg-slate-900/60 p-5"
          >
            <div className="h-5 w-44 rounded bg-slate-800" />
            <div className="mt-4 space-y-3">
              <div className="h-20 rounded-xl bg-slate-800/70" />
              <div className="h-20 rounded-xl bg-slate-800/70" />
              <div className="h-20 rounded-xl bg-slate-800/70" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (!plan) return null;

  return (
    <section aria-labelledby="ai-plan-heading" aria-live="polite" className="space-y-4">
      {/* Executive Summary Banner */}
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/80 p-4 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
            <Sparkles className="h-4.5 w-4.5" aria-hidden="true" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 id="ai-plan-heading" className="text-sm font-bold text-white">
                Personalized AI Action Plan
              </h3>
              <span
                className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${planMeta?.mode === 'live'
                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                  : 'border-sky-500/40 bg-sky-500/15 text-sky-300'
                  }`}
              >
                {planMeta?.mode === 'live' ? `Live Gemini (${planMeta.modelUsed})` : 'Demo Engine (No Key Required)'}
              </span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">{plan.executiveSummary}</p>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2 self-start sm:self-center">
          <button
            type="button"
            onClick={onGeneratePlan}
            disabled={isGenerating || cooldownSeconds > 0}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-bold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isGenerating ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Generating...
              </>
            ) : cooldownSeconds > 0 ? (
              <span>Retry in {cooldownSeconds}s</span>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5" />
                {hasApiKey ? 'Generate Personalized AI Plan' : 'Refresh Adaptive Plan'}
              </>
            )}
          </button>

          {planMeta?.mode !== 'live' && (
            <button
              type="button"
              onClick={onOpenApiModal}
              className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/20"
            >
              Connect Gemini Key
            </button>
          )}
        </div>
      </div>

      {isStaleForGemini && hasApiKey && !error && (
        <div
          role="status"
          className="flex items-center justify-between gap-2 rounded-xl border border-sky-500/30 bg-sky-500/10 px-4 py-2 text-xs text-sky-200"
        >
          <span>
            City or household settings changed. Click <strong>Generate Personalized AI Plan</strong> when ready to query Gemini.
          </span>
        </div>
      )}

      {error && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200"
        >
          <ShieldAlert className="h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
          <span>
            {error}
            {cooldownSeconds > 0 ? ` Retry in ${cooldownSeconds}s.` : ''}
          </span>
        </div>
      )}

      {/* 3 Structured Cards */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        {/* Card 1: Low-Emission Daily Routine */}
        <article className="flex flex-col rounded-2xl border border-slate-800/90 bg-slate-900/75 p-5 shadow-lg">
          <div className="mb-4 flex items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-500/15 text-sky-400">
                <Clock className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-white">Low-Emission Daily Routine</h4>
                <p className="text-[11px] text-slate-400">Time-blocked exposure schedule</p>
              </div>
            </div>
          </div>

          <div className="flex-1 space-y-3">
            {(plan.dailyRoutine || []).map((slot, idx) => {
              const badge = STATUS_BADGES[slot.status] || STATUS_BADGES.caution;
              return (
                <div
                  key={`${slot.timeBlock}-${idx}`}
                  className="rounded-xl border border-slate-800/80 bg-slate-950/70 p-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-semibold text-slate-200">
                      {slot.timeBlock}
                    </span>
                    <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${badge.className}`}>
                      {badge.label}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs font-semibold text-white">{slot.title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-300">{slot.guidance}</p>
                  <p className="mt-2 text-[10px] font-medium text-sky-300/90">
                    Focus: {slot.targetGroup}
                  </p>
                </div>
              );
            })}
          </div>
        </article>

        {/* Card 2: Indoor Air Quality (IAQ) Hacks */}
        <article className="flex flex-col rounded-2xl border border-slate-800/90 bg-slate-900/75 p-5 shadow-lg">
          <div className="mb-4 flex items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/15 text-amber-400">
                <Home className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-white">Indoor Air Quality (IAQ) Hacks</h4>
                <p className="text-[11px] text-slate-400">Budget-matched home interventions</p>
              </div>
            </div>
          </div>

          <div className="flex-1 space-y-3.5">
            {(plan.iaqHacks || []).map((hack, idx) => (
              <div
                key={`${hack.title}-${idx}`}
                className="rounded-xl border border-slate-800/80 bg-slate-950/70 p-3.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <h5 className="text-xs font-bold text-white">{hack.title}</h5>
                  <span className="shrink-0 rounded-md bg-slate-800 px-2 py-0.5 font-mono text-[10px] font-semibold text-amber-300">
                    {hack.estimatedCost}
                  </span>
                </div>
                <p className="mt-1 text-[11px] font-medium text-emerald-400">{hack.effectiveness}</p>
                <ol className="mt-2.5 space-y-1.5">
                  {(hack.steps || []).map((step, sIdx) => (
                    <li key={sIdx} className="flex items-start gap-2 text-xs leading-relaxed text-slate-300">
                      <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-slate-800 font-mono text-[10px] font-bold text-slate-300">
                        {sIdx + 1}
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </div>
            ))}
          </div>
        </article>

        {/* Card 3: Sustainable Alternatives & Direct Impact */}
        <article className="flex flex-col rounded-2xl border border-slate-800/90 bg-slate-900/75 p-5 shadow-lg">
          <div className="mb-4 flex items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400">
                <Leaf className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-white">Sustainable Alternatives & Impact</h4>
                <p className="text-[11px] text-slate-400">Quantified health & climate swaps</p>
              </div>
            </div>
          </div>

          <div className="flex-1 space-y-3">
            {(plan.sustainableAlternatives || []).map((alt, idx) => (
              <div
                key={`${alt.swapTitle}-${idx}`}
                className="rounded-xl border border-slate-800/80 bg-slate-950/70 p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                    {alt.category}
                  </span>
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500/70" />
                </div>
                <h5 className="mt-1.5 text-xs font-bold text-white">{alt.swapTitle}</h5>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">{alt.actionDetail}</p>

                <div className="mt-2.5 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  <div className="flex items-center gap-1.5 rounded-lg border border-sky-500/25 bg-sky-500/10 px-2.5 py-1.5 text-[11px] font-medium text-sky-200">
                    <TrendingDown className="h-3.5 w-3.5 shrink-0 text-sky-400" />
                    <span>{alt.pm25Impact}</span>
                  </div>
                  <div className="flex items-center gap-1.5 rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1.5 text-[11px] font-medium text-emerald-200">
                    <Leaf className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                    <span>{alt.co2Impact}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </article>
      </div>
    </section>
  );
}
