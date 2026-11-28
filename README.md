# VayuShield — AI Urban Air Quality & Winter Smog Assistant

VayuShield helps families and communities navigate severe urban air pollution and winter smog episodes by combining **live hyper-local Open-Meteo AQI telemetry**, **household vulnerability profiling**, **structured Gemini AI action plans**, an interactive **Choice Impact Simulator**, and a context-aware **Community Smog Assistant**.

---

## Problem Statement Alignment

Winter thermal inversions and urban emissions create dangerous PM2.5/PM10 spikes that disproportionately impact infants, seniors, asthmatics, and daily commuters. VayuShield bridges raw AQI numbers and practical daily decisions:
- **Hyper-local live monitoring:** Real-time US AQI, PM2.5, PM10, NO₂, O₃, and a 24-hour diurnal smog curve via Open-Meteo APIs (zero API key required).
- **Household-specific risk mitigation:** Adjusts guidance for family vulnerabilities, housing ventilation/sealing type, commute mode, cooking fuel, and budget tier (`Zero-Cost / DIY`, `Budget-Friendly`, `Full Upgrade`).
- **Actionable routines & quantified swaps:** Delivers time-blocked safe windows, step-by-step IAQ hacks (such as Corsi-Rosenthal DIY box fan purifiers and sliding-window sealing), and quantified PM2.5 + CO₂ impacts.
- **Interactive behavior modeling:** Lets families test commute and indoor-shield changes in real time with the **Choice Impact Simulator**.

---

## Architecture

```
src/
├── App.jsx                          # Top-level state, live AQI AbortController lifecycle, rate-limit cooldown
├── components/
│   ├── HouseholdProfiler.jsx        # City search/presets, vulnerability & household context selectors
│   ├── AqiOverviewBanner.jsx        # Live AQI/PM2.5/PM10 telemetry & 24h diurnal smog bar chart
│   ├── ActionPlanCards.jsx          # 3 structured AI cards + adaptive fallback + rate-limit banner
│   ├── ChoiceImpactSimulator.jsx    # Interactive checklist/sliders with memoized impact modeling
│   ├── SmogAssistantChat.jsx        # Docked context-aware Q&A drawer with quick-ask prompts
│   └── ApiKeyModal.jsx              # Optional client-side Gemini API key configuration modal
├── services/
│   ├── airQuality.js                # Open-Meteo Geocoding & Air Quality API client (AbortController + timeout)
│   └── geminiService.js             # @google/genai (gemini-4-hydrogen) JSON-schema service + 429 parser + Demo Engine
├── utils/
│   ├── sanitize.js                  # HTML/script stripping & length bounds for user inputs
│   └── simulatorMath.js             # Pure compound PM2.5, CO₂, and Lung Score calculations
├── data/
│   └── presets.js                   # High-smog city presets, household options, AQI severity scale, sample scenario
└── __tests__/                       # Vitest + React Testing Library unit & integration tests
```

---

## Security Practices

- **No hardcoded secrets:** API keys are read from `VITE_GEMINI_API_KEY` or optionally supplied by the user in the browser modal (`localStorage`). `.env`, `.env.local`, and `.env.*.local` are excluded in `.gitignore`.
- **Input sanitization:** City search queries and assistant chat prompts are sanitized via `sanitizeUserText()` (`src/utils/sanitize.js`) to strip `<script>` blocks, HTML tags, and control characters and enforce strict max character lengths (`100` chars for search, `500` chars for chat).
- **Rate-limit resilience:** Gemini calls are never auto-triggered on checkbox or city switches; they run only on explicit user action, and `429 RESOURCE_EXHAUSTED` responses trigger a clean human-readable notice plus an enforced retry countdown.
- See [SECURITY.md](./SECURITY.md) for full details.

---

## Accessibility Features (WCAG AA)

- **Semantic landmarks:** Uses `<header>`, `<nav>`, `<main id="main-content">`, `<aside>`, `<section>`, and `<article>` regions plus a keyboard skip link (`Skip to main dashboard`).
- **Screen-reader announcements:** `aria-live="polite"` on the live AQI banner, AI Action Plan region, simulator telemetry, and chat log; `role="status"` on loading and error notices; `role="dialog"` + `aria-modal="true"` on the API key modal.
- **Full keyboard & control labeling:** Explicit `aria-label` and `aria-pressed` states on toggles, sliders, search inputs, and icon-only buttons, paired with high-contrast `:focus-visible` outlines.

---

## Local Setup

### Prerequisites
- Node.js 18+ and npm

### 1. Install dependencies
```bash
npm install
```

### 2. Configure Gemini API Key (Optional)
```bash
cp .env.example .env
```
Add your Google AI Studio key in `.env`:
```env
VITE_GEMINI_API_KEY=your_gemini_api_key_here
```
*(If omitted, VayuShield runs in Demo Mode and allows entering a key anytime via **Demo Mode (Add Key)** in the header.)*

### 3. Run the development server
```bash
npm run dev
```

### 4. How to Run Tests, Lint & Build
```bash
# Run full unit & component test suite (Vitest + React Testing Library)
npm test

# Run linter (oxlint)
npm run lint

# Build production bundle
npm run build
```

---

## Deployment

### Option A: Vercel
1. Push this repository to GitHub/GitLab/Bitbucket and import it in [Vercel](https://vercel.com/new).
2. Framework Preset: **Vite** (`npm run build`, output directory `dist`).
3. *(Optional)* Add `VITE_GEMINI_API_KEY` under **Project Settings → Environment Variables**.
4. Deploy (or run `npx vercel --prod`).

### Option B: Firebase Hosting
```bash
npm install -g firebase-tools
firebase login
firebase init hosting   # Public directory: dist | SPA rewrite: Yes
npm run build
firebase deploy --only hosting
```
