# Security Policy — VayuShield

## Secret & API Key Hygiene
- **No hardcoded credentials:** All Gemini API keys are read from `VITE_GEMINI_API_KEY` at build time or provided optionally by the user via the in-app **API Key Modal** (stored only in browser `localStorage` on the user's device).
- **Version control exclusions:** `.env`, `.env.local`, and `.env.*.local` are listed in `.gitignore`. Only `.env.example` (containing empty placeholder keys) is committed.
- **Zero-key Demo Mode:** VayuShield functions completely without a Gemini API key using its adaptive environmental rule engine and keyless Open-Meteo APIs.

## Input Sanitization & API Safety
- All user-supplied text inputs (city search queries and Community Smog Assistant questions) pass through `sanitizeUserText()` in `src/utils/sanitize.js`, which strips `<script>` blocks, HTML tags, and control characters, and enforces strict maximum character lengths (`100` chars for city search, `500` chars for chat prompts).
- React JSX auto-escaping is preserved across all rendered AI outputs and chat messages (no `dangerouslySetInnerHTML` usage).
- External API requests exclusively use `HTTPS` (`https://geocoding-api.open-meteo.com` and `https://air-quality-api.open-meteo.com`) with `AbortController` request cancellation and timeout guards.

## Rate-Limit & Error Handling
- Gemini `429 RESOURCE_EXHAUSTED` responses are intercepted by `parseGeminiError()` in `src/services/geminiService.js`, scrubbing raw JSON error payloads and enforcing a client-side retry countdown to prevent retry storms.

## Reporting a Vulnerability
If you discover a security issue in VayuShield, please open a private security advisory or contact the project maintainers before public disclosure.
