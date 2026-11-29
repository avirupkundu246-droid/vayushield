import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import ChoiceImpactSimulator from '../components/ChoiceImpactSimulator';
import { SIMULATOR_ACTIONS } from '../data/presets';
import { calculateSimulatorMetrics, validateSimulatorState } from '../utils/simulatorMath';

describe('Choice Impact Simulator Math', () => {
  it('validates persisted simulator state and rejects malformed fields safely', () => {
    expect(validateSimulatorState(null)).toBeNull();
    const cleaned = validateSimulatorState({
      enabledIds: ['metro-commute', 'unknown-id'],
      sliderValues: { 'metro-commute': 20, bogus: 99, 'clean-air-room': 'bad' },
    });
    expect(cleaned?.enabledIds).toEqual(['metro-commute']);
    expect(cleaned?.sliderValues['metro-commute']).toBe(20);
    expect(cleaned?.sliderValues['clean-air-room']).toBe(12);

    const partial = validateSimulatorState({
      enabledIds: 'not-array',
      sliderValues: 'not-object',
    });
    expect(partial?.enabledIds).toEqual(['clean-air-room', 'shift-walk-time']);
  });

  it('returns zero reduction and zero CO2 savings when no habits are active', () => {
    const result = calculateSimulatorMetrics([], {}, 300);
    expect(result.pm25ReductionPct).toBe(0);
    expect(result.annualCo2SavedKg).toBe(0);
    expect(result.lungScore).toBeGreaterThanOrEqual(22);

    const defaultAqiResult = calculateSimulatorMetrics(['cooking-exhaust'], {}, 0);
    expect(defaultAqiResult.pm25ReductionPct).toBe(14);
  });

  it('scales CO2 saved and PM2.5 reduction dynamically with slider distance', () => {
    const lowCommute = calculateSimulatorMetrics(['metro-commute'], { 'metro-commute': 4 }, 250);
    const highCommute = calculateSimulatorMetrics(['metro-commute'], { 'metro-commute': 20 }, 250);

    expect(highCommute.annualCo2SavedKg).toBeGreaterThan(lowCommute.annualCo2SavedKg);
    expect(highCommute.pm25ReductionPct).toBeGreaterThan(lowCommute.pm25ReductionPct);
  });

  it('caps compound PM2.5 reduction at 86% and maximizes lung score when all protections active', () => {
    const allIds = SIMULATOR_ACTIONS.map((a) => a.id);
    const maxResult = calculateSimulatorMetrics(
      allIds,
      { 'metro-commute': 30, 'clean-air-room': 24 },
      348
    );

    expect(maxResult.pm25ReductionPct).toBeGreaterThanOrEqual(80);
    expect(maxResult.pm25ReductionPct).toBeLessThanOrEqual(86);
    expect(maxResult.annualCo2SavedKg).toBeGreaterThan(1500);
    expect(maxResult.lungScore).toBeGreaterThanOrEqual(95);
  });
});

describe('ChoiceImpactSimulator Component', () => {
  it('recalculates displayed metrics in real time across score tiers and slider adjustments', () => {
    const { rerender } = render(<ChoiceImpactSimulator aqi={380} enabledIds={[]} />);
    expect(screen.getByText('41')).toBeInTheDocument();

    rerender(<ChoiceImpactSimulator aqi={320} />);
    expect(screen.getAllByText(/37 kg/i).length).toBeGreaterThanOrEqual(1);

    const metroToggle = screen.getByRole('button', {
      name: /Toggle Take the Metro or bus instead of driving/i,
    });
    fireEvent.click(metroToggle);
    expect(screen.getAllByText(/730 kg/i).length).toBeGreaterThanOrEqual(1);

    const activateAll = screen.getByRole('button', { name: /Activate All Protections/i });
    fireEvent.click(activateAll);
    expect(screen.getAllByText(/-61%/i).length).toBeGreaterThanOrEqual(1);

    const distanceSlider = screen.getByLabelText(/Daily distance shifted/i);
    fireEvent.change(distanceSlider, { target: { value: '20' } });
    expect(screen.getByText(/20 km\/day/i)).toBeInTheDocument();

    const resetBtn = screen.getByRole('button', { name: /Reset/i });
    fireEvent.click(resetBtn);
    expect(screen.getAllByText(/37 kg/i).length).toBeGreaterThanOrEqual(1);

    rerender(<ChoiceImpactSimulator aqi={45} />);
    expect(screen.getByText('97')).toBeInTheDocument();
  });
});
