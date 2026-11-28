import { SIMULATOR_ACTIONS } from '../data/presets';

/**
 * Generates deterministic task IDs for all trackable items in an action plan.
 *
 * @param {object | null | undefined} plan - Structured action plan object.
 * @returns {string[]} Array of task identifiers across routine, IAQ, and swap modules.
 */
export function buildPlanTaskIds(plan) {
  if (!plan) return [];
  const routineIds = (plan.dailyRoutine || []).map((_, idx) => `routine-${idx}`);
  const hackIds = (plan.iaqHacks || []).map((_, idx) => `hack-${idx}`);
  const swapIds = (plan.sustainableAlternatives || []).map((_, idx) => `swap-${idx}`);
  return [...routineIds, ...hackIds, ...swapIds];
}

/**
 * Computes Today's Checklist completion progress and a context-aware next action.
 *
 * @param {object} params - Tracker computation parameters.
 * @param {object} params.plan - Current daily action plan.
 * @param {string[]} params.completedPlanTaskIds - Checked-off plan task IDs.
 * @param {string[]} params.enabledSimulatorIds - Active Choice Impact Simulator IDs.
 * @param {number} params.aqi - Current city US AQI reading.
 * @param {number} [params.currentHour] - Local hour (0–23) for time-sensitive guidance.
 * @returns {{totalTasks: number, completedTasks: number, completedPlanCount: number, totalPlanTasks: number, readinessPct: number, nextAction: string}} Tracker summary metrics.
 */
export function computeProtectionTracker({
  plan,
  completedPlanTaskIds,
  enabledSimulatorIds,
  aqi,
  currentHour = new Date().getHours(),
}) {
  const planTaskIds = buildPlanTaskIds(plan);
  const completedPlanCount = planTaskIds.filter((id) =>
    completedPlanTaskIds.includes(id)
  ).length;
  const simulatorCount = (enabledSimulatorIds || []).length;

  const totalTasks = planTaskIds.length + SIMULATOR_ACTIONS.length;
  const completedTasks = completedPlanCount + simulatorCount;

  const completionRatio = totalTasks > 0 ? completedTasks / totalTasks : 0;
  const readinessPct = Math.min(100, Math.round(completionRatio * 100));

  const numericAqi = Number(aqi || 0);
  let nextAction = '';

  if (numericAqi > 200 && (currentHour < 10 || currentHour >= 18)) {
    nextAction = `Keep doors & windows closed right now (AQI ${numericAqi}) and run indoor filtration.`;
  } else if (numericAqi > 150 && currentHour >= 12 && currentHour <= 15) {
    nextAction =
      'Afternoon air dip: open windows for 15 minutes only if outdoor visibility looks clear, then close them.';
  } else {
    const firstUncheckedHackIdx = (plan?.iaqHacks || []).findIndex(
      (_, idx) => !completedPlanTaskIds.includes(`hack-${idx}`)
    );
    const firstUncheckedRoutineIdx = (plan?.dailyRoutine || []).findIndex(
      (_, idx) => !completedPlanTaskIds.includes(`routine-${idx}`)
    );

    if (firstUncheckedHackIdx !== -1) {
      nextAction = `Start with: ${plan.iaqHacks[firstUncheckedHackIdx].title}`;
    } else if (firstUncheckedRoutineIdx !== -1) {
      const slot = plan.dailyRoutine[firstUncheckedRoutineIdx];
      nextAction = `${slot.timeBlock}: ${slot.title}`;
    } else if (simulatorCount < SIMULATOR_ACTIONS.length) {
      nextAction = 'Try adding one more clean-air habit in the Impact & Q&A tab.';
    } else {
      nextAction = 'Great work—all of today’s protective steps are checked off.';
    }
  }

  return {
    totalTasks,
    completedTasks,
    completedPlanCount,
    totalPlanTasks: planTaskIds.length,
    readinessPct,
    nextAction,
  };
}
