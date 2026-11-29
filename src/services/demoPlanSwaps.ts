import type { SustainableSwap } from '../types/vayuTypes';

/**
 * Builds sustainable alternative swap cards tailored to household commute habits.
 *
 * @param commute - Active household commute mode.
 * @returns List of sustainable swaps.
 */
export function buildSustainableSwaps(commute: string): SustainableSwap[] {
  const isPersonalVehicle = commute === 'car' || commute === 'two-wheeler';
  return [
    {
      swapTitle: isPersonalVehicle
        ? 'Shift 10 km Daily Commute from Personal Vehicle to Metro / Bus'
        : 'Carpool & EV Feeder Last-Mile Consolidation',
      category: 'Clean Mobility',
      pm25Impact: 'Reduces daily personal PM2.5 inhalation by ~28–38%',
      co2Impact: 'Cuts household CO2 emissions by ~1.6 kg/day (584 kg/yr)',
      actionDetail:
        'Eliminates peak tailpipe NO2 & ultrafine soot inside congested traffic corridors while cutting winter urban emissions.',
    },
    {
      swapTitle: 'Replace High-Emission Cooking Simmers with Induction / Pressure Cooking',
      category: 'Clean Energy',
      pm25Impact: 'Lowers indoor kitchen PM2.5 & NO2 spikes by ~45%',
      co2Impact: 'Saves ~0.75 kg CO2/day (~274 kg/yr)',
      actionDetail:
        'Closed winter homes trap combustion gases; electric induction removes indoor flame byproducts and cuts cooking time by 35%.',
    },
    {
      swapTitle: 'RWA / Neighborhood Zero-Burning Composting Pact',
      category: 'Community Clean Air',
      pm25Impact: 'Prevents acute 300+ µg/m³ PM2.5 & local smoke plumes',
      co2Impact: 'Prevents ~1.4 kg CO2e/day of open-burning emissions per block',
      actionDetail:
        'Coordinate with building security and neighbors to compost dry winter leaves instead of burning them at dawn.',
    },
    {
      swapTitle: 'Reusable Washable Pre-Filters + Fit-Checked N95 Rotation',
      category: 'Low-Waste Protection',
      pm25Impact: 'Blocks ≥95% of airborne PM2.5 during outdoor errands',
      co2Impact: 'Cuts mask waste by 80% (~0.2 kg CO2/week)',
      actionDetail:
        'Rotate 3–4 N95 respirators in breathable paper bags (reusable up to 40 hours each unless damp or damaged).',
    },
  ];
}
