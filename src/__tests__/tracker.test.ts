import { describe, expect, it } from 'vitest';
import { SAMPLE_SEVERE_SCENARIO } from '../data/presets';
import { buildDemoActionPlan } from '../services/geminiService';
import { buildPlanTaskIds, computeProtectionTracker } from '../utils/trackerUtils';

describe('Protection Tracker Utilities', () => {
  it('computes completed task counts, readiness percentage, and time-aware next action', () => {
    expect(buildPlanTaskIds(null)).toEqual([]);

    const emptyTracker = computeProtectionTracker({
      plan: null,
      completedPlanTaskIds: [],
      enabledSimulatorIds: [],
      aqi: 0,
      currentHour: 11,
    });
    expect(emptyTracker.totalPlanTasks).toBe(0);

    const plan = buildDemoActionPlan(
      SAMPLE_SEVERE_SCENARIO.city,
      SAMPLE_SEVERE_SCENARIO.fallbackMetrics,
      SAMPLE_SEVERE_SCENARIO.profile
    );

    const morningTracker = computeProtectionTracker({
      plan,
      completedPlanTaskIds: ['routine-0', 'hack-0'],
      enabledSimulatorIds: ['clean-air-room', 'shift-walk-time'],
      aqi: 348,
      currentHour: 8,
    });

    expect(morningTracker.completedPlanCount).toBe(2);
    expect(morningTracker.completedTasks).toBe(4);
    expect(morningTracker.totalTasks).toBe(15);
    expect(morningTracker.readinessPct).toBe(27);
    expect(morningTracker.nextAction).toContain('Keep doors & windows closed right now');

    const middayTracker = computeProtectionTracker({
      plan,
      completedPlanTaskIds: [],
      enabledSimulatorIds: [],
      aqi: 220,
      currentHour: 13,
    });
    expect(middayTracker.nextAction).toContain('Afternoon air dip');

    const startHack = computeProtectionTracker({
      plan,
      completedPlanTaskIds: [],
      enabledSimulatorIds: [],
      aqi: 95,
      currentHour: 11,
    });
    expect(startHack.nextAction).toContain('Start with:');

    const allHacksDone = computeProtectionTracker({
      plan,
      completedPlanTaskIds: ['hack-0', 'hack-1', 'hack-2'],
      enabledSimulatorIds: [],
      aqi: 95,
      currentHour: 11,
    });
    expect(allHacksDone.nextAction).toContain('Peak Thermal Inversion Lock-In');

    const planDoneSimPending = computeProtectionTracker({
      plan,
      completedPlanTaskIds: [
        'routine-0',
        'routine-1',
        'routine-2',
        'routine-3',
        'hack-0',
        'hack-1',
        'hack-2',
        'swap-0',
        'swap-1',
        'swap-2',
        'swap-3',
      ],
      enabledSimulatorIds: ['clean-air-room'],
      aqi: 95,
      currentHour: 11,
    });
    expect(planDoneSimPending.nextAction).toContain('Impact & Q&A');

    const allDone = computeProtectionTracker({
      plan,
      completedPlanTaskIds: [
        'routine-0',
        'routine-1',
        'routine-2',
        'routine-3',
        'hack-0',
        'hack-1',
        'hack-2',
        'swap-0',
        'swap-1',
        'swap-2',
        'swap-3',
      ],
      enabledSimulatorIds: [
        'metro-commute',
        'clean-air-room',
        'shift-walk-time',
        'cooking-exhaust',
      ],
      aqi: 95,
      currentHour: 11,
    });
    expect(allDone.readinessPct).toBe(100);
    expect(allDone.nextAction).toContain('checked off');
  });
});
