import { fireEvent, render, screen } from '@testing-library/react';
import React from 'react';
import { describe, expect, it } from 'vitest';
import ExposureProjectionChart from '../components/charts/ExposureProjectionChart';
import HourlySmogAreaChart from '../components/charts/HourlySmogAreaChart';
import PollutantGaugeDonut from '../components/charts/PollutantGaugeDonut';
import { SAMPLE_SEVERE_SCENARIO } from '../data/presets';
import {
  computeExposureProjection,
  computePollutantBreakdown,
  findBestVentilationWindow,
  getHourlyActivityRecommendation,
} from '../utils/chartMath';

describe('Chart Math Utilities', () => {
  it('identifies the lowest-pollution 3-hour ventilation window and activity statuses', () => {
    const windowInfo = findBestVentilationWindow(SAMPLE_SEVERE_SCENARIO.fallbackMetrics.hourly);
    expect(windowInfo).not.toBeNull();
    expect(windowInfo.startHour).toBe('13:00');
    expect(windowInfo.endHour).toBe('15:00');
    expect(windowInfo.avgPm25).toBeLessThan(150);

    expect(getHourlyActivityRecommendation(45, 12)).toBe('Safe to Ventilate');
    expect(getHourlyActivityRecommendation(160, 80)).toBe('Mask Required');
    expect(getHourlyActivityRecommendation(280, 190)).toBe('Stay Indoors');
  });

  it('computes pollutant WHO exceedance ratios and normalized donut shares summing near 100%', () => {
    const breakdown = computePollutantBreakdown(
      { pm25: 150, pm10: 225, no2: 50, o3: 50 },
      ['infants', 'asthma', 'commuters']
    );

    expect(breakdown).toHaveLength(4);
    expect(breakdown[0].label).toBe('PM2.5');
    expect(breakdown[0].whoMultiple).toBe(10);
    expect(breakdown[1].whoMultiple).toBe(5);

    const shareSum = breakdown.reduce((acc, item) => acc + item.sharePct, 0);
    expect(shareSum).toBeGreaterThanOrEqual(99);
    expect(shareSum).toBeLessThanOrEqual(101);
  });

  it('computes baseline vs protected exposure and 12-month cumulative CO2 & PM2.5 curve', () => {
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
  });
});

describe('Interactive SVG Chart Components', () => {
  it('renders HourlySmogAreaChart with WHO threshold and updates crosshair tooltip on focus', () => {
    render(
      React.createElement(HourlySmogAreaChart, {
        hourly: SAMPLE_SEVERE_SCENARIO.fallbackMetrics.hourly,
      })
    );

    expect(screen.getByText(/Best Window: 13:00–15:00/i)).toBeInTheDocument();
    expect(screen.getByText(/WHO Safe \(15 µg\/m³\)/i)).toBeInTheDocument();

    const morningPoint = screen.getByRole('button', { name: /08:00: AQI/i });
    fireEvent.focus(morningPoint);
    expect(screen.getByText(/Stay Indoors/i)).toBeInTheDocument();
  });

  it('renders PollutantGaugeDonut and switches household callout on pollutant click', () => {
    render(
      React.createElement(PollutantGaugeDonut, {
        metrics: SAMPLE_SEVERE_SCENARIO.fallbackMetrics,
        family: ['infants', 'commuters'],
      })
    );

    expect(
      screen.getByRole('img', { name: /Radial AQI gauge showing US AQI 348/i })
    ).toBeInTheDocument();

    const no2Btn = screen.getByRole('button', { name: /Inspect NO₂/i });
    fireEvent.click(no2Btn);
    expect(screen.getByText(/Traffic exhaust & gas-stove NO₂/i)).toBeInTheDocument();
  });

  it('renders ExposureProjectionChart and updates month readout on focus', () => {
    render(
      React.createElement(ExposureProjectionChart, {
        aqi: 300,
        pm25: 180,
        pm25ReductionPct: 50,
        annualCo2SavedKg: 1200,
        completedChecklistRatio: 0.5,
      })
    );

    expect(screen.getByText(/-59% total exposure/i)).toBeInTheDocument();
    const month6Point = screen.getByRole('button', { name: /Month 6: 600 kg CO2 saved/i });
    fireEvent.focus(month6Point);
    expect(screen.getByText(/Month 6: 600 kg CO₂/i)).toBeInTheDocument();
  });
});
