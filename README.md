# VayuShield — Everyday Urban Air Quality & Winter Smog Guide

VayuShield helps families and communities navigate severe urban air pollution and winter smog episodes with **live Open-Meteo AQI telemetry**, **household-tailored daily checklists**, **budget-matched indoor air hacks**, interactive **SVG data visualizations**, an interactive **Choice Impact Simulator**, and an **Air Quality Advisor Q&A**.

---

## Problem Statement Alignment (Challenge 6 Matrix)

| Challenge 6 Requirement | Implementation & Exact Files |
|---|---|
| **1. Hyper-Local Location & Household Context** | Live city search + presets via Open-Meteo Geocoding & Air Quality APIs (`src/services/airQuality.ts`, `src/hooks/useAirQuality.ts`), inline household profiler (`src/components/CityAndHouseholdBar.tsx`, `src/components/CitySearchInput.tsx`, `src/components/HouseholdFiltersPanel.tsx`, `src/data/presets.ts`), centralized constants & types (`src/constants/airQualityConstants.ts`, `src/types/vayuTypes.ts`), and interactive AQI/pollutant visualizations (`src/components/AqiOverviewBanner.tsx`, `src/components/charts/HourlyForecastChart.tsx`, `src/components/charts/HourlyForecastSvg.tsx`, `src/components/charts/PollutantRingChart.tsx`, `src/components/charts/AqiRadialGauge.tsx`). |
| **2. Low-Emission Daily Routines** | Time-blocked exposure schedules (`Stay Indoors`, `Mask Advised`, `Better Window`) adapted to family vulnerabilities and commute modes (`src/services/geminiService.ts`, `src/services/demoPlanBuilder.ts`, `src/hooks/useActionPlan.ts`, `src/components/TodayDashboardView.tsx`, `src/components/ActionPlanCards.tsx`, `src/components/ChecklistModuleCard.tsx`, `src/components/ChecklistItemCard.tsx`), plus dynamic 3-hour safe ventilation window detection (`src/utils/chartMath.ts`, `src/utils/hourlyChartGeometry.ts`). |
| **3. Indoor Air Quality (IAQ) Hacks** | Budget-matched, step-by-step home interventions (`Zero-Cost / DIY`, `Budget-Friendly`, `Full Upgrade`) covering DIY box-fan filtration, sliding-window sealing, wet dust control, and kitchen exhaust (`src/services/demoPlanHacks.ts`, `src/services/demoPlanBuilder.ts`, `src/components/ActionPlanCards.tsx`, `src/utils/trackerUtils.ts`). |
| **4. Sustainable Alternatives & Quantified Direct Impact** | Quantified PM2.5 inhalation cuts and daily/annual CO₂ savings per swap (`src/services/demoPlanSwaps.ts`, `src/services/geminiService.ts`, `src/components/ChecklistItemCard.tsx`), interactive habit modeling (`src/components/ImpactAndAdvisorView.tsx`, `src/components/ChoiceImpactSimulator.tsx`, `src/components/SimulatorActionItem.tsx`, `src/components/SimulatorMetricsGrid.tsx`, `src/hooks/useSimulatorState.ts`, `src/utils/simulatorMath.ts`), 12-month cumulative projection charts (`src/components/charts/ImpactProjectionChart.tsx`, `src/components/charts/CumulativeCurveSvg.tsx`, `src/utils/projectionMath.ts`), and live advisor Q&A (`src/components/SmogAssistantChat.tsx`, `src/components/ChatMessagesList.tsx`, `src/services/demoChatBuilder.ts`). |

---

## Architecture

