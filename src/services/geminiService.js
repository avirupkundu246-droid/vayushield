import { GoogleGenAI } from '@google/genai';
import {
  BUDGET_TIERS,
  COMMUTE_MODES,
  COOKING_FUELS,
  FAMILY_MEMBERS_OPTIONS,
  HOUSING_TYPES,
  getAqiSeverity,
} from '../data/presets';
import { sanitizeUserText } from '../utils/sanitize';

export const GEMINI_MODEL = 'gemini-3.5-flash-lite';
export const GEMINI_FALLBACK_MODELS = ['gemini-3.5-flash-lite', 'gemini-4-hydrogen'];

export const ACTION_PLAN_SCHEMA = {
  type: 'object',
  properties: {
    executiveSummary: {
      type: 'string',
      description: '2-sentence risk summary tailored to the city AQI and household vulnerabilities.',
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
      description: '3 to 4 practical, budget-matched indoor air quality interventions with step-by-step instructions.',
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
      description: '3 to 4 concrete lifestyle or community swaps with quantified PM2.5 and CO2 impacts.',
      items: {
        type: 'object',
        properties: {
          swapTitle: { type: 'string' },
          category: { type: 'string' },
          pm25Impact: { type: 'string', description: 'Quantified personal PM2.5 inhalation reduction' },
          co2Impact: { type: 'string', description: 'Quantified daily or annual CO2 reduction' },
          actionDetail: { type: 'string' },
        },
        required: ['swapTitle', 'category', 'pm25Impact', 'co2Impact', 'actionDetail'],
      },
    },
  },
  required: ['executiveSummary', 'dailyRoutine', 'iaqHacks', 'sustainableAlternatives'],
};

function describeProfile(profile) {
  const familyLabels = (profile.family || [])
    .map((id) => FAMILY_MEMBERS_OPTIONS.find((f) => f.id === id)?.label || id)
    .join(', ') || 'General Adults';
  const housingLabel = HOUSING_TYPES.find((h) => h.id === profile.housing)?.label || profile.housing;
  const commuteLabel = COMMUTE_MODES.find((c) => c.id === profile.commute)?.label || profile.commute;
  const fuelLabel = COOKING_FUELS.find((f) => f.id === profile.cookingFuel)?.label || profile.cookingFuel;
  const budgetLabel = BUDGET_TIERS.find((b) => b.id === profile.budget)?.label || profile.budget;

  return { familyLabels, housingLabel, commuteLabel, fuelLabel, budgetLabel };
}

