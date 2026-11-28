# VayuShield — Everyday Urban Air Quality & Winter Smog Guide

VayuShield helps families and communities navigate severe urban air pollution and winter smog episodes with **live Open-Meteo AQI telemetry**, **household-tailored daily checklists**, **budget-matched indoor air hacks**, interactive **SVG data visualizations**, an interactive **Choice Impact Simulator**, and an **Air Quality Advisor Q&A**.

---

## Problem Statement Alignment (Challenge 6 Matrix)

| Challenge 6 Requirement | Implementation & Exact Files |
|---|---|
| **1. Hyper-Local Location & Household Context** | Live city search + presets via Open-Meteo Geocoding & Air Quality APIs (`src/services/airQuality.js`, `src/hooks/useAirQuality.js`), inline household profiler (`src/components/CityAndHouseholdBar.jsx`, `src/components/HouseholdFiltersPanel.jsx`, `src/data/presets.js`), centralized thresholds (`src/constants/airQualityConstants.js`), and interactive AQI/pollutant visualizations (`src/components/AqiOverviewBanner.jsx`, `src/components/charts/HourlyForecastChart.jsx`, `src/components/charts/PollutantRingChart.jsx`). |
| **2. Low-Emission Daily Routines** | Time-blocked exposure schedules (`Stay Indoors`, `Mask Advised`, `Better Window`) adapted to family vulnerabilities and commute modes (`src/services/geminiService.js`, `src/services/demoPlanBuilder.js`, `src/hooks/useActionPlan.js`, `src/components/ActionPlanCards.jsx`, `src/components/ChecklistItemCard.jsx`), plus dynamic 3-hour safe ventilation window detection (`src/utils/chartMath.js`). |
| **3. Indoor Air Quality (IAQ) Hacks** | Budget-matched, step-by-step home interventions (`Zero-Cost / DIY`, `Budget-Friendly`, `Full Upgrade`) covering DIY box-fan filtration, sliding-window sealing, wet dust control, and kitchen exhaust (`src/services/demoPlanBuilder.js`, `src/components/ActionPlanCards.jsx`, `src/utils/trackerUtils.js`). |
| **4. Sustainable Alternatives & Quantified Direct Impact** | Quantified PM2.5 inhalation cuts and daily/annual CO₂ savings per swap (`src/services/geminiService.js`, `src/components/ChecklistItemCard.jsx`), interactive habit modeling (`src/components/ChoiceImpactSimulator.jsx`, `src/components/SimulatorActionItem.jsx`, `src/utils/simulatorMath.js`), 12-month cumulative projection charts (`src/components/charts/ImpactProjectionChart.jsx`), and live advisor Q&A (`src/components/SmogAssistantChat.jsx`). |

---

## Architecture

```
src/
├── App.jsx                          # 2-tab root layout with skip-link & validated state
├── constants/
│   └── airQualityConstants.js       # WHO limits, AQI severity bands, simulator & API constants
├── hooks/
│   ├── useAirQuality.js             # Live Open-Meteo fetch lifecycle with AbortController cleanup
│   └── useActionPlan.js             # Action plan state, daily localStorage checklist, 429 cooldown
├── components/
│   ├── AppHeader.jsx                # Sticky 2-tab navigation bar & utility actions
│   ├── CityAndHouseholdBar.jsx      # City search/presets + inline "Customize Household" bar
│   ├── HouseholdFiltersPanel.jsx    # Family, housing, commute, cooking fuel & budget controls
│   ├── AqiOverviewBanner.jsx        # Live US AQI / PM2.5 / PM10 summary card
│   ├── ActionPlanCards.jsx          # Today's Checklist + Gemini generation & rate-limit status
│   ├── ChecklistItemCard.jsx        # Trackable routine, IAQ hack, and swap row
│   ├── ChoiceImpactSimulator.jsx    # Interactive habit simulator & KPI readouts
│   ├── SimulatorActionItem.jsx      # Toggle & range slider row
│   ├── SmogAssistantChat.jsx        # Ask the Air Quality Advisor Q&A panel
│   ├── ApiKeyModal.jsx              # Optional browser-local Gemini API key dialog
│   └── charts/
│       ├── HourlyForecastChart.jsx  # 24-hour PM2.5 area chart, WHO line & safe window zone
│       ├── PollutantRingChart.jsx   # Radial AQI gauge & pollutant composition ring
│       └── ImpactProjectionChart.jsx# Before/after inhalation bars & 12-month CO2/PM2.5 curve
├── services/
│   ├── airQuality.js                # Open-Meteo Geocoding & Air Quality API client
│   ├── geminiService.js             # @google/genai client with 503 model fallback
│   ├── geminiSchemas.js             # Strict JSON schema & model constants
│   ├── geminiErrors.js              # 429/503/auth error parser & fallback executor
│   └── demoPlanBuilder.js           # Deterministic offline adaptive plan & Q&A engine
├── utils/
│   ├── chartMath.js                 # Ventilation window, pollutant ratios & projection math
│   ├── sanitize.js                  # HTML/script stripping & length bounds
│   ├── simulatorMath.js             # Compound PM2.5, CO2 & Lung Health Score math
│   ├── storage.js                   # Schema-validated try/catch localStorage helpers
│   └── trackerUtils.js              # Today's Checklist progress & next recommended action
└── __tests__/                       # Vitest + React Testing Library test suites
```

---

## Security Practices

- **HTTP Security Headers & CSP:** `vercel.json` configures `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, and SPA rewrites. `index.html` enforces a strict `Content-Security-Policy` restricting `connect-src` to `'self' https://geocoding-api.open-meteo.com https://air-quality-api.open-meteo.com https://generativelanguage.googleapis.com`.
- **Safe Storage & Input Sanitization:** All user inputs pass through `sanitizeUserText()` (`src/utils/sanitize.js`), and all `localStorage` reads use `try/catch` + schema validation (`src/utils/storage.js`).
- **No Hardcoded Secrets:** Keys come from `VITE_GEMINI_API_KEY` or optional browser-local input; `.env*` files are excluded in `.gitignore`. See [SECURITY.md](./SECURITY.md).

---

## Accessibility Features (WCAG AA/AAA)

- High-contrast warm daylight palette (`#FAF9F6`, `#FFFFFF`, `#18181B`, `#52525B`, `#1E5631`).
- Skip-to-main-content link targeting `#main-content`, semantic `<header>`, `<nav>`, `<main>`, `<section>`, and `<article>` landmarks, `aria-expanded` on expandable controls, explicit `<label htmlFor>` + `aria-describedby` on form fields, `aria-live="polite"` status regions, and `Enter`/`Space` keyboard navigation across all interactive SVG chart points.

---

## Local Setup, Quality Checks & Testing

```bash
# 1. Install dependencies
npm install

# 2. (Optional) Configure Gemini API key
cp .env.example .env

# 3. Start development server
npm run dev

# 4. Run full test suite and coverage report
npm test
npm run test:coverage

# 5. Run static checks (ESLint + oxlint, JSDoc typecheck, Prettier, production build)
npm run lint
npm run typecheck
npm run format:check
npm run build
```

---

## Deployment

- **Vercel:** Connect the repository in Vercel (`vercel.json` is preconfigured with security headers and SPA rewrites) or run `npx vercel --prod`.
- **Firebase Hosting:** Run `firebase init hosting` (`dist` directory, SPA rewrite enabled), `npm run build`, and `firebase deploy --only hosting`.
