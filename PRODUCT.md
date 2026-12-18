# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Two equally prioritized primary user groups working locally on desktop:

- **Individual competitive CS2 players (Premier / FACEIT):** Opening the app right after a match to parse a local replay, identify personal mechanical/positioning/utility mistakes, separate personal performance from team failures, and track long-term progress across matches.
- **5-stacks, teams, and IGLs:** Reviewing matches from any of the 10 players' perspectives (via cached in-session player switching on the 5v5 scoreboard) and planning, evaluating, and saving map strategies on the interactive 2D Tactic Board.

## Product Purpose

CS2DemoPulse is a local desktop Counter-Strike 2 demo analyzer and tactical workspace. It parses raw `.dem`, `.dem.zst` (FACEIT), and `.dem.bz2` (Valve) replay files up to 1 GB completely offline without cloud uploads or accounts, turning tick-level match data into structured diagnostics, interactive 2D round replays, tactical planning, and local progress history.

Success means a player or IGL can drop a replay file locally, immediately see what cost rounds ("You vs Team"), jump directly into the 2D radar 3 seconds before a mistake, switch between teammates without re-parsing, and leave with concrete adjustments for the next match.

## Positioning

Combines **"You vs Team" («Ти vs Команда») fault attribution** with **instant jump-to-replay diagnostics** — clicking any personal mistake or team incident opens the interactive 2D radar rewound 3 seconds before the event (`-3s`) — backed by local-only execution (single Windows System Tray `.exe` or Docker, no third-party servers) alongside a built-in 2D Tactic Board and local match history.

## Operating Context

- **Runtime & delivery:** Local React + Vite SPA (`frontend/`) served in the user's desktop browser by a local C# ASP.NET Core Minimal API (`backend/`) running on `http://localhost:5055` (distributed as a self-contained Windows System Tray executable `CS2DemoPulse.exe` / `CS2DemoPulse.Api.exe`, or via Docker; dev mode runs Vite on `http://localhost:5173` proxying `/api` to `:5055`).
- **Top-level workspace sections:**
  - **Demo Analysis («Аналіз демки»):** Drag-and-drop `.dem` / `.dem.zst` / `.dem.bz2` upload with automatic real-player detection, manual `SteamID64` fallback, and Mock demo mode. Splits into two analysis views:
    - *Match Overview & 2D Radar («Огляд матчу та 2D-радар»):* Match Hero Banner (with `1200×630` PNG card export), core KPI cards, «Ти vs Команда» team audit & verdict, Top Weapons & Timing Pulse (`<25s` early deaths, Open Duels balance), interactive 2D Radar (replay, heatmaps, grenade trajectories & bounces), full 5v5 Scoreboard with instant in-session player switching, radar-synchronized Utility & Trades panel, and round-by-round Duels Timeline.
    - *Personal Mistakes & Skill («Мої помилки та скіл»):* Three sub-tabs — Mistakes & Skill (4-axis skill profile, categorized incidents with `-3s` 2D radar jump, training plan), Mechanics (weapons, Pre-Aim / Crosshair Placement, Counter-Strafe, Time to Damage), and Game Sense & Economy (KAST, CT/T side split, economy errors).
  - **Tactic Board («Тактична дошка»):** Interactive 2D map strat planner (players 1–5 with roles, polyline movement routes, freehand pen, Smoke/Flash/Molotov/HE throws, instant tactic evaluation, `localStorage` strat library).
  - **My Progress («Мій прогрес»):** Local match history (`%LocalAppData%\CS2DemoPulse\history.json`, up to 250 deduplicated matches), 20-match metric trend charts (ADR, KAST%, Counter-Strafe%, Positioning, Utility, Time to Damage), per-map breakdown, and demo history toggle.
- **Usage environment:** Desktop browser on Windows alongside local CS2 replay folders (`Steam/steamapps/common/Counter-Strike Global Offensive/game/csgo/replays`), FACEIT replay downloads, and solo or team VOD/demo review sessions.

## Capabilities and Constraints

