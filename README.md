# VayuShield — Everyday Urban Air Quality & Winter Smog Guide

VayuShield helps families and communities navigate severe urban air pollution and winter smog episodes with **live Open-Meteo AQI telemetry**, **household-tailored daily checklists**, **budget-matched indoor air hacks**, an interactive **Choice Impact Simulator**, and an **Air Quality Advisor Q&A**.

---

## Problem Statement Alignment

1. **Location & Lifestyle Personalization:** Live city search and presets via Open-Meteo Geocoding + Air Quality APIs paired with inline household profiling (family needs, home type, commute mode, cooking fuel, and budget tier).
2. **Low-Emission Daily Routines:** Time-blocked exposure guidance showing when to stay indoors, wear a mask, or ventilate during safer afternoon air dips.
3. **Indoor Air Hacks:** Step-by-step home interventions matched to budget (`Zero-Cost / DIY`, `Budget-Friendly`, `Full Upgrade`), including DIY box-fan filtration, sliding-window sealing, and low-fume cooking habits.
4. **Quantified Sustainable Alternatives & Impact Modeling:** Real-world swaps paired with estimated PM2.5 inhalation cuts and CO₂ savings, plus an interactive **Choice Impact Simulator**.

---

## Architecture

```
src/
├── App.jsx                          # Clean 2-tab editorial shell (Today's Plan | Impact & Q&A)
├── hooks/
│   ├── useAirQuality.js             # Live Open-Meteo fetch lifecycle with AbortController cleanup
│   └── useActionPlan.js             # Action plan state, daily localStorage checklist, 429 cooldown timer
├── components/
│   ├── CityAndHouseholdBar.jsx      # City search/presets + inline "Customize Household" filter panel
│   ├── AqiOverviewBanner.jsx        # Live US AQI / PM2.5 / PM10 card + Hourly Air Quality Forecast
│   ├── ActionPlanCards.jsx          # Today's Checklist (Daily Routine, Indoor Air Hacks, Sustainable Swaps)
│   ├── ChoiceImpactSimulator.jsx    # 4 interactive clean-air habit toggles, sliders & live impact bars
│   ├── SmogAssistantChat.jsx        # Ask the Air Quality Advisor Q&A panel
│   └── ApiKeyModal.jsx              # Optional browser-local Gemini API key configuration modal
├── services/
│   ├── airQuality.js                # Open-Meteo Geocoding & Air Quality API client (AbortController + timeout)
│   └── geminiService.js             # @google/genai (gemini-4-hydrogen) JSON-schema service + 429 parser + Built-in Guide
├── utils/
│   ├── sanitize.js                  # HTML/script stripping & length bounds for user inputs
│   ├── simulatorMath.js             # Pure compound PM2.5, CO₂, and Lung Health Score calculations
│   └── trackerUtils.js              # Today's Checklist completion counter & time-aware next action
└── __tests__/                       # Vitest + React Testing Library unit & integration tests
```

---

## Security Practices

- **Content Security Policy (CSP):** `index.html` includes a `<meta http-equiv="Content-Security-Policy">` restricting `connect-src` exclusively to `'self' https://geocoding-api.open-meteo.com https://air-quality-api.open-meteo.com https://generativelanguage.googleapis.com`.
- **No hardcoded secrets:** API keys are read from `VITE_GEMINI_API_KEY` or optionally stored in browser `localStorage` via the modal. `.env`, `.env.local`, and `.env.*.local` are excluded in `.gitignore`.
- **Input sanitization:** City search queries and advisor chat prompts pass through `sanitizeUserText()` (`src/utils/sanitize.js`) to strip `<script>` blocks, HTML tags, and control characters, enforcing strict max lengths.
- **Rate-limit resilience:** Gemini requests run only on explicit user action (never auto-fired on city or checkbox changes), and `429 RESOURCE_EXHAUSTED` responses display a clean message with an enforced retry countdown.
- See [SECURITY.md](./SECURITY.md) for full details.

---

## Accessibility Features (WCAG AA/AAA)

- **High-contrast daylight palette:** Warm Alabaster (`#FAF9F6`) background, Pure White (`#FFFFFF`) cards, Deep Charcoal (`#18181B`) primary text, Warm Slate (`#52525B`) secondary text, and Deep Forest Sage (`#1E5631`) accents (>7:1 AAA contrast on primary text).
- **Semantic HTML & ARIA:** `<header>`, `<nav>`, `<main>`, `<section>`, and `<article>` landmarks, `aria-live="polite"` status regions, `role="checkbox"` on checklist items, `role="dialog"` on modals, and visible `:focus-visible` rings.

---

## Local Setup & Testing

```bash
# 1. Install dependencies
npm install

# 2. (Optional) Configure Gemini API key
cp .env.example .env

# 3. Start development server
npm run dev

# 4. Run full Vitest suite
npm test

# 5. Run linter & production build
npm run lint
npm run build
```

---

## Deployment

- **Vercel:** Import the repository in Vercel with Vite preset (`npm run build`, output `dist`), or run `npx vercel --prod`.
- **Firebase Hosting:** Run `firebase init hosting` (`dist` public directory, SPA rewrite enabled), `npm run build`, and `firebase deploy --only hosting`.
