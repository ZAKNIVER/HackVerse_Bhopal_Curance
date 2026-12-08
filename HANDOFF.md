# NAGAR-SYNC: Handoff (written Tue 2026-12-08, ~14:25 IST)

## 0. Instructions for the next chat
- Role: Senior full-stack and creative frontend engineer in an active 6-hour SOLO college hackathon. Deadline is TODAY.
- Be direct, zero fluff. Complete drop-in code, no placeholders. Code first, minimal explanation.
- Project root: `D:\Hackathon Project` (no `src/` folder). Access via the Desktop Commander tools on the user's PC.
- NEVER modify working API routes, Supabase schema, or env files unless explicitly asked.
- Do NOT open or print `keys\.env`.
- Edit only the files the user names for the current step.

## 1. Product
Bhopal Smart City closed-loop civic dispatch. One Next.js web app + installable PWA connecting citizens, municipal coordinators and field workers in real time.

75-second judge demo (must stay rock solid):
1. Citizen: 3 one-click sample cases + camera/voice/text -> Gemini triage + safety tips -> "Approve & Submit".
2. Coordinator: Supabase Realtime department queues + 3D Bhopal MapLibre view + reactive Three.js severity centerpiece + 1-click "Assign Field Worker".
3. Field Worker: assigned ticket + OSRM route (straight-line fallback) + "Mark Resolved" -> Citizen sees Resolution + Feedback + Share card.

## 2. Stack
Next.js 15 App Router, React 19, TypeScript, Tailwind v4, `@google/genai`, Supabase (`reports` table, Realtime, public bucket `incident-photos`), Twilio WhatsApp Sandbox, MapLibre GL + OpenFreeMap (center [77.411, 23.221], pitch 60), Nominatim, OSRM, three 0.173 + fiber 9 + drei 10, lucide-react. Deploy target: Vercel.

## 3. Design system (applies everywhere)
Stark Swiss-editorial civic command UI (Linear, Palantir Gotham, Askane Agency).
- Canvas `#060607`, surface `#0C0C0E`, borders `border-white/[0.09]`
- Text `#F2F2EE`, muted `#8A8A93`, single accent `#FF4D00`
- Status: Critical `#FF3B30`, Active `#F59E0B`, Resolved `#10B981`
- Grotesk headings/UI; JetBrains Mono (`font-mono-sys`) for telemetry, coordinates, IDs, badges, buttons
- `rounded-none` or `rounded-[2px]` only
- BANNED: cyan/purple/navy gradients, neon glows, glassmorphism blobs, `rounded-2xl`, generic AI marketing copy

WARNING: `GEMINI.md` still describes an OLD navy palette (`#060911`, `#0d1322`). Ignore it; this section wins.

## 4. File map
- `app/page.tsx` landing (themed) | `app/layout.tsx`, `app/globals.css` (themed) | `app/manifest.ts`
- `app/app/page.tsx` (~1120 lines) three-role app
- `app/assistant/page.tsx`, `app/whatsapp/page.tsx`, `app/download/page.tsx`
- `app/api/{analyze,tickets,whatsapp}/route.ts`
- `components/`: NagarHeroScene, SiteNav (themed), GodsEyeMap, CivicPulsePrism, WhatsAppModal
- `lib/`: types, store, gemini, geocode, supabase, env, samples
- `data/tickets.json` local fallback store | `supabase_schema.sql` | `SPEC.md`

## 5. Current state
DONE
- Landing page, layout, globals.css, SiteNav are themed.
- `components/NagarHeroScene.tsx` rewritten today: 7,600-point GPU particle city, 3 orange hotspots, cursor ripple, drag to rotate, refractive glass lens. `tsc --noEmit` passed and `/` returned HTTP 200. VISUALS NOT YET CONFIRMED: ask the user for a screenshot / console errors.

NOT DONE (restyle only; logic is already wired, so preserve it)
| File | Old cream colour hits | Large rounded hits | Wired to |
|---|---|---|---|
| app/app/page.tsx | 43 | 22 | analyze, tickets, Realtime, camera, speech, map, prism, WhatsApp modal |
| app/assistant/page.tsx | 19 | 11 | analyze, tickets, camera, speech |
| app/download/page.tsx | 8 | 5 | install prompt |
| components/GodsEyeMap.tsx | 4 | 2 | OpenFreeMap, OSRM |
| app/whatsapp/page.tsx | 3 | 4 | /api/whatsapp |
| components/CivicPulsePrism.tsx | 3 | 1 | Three.js |
| components/WhatsAppModal.tsx | 1 | 3 | /api/whatsapp |

Suggested order: `/app` (+ map, prism, modal) -> `/assistant` -> `/whatsapp` -> `/download`.

Minor: landing legend shows 3 department colours but all 3 hero hotspots are orange (as requested).

