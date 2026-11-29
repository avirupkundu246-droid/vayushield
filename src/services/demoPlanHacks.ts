import type { HouseholdProfile, IaqHack } from '../types/vayuTypes';

function buildPurifierHack(budget: string): IaqHack {
  if (budget === 'full-upgrade') {
    return {
      title: 'True HEPA H13 Purifier + Real-Time Laser PM2.5 Monitor',
      estimatedCost: '₹9,500 – ₹18,000',
      effectiveness: 'Captures 99.97% of 0.3µm ultrafine soot in 25 mins',
      steps: [
        'Size CADR to at least 4.8 air changes per hour (ACH) for the bedroom volume; avoid ionizers that emit ozone.',
        'Position the purifier 1.5 ft away from walls and keep it on Medium/Sleep mode continuously.',
        'Vacuum the outer pre-filter weekly outdoors and monitor indoor PM2.5 target < 25 µg/m³.',
      ],
    };
  }
  if (budget === 'budget-friendly') {
    return {
      title: 'DIY Corsi-Rosenthal Box Fan Air Purifier',
      estimatedCost: '₹1,800 – ₹2,400',
      effectiveness: 'Cuts indoor PM2.5 by 60–75% (comparable to commercial HEPA)',
      steps: [
        'Pair a standard 16–20 inch box/exhaust fan with a MERV-13 (or HEPA-grade AC) pleated filter taped to the intake side.',
        'Seal every cardboard shroud seam with duct tape so zero unfiltered air bypasses the filter media.',
        'Run on Medium speed in the closed bedroom for 45 mins before bedtime and overnight.',
      ],
    };
  }
  return {
    title: 'Zero-Cost Wet Dust Capture & Steam Humidity Control',
    estimatedCost: '₹0',
    effectiveness: 'Cuts resuspended indoor PM10 & soot by ~35%',
    steps: [
      'Ban dry brooming and dry dusters—wet-mop floors twice daily with plain water or mild vinegar.',
      'Wipe window sills, fan blades, and kids’ play mats with a damp microfiber cloth every morning.',
      'Keep indoor humidity around 45–55% (simmer a pot of water briefly if winter heaters dry the air) so particles settle faster.',
    ],
  };
}

function buildHousingHack(housing: string, isZeroCost: boolean): IaqHack {
  if (housing === 'high-rise') {
    return {
      title: 'Sliding Balcony & Window Track Draft Seal',
      estimatedCost: isZeroCost ? '₹0 (Household items)' : '₹350 – ₹600',
      effectiveness: 'Blocks 45–60% of wind-driven PM2.5 infiltration',
      steps: [
        'Clean aluminum sliding channels with a damp cloth to remove fine black soot.',
        isZeroCost
          ? 'Press rolled damp cotton towels or folded newspaper strips firmly along bottom door gaps and unused slider tracks.'
          : 'Apply self-adhesive EPDM foam weatherstripping along vertical meeting stiles and install a silicone door sweep.',
        'Test seal with an incense stick or tissue strip near edges on windy evenings.',
      ],
    };
  }
  return {
    title: 'Clean-Air Sanctuary Bedroom Zoning',
    estimatedCost: isZeroCost ? '₹0 (DIY)' : '₹400 – ₹900',
    effectiveness: 'Reduces overnight inhalation exposure by ~55%',
    steps: [
      'Designate the inner-most bedroom (away from main road dust) for infants, elderly, and asthma-sensitive members.',
      'Seal bottom door gaps using rolled damp towels or a ₹250 under-door draft stopper.',
      'Place an entry shoe rack and damp coir mat outside the main door so street dust is never tracked indoors.',
    ],
  };
}

function buildCookingHack(cookingFuel: string, budget: string): IaqHack {
  const isSolidFuel = cookingFuel === 'solid-fuel';
  return {
    title: isSolidFuel
      ? 'Smokeless Cooking Transition & Cross-Draft Shield'
      : 'Low-Fume Winter Kitchen Protocol',
    estimatedCost: budget === 'full-upgrade' ? '₹3,500 (Induction)' : '₹0 – ₹500',
    effectiveness: 'Prevents 400+ µg/m³ indoor cooking PM2.5 spikes',
    steps: [
      isSolidFuel
        ? 'Eliminate indoor wood/coal/cow-dung combustion immediately; switch to clean LPG or induction to protect infants and seniors.'
        : 'Switch high-heat tadka/frying to covered lids or an electric kettle/induction plate where available.',
      'Turn on the kitchen chimney/exhaust 2 minutes before lighting the burner and keep it running 10 minutes after.',
      'Keep the kitchen-to-bedroom connecting door shut whenever cooking.',
    ],
  };
}

/**
 * Builds household-tailored indoor air quality (IAQ) mitigation hacks.
 *
 * @param profile - Household context.
 * @returns Three tailored IAQ hacks.
 */
export function buildIaqHacks(profile: HouseholdProfile): IaqHack[] {
  return [
    buildHousingHack(profile.housing, profile.budget === 'zero-cost'),
    buildPurifierHack(profile.budget),
    buildCookingHack(profile.cookingFuel, profile.budget),
  ];
}
