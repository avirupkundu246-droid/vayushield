import { AQI_THRESHOLDS, WHO_LIMITS, getAqiSeverity } from '../constants/airQualityConstants';
import type {
  ActionPlan,
  AirQualityMetrics,
  CityInfo,
  HouseholdProfile,
  RoutineSlot,
} from '../types/vayuTypes';
import { buildIaqHacks } from './demoPlanHacks';
import { buildSustainableSwaps } from './demoPlanSwaps';

interface PlanBuildContext {
  profile: HouseholdProfile;
  hasInfants: boolean;
  hasElderly: boolean;
  hasAsthma: boolean;
  hasCommuters: boolean;
  hasPets: boolean;
  isSevere: boolean;
  isPoorOrWorse: boolean;
}

function getCommuteAdvice(commute: string): string {
  if (commute === 'two-wheeler' || commute === 'walk-cycle') {
    return 'Wear a snug, nose-bridge-sealed N95 mask and wraparound eyewear; avoid arterial highways where diesel soot spikes 3×.';
  }
  if (commute === 'car') {
    return 'Keep cabin AC on RECIRCULATE mode (never fresh-air intake in traffic jams) or shift non-essential trips to Metro/bus.';
  }
  return 'Use enclosed Metro corridors where possible and keep an N95 mask on for station feeder walks.';
}

function buildMorningSlot(ctx: PlanBuildContext): RoutineSlot {
  const windowLabel =
    ctx.profile.housing === 'high-rise' ? 'balcony doors' : 'ground-floor windows and doors';
  const guidance = ctx.isPoorOrWorse
    ? `Cold ground air traps overnight vehicle and biomass smoke near street level. Keep all ${windowLabel} shut. Move morning walks indoors.`
    : 'Light morning haze possible. Sensitive members should warm up indoors before stepping out.';
  const targetGroup =
    ctx.hasInfants || ctx.hasElderly ? 'Infants, Seniors & Asthma Care' : 'All Household';

  return {
    timeBlock: '06:00 – 09:30 AM',
    status: ctx.isPoorOrWorse ? 'avoid' : 'caution',
    title: 'Peak Thermal Inversion Lock-In',
    guidance,
    targetGroup,
  };
}

function buildCommuteSlot(ctx: PlanBuildContext): RoutineSlot {
  const inhalerNote = ctx.hasAsthma
    ? ' Keep rescue inhaler accessible during temperature transitions.'
    : '';
  return {
    timeBlock: '09:30 – 12:30 PM',
    status: ctx.isSevere ? 'avoid' : 'caution',
    title: 'Morning Commute & School Transit',
    guidance: `${getCommuteAdvice(ctx.profile.commute)}${inhalerNote}`,
    targetGroup: ctx.hasCommuters ? 'Commuters & School Trips' : 'Outdoor Errands',
  };
}

function buildMiddaySlot(ctx: PlanBuildContext): RoutineSlot {
  const guidance = ctx.isSevere
    ? 'Surface warming temporarily lifts the smog ceiling slightly. Open cross-windows for max 15–20 mins ONLY if outdoor haze visibly clears, then re-seal and run filtration.'
    : 'Safest 2-hour window of the day for brisk errands, dog walks, and 30 minutes of cross-ventilation.';
  return {
    timeBlock: '01:00 – 03:30 PM',
    status: ctx.isSevere ? 'caution' : 'safe',
    title: 'Solar Mixing Window (Brief Air Exchange)',
    guidance,
    targetGroup: ctx.hasPets ? 'Ventilation, Pets & Errands' : 'Safe Outdoor Window',
  };
}

function buildEveningSlot(ctx: PlanBuildContext): RoutineSlot {
  const guidance =
    ctx.profile.cookingFuel === 'solid-fuel'
      ? 'Avoid indoor smoke buildup: move cooking to ventilated outdoor alcove or transition to electric/LPG.'
      : 'Run kitchen exhaust fan continuously while cooking and keep bedroom doors closed to preserve clean sleep air.';
  const targetGroup =
    ctx.hasInfants || ctx.hasAsthma ? 'Sleep Zone Protection' : 'Kitchen & Living Zone';

  return {
    timeBlock: '05:30 – 11:00 PM',
    status: ctx.isPoorOrWorse ? 'avoid' : 'caution',
    title: 'Evening Rush & Cooking Peak',
    guidance,
    targetGroup,
  };
}

function formatVulnerableGroupText(flags: PlanBuildContext): string {
  const labels = [
    flags.hasInfants ? 'infants/toddlers' : '',
    flags.hasAsthma ? 'asthma-sensitive members' : '',
    flags.hasElderly ? 'seniors' : '',
    flags.hasCommuters ? 'daily commuters' : '',
  ].filter(Boolean);
  return labels.join(', ') || 'your household';
}

/**
 * Builds a deterministic, household-tailored adaptive smog protection plan for offline/demo use.
 *
 * @param city - Active city metadata.
 * @param metrics - Air quality metrics.
 * @param profile - Household context.
 * @returns Structured action plan.
 */
export function buildDemoActionPlan(
  city: CityInfo,
  metrics: AirQualityMetrics,
  profile: HouseholdProfile
): ActionPlan {
  const severity = getAqiSeverity(metrics.aqi);
  const flags: PlanBuildContext = {
    profile,
    hasInfants: profile.family.includes('infants'),
    hasElderly: profile.family.includes('elderly'),
    hasAsthma: profile.family.includes('asthma'),
    hasCommuters: profile.family.includes('commuters'),
    hasPets: profile.family.includes('pets'),
    isSevere: metrics.aqi > AQI_THRESHOLDS.poorMax,
    isPoorOrWorse: metrics.aqi > AQI_THRESHOLDS.moderateMax,
  };
  const focusText = flags.isSevere
    ? 'strict indoor sealing, clean-air bedroom zoning, and avoiding morning inversion plumes'
    : 'smart midday ventilation and filtered commutes';

  return {
    executiveSummary: `${city.name} is currently at US AQI ${metrics.aqi} (${severity.label}) with PM2.5 at ${metrics.pm25} µg/m³ (${(metrics.pm25 / WHO_LIMITS.pm25).toFixed(1)}× WHO 24-hour guideline). Priority protection is required for ${formatVulnerableGroupText(flags)}, focusing on ${focusText}.`,
    dailyRoutine: [
      buildMorningSlot(flags),
      buildCommuteSlot(flags),
      buildMiddaySlot(flags),
      buildEveningSlot(flags),
    ],
    iaqHacks: buildIaqHacks(profile),
    sustainableAlternatives: buildSustainableSwaps(profile.commute),
  };
}
