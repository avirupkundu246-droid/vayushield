import type { SimulatorAction } from '../types/vayuTypes';

export const SIMULATOR_ACTIONS: SimulatorAction[] = [
  {
    id: 'metro-commute',
    title: 'Take the Metro or bus instead of driving',
    category: 'Clean Transit',
    description: 'Cuts traffic-corridor soot inhalation and lowers daily tailpipe emissions.',
    pm25ReductionBase: 16,
    co2SavedPerDayKg: 1.9,
    hasSlider: true,
    sliderLabel: 'Daily distance shifted',
    sliderMin: 2,
    sliderMax: 30,
    sliderStep: 2,
    sliderUnit: 'km/day',
    defaultSliderValue: 10,
  },
  {
    id: 'clean-air-room',
    title: 'Seal bedroom & run a DIY or HEPA air filter',
    category: 'Clean Air Room',
    description: 'Creates a filtered sleeping zone that cuts overnight fine-particle breathing.',
    pm25ReductionBase: 34,
    co2SavedPerDayKg: 0.1,
    hasSlider: true,
    sliderLabel: 'Daily filter runtime',
    sliderMin: 4,
    sliderMax: 24,
    sliderStep: 2,
    sliderUnit: 'hrs/day',
    defaultSliderValue: 12,
  },
  {
    id: 'shift-walk-time',
    title: 'Move outdoor walks from 7 AM to 1–3 PM',
    category: 'Smart Timing',
    description: 'Avoids early-morning smog trapping near street level.',
    pm25ReductionBase: 18,
    co2SavedPerDayKg: 0,
    hasSlider: false,
  },
  {
    id: 'cooking-exhaust',
    title: 'Use kitchen exhaust or induction while cooking',
    category: 'Clean Kitchen',
    description: 'Prevents fine smoke and nitrogen dioxide spikes inside closed winter rooms.',
    pm25ReductionBase: 14,
    co2SavedPerDayKg: 0.75,
    hasSlider: false,
  },
];

export const QUICK_ASK_PROMPTS: string[] = [
  'Is it safe for my 4-year-old to play outside right now?',
  'How do I seal sliding windows on a ₹500 budget?',
  'When is the safest 20-minute window to air out our kitchen today?',
  'How do I build a DIY box-fan air filter at home?',
];