export class GeminiServiceError extends Error {
  constructor(message, { isRateLimit = false, isUnavailable = false, retryAfterSeconds = 0 } = {}) {
    super(message);
    this.name = 'GeminiServiceError';
    this.isRateLimit = isRateLimit;
    this.isUnavailable = isUnavailable;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

/**
 * Parses Gemini SDK/HTTP errors into clean, human-readable GeminiServiceError instances.
 *
 * @param {unknown} err - Raw error thrown by @google/genai or network layer.
 * @returns {GeminiServiceError} Structured error with rate-limit/unavailability flags.
 */
export function parseGeminiError(err) {
  if (err instanceof GeminiServiceError) return err;

  const raw = String(err?.message || err || '');
  let parsedJson = null;

  // Extract embedded JSON payload if SDK wrapped an HTTP JSON error body in message
  const jsonStart = raw.indexOf('{');
  if (jsonStart !== -1) {
    try {
      parsedJson = JSON.parse(raw.slice(jsonStart));
    } catch {
      parsedJson = null;
    }
  }

  const errObj = parsedJson?.error || parsedJson;
  const code = Number(err?.status || err?.code || errObj?.code || 0);
  const statusStr = String(errObj?.status || err?.statusText || '').toUpperCase();
  const innerMessage = String(errObj?.message || raw);

  const isRateLimit =
    code === 429 ||
    statusStr.includes('RESOURCE_EXHAUSTED') ||
    /429|resource_exhausted|quota|rate.?limit/i.test(raw);

  if (isRateLimit) {
    let retryAfterSeconds = 45;
    const details = Array.isArray(errObj?.details) ? errObj.details : [];
    const retryInfo = details.find((d) => typeof d?.retryDelay === 'string');
    const delaySource = retryInfo?.retryDelay || innerMessage;
    const match = String(delaySource).match(/(\d+(?:\.\d+)?)\s*s\b/i);
    if (match) {
      retryAfterSeconds = Math.max(5, Math.ceil(Number(match[1])));
    }

    return new GeminiServiceError(
      'Free-tier rate limit reached — showing adaptive plan.',
      { isRateLimit: true, retryAfterSeconds }
    );
  }

  const isUnavailable =
    code === 503 ||
    statusStr.includes('UNAVAILABLE') ||
    /503|unavailable|high demand|overloaded|capacity/i.test(raw);

  if (isUnavailable) {
    return new GeminiServiceError(
      'Gemini models are experiencing high demand — showing adaptive plan.',
      { isUnavailable: true }
    );
  }

  const isAuthError =
    code === 401 ||
    code === 403 ||
    /api.?key|permission_denied|unauthenticated|invalid.*key/i.test(innerMessage);

  if (isAuthError) {
    return new GeminiServiceError(
      'Invalid or unauthorized Gemini API key — showing adaptive plan.'
    );
  }

  const cleanText = innerMessage.replace(/\s+/g, ' ').trim();
  const shortText = cleanText.length > 110 ? `${cleanText.slice(0, 107)}...` : cleanText;
  return new GeminiServiceError(
    shortText ? `Gemini unavailable (${shortText}) — showing adaptive plan.` : 'Gemini unavailable — showing adaptive plan.'
  );
}

async function runWithModelFallback(tryModel) {
  let lastError = null;

  for (const modelName of GEMINI_FALLBACK_MODELS) {
    try {
      return await tryModel(modelName);
    } catch (err) {
      const parsed = parseGeminiError(err);
      if (parsed.isRateLimit) {
        throw parsed;
      }
      if (parsed.isUnavailable) {
        lastError = parsed;
        continue;
      }
      throw parsed;
    }
  }

  throw lastError || new GeminiServiceError('Gemini models are experiencing high demand — showing adaptive plan.', { isUnavailable: true });
}

/**
 * Resolves the active Gemini API key from user input or VITE_GEMINI_API_KEY env var.
 *
 * @param {string} [userKey] - Optional API key entered by the user in the modal.
 * @returns {string} Sanitized API key or empty string when running in Built-in Guide mode.
 */
export function getActiveApiKey(userKey) {
  const sanitized = sanitizeUserText(userKey || '', 120);
  if (sanitized) return sanitized;
  return sanitizeUserText(import.meta.env.VITE_GEMINI_API_KEY || '', 120);
}

/**
 * Generates a structured, household-tailored smog action plan using Gemini with
 * automatic fallback across GEMINI_FALLBACK_MODELS on 503/high-demand errors,
 * or returns the built-in adaptive plan when no API key is configured.
 *
 * @param {object} params - Plan generation parameters.
 * @param {object} params.city - Active city object with name and country.
 * @param {object} params.metrics - Live air quality metrics (aqi, pm25, pm10, no2).
 * @param {object} params.profile - Household profile (family, housing, commute, cookingFuel, budget).
 * @param {string} [params.apiKey] - Optional user-provided Gemini API key.
 * @returns {Promise<{plan: object, mode: 'live' | 'demo', modelUsed: string}>} Generated plan and metadata.
 */
export async function generatePersonalizedPlan({ city, metrics, profile, apiKey }) {
  const resolvedKey = getActiveApiKey(apiKey);
  if (!resolvedKey) {
    return {
      plan: buildDemoActionPlan(city, metrics, profile),
      mode: 'demo',
      modelUsed: 'Adaptive Environmental Rule Engine (Demo Mode)',
    };
  }

  const ai = new GoogleGenAI({ apiKey: resolvedKey });
  const severity = getAqiSeverity(metrics.aqi);
  const { familyLabels, housingLabel, commuteLabel, fuelLabel, budgetLabel } = describeProfile(profile);

  const systemInstruction =
    'You are VayuShield, an expert environmental health specialist and urban air quality engineer. ' +
    'Provide hyper-practical, medically sound, budget-accurate guidance for families navigating severe urban air pollution and winter thermal inversions. ' +
    'Never use vague platitudes; give concrete timings, DIY steps, and quantified exposure/CO2 estimates.';

  const prompt = `Generate a personalized urban smog protection and sustainability plan for:
- City: ${city.name}, ${city.country}
- Live Air Quality: US AQI ${metrics.aqi} (${severity.label}), PM2.5 ${metrics.pm25} µg/m³, PM10 ${metrics.pm10} µg/m³, NO2 ${metrics.no2} µg/m³
- Vulnerable Household Members: ${familyLabels}
- Housing Type: ${housingLabel}
- Primary Commute: ${commuteLabel}
- Cooking Fuel: ${fuelLabel}
- Budget Tier: ${budgetLabel}

Return strictly valid JSON matching the requested schema.`;

  return runWithModelFallback(async (modelName) => {
    try {
      const interaction = await ai.interactions.create({
        model: modelName,
        input: prompt,
        system_instruction: systemInstruction,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: ACTION_PLAN_SCHEMA,
        },
      });

      const rawText = interaction.output_text || '';
      const parsed = JSON.parse(rawText);
      return {
        plan: parsed,
        mode: 'live',
        modelUsed: modelName,
      };
    } catch (interactionErr) {
      const parsedErr = parseGeminiError(interactionErr);
      if (parsedErr.isRateLimit || parsedErr.isUnavailable) {
        throw parsedErr;
      }

      // Secondary fallback to models.generateContent only for non-rate-limit, non-503 compatibility errors
      const response = await ai.models.generateContent({
        model: modelName,
        contents: prompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseJsonSchema: ACTION_PLAN_SCHEMA,
        },
      });
      const parsed = JSON.parse(response.text);
      return {
        plan: parsed,
        mode: 'live',
        modelUsed: modelName,
      };
    }
  });
}