```
src/
├── App.tsx                                 # Root 2-tab layout with skip-link & controller hooks
├── main.tsx                                # Entry point wrapped in accessible ErrorBoundary
├── index.css                               # Tailwind theme & :focus-visible outline rules
├── types/
│   └── vayuTypes.ts                        # Shared strict TypeScript domain interfaces
├── constants/
│   ├── airQualityConstants.ts              # WHO limits, AQI severity bands, simulator & API constants
│   └── uiClasses.ts                        # Shared Tailwind surface, panel & focus-ring classes
├── data/
│   ├── presets.ts                          # Cities, household options & sample severe scenario
│   └── simulatorPresets.ts                 # Habit simulator presets & quick-ask prompts
├── hooks/
│   ├── useAirQuality.ts                    # Live Open-Meteo fetch lifecycle with AbortController cleanup
│   ├── useActionPlan.ts                    # Action plan state, daily localStorage checklist, 429 cooldown
│   └── useSimulatorState.ts                # Persisted simulator toggles & slider values
├── components/
│   ├── ErrorBoundary.tsx                   # Accessible runtime React render error boundary
│   ├── AppHeader.tsx                       # Sticky 2-tab navigation bar & utility actions
│   ├── TodayDashboardView.tsx              # Today's Plan view layout
│   ├── ImpactAndAdvisorView.tsx            # Simulator + Advisor side-by-side layout
│   ├── CityAndHouseholdBar.tsx             # City presets + inline "Customize Household" bar
│   ├── CitySearchInput.tsx                 # Debounced Open-Meteo city search autocomplete
│   ├── HouseholdFiltersPanel.tsx           # Family, housing, commute, cooking fuel & budget controls
│   ├── AqiOverviewBanner.tsx               # Live US AQI / PM2.5 / PM10 summary card
│   ├── ActionPlanCards.tsx                 # Today's Checklist + Gemini generation & rate-limit status
│   ├── ChecklistModuleCard.tsx             # Module wrapper for Routine, IAQ & Swaps
│   ├── ChecklistItemCard.tsx               # Trackable routine, IAQ hack, and swap row
│   ├── ChoiceImpactSimulator.tsx           # Interactive habit simulator container
│   ├── SimulatorActionItem.tsx             # Toggle & range slider row
│   ├── SimulatorMetricsGrid.tsx            # Accessible SVG progress bars & KPI readouts
│   ├── SmogAssistantChat.tsx               # Ask the Air Quality Advisor Q&A panel
│   ├── ChatMessagesList.tsx                # Scrollable ARIA live chat feed
│   ├── ApiKeyModal.tsx                     # Optional browser-local Gemini API key dialog
│   └── charts/
│       ├── HourlyForecastChart.tsx         # 24-hour forecast header & crosshair controls
│       ├── HourlyForecastSvg.tsx           # SVG area chart, WHO line & safe window zone
│       ├── PollutantRingChart.tsx          # Interactive pollutant composition ring & callout
│       ├── AqiRadialGauge.tsx              # Semicircular US AQI gauge
│       ├── ImpactProjectionChart.tsx       # Baseline vs. protected SVG inhalation bars
│       └── CumulativeCurveSvg.tsx          # 12-month cumulative CO2 & PM2.5 avoided curve
├── services/
│   ├── airQuality.ts                       # Open-Meteo Geocoding & Air Quality API client
│   ├── geminiService.ts                    # @google/genai client with 503 model fallback
│   ├── geminiSchemas.ts                    # Strict JSON schema, model constants & label formatter
│   ├── geminiErrors.ts                     # 429/503/auth error parser & fallback executor
│   ├── demoPlanBuilder.ts                  # Deterministic offline adaptive plan engine
│   ├── demoPlanHacks.ts                    # Household-matched indoor air quality hacks
│   ├── demoPlanSwaps.ts                    # Quantified sustainable commute & energy swaps
│   └── demoChatBuilder.ts                  # Offline Air Quality Advisor Q&A engine
├── utils/
│   ├── chartMath.ts                        # Ventilation window & pollutant WHO ratio math
│   ├── hourlyChartGeometry.ts              # Pure SVG geometry builder for hourly chart
│   ├── projectionMath.ts                   # Baseline vs. protected & 12-month projection math
│   ├── sanitize.ts                         # HTML/script stripping & length bounds
│   ├── simulatorMath.ts                    # Compound PM2.5, CO2 & Lung Health Score math
│   ├── storage.ts                          # Schema-validated try/catch localStorage helpers
│   └── trackerUtils.ts                     # Today's Checklist progress & next recommended action
└── __tests__/                              # Vitest + React Testing Library test suites (.ts/.tsx)
```

---

## Security Practices

- **HTTP Security Headers & CSP:** `vercel.json` configures `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, and SPA rewrites. `index.html` enforces a strict `Content-Security-Policy` restricting `connect-src` to `'self' https://geocoding-api.open-meteo.com https://air-quality-api.open-meteo.com https://generativelanguage.googleapis.com`.
- **Safe Storage & Input Sanitization:** All user inputs pass through `sanitizeUserText()` (`src/utils/sanitize.ts`), and all `localStorage` reads use `try/catch` + schema validation (`src/utils/storage.ts`).
- **No Hardcoded Secrets & Dependency Auditing:** Keys come from `VITE_GEMINI_API_KEY` or optional browser-local input; `.env*` files are excluded in `.gitignore`. Dependency vulnerabilities are audited via `npm run audit`. See [SECURITY.md](./SECURITY.md).

---

## Accessibility Features (WCAG AA/AAA)

- High-contrast warm daylight palette (`#FAF9F6`, `#FFFFFF`, `#18181B`, `#52525B`, `#1E5631`).
- Skip-to-main-content link targeting `#main-content`, semantic `<header>`, `<nav>`, `<main>`, `<section>`, and `<article>` landmarks, `aria-expanded` on expandable controls, explicit `<label htmlFor>` + `aria-describedby` on form fields, `aria-live="polite"` status regions, `:focus-visible` outlines across all interactive controls and SVG hit targets, and `Enter`/`Space` keyboard navigation on interactive chart points.

---

## CI, Local Setup & Verification

GitHub Actions CI (`.github/workflows/ci.yml`) automatically runs `npm ci`, `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build` on every push and pull request to `main` / `master`.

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

# 5. Run static checks, security audit & production build
npm run typecheck
npm run lint
npm run format:check
npm run audit
npm run build
```

---

## Deployment

- **Vercel:** Connect the repository in Vercel (`vercel.json` is preconfigured with security headers and SPA rewrites) or run `npx vercel --prod`.
- **Firebase Hosting:** Run `firebase init hosting` (`dist` directory, SPA rewrite enabled), `npm run build`, and `firebase deploy --only hosting`.
