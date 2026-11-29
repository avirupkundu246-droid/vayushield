import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import HourlyForecastChart from '../components/charts/HourlyForecastChart';
import ImpactProjectionChart from '../components/charts/ImpactProjectionChart';
import PollutantRingChart from '../components/charts/PollutantRingChart';
import { SAMPLE_SEVERE_SCENARIO } from '../data/presets';
import {
  computeExposureProjection,
  computePollutantBreakdown,
  findBestVentilationWindow,
  getHourlyActivityRecommendation,
} from '../utils/chartMath';

describe('Chart Math Utilities', () => {
  it('identifies the lowest-pollution 3-hour ventilation window and activity statuses', () => {
    const windowInfo = findBestVentilationWindow(
      SAMPLE_SEVERE_SCENARIO.fallbackMetrics.hourly || []
    );
    expect(windowInfo).not.toBeNull();
    if (windowInfo) {
      expect(windowInfo.startHour).toBe('13:00');
      expect(windowInfo.endHour).toBe('15:00');
      expect(windowInfo.avgPm25).toBeLessThan(150);
    }

    const singlePointWindow = findBestVentilationWindow([{ hour: '09:00', pm25: 25, aqi: 75 }]);
    expect(singlePointWindow).toMatchObject({ startHour: '09:00', endHour: '09:00' });

    expect(findBestVentilationWindow([])).toBeNull();
    expect(getHourlyActivityRecommendation(45, 12)).toBe('Safe to Ventilate');
    expect(getHourlyActivityRecommendation(160, 80)).toBe('Mask Required');
    expect(getHourlyActivityRecommendation(280, 190)).toBe('Stay Indoors');
  });

  it('computes pollutant WHO exceedance ratios for both sensitive and general households', () => {
    const breakdownSensitive = computePollutantBreakdown(
      { aqi: 200, pm25: 150, pm10: 225, no2: 50, o3: 50 },
      ['infants', 'asthma', 'commuters']
    );

    expect(breakdownSensitive).toHaveLength(4);
    expect(breakdownSensitive[0].label).toBe('PM2.5');
    expect(breakdownSensitive[0].whoMultiple).toBe(10);
    expect(breakdownSensitive[1].whoMultiple).toBe(5);
    expect(breakdownSensitive[2].guidance).toContain('Traffic exhaust');

    const breakdownGeneral = computePollutantBreakdown(
      { aqi: 80, pm25: 15, pm10: 45, no2: 25, o3: 50 },
      []
    );
    expect(breakdownGeneral[0].guidance).toContain('N95 masks');
    expect(breakdownGeneral[1].guidance).toContain('upper airways');
    expect(breakdownGeneral[2].guidance).toContain('Combustion gas');

    const shareSum = breakdownSensitive.reduce((acc, item) => acc + item.sharePct, 0);
    expect(shareSum).toBeGreaterThanOrEqual(99);
    expect(shareSum).toBeLessThanOrEqual(101);
  });

  it('computes baseline vs protected exposure and clamps max combined reduction', () => {
    const projection = computeExposureProjection({
      aqi: 300,
      pm25: 180,
      pm25ReductionPct: 50,
      annualCo2SavedKg: 1200,
      completedChecklistRatio: 0.5,
    });

    expect(projection.baselinePm25).toBe(180);
    expect(projection.checklistBonusPct).toBe(9);
    expect(projection.combinedReductionPct).toBe(59);
    expect(projection.protectedPm25).toBeLessThan(80);
    expect(projection.curve).toHaveLength(12);
    expect(projection.curve[0].cumulativeCo2Kg).toBe(100);
    expect(projection.curve[11].cumulativeCo2Kg).toBe(1200);
    expect(projection.curve[11].cumulativePm25AvoidedMg).toBeGreaterThan(0);

    const clamped = computeExposureProjection({
      aqi: 200,
      pm25: 0,
      pm25ReductionPct: 86,
      annualCo2SavedKg: 0,
      completedChecklistRatio: 1,
    });
    expect(clamped.baselinePm25).toBe(120);
    expect(clamped.combinedReductionPct).toBe(88);
  });
});

describe('Interactive SVG Chart Components', () => {
  it('renders HourlyForecastChart with WHO threshold, handles empty data, and supports keyboard/mouse crosshair', () => {
    const { container, rerender } = render(<HourlyForecastChart hourly={[]} />);
    expect(container.firstChild).toBeNull();

    rerender(<HourlyForecastChart hourly={SAMPLE_SEVERE_SCENARIO.fallbackMetrics.hourly || []} />);

    expect(screen.getByText(/Best Window: 13:00–15:00/i)).toBeInTheDocument();
    expect(screen.getByText(/WHO Safe \(15 µg\/m³\)/i)).toBeInTheDocument();

    const morningPoint = screen.getByRole('button', { name: /08:00: AQI/i });
    fireEvent.keyDown(morningPoint, { key: 'Enter' });
    expect(screen.getByText(/Stay Indoors/i)).toBeInTheDocument();

    const middayPoint = screen.getByRole('button', { name: /14:00: AQI/i });
    fireEvent.keyDown(middayPoint, { key: ' ' });
    fireEvent.mouseEnter(middayPoint);
    fireEvent.click(middayPoint);
    expect(screen.getByText(/14:00/i)).toBeInTheDocument();
  });

  it('renders PollutantRingChart and switches household callout on click, hover, and keyboard Enter', () => {
    render(
      <PollutantRingChart
        metrics={SAMPLE_SEVERE_SCENARIO.fallbackMetrics}
        family={['infants', 'commuters']}
      />
    );

    expect(
      screen.getByRole('img', { name: /Radial AQI gauge showing US AQI 348/i })
    ).toBeInTheDocument();

    const no2Segment = screen.getByRole('button', { name: /Inspect NO₂/i });
    fireEvent.keyDown(no2Segment, { key: 'Enter' });
    expect(screen.getByText(/Traffic exhaust & gas-stove NO₂/i)).toBeInTheDocument();

    const o3LegendBtn = screen.getByRole('button', { name: /^O₃/i });
    fireEvent.click(o3LegendBtn);
    expect(screen.getByText(/Ground-level ozone peaks/i)).toBeInTheDocument();
  });

  it('renders ImpactProjectionChart and updates month readout on focus, click, and Space key', () => {
    render(
      <ImpactProjectionChart
        aqi={300}
        pm25={180}
        pm25ReductionPct={50}
        annualCo2SavedKg={1200}
        completedChecklistRatio={0.5}
      />
    );

    expect(screen.getByText(/-59% total exposure/i)).toBeInTheDocument();
    const month6Point = screen.getByRole('button', { name: /Month 6: 600 kg CO2 saved/i });
    fireEvent.keyDown(month6Point, { key: ' ' });
    fireEvent.click(month6Point);
    expect(screen.getByText(/Month 6: 600 kg CO₂/i)).toBeInTheDocument();
  });
});