- **Preserved product scenarios (must remain intact):**
  - Built-in Mock report mode («Завантажити приклад звіту») and demo history mode for exploring the app without a `.dem` file.
  - Shareable PNG match card export (`1200×630`, `frontend/src/utils/matchCardExporter.js`).
  - Local match history storage and entry management (`%LocalAppData%\CS2DemoPulse\history.json`).
  - Instant in-session player switching across all 10 players on the 5v5 Scoreboard without re-uploading the demo.
  - All 7 competitive maps (`de_mirage`, `de_dust2`, `de_inferno`, `de_ancient`, `de_anubis`, `de_nuke`, `de_vertigo`), including two-floor (upper/lower) radar support for Nuke and Vertigo.
- **Hard technical constraints:**
  - Do NOT modify the C# backend (`backend/`).
  - Do NOT modify 2D map dimensions (`1024×1024`) or `<canvas>` rendering logic in `frontend/src/components/RadarMap.jsx` and `frontend/src/components/TacticBoard.jsx`.
  - Production frontend builds output into `backend/wwwroot` and restart the local desktop binary via `build_and_run.bat`.
- **Language & localization:**
  - Current UI copy is Ukrainian (`<html lang="uk">`) with standard English competitive CS2 terminology preserved (K/D, ADR, KAST, HS%, Open Duels, Pre-Aim, Counter-Strafe, Time to Damage, Smoke/Flash/Molotov/HE, CT/T, Eco/Force/Full Buy).
  - Planned future English localization (`UK / EN`): layouts, controls, and labels must accommodate both Ukrainian and English string lengths without clipping or brittle fixed widths.
- **Explicitly undecided facts:**
  - Minimum supported viewport / narrow-window responsive targets below desktop — not yet specified.
  - Formal accessibility conformance level (e.g. WCAG AA target, keyboard shortcuts beyond existing controls) — not yet specified.
  - Editorial voice/copy guidelines for future English localization — not yet defined.

## Brand Commitments

- **Product name:** `CS2DemoPulse`
- **Binding style & readability constraints (stated by owner):**
  - Restrained matte dark interface in the spirit of Linear, HLTV, and Steam.
  - No neon glow, no acid shadows, and no unnecessary nested borders.
  - Primary focus on high legibility of numeric data (`tabular-nums`), calm muted accents, and clear visual hierarchy.

## Evidence on Hand

- **2D map radar assets (`1024×1024` PNG):** `frontend/public/radars/` (`de_mirage.png`, `de_dust2.png`, `de_inferno.png`, `de_ancient.png`, `de_anubis.png`, `de_nuke.png`, `de_nuke_lower.png`, `de_vertigo.png`, `de_vertigo_lower.png`).
- **Mock match & history data:** `frontend/src/data/mockDemoData.js`.
- **Map tactical zones & evaluation data:** `frontend/src/data/mapTacticsData.js`.
- **Product documentation:** `README.md` (includes GitHub Releases distribution workflow for `CS2DemoPulse.exe`).
- **Known absences (do not fabricate):** `docs/screenshots/` referenced in `README.md` are placeholders not yet captured; there are no user testimonials, pricing tiers, telemetry benchmarks, or cloud account features.

## Product Principles

- **Diagnosis over raw stat dumps:** Separate personal leaks from team breakdowns («Ти vs Команда») and tie every insight directly to replay evidence (`-3s` 2D radar jump).
- **Numeric clarity without visual noise:** Dense match telemetry must scan effortlessly (`tabular-nums`, calm hierarchy, restrained emphasis) rather than compete with decorative effects.
- **One workspace for solo review and team prep:** Switching seamlessly between personal mistakes, any teammate's full match perspective, and the 2D Tactic Board serves both solo climbers and IGLs.
- **Local-first integrity:** Keep all parsing, history, and strat storage fully local while preserving every working user workflow, map asset, `<canvas>` renderer, and backend contract untouched.
- **Bilingual-ready precision:** Maintain crisp Ukrainian copy paired with standard CS2 English terms while designing structures that cleanly support future `UK / EN` localization.
