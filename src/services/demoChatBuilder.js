import { AQI_THRESHOLDS, getAqiSeverity } from '../constants/airQualityConstants';
import { describeProfile } from './geminiSchemas';

/**
 * Generates an offline, context-aware Air Quality Advisor reply grounded in live AQI.
 *
 * @param {string} question - Sanitized user question.
 * @param {import('../types/vayuTypes').CityInfo} city - Active city object.
 * @param {import('../types/vayuTypes').AirQualityMetrics} metrics - Live air quality metrics.
 * @param {import('../types/vayuTypes').HouseholdProfile} profile - Household context profile.
 * @returns {string} Formatted guidance text.
 */
export function buildDemoChatAnswer(question, city, metrics, profile) {
  const q = question.toLowerCase();
  const severity = getAqiSeverity(metrics.aqi);
  const { familyLabels, housingLabel, budgetLabel } = describeProfile(profile);

  if (q.includes('play') || q.includes('outside') || q.includes('child') || q.includes('walk')) {
    if (metrics.aqi > AQI_THRESHOLDS.poorMax) {
      return `Right now in ${city.name}, AQI is ${metrics.aqi} (${severity.label}) with PM2.5 at ${metrics.pm25} µg/m³. **No—avoid outdoor play right now**, especially for ${familyLabels}.\n\n• **Safe alternative:** Move active play indoors near a filtered bedroom.\n• **If stepping out is unavoidable:** Wait for the 1:00–3:00 PM solar mixing dip, keep it under 20 minutes, and use a fitted kids' KN95/N95 mask.`;
    }
    if (metrics.aqi > AQI_THRESHOLDS.moderateMax) {
      return `In ${city.name}, AQI is ${metrics.aqi} (${severity.label}). Limit intense outdoor running right now. Short, calm outdoor time (20–30 mins) is best between **1:00 PM and 3:30 PM** when surface smog disperses.`;
    }
    return `${city.name} is currently at AQI ${metrics.aqi} (${severity.label}). Outdoor play is generally safe right now—keep hydration up and monitor afternoon wind shifts.`;
  }

  if (q.includes('seal') || q.includes('window') || q.includes('500') || q.includes('draft')) {
    return `For your **${housingLabel}** on a **${budgetLabel}** budget (current AQI ${metrics.aqi}):\n\n• **Foam weatherstripping (₹200–₹300):** Stick D-profile EPDM tape along the vertical gap where sliding panes overlap.\n• **Under-door sweep / towel roll (₹0–₹200):** Seal the bottom 1 cm gap of main and bedroom doors.\n• **Track sealing:** Cover unused weep-holes or loose mesh tracks with masking tape during ${severity.label} smog days.`;
  }

  if (q.includes('ventilat') || q.includes('air out') || q.includes('kitchen')) {
    return `In ${city.name} (PM2.5: ${metrics.pm25} µg/m³), **avoid opening windows before 11:30 AM or after 5:00 PM**.\n\n• **Best window:** **1:30 PM – 3:00 PM** for a brief 15-minute cross-breeze only if outdoor haze clears.\n• **Kitchen tip:** Keep your exhaust fan running during cooking and 10 minutes after, with the bedroom door shut.`;
  }

  if (q.includes('corsi') || q.includes('diy') || q.includes('purifier') || q.includes('filter')) {
    return `A **DIY Box-Fan Air Purifier** works well at ${metrics.aqi} AQI:\n\n• **Parts (~₹1,800–₹2,400):** 1 high-airflow 16–20" box/exhaust fan + MERV-13 pleated filters + duct tape.\n• **Build:** Tape filters behind the fan intake with arrows pointing toward the fan; seal every seam.\n• **Placement:** Run in your closed bedroom 45 mins before sleep to cut indoor PM2.5 by ~65%.`;
  }

  return `Based on **${city.name}'s AQI of ${metrics.aqi} (${severity.label}, PM2.5 ${metrics.pm25} µg/m³)** and your household (${familyLabels}, ${housingLabel}):\n\n• Keep outer doors/windows sealed during morning (6–10 AM) and evening (6–11 PM) peaks.\n• Run filtration or wet-mop surfaces twice daily instead of dry sweeping.\n• Use a tight-fitting N95 mask outdoors and shift errands to 1:00–3:30 PM.`;
}
