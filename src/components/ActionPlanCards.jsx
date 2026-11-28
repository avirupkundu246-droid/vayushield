import {
  AlertCircle,
  Check,
  Clock,
  Home,
  Leaf,
  Loader2,
  Sparkles,
  TrendingDown,
} from 'lucide-react';
import { memo } from 'react';

const STATUS_BADGES = {
  avoid: {
    label: 'Stay Indoors',
    className: 'border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]',
  },
  caution: {
    label: 'Mask Advised',
    className: 'border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]',
  },
  safe: {
    label: 'Better Window',
    className: 'border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]',
  },
};

function ActionPlanCards({
  plan,
  isGenerating,
  planMeta,
  error,
  onOpenApiModal,
  onGeneratePlan,
  cooldownSeconds = 0,
  hasApiKey = false,
  isStaleForGemini = false,
  completedTaskIds = [],
  onToggleTask,
  tracker,
}) {
  if (isGenerating && !plan) {
    return (
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {[1, 2, 3].map((idx) => (
          <div
            key={idx}
            className="h-80 animate-pulse rounded-2xl border border-[#E4E4E7] bg-white p-5"
          >
            <div className="h-5 w-40 rounded bg-[#E4E4E7]" />
            <div className="mt-4 space-y-3">
              <div className="h-16 rounded-xl bg-[#F4F4F5]" />
              <div className="h-16 rounded-xl bg-[#F4F4F5]" />
              <div className="h-16 rounded-xl bg-[#F4F4F5]" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (!plan) return null;

  const isCompleted = (taskId) => completedTaskIds.includes(taskId);
  const envHasKey = Boolean(String(import.meta.env.VITE_GEMINI_API_KEY || '').trim());
  const isKeyActive = hasApiKey || envHasKey;

  return (
    <section aria-labelledby="checklist-heading" aria-live="polite" className="space-y-4">
      {/* Unified Checklist & Plan Header */}
      <div className="rounded-2xl border border-[#E4E4E7] bg-white p-5 shadow-xs">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 id="checklist-heading" className="text-lg font-bold text-[#18181B]">
                Today&apos;s Checklist
              </h2>
              {tracker && (
                <span className="rounded-full border border-[#BBF7D0] bg-[#F0F7F2] px-3 py-0.5 font-mono text-xs font-semibold text-[#1E5631]">
                  {tracker.completedTasks} of {tracker.totalTasks} done today
                </span>
              )}
              <span className="rounded-full border border-[#E4E4E7] bg-[#FAF9F6] px-2.5 py-0.5 text-[11px] font-medium text-[#52525B]">
                {planMeta?.mode === 'live' ? `Gemini (${planMeta.modelUsed})` : 'Built-in Health Guide'}
              </span>
            </div>
            <p className="mt-1.5 text-sm leading-relaxed text-[#52525B]">{plan.executiveSummary}</p>
            {tracker?.nextAction && (
              <p className="mt-2 text-xs font-medium text-[#1E5631]">
                Right now: <span className="text-[#18181B]">{tracker.nextAction}</span>
              </p>
            )}
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onGeneratePlan}
              disabled={isGenerating || cooldownSeconds > 0}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#1E5631] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#164225] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  Generating...
                </>
              ) : cooldownSeconds > 0 ? (
                <span>Retry in {cooldownSeconds}s</span>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Generate Personalized AI Plan
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenApiModal}
              className={`rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition ${
                isKeyActive
                  ? 'border-[#BBF7D0] bg-[#F0F7F2] text-[#1E5631] hover:bg-[#DCFCE7]'
                  : 'border-[#E4E4E7] bg-[#FAF9F6] text-[#18181B] hover:border-[#1E5631] hover:text-[#1E5631]'
              }`}
            >
              {isKeyActive ? 'Gemini Key Active' : 'Add Gemini Key'}
            </button>
          </div>
        </div>

        {isStaleForGemini && hasApiKey && !error && (
          <div
            role="status"
            className="mt-3 rounded-xl border border-[#E4E4E7] bg-[#FAF9F6] px-3.5 py-2 text-xs text-[#52525B]"
          >
            Settings changed—click <strong>Generate Personalized AI Plan</strong> whenever you want a refreshed Gemini response.
          </div>
        )}

        {error && (
          <div
            role="status"
            className="mt-3 flex items-center gap-2 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-3.5 py-2.5 text-xs font-medium text-[#92400E]"
          >
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              {error}
              {cooldownSeconds > 0 ? ` Retry in ${cooldownSeconds}s.` : ''}
            </span>
          </div>
        )}
      </div>

      {/* 3 Editorial Checklist Columns */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        {/* Daily Routine */}
        <article className="flex flex-col rounded-2xl border border-[#E4E4E7] bg-white p-5 shadow-xs">
          <div className="mb-4 flex items-center gap-2.5 border-b border-[#F4F4F5] pb-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F0F7F2] text-[#1E5631]">
              <Clock className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#18181B]">Daily Routine</h3>
              <p className="text-xs text-[#52525B]">When to stay in or step out</p>
            </div>
          </div>

          <div className="flex-1 space-y-3">
            {(plan.dailyRoutine || []).map((slot, idx) => {
              const taskId = `routine-${idx}`;
              const done = isCompleted(taskId);
              const badge = STATUS_BADGES[slot.status] || STATUS_BADGES.caution;

              return (
                <div
                  key={`${slot.timeBlock}-${idx}`}
                  className={`rounded-xl border p-3.5 transition ${
                    done
                      ? 'border-[#BBF7D0] bg-[#F0F7F2]'
                      : 'border-[#E4E4E7] bg-[#FAF9F6]'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={done}
                      aria-label={`Mark ${slot.title} as completed`}
                      onClick={() => onToggleTask?.(taskId)}
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
                        done
                          ? 'border-[#1E5631] bg-[#1E5631] text-white'
                          : 'border-[#D4D4D8] bg-white text-transparent hover:border-[#1E5631]'
                      }`}
                    >
                      <Check className="h-3.5 w-3.5 stroke-[3]" aria-hidden="true" />
                    </button>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-semibold text-[#18181B]">
                          {slot.timeBlock}
                        </span>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                      </div>
                      <p
                        className={`mt-1.5 text-xs font-semibold ${
                          done ? 'text-[#1E5631] line-through' : 'text-[#18181B]'
                        }`}
                      >
                        {slot.title}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-[#52525B]">{slot.guidance}</p>
                      <p className="mt-2 text-[11px] font-medium text-[#1E5631]">
                        For: {slot.targetGroup}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </article>

        {/* Indoor Air Hacks */}
        <article className="flex flex-col rounded-2xl border border-[#E4E4E7] bg-white p-5 shadow-xs">
          <div className="mb-4 flex items-center gap-2.5 border-b border-[#F4F4F5] pb-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F0F7F2] text-[#1E5631]">
              <Home className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#18181B]">Indoor Air Hacks</h3>
              <p className="text-xs text-[#52525B]">Practical home steps for your budget</p>
            </div>
          </div>

          <div className="flex-1 space-y-3.5">
            {(plan.iaqHacks || []).map((hack, idx) => {
              const taskId = `hack-${idx}`;
              const done = isCompleted(taskId);

              return (
                <div
                  key={`${hack.title}-${idx}`}
                  className={`rounded-xl border p-3.5 transition ${
                    done
                      ? 'border-[#BBF7D0] bg-[#F0F7F2]'
                      : 'border-[#E4E4E7] bg-[#FAF9F6]'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={done}
                      aria-label={`Mark ${hack.title} as completed`}
                      onClick={() => onToggleTask?.(taskId)}
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
                        done
                          ? 'border-[#1E5631] bg-[#1E5631] text-white'
                          : 'border-[#D4D4D8] bg-white text-transparent hover:border-[#1E5631]'
                      }`}
                    >
                      <Check className="h-3.5 w-3.5 stroke-[3]" aria-hidden="true" />
                    </button>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <h4
                          className={`text-xs font-bold ${
                            done ? 'text-[#1E5631] line-through' : 'text-[#18181B]'
                          }`}
                        >
                          {hack.title}
                        </h4>
                        <span className="shrink-0 rounded-md border border-[#E4E4E7] bg-white px-2 py-0.5 font-mono text-[10px] font-semibold text-[#18181B]">
                          {hack.estimatedCost}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] font-semibold text-[#1E5631]">
                        {hack.effectiveness}
                      </p>
                      <ol className="mt-2.5 space-y-1.5">
                        {(hack.steps || []).map((step, sIdx) => (
                          <li
                            key={sIdx}
                            className="flex items-start gap-2 text-xs leading-relaxed text-[#52525B]"
                          >
                            <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-[#E4E4E7] bg-white font-mono text-[10px] font-bold text-[#18181B]">
                              {sIdx + 1}
                            </span>
                            <span>{step}</span>
                          </li>
                        ))}
                      </ol>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </article>

        {/* Sustainable Swaps */}
        <article className="flex flex-col rounded-2xl border border-[#E4E4E7] bg-white p-5 shadow-xs">
          <div className="mb-4 flex items-center gap-2.5 border-b border-[#F4F4F5] pb-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F0F7F2] text-[#1E5631]">
              <Leaf className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#18181B]">Sustainable Swaps</h3>
              <p className="text-xs text-[#52525B]">Everyday choices that protect health &amp; air</p>
            </div>
          </div>

          <div className="flex-1 space-y-3">
            {(plan.sustainableAlternatives || []).map((alt, idx) => {
              const taskId = `swap-${idx}`;
              const done = isCompleted(taskId);

              return (
                <div
                  key={`${alt.swapTitle}-${idx}`}
                  className={`rounded-xl border p-3.5 transition ${
                    done
                      ? 'border-[#BBF7D0] bg-[#F0F7F2]'
                      : 'border-[#E4E4E7] bg-[#FAF9F6]'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={done}
                      aria-label={`Mark ${alt.swapTitle} as completed`}
                      onClick={() => onToggleTask?.(taskId)}
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
                        done
                          ? 'border-[#1E5631] bg-[#1E5631] text-white'
                          : 'border-[#D4D4D8] bg-white text-transparent hover:border-[#1E5631]'
                      }`}
                    >
                      <Check className="h-3.5 w-3.5 stroke-[3]" aria-hidden="true" />
                    </button>

                    <div className="min-w-0 flex-1">
                      <span className="rounded-full border border-[#E4E4E7] bg-white px-2 py-0.5 text-[10px] font-semibold text-[#1E5631]">
                        {alt.category}
                      </span>
                      <h4
                        className={`mt-1.5 text-xs font-bold ${
                          done ? 'text-[#1E5631] line-through' : 'text-[#18181B]'
                        }`}
                      >
                        {alt.swapTitle}
                      </h4>
                      <p className="mt-1 text-xs leading-relaxed text-[#52525B]">
                        {alt.actionDetail}
                      </p>

                      <div className="mt-2.5 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                        <div className="flex items-center gap-1.5 rounded-lg border border-[#E4E4E7] bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#18181B]">
                          <TrendingDown className="h-3.5 w-3.5 shrink-0 text-[#1E5631]" aria-hidden="true" />
                          <span>{alt.pm25Impact}</span>
                        </div>
                        <div className="flex items-center gap-1.5 rounded-lg border border-[#BBF7D0] bg-[#ECFDF5] px-2.5 py-1.5 text-[11px] font-medium text-[#065F46]">
                          <Leaf className="h-3.5 w-3.5 shrink-0 text-[#065F46]" aria-hidden="true" />
                          <span>{alt.co2Impact}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </article>
      </div>
    </section>
  );
}

export default memo(ActionPlanCards);