/**
 * Answers a user question in the Air Quality Advisor grounded in live AQI and household context.
 *
 * @param {object} params - Assistant query parameters.
 * @param {string} params.question - Raw user question text.
 * @param {object} params.city - Active city object.
 * @param {object} params.metrics - Live air quality metrics.
 * @param {object} params.profile - Household context selectors.
 * @param {Array<{role: string, text: string}>} [params.history] - Recent chat turns.
 * @param {string} [params.apiKey] - Optional user-provided Gemini API key.
 * @returns {Promise<{answer: string, mode: 'live' | 'demo', modelUsed?: string}>} Advisor response.
 */
export async function askSmogAssistant({ question, city, metrics, profile, history, apiKey }) {
  const cleanQuestion = sanitizeUserText(question, 500);
  if (!cleanQuestion) {
    throw new GeminiServiceError('Please enter a valid question.');
  }

  const resolvedKey = getActiveApiKey(apiKey);
  if (!resolvedKey) {
    return {
      answer: buildDemoChatAnswer(cleanQuestion, city, metrics, profile),
      mode: 'demo',
    };
  }

  const ai = new GoogleGenAI({ apiKey: resolvedKey });
  const severity = getAqiSeverity(metrics.aqi);
  const { familyLabels, housingLabel, commuteLabel, fuelLabel, budgetLabel } = describeProfile(profile);

  const systemInstruction = `You are VayuShield Community Smog Assistant. Answer concisely (under 150 words unless step-by-step instructions are requested) using crisp bullet points.
Always ground your answer in the user's LIVE conditions:
- Location: ${sanitizeUserText(city.name, 80)}, ${sanitizeUserText(city.country || '', 80)}
- Live AQI: ${metrics.aqi} (${severity.label}) | PM2.5: ${metrics.pm25} µg/m³ | PM10: ${metrics.pm10} µg/m³
- Household: ${familyLabels}
- Housing: ${housingLabel} | Commute: ${commuteLabel} | Cooking: ${fuelLabel} | Budget: ${budgetLabel}`;

  const recentHistory = (history || [])
    .slice(-6)
    .map((msg) => `${msg.role === 'user' ? 'User' : 'Assistant'}: ${sanitizeUserText(msg.text, 500)}`)
    .join('\n');

  const inputPrompt = recentHistory
    ? `${recentHistory}\nUser: ${cleanQuestion}`
    : cleanQuestion;

  return runWithModelFallback(async (modelName) => {
    try {
      const interaction = await ai.interactions.create({
        model: modelName,
        input: inputPrompt,
        system_instruction: systemInstruction,
        store: false,
      });

      return {
        answer: interaction.output_text || 'Unable to generate response.',
        mode: 'live',
        modelUsed: modelName,
      };
    } catch (err) {
      const parsedErr = parseGeminiError(err);
      if (parsedErr.isRateLimit || parsedErr.isUnavailable) {
        throw parsedErr;
      }

      const response = await ai.models.generateContent({
        model: modelName,
        contents: inputPrompt,
        config: { systemInstruction },
      });
      return {
        answer: response.text || 'Unable to generate response.',
        mode: 'live',
        modelUsed: modelName,
      };
    }
  });
}

