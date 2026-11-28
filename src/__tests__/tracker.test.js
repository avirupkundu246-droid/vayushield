import { describe, expect, it } from 'vitest';
import { SAMPLE_SEVERE_SCENARIO } from '../data/presets';
import { buildDemoActionPlan } from '../services/geminiService';
import { computeProtectionTracker } from '../utils/trackerUtils';

describe('Protection Tracker Utilities', () => {
  it('computes completed task counts, readiness percentage, and time-aware next action', () => {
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
  });
});
