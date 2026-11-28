import {
  BUDGET_TIERS,
  COMMUTE_MODES,
  COOKING_FUELS,
  FAMILY_MEMBERS_OPTIONS,
  HOUSING_TYPES,
} from '../data/presets';

export const GEMINI_MODEL = 'gemini-3.5-flash-lite';
export const GEMINI_FALLBACK_MODELS = ['gemini-3.5-flash-lite', 'gemini-4-hydrogen'];

export const ACTION_PLAN_SCHEMA = {
  type: 'object',
  properties: {
    executiveSummary: {
      type: 'string',
      description:
        '2-sentence risk summary tailored to the city AQI and household vulnerabilities.',
    },
    dailyRoutine: {
      type: 'array',
      description: '4 to 5 chronological time-block routine recommendations.',
      items: {
        type: 'object',
        properties: {
          timeBlock: { type: 'string', description: 'e.g. 06:00 – 09:30 AM' },
          status: {
            type: 'string',
            enum: ['avoid', 'caution', 'safe'],
            description: 'Risk level for outdoor exposure during this window.',
          },
          title: { type: 'string' },
          guidance: { type: 'string' },
          targetGroup: { type: 'string' },
        },
        required: ['timeBlock', 'status', 'title', 'guidance', 'targetGroup'],
      },
    },
    iaqHacks: {
      type: 'array',
      description:
        '3 to 4 practical, budget-matched indoor air quality interventions with step-by-step instructions.',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          estimatedCost: { type: 'string' },
          effectiveness: { type: 'string', description: 'e.g. Cuts indoor PM2.5 by 55–75%' },
          steps: {
            type: 'array',
            items: { type: 'string' },
          },
        },
        required: ['title', 'estimatedCost', 'effectiveness', 'steps'],
      },
    },
    sustainableAlternatives: {
      type: 'array',
      description:
        '3 to 4 concrete lifestyle or community swaps with quantified PM2.5 and CO2 impacts.',
      items: {
        type: 'object',
        properties: {
          swapTitle: { type: 'string' },
          category: { type: 'string' },
          pm25Impact: {
            type: 'string',
            description: 'Quantified personal PM2.5 inhalation reduction',
          },
          co2Impact: { type: 'string', description: 'Quantified daily or annual CO2 reduction' },
          actionDetail: { type: 'string' },
        },
        required: ['swapTitle', 'category', 'pm25Impact', 'co2Impact', 'actionDetail'],
      },
    },
  },
  required: ['executiveSummary', 'dailyRoutine', 'iaqHacks', 'sustainableAlternatives'],
};

/**
 * Formats a household profile object into human-readable labels for prompts.
 *
 * @param {import('../types/vayuTypes').HouseholdProfile} profile - Household context object.
 * @returns {{familyLabels: string, housingLabel: string, commuteLabel: string, fuelLabel: string, budgetLabel: string}} Formatted display labels.
 */
export function describeProfile(profile) {
  const familyLabels =
    (profile.family || [])
      .map((id) => FAMILY_MEMBERS_OPTIONS.find((f) => f.id === id)?.label || id)
      .join(', ') || 'General Adults';
  const housingLabel =
    HOUSING_TYPES.find((h) => h.id === profile.housing)?.label || profile.housing;
  const commuteLabel =
    COMMUTE_MODES.find((c) => c.id === profile.commute)?.label || profile.commute;
  const fuelLabel =
    COOKING_FUELS.find((f) => f.id === profile.cookingFuel)?.label || profile.cookingFuel;
  const budgetLabel = BUDGET_TIERS.find((b) => b.id === profile.budget)?.label || profile.budget;

  return { familyLabels, housingLabel, commuteLabel, fuelLabel, budgetLabel };
}