/**
 * Builds a deterministic, household-tailored adaptive smog protection plan for offline/demo use.
 *
 * @param {object} city - Active city metadata.
 * @param {object} metrics - Air quality metrics (aqi, pm25, pm10).
 * @param {object} profile - Household vulnerabilities, housing, commute, cooking fuel, and budget tier.
 * @returns {{executiveSummary: string, dailyRoutine: Array<object>, iaqHacks: Array<object>, sustainableAlternatives: Array<object>}} Structured action plan.
 */
export function buildDemoActionPlan(city, metrics, profile) {
  const severity = getAqiSeverity(metrics.aqi);
  const hasInfants = profile.family.includes('infants');
  const hasElderly = profile.family.includes('elderly');
  const hasAsthma = profile.family.includes('asthma');
  const hasCommuters = profile.family.includes('commuters');
  const hasPets = profile.family.includes('pets');
  const isSevere = metrics.aqi > 200;
  const isPoorOrWorse = metrics.aqi > 100;

  const vulnerableText = [
    hasInfants && 'infants/toddlers',
    hasAsthma && 'asthma-sensitive members',
    hasElderly && 'seniors',
    hasCommuters && 'daily commuters',
  ]
    .filter(Boolean)
    .join(', ') || 'your household';

  const summary = `${city.name} is currently at US AQI ${metrics.aqi} (${severity.label}) with PM2.5 at ${metrics.pm25} µg/m³ (${(metrics.pm25 / 15).toFixed(1)}× WHO 24-hour guideline). Priority protection is required for ${vulnerableText}, focusing on ${isSevere ? 'strict indoor sealing, clean-air bedroom zoning, and avoiding morning inversion plumes' : 'smart midday ventilation and filtered commutes'
    }.`;

  const commuteAdvice =
    profile.commute === 'two-wheeler' || profile.commute === 'walk-cycle'
      ? 'Wear a snug, nose-bridge-sealed N95 mask and wraparound eyewear; avoid arterial highways where diesel soot spikes 3×.'
      : profile.commute === 'car'
        ? 'Keep cabin AC on RECIRCULATE mode (never fresh-air intake in traffic jams) or shift non-essential trips to Metro/bus.'
        : 'Use enclosed Metro corridors where possible and keep an N95 mask on for station feeder walks.';

  const dailyRoutine = [
    {
      timeBlock: '06:00 – 09:30 AM',
      status: isPoorOrWorse ? 'avoid' : 'caution',
      title: 'Peak Thermal Inversion Lock-In',
      guidance: isPoorOrWorse
        ? `Cold ground air traps overnight vehicle and biomass smoke near street level. Keep all ${profile.housing === 'high-rise' ? 'balcony doors' : 'ground-floor windows and doors'
        } shut. Move morning walks indoors.`
        : 'Light morning haze possible. Sensitive members should warm up indoors before stepping out.',
      targetGroup: hasInfants || hasElderly ? 'Infants, Seniors & Asthma Care' : 'All Household',
    },
    {
      timeBlock: '09:30 – 12:30 PM',
      status: isSevere ? 'avoid' : 'caution',
      title: 'Morning Commute & School Transit',
      guidance: `${commuteAdvice} ${hasAsthma ? 'Keep rescue inhaler accessible during temperature transitions.' : ''}`,
      targetGroup: hasCommuters ? 'Commuters & School Trips' : 'Outdoor Errands',
    },
    {
      timeBlock: '01:00 – 03:30 PM',
      status: isSevere ? 'caution' : 'safe',
      title: 'Solar Mixing Window (Brief Air Exchange)',
      guidance: isSevere
        ? 'Surface warming temporarily lifts the smog ceiling slightly. Open cross-windows for max 15–20 mins ONLY if outdoor haze visibly clears, then re-seal and run filtration.'
        : 'Safest 2-hour window of the day for brisk errands, dog walks, and 30 minutes of cross-ventilation.',
      targetGroup: hasPets ? 'Ventilation, Pets & Errands' : 'Safe Outdoor Window',
    },
    {
      timeBlock: '05:30 – 11:00 PM',
      status: isPoorOrWorse ? 'avoid' : 'caution',
      title: 'Evening Rush & Cooking Peak',
      guidance: `${profile.cookingFuel === 'solid-fuel'
        ? 'Avoid indoor smoke buildup: move cooking to ventilated outdoor alcove or transition to electric/LPG.'
        : 'Run kitchen exhaust fan continuously while cooking and keep bedroom doors closed to preserve clean sleep air.'
        }`,
      targetGroup: hasInfants || hasAsthma ? 'Sleep Zone Protection' : 'Kitchen & Living Zone',
    },
  ];

  const housingSealHack =
    profile.housing === 'high-rise'
      ? {
        title: 'Sliding Balcony & Window Track Draft Seal',
        estimatedCost: profile.budget === 'zero-cost' ? '₹0 (Household items)' : '₹350 – ₹600',
        effectiveness: 'Blocks 45–60% of wind-driven PM2.5 infiltration',
        steps: [
          'Clean aluminum sliding channels with a damp cloth to remove fine black soot.',
          profile.budget === 'zero-cost'
            ? 'Press rolled damp cotton towels or folded newspaper strips firmly along bottom door gaps and unused slider tracks.'
            : 'Apply self-adhesive EPDM foam weatherstripping along vertical meeting stiles and install a silicone door sweep.',
          'Test seal with an incense stick or tissue strip near edges on windy evenings.',
        ],
      }
      : {
        title: 'Clean-Air Sanctuary Bedroom Zoning',
        estimatedCost: profile.budget === 'zero-cost' ? '₹0 (DIY)' : '₹400 – ₹900',
        effectiveness: 'Reduces overnight inhalation exposure by ~55%',
        steps: [
          'Designate the inner-most bedroom (away from main road dust) for infants, elderly, and asthma-sensitive members.',
          'Seal bottom door gaps using rolled damp towels or a ₹250 under-door draft stopper.',
          'Place an entry shoe rack and damp coir mat outside the main door so street dust is never tracked indoors.',
        ],
      };

  const budgetPurifierHack =
    profile.budget === 'full-upgrade'
      ? {
        title: 'True HEPA H13 Purifier + Real-Time Laser PM2.5 Monitor',
        estimatedCost: '₹9,500 – ₹18,000',
        effectiveness: 'Captures 99.97% of 0.3µm ultrafine soot in 25 mins',
        steps: [
          'Size CADR to at least 4.8 air changes per hour (ACH) for the bedroom volume; avoid ionizers that emit ozone.',
          'Position the purifier 1.5 ft away from walls and keep it on Medium/Sleep mode continuously.',
          'Vacuum the outer pre-filter weekly outdoors and monitor indoor PM2.5 target < 25 µg/m³.',
        ],
      }
      : profile.budget === 'budget-friendly'
        ? {
          title: 'DIY Corsi-Rosenthal Box Fan Air Purifier',
          estimatedCost: '₹1,800 – ₹2,400',
          effectiveness: 'Cuts indoor PM2.5 by 60–75% (comparable to commercial HEPA)',
          steps: [
            'Pair a standard 16–20 inch box/exhaust fan with a MERV-13 (or HEPA-grade AC) pleated filter taped to the intake side.',
            'Seal every cardboard shroud seam with duct tape so zero unfiltered air bypasses the filter media.',
            'Run on Medium speed in the closed bedroom for 45 mins before bedtime and overnight.',
          ],
        }
        : {
          title: 'Zero-Cost Wet Dust Capture & Steam Humidity Control',
          estimatedCost: '₹0',
          effectiveness: 'Cuts resuspended indoor PM10 & soot by ~35%',
          steps: [
            'Ban dry brooming and dry dusters—wet-mop floors twice daily with plain water or mild vinegar.',
            'Wipe window sills, fan blades, and kids’ play mats with a damp microfiber cloth every morning.',
            'Keep indoor humidity around 45–55% (simmer a pot of water briefly if winter heaters dry the air) so particles settle faster.',
          ],
        };

  const cookingHack = {
    title:
      profile.cookingFuel === 'solid-fuel'
        ? 'Smokeless Cooking Transition & Cross-Draft Shield'
        : 'Low-Fume Winter Kitchen Protocol',
    estimatedCost: profile.budget === 'full-upgrade' ? '₹3,500 (Induction)' : '₹0 – ₹500',
    effectiveness: 'Prevents 400+ µg/m³ indoor cooking PM2.5 spikes',
    steps: [
      profile.cookingFuel === 'solid-fuel'
        ? 'Eliminate indoor wood/coal/cow-dung combustion immediately; switch to clean LPG or induction to protect infants and seniors.'
        : 'Switch high-heat tadka/frying to covered lids or an electric kettle/induction plate where available.',
      'Turn on the kitchen chimney/exhaust 2 minutes before lighting the burner and keep it running 10 minutes after.',
      'Keep the kitchen-to-bedroom connecting door shut whenever cooking.',
    ],
  };

  const sustainableAlternatives = [
    {
      swapTitle:
        profile.commute === 'car' || profile.commute === 'two-wheeler'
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

  return {
    executiveSummary: summary,
    dailyRoutine,
    iaqHacks: [housingSealHack, budgetPurifierHack, cookingHack],
    sustainableAlternatives,
  };
}

function buildDemoChatAnswer(question, city, metrics, profile) {
  const q = question.toLowerCase();
  const severity = getAqiSeverity(metrics.aqi);
  const { familyLabels, housingLabel, budgetLabel } = describeProfile(profile);

  if (q.includes('play') || q.includes('outside') || q.includes('child') || q.includes('walk')) {
    if (metrics.aqi > 200) {
      return `Right now in ${city.name}, AQI is ${metrics.aqi} (${severity.label}) with PM2.5 at ${metrics.pm25} µg/m³. **No—avoid outdoor play right now**, especially for ${familyLabels}. Children breathe faster per kg of body weight and absorb more fine soot.\n\n• **Safe alternative:** Move active play indoors near a filtered bedroom.\n• **If stepping out is unavoidable:** Wait for the 1:00–3:00 PM solar mixing dip, keep it under 20 minutes, and use a properly fitted kids' KN95/N95 mask.`;
    }
    if (metrics.aqi > 100) {
      return `In ${city.name}, AQI is ${metrics.aqi} (${severity.label}). Limit intense outdoor running right now. Short, calm outdoor time (20–30 mins) is best scheduled between **1:00 PM and 3:30 PM** when surface smog disperses, and watch for wheezing if anyone has asthma.`;
    }
    return `${city.name} is currently at AQI ${metrics.aqi} (${severity.label}). Outdoor play is generally safe right now—just keep hydration up and monitor afternoon wind shifts.`;
  }

  if (q.includes('seal') || q.includes('window') || q.includes('500') || q.includes('draft')) {
    return `For your **${housingLabel}** on a **${budgetLabel}** budget (current AQI ${metrics.aqi}):\n\n• **Foam weatherstripping (₹200–₹300):** Stick D-profile EPDM tape along the vertical gap where sliding panes overlap.\n• **Under-door sweep / towel roll (₹0–₹200):** Seal the bottom 1 cm gap of main and bedroom doors.\n• **Track brush/tape:** Cover unused weep-holes or loose mesh tracks with masking tape during ${severity.label} smog days.\n\nThis cuts wind-blown PM2.5 infiltration by ~50% immediately.`;
  }

  if (q.includes('ventilat') || q.includes('window') || q.includes('air out') || q.includes('kitchen')) {
    return `In ${city.name} (PM2.5: ${metrics.pm25} µg/m³), **avoid opening windows before 11:30 AM or after 5:00 PM** due to winter thermal inversion.\n\n• **Best window:** **1:30 PM – 3:00 PM** for a brief 15-minute cross-breeze only if outdoor haze is light.\n• **Kitchen tip:** Keep your exhaust fan running during cooking and 10 minutes after, with the bedroom door shut.`;
  }

  if (q.includes('corsi') || q.includes('diy') || q.includes('purifier') || q.includes('filter')) {
    return `A **DIY Corsi-Rosenthal Box Fan Purifier** works remarkably well at ${metrics.aqi} AQI:\n\n• **Parts (~₹1,800–₹2,400):** 1 high-airflow 16–20" box/exhaust fan + 1 to 4 MERV-13 (or HEPA-grade AC) pleated filters + duct tape.\n• **Build:** Tape filters into a sealed box/cube behind the fan intake with arrows pointing toward the fan; seal every gap with cardboard & tape.\n• **Placement:** Run in your closed bedroom 45 mins before sleep to cut indoor PM2.5 by ~65%.`;
  }

  return `Based on **${city.name}'s live AQI of ${metrics.aqi} (${severity.label}, PM2.5 ${metrics.pm25} µg/m³)** and your household profile (${familyLabels}, ${housingLabel}):\n\n• **Immediate priority:** Keep outer doors/windows sealed during morning (6–10 AM) and evening (6–11 PM) inversion peaks.\n• **Indoor air:** Run filtration or wet-mop surfaces twice daily instead of dry sweeping.\n• **Outdoor trips:** Use a tight-fitting N95 mask and shift essential errands to 1:00–3:30 PM.\n\n*Tip: Add a free Gemini API key in the top bar for live custom Q&A with Gemini 4 Hydrogen.*`;
}
