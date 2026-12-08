# NAGAR-SYNC Project Rules
- Stack: Next.js App Router + TypeScript + Tailwind CSS v4 + `@google/genai` (`gemini-2.5-flash`) + `three` + `maplibre-gl` + `lucide-react`.
- API Keys: Always load `keys/.env` server-side via `lib/env.ts`. Never expose `GEMINI_API_KEY` to client components.
- UI Aesthetic: Dark-mode command center (`#060911` background, `#0d1322` cards, crisp 1px `#1e293b` borders, high-contrast typography, zero cluttered rainbow gradients).
- Demo Reliability: Always keep 1-click sample cases and an in-app WhatsApp Simulator fallback working even without external webhook tunnels.
