import { AlertCircle, Clock, Home, Leaf, Loader2, Sparkles } from 'lucide-react';
import { type ReactElement, memo } from 'react';
import { SURFACE_CARD_CLASS } from '../constants/uiClasses';
import type { ActionPlan, PlanMeta, TrackerSummary } from '../types/vayuTypes';
import ChecklistModuleCard from './ChecklistModuleCard';

export interface ActionPlanCardsProps {
  plan: ActionPlan;
  isGenerating: boolean;
  planMeta: PlanMeta;
  error: string;
  onOpenApiModal: () => void;
  onGeneratePlan: () => void;
  cooldownSeconds?: number;
  hasApiKey?: boolean;
  isStaleForGemini?: boolean;
  completedTaskIds?: string[];
  onToggleTask?: (taskId: string) => void;
  tracker?: TrackerSummary;
}

function renderPlanTriggerLabel(isGenerating: boolean, cooldownSeconds: number): ReactElement {
  if (isGenerating) {
    return (
      <>
        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
        Generating...
      </>
    );
  }
  if (cooldownSeconds > 0) return <span>Retry in {cooldownSeconds}s</span>;
  return (
    <>
      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
      Generate Personalized AI Plan
    </>
  );
}

function resolveKeyButtonClass(isKeyActive: boolean): string {
  return isKeyActive
    ? 'border-[#BBF7D0] bg-[#F0F7F2] text-[#1E5631] hover:bg-[#DCFCE7]'
    : 'border-[#E4E4E7] bg-[#FAF9F6] text-[#18181B] hover:border-[#1E5631] hover:text-[#1E5631]';
}

function PlanStatusBanners({
  isStaleForGemini,
  isKeyActive,
  error,
  cooldownSeconds,
}: {
  isStaleForGemini: boolean;
  isKeyActive: boolean;
  error: string;
  cooldownSeconds: number;
}): ReactElement | null {
  if (error) {
    return (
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
    );
  }
  if (isStaleForGemini && isKeyActive) {
    return (
      <div
        role="status"
        className="mt-3 rounded-xl border border-[#E4E4E7] bg-[#FAF9F6] px-3.5 py-2 text-xs text-[#52525B]"
      >
        Settings changed—click <strong>Generate Personalized AI Plan</strong> whenever you want a
        refreshed Gemini response.
      </div>
    );
  }
  return null;
}

function PlanHeaderSummary({
  plan,
  planMeta,
  tracker,
}: {
  plan: ActionPlan;
  planMeta: PlanMeta;
  tracker?: TrackerSummary;
}): ReactElement {
  const modeLabel =
    planMeta.mode === 'live' ? `Gemini (${planMeta.modelUsed})` : 'Built-in Health Guide';
  return (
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
          {modeLabel}
        </span>
      </div>
      <p className="mt-1.5 text-sm leading-relaxed text-[#52525B]">{plan.executiveSummary}</p>
      {tracker?.nextAction && (
        <p className="mt-2 text-xs font-medium text-[#1E5631]">
          Right now: <span className="text-[#18181B]">{tracker.nextAction}</span>
        </p>
      )}
    </div>
  );
}

function resolveIsKeyActive(hasApiKey: boolean): boolean {
  const envHasKey = Boolean(String(import.meta.env.VITE_GEMINI_API_KEY || '').trim());
  return hasApiKey || envHasKey;
}

function ActionPlanModulesGrid({
  plan,
  completedTaskIds,
  onToggleTask,
}: {
  plan: ActionPlan;
  completedTaskIds: string[];
  onToggleTask?: (taskId: string) => void;
}): ReactElement {
  return (
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
      <ChecklistModuleCard
        icon={<Clock className="h-4 w-4" aria-hidden="true" />}
        title="Daily Routine"
        subtitle="When to stay in or step out"
        items={plan.dailyRoutine}
        variant="routine"
        prefix="routine"
        completedTaskIds={completedTaskIds}
        onToggleTask={onToggleTask}
      />
      <ChecklistModuleCard
        icon={<Home className="h-4 w-4" aria-hidden="true" />}
        title="Indoor Air Hacks"
        subtitle="Practical home steps for your budget"
        items={plan.iaqHacks}
        variant="iaq"
        prefix="hack"
        completedTaskIds={completedTaskIds}
        onToggleTask={onToggleTask}
      />
      <ChecklistModuleCard
        icon={<Leaf className="h-4 w-4" aria-hidden="true" />}
        title="Sustainable Swaps"
        subtitle="Everyday choices that protect health & air"
        items={plan.sustainableAlternatives}
        variant="swap"
        prefix="swap"
        completedTaskIds={completedTaskIds}
        onToggleTask={onToggleTask}
      />
    </div>
  );
}

interface PlanHeaderControlsProps {
  isGenerating: boolean;
  cooldownSeconds: number;
  isKeyActive: boolean;
  onGeneratePlan: () => void;
  onOpenApiModal: () => void;
}

function PlanHeaderControls({
  isGenerating,
  cooldownSeconds,
  isKeyActive,
  onGeneratePlan,
  onOpenApiModal,
}: PlanHeaderControlsProps): ReactElement {
  const triggerDisabled = isGenerating || cooldownSeconds > 0;

  return (
    <div className="flex shrink-0 flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={onGeneratePlan}
        disabled={triggerDisabled}
        className="inline-flex items-center gap-1.5 rounded-xl bg-[#1E5631] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#164225] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {renderPlanTriggerLabel(isGenerating, cooldownSeconds)}
      </button>

      <button
        type="button"
        onClick={onOpenApiModal}
        className={`rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition ${resolveKeyButtonClass(isKeyActive)}`}
      >
        {isKeyActive ? 'Gemini Key Active' : 'Add Gemini Key'}
      </button>
    </div>
  );
}

/**
 * Displays Today's Checklist header, completion progress pill, and the 3 structured action columns.
 */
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
}: ActionPlanCardsProps): ReactElement | null {
  if (!plan) return null;

  const isKeyActive = resolveIsKeyActive(hasApiKey);

  return (
    <section aria-labelledby="checklist-heading" aria-live="polite" className="space-y-4">
      <div className={SURFACE_CARD_CLASS}>
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <PlanHeaderSummary plan={plan} planMeta={planMeta} tracker={tracker} />

          <PlanHeaderControls
            isGenerating={isGenerating}
            cooldownSeconds={cooldownSeconds}
            isKeyActive={isKeyActive}
            onGeneratePlan={onGeneratePlan}
            onOpenApiModal={onOpenApiModal}
          />
        </div>

        <PlanStatusBanners
          isStaleForGemini={isStaleForGemini}
          isKeyActive={isKeyActive}
          error={error}
          cooldownSeconds={cooldownSeconds}
        />
      </div>

      <ActionPlanModulesGrid
        plan={plan}
        completedTaskIds={completedTaskIds}
        onToggleTask={onToggleTask}
      />
    </section>
  );
}

export default memo(ActionPlanCards);
