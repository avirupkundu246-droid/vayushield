import { AQI_THRESHOLDS, getAqiSeverity } from '../constants/airQualityConstants';
import type { AirQualityMetrics, CityInfo, HouseholdProfile } from '../types/vayuTypes';
import { describeProfile } from './geminiSchemas';

function matchesAnyKeyword(text: string, keywords: readonly string[]): boolean {
  return keywords.some((kw) => text.includes(kw));
}

function buildOutdoorReply(
  city: CityInfo,
  metrics: AirQualityMetrics,
  familyLabels: string,
  severityLabel: string
): string {
  if (metrics.aqi > AQI_THRESHOLDS.poorMax) {
    return `Right now in ${city.name}, AQI is ${metrics.aqi} (${severityLabel}) with PM2.5 at ${metrics.pm25} µg/m³. **No—avoid outdoor play right now**, especially for ${familyLabels}.\n\n• **Safe alternative:** Move active play indoors near a filtered bedroom.\n• **If stepping out is unavoidable:** Wait for the 1:00–3:00 PM solar mixing dip, keep it under 20 minutes, and use a fitted kids' KN95/N95 mask.`;
  }
  if (metrics.aqi > AQI_THRESHOLDS.moderateMax) {
    return `In ${city.name}, AQI is ${metrics.aqi} (${severityLabel}). Limit intense outdoor running right now. Short, calm outdoor time (20–30 mins) is best between **1:00 PM and 3:30 PM** when surface smog disperses.`;
  }
  return `${city.name} is currently at AQI ${metrics.aqi} (${severityLabel}). Outdoor play is generally safe right now—keep hydration up and monitor afternoon wind shifts.`;
}

function buildSealingReply(
  housingLabel: string,
  budgetLabel: string,
  aqi: number,
  severityLabel: string
): string {
  return `For your **${housingLabel}** on a **${budgetLabel}** budget (current AQI ${aqi}):\n\n• **Foam weatherstripping (₹200–₹300):** Stick D-profile EPDM tape along the vertical gap where sliding panes overlap.\n• **Under-door sweep / towel roll (₹0–₹200):** Seal the bottom 1 cm gap of main and bedroom doors.\n• **Track sealing:** Cover unused weep-holes or loose mesh tracks with masking tape during ${severityLabel} smog days.`;
}

function buildVentilationReply(city: CityInfo, pm25: number): string {
  return `In ${city.name} (PM2.5: ${pm25} µg/m³), **avoid opening windows before 11:30 AM or after 5:00 PM**.\n\n• **Best window:** **1:30 PM – 3:00 PM** for a brief 15-minute cross-breeze only if outdoor haze clears.\n• **Kitchen tip:** Keep your exhaust fan running during cooking and 10 minutes after, with the bedroom door shut.`;
}

function buildDiyFilterReply(aqi: number): string {
  return `A **DIY Box-Fan Air Purifier** works well at ${aqi} AQI:\n\n• **Parts (~₹1,800–₹2,400):** 1 high-airflow 16–20" box/exhaust fan + MERV-13 pleated filters + duct tape.\n• **Build:** Tape filters behind the fan intake with arrows pointing toward the fan; seal every seam.\n• **Placement:** Run in your closed bedroom 45 mins before sleep to cut indoor PM2.5 by ~65%.`;
}

/**
 * Generates an offline, context-aware Air Quality Advisor reply grounded in live AQI.
 *
 * @param question - Sanitized user question.
 * @param city - Active city object.
 * @param metrics - Live air quality metrics.
 * @param profile - Household context profile.
 * @returns Formatted guidance text.
 */
export function buildDemoChatAnswer(
  question: string,
  city: CityInfo,
  metrics: AirQualityMetrics,
  profile: HouseholdProfile
): string {
  const q = question.toLowerCase();
  const severity = getAqiSeverity(metrics.aqi);
  const { familyLabels, housingLabel, budgetLabel } = describeProfile(profile);

  if (matchesAnyKeyword(q, ['play', 'outside', 'child', 'walk'])) {
    return buildOutdoorReply(city, metrics, familyLabels, severity.label);
  }
  if (matchesAnyKeyword(q, ['seal', 'window', '500', 'draft'])) {
    return buildSealingReply(housingLabel, budgetLabel, metrics.aqi, severity.label);
  }
  if (matchesAnyKeyword(q, ['ventilat', 'air out', 'kitchen'])) {
    return buildVentilationReply(city, metrics.pm25);
  }
  if (matchesAnyKeyword(q, ['corsi', 'diy', 'purifier', 'filter'])) {
    return buildDiyFilterReply(metrics.aqi);
  }

  return `Based on **${city.name}'s AQI of ${metrics.aqi} (${severity.label}, PM2.5 ${metrics.pm25} µg/m³)** and your household (${familyLabels}, ${housingLabel}):\n\n• Keep outer doors/windows sealed during morning (6–10 AM) and evening (6–11 PM) peaks.\n• Run filtration or wet-mop surfaces twice daily instead of dry sweeping.\n• Use a tight-fitting N95 mask outdoors and shift errands to 1:00–3:30 PM.`;
}