## 6. Data contracts (source: lib/types.ts)
- Department: `ELECTRICITY_BOARD` | `SANITATION_NAGAR_NIGAM` | `PWD_DRAINAGE` (sanitation is NOT just `SANITATION`)
- Priority: `P0_CRITICAL` | `P1_HIGH` | `P2_MEDIUM`
- Status: `OPEN` -> `ASSIGNED` -> `RESOLVED`
- Source: `APP_CAMERA` | `APP_VOICE` | `WHATSAPP_BOT` | `SAMPLE_CASE`
- Coordinates are `[lng, lat]`
- GeminiAnalysis: isVerifiedIssue, verificationReason, title, department, priority, severityScore, extractedLocationText, citizenImmediateAdvice[], estimatedFixMinutes, requiredGear[], resolutionSharePrompt
- CivicTicket is camelCase; DB rows are snake_case (mapping in lib/store.ts). `imageDataUrl` maps to `image_url`.
- `DEPARTMENT_META` holds worker, depot and colours. Its colours/badgeBg are OLD theme values; restyling them means editing lib/types.ts (ask first).

API
- `POST /api/analyze` {description?, imageDataUrl?} -> {responseType: "CHAT"|"INCIDENT", assistantMessage, analysis?, coordinates?, usedFallback, model}
- `GET /api/tickets` -> {tickets}
- `POST /api/tickets` {source, citizenName, rawDescription, imageDataUrl, coordinates, analysis} -> 201 {ticket, tickets}
- `POST /api/tickets` {action:"reset"} -> DELETES ALL reports and reseeds 2 demo tickets
- `PATCH /api/tickets` {id, assignDefaultWorker?, status?, citizenRating?, citizenFeedback?}
- `POST /api/whatsapp` Twilio form data (returns TwiML) or JSON {message, from, citizenName, imageDataUrl}

Realtime: `/app` subscribes with `postgres_changes` on channel `nagar-sync-reports`.
Samples: `lib/samples.ts` (wire-water, garbage-dump, road-flood).
Gemini: model fallback list in lib/gemini.ts (gemini-3.8-flash, gemini-3.5-flash-lite, gemini-3.5-flash). `MOCK_GEMINI=true` enables mock mode.

## 7. Env and running
- Keys are in `keys\.env` (gitignored). There is NO `.env.local`, though lib/env.ts would also read one.
- Names: GEMINI_API_KEY, MOCK_GEMINI, NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, SUPABASE_SECRET_KEY, TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, NOMINATIM_USER_AGENT
- Run (PowerShell):
```
Remove-Item Env:NODE_ENV -ErrorAction SilentlyContinue
cd "D:\Hackathon Project"
npm.cmd run dev -- -p 3001
```
- Typecheck: `npx.cmd tsc --noEmit` (plain `npx` is blocked by the PowerShell execution policy)
- Desktop Commander shells inherit `NODE_ENV=production`, which broke CSS (`Module parse failed: Unexpected character '@'`). Remove it before starting the server.
- A dev server was left running in a separate Command Prompt window on port 3001.
- Desktop Commander `write_file` needs an explicit `mode: "rewrite"` to replace a file.
- No git repository: back up a file before large rewrites.

## 8. Risks to check before submitting
1. Vercel: add every env variable in the project settings; `keys\.env` is gitignored and will not deploy. Point the Twilio webhook to `<deployed-url>/api/whatsapp`.
2. The WhatsApp reply promises a resolution update, but no code seen in the PATCH route sends one. Do not claim it in the demo unless built.
3. `supabase_schema.sql` disables Row Level Security: anyone with the public key can read, change or delete reports, including phone numbers. Use only fake data; fix before any real use.
4. `/api/tickets` has no authentication, including reset. The WhatsApp webhook does not verify Twilio signatures.
5. `data/tickets.json` fallback writes to disk and will not persist on Vercel, so Supabase must be working.

## 9. UPDATE ~14:45 IST (overrides sections 3 and 5 where they differ)
- Brand is now **Curance**.
- Design: canvas `#070706`, panels `#0E0D0B`, hairlines `#F3EFE6` at 11%, ink `#F3EFE6`, muted `#9A9488`, brass `#D6B47E`, vermilion `#FF4D1C` (P0, live beacons, hover only). Instrument Serif headlines, Plus Jakarta Sans body, JetBrains Mono telemetry (10-11px, tracking 0.22em). Film grain. No cards, large radii, gradients-as-decoration, neon or hype copy.
- Pass 1 done: layout, globals.css, SiteNav, landing page, full-bleed hero (13,800 particles, dispatch arcs, glass orb).
- Pass 2 partial: inner pages recoloured, rebranded and squared; CivicPulsePrism is now a particle sculpture.
- Still open: `/app` layout restructure (full-bleed MapLibre canvas + floating HUD drawers), serif/mono typography and queue rows on inner pages, icon squares, PWA icons.
- `tsc`, `npm run build` passed; all 5 pages returned 200 in dev. Visuals not yet confirmed by screenshot.
- Pre-redesign backup: `D:\Hackathon Project_ui_backup` (app, components, lib).

## 10. UPDATE ~14:55 IST
- Landing now follows the structure of playmaker.studio: preloader, numbered full-screen menu, giant wordmark over the particle hero, marquee, statement, offset tiles, numbered service list, light footer.
- GodsEyeMap rewritten: dark style, vermilion route for any unresolved selected ticket, stable across 3.5s polling, straight-line fallback. Field Worker mode auto-selects an assigned job.
- `tsc` passes and all pages return 200. Route drawing and visuals need browser confirmation.
