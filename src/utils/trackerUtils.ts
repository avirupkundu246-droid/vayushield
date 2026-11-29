import { SIMULATOR_ACTIONS } from '../data/presets';
import type { ActionPlan, TrackerSummary } from '../types/vayuTypes';

/**
 * Generates deterministic task IDs for all trackable items in an action plan.
 *
 * @param plan - Structured action plan.
 * @returns Array of task identifiers across routine, IAQ, and swap modules.
 */
export function buildPlanTaskIds(plan: ActionPlan | null | undefined): string[] {
  if (!plan) return [];
  const routineIds = (plan.dailyRoutine || []).map((_, idx) => `routine-${idx}`);
  const hackIds = (plan.iaqHacks || []).map((_, idx) => `hack-${idx}`);
  const swapIds = (plan.sustainableAlternatives || []).map((_, idx) => `swap-${idx}`);
  return [...routineIds, ...hackIds, ...swapIds];
}

function findPendingHackTitle(
  plan: ActionPlan | null | undefined,
  completedIds: string[]
): string | null {
  const hacks = plan?.iaqHacks ?? [];
  const hackIdx = hacks.findIndex((_, idx) => !completedIds.includes(`hack-${idx}`));
  return hackIdx !== -1 ? `Start with: ${hacks[hackIdx].title}` : null;
}

function findPendingRoutineTitle(
  plan: ActionPlan | null | undefined,
  completedIds: string[]
): string | null {
  const routines = plan?.dailyRoutine ?? [];
  const routineIdx = routines.findIndex((_, idx) => !completedIds.includes(`routine-${idx}`));
  return routineIdx !== -1
    ? `${routines[routineIdx].timeBlock}: ${routines[routineIdx].title}`
    : null;
}

function isSeverePeakHour(numericAqi: number, currentHour: number): boolean {
  return numericAqi > 200 && (currentHour < 10 || currentHour >= 18);
}

function isModerateAfternoon(numericAqi: number, currentHour: number): boolean {
  return numericAqi > 150 && currentHour >= 12 && currentHour <= 15;
}

function getAqiTimedAdvice(numericAqi: number, currentHour: number): string | null {
  if (isSeverePeakHour(numericAqi, currentHour)) {
    return `Keep doors & windows closed right now (AQI ${numericAqi}) and run indoor filtration.`;
  }
  if (isModerateAfternoon(numericAqi, currentHour)) {
    return 'Afternoon air dip: open windows for 15 minutes only if outdoor visibility looks clear, then close them.';
  }
  return null;
}

function resolveNextAction(
  plan: ActionPlan | null | undefined,
  completedIds: string[],
  simulatorCount: number,
  numericAqi: number,
  currentHour: number
): string {
  const timedAdvice = getAqiTimedAdvice(numericAqi, currentHour);
  if (timedAdvice) return timedAdvice;

  const pendingTask =
    findPendingHackTitle(plan, completedIds) ?? findPendingRoutineTitle(plan, completedIds);
  if (pendingTask) return pendingTask;

  if (simulatorCount < SIMULATOR_ACTIONS.length) {
    return 'Try adding one more clean-air habit in the Impact & Q&A tab.';
  }
  return 'Great work—all of today’s protective steps are checked off.';
}

/**
 * Computes Today's Checklist completion progress and a context-aware next action.
 *
 * @param params - Tracker computation inputs.
 * @returns Tracker summary metrics.
 */
export function computeProtectionTracker({
  plan,
  completedPlanTaskIds,
  enabledSimulatorIds,
  aqi,
  currentHour = new Date().getHours(),
}: {
  plan: ActionPlan | null | undefined;
  completedPlanTaskIds: string[];
  enabledSimulatorIds: string[];
  aqi: number;
  currentHour?: number;
}): TrackerSummary {
  const planTaskIds = buildPlanTaskIds(plan);
  const completedPlanCount = planTaskIds.filter((id) => completedPlanTaskIds.includes(id)).length;
  const simulatorCount = (enabledSimulatorIds || []).length;
  const totalTasks = planTaskIds.length + SIMULATOR_ACTIONS.length;
  const completedTasks = completedPlanCount + simulatorCount;
  const completionRatio = totalTasks > 0 ? completedTasks / totalTasks : 0;

  return {
    totalTasks,
    completedTasks,
    completedPlanCount,
    totalPlanTasks: planTaskIds.length,
    readinessPct: Math.min(100, Math.round(completionRatio * 100)),
    nextAction: resolveNextAction(
      plan,
      completedPlanTaskIds,
      simulatorCount,
      Number(aqi || 0),
      currentHour
    ),
  };
}
