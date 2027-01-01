# AGENTS.md — CS2DemoPulse

Локальний аналізатор CS2 `.dem`/`.dem.zst`/`.dem.bz2` демок + 2D-реплей + тактична дошка.
Стек: **React 18 + Vite 6** (`frontend/`, plain JS/JSX) + **ASP.NET Core Minimal API (.NET 10, `DemoFile.Game.Cs`)** (`backend/`). SPA збирається в `backend/wwwroot/` і вбудовується як `EmbeddedResource` у single-file Windows Tray `.exe`.

## Червоні лінії (ОБОВ'ЯЗКОВО)
- **UI тільки в `frontend/src/components/`** — жодної бізнес-математики чи хардкоду координат у компонентах (існуючий виняток `MAP_RADAR_CONFIG` / `MULTI_LEVEL_MAPS` у `RadarMap.jsx` не розширювати).
- **Формули та розрахунки тільки в `frontend/src/utils/`** — чиста геометрія, евристика оцінки тактик, експорт.
- **Статичні дані та координати тільки в `frontend/src/data/`** — бази мап `1024×1024`, моки.
- **Суворо чорно-білий стиль і лише існуючі CSS-змінні з `frontend/src/index.css`** (`:root`, L1–73: `--bg-*`, `--border*`, `--text-*`, `--accent-primary*`; кольорові токени `--ct-*`/`--t-*`/`--accent-crimson|emerald|amber` — виключно для семантики ігрових даних). Нові CSS-файли та кольоровий UI-хром заборонені (без явного запиту на редизайн).
- **Недоторканність 2D-карт `820px`** — не змінювати розмір/сітку `820px` (`.radar-body`, `.tactic-grid`, `.tactic-evaluator-col`, `.radar-stage`, `.tactic-canvas-col` у `index.css`) і координатний простір `1024×1024` у `RadarMap.jsx` та `TacticBoard.jsx`.
- **Після правок фронту обов’язково запускати `npm run build`** (`npm.cmd run build` у Windows PowerShell), а після будь-яких змін у `frontend/` або `backend/` — обов’язково запускати `./build_and_run.bat` (або `cmd /c build_and_run.bat`) для перезапуску `CS2DemoPulse.Api.exe`.
- **Не робити `git commit` і `git push` без прямої команди користувача.**

## Commands
```bash
# Повна перезбірка SPA + self-contained Windows Tray EXE та перезапуск (http://localhost:5055)
./build_and_run.bat
# У Windows PowerShell за обмежень ExecutionPolicy:
cmd /c build_and_run.bat

# Обов'язкова перевірка та збірка фронтенду (пише бандл у backend/wwwroot)
cd frontend && npm.cmd run build

# Перевірка збірки бекенду (net10.0)
cd backend && dotnet build

# Dev-режим (hot-reload, 2 термінали; у PowerShell 5.1 замість && використовувати ;)
cd backend && dotnet restore && dotnet run          # API: http://localhost:5055
cd frontend && npm.cmd install && npm.cmd run dev   # Vite: http://localhost:5173 (proxy /api -> :5055)

# Ручна публікація self-contained Windows Tray EXE (спочатку зібрати frontend)
cd backend && dotnet publish -c Release -r win-x64 --self-contained true -p:EnableTray=true -p:PublishSingleFile=true -p:IncludeAllContentForSelfExtract=true -o ./publish

# Docker (prod-збірка на http://127.0.0.1:5055)
docker compose up --build
docker compose down
```
> Автотести та лінтери у проєкті відсутні; верифікація змін — через `npm.cmd run build`, `dotnet build` і `./build_and_run.bat`. `CS2DEMOPULSE_NO_BROWSER=true` вимикає авто-відкриття браузера.

## Карта файлів проєкту

### Корінь та конфігурація
- `build_and_run.bat` — зупиняє `CS2DemoPulse.Api.exe`, збирає SPA в `backend/wwwroot/`, публікує self-contained Tray `.exe` у `backend/publish/` і запускає його.
- `Dockerfile`, `docker-compose.yml`, `.dockerignore` — 3-етапна контейнерна збірка (`node:22-alpine` → `dotnet/sdk:10.0` → `dotnet/aspnet:10.0`, порт `5055`).
- `.github/workflows/release.yml` — CI-реліз `CS2DemoPulse.exe` на тегах `v*` (`windows-latest`).
- `README.md`, `PRODUCT.md`, `GEMINI.md` (gitignored) — документація, UI-специфікація, локальні правила збірки.
- `frontend/package.json`, `frontend/vite.config.js`, `frontend/index.html` — скрипти `dev`/`build`/`preview`, `outDir: '../backend/wwwroot'`, proxy `/api` → `:5055`, шрифти `Inter`/`JetBrains Mono`.
- `frontend/public/radars/*.png` — 2D-радари 7 мап (+ `de_nuke_lower.png`, `de_vertigo_lower.png`).

### Frontend (`frontend/src/`)
- `main.jsx` — точка входу React 18, підключає `index.css`.
- `App.jsx` — кореневий стан і навігація (`demo` / `tactics` / `progress`), перемикання POV-гравця, підвкладки `overview`/`mistakes`, перехід на радар.
- `index.css` — єдиний глобальний CSS (~8.5k рядків): усі `:root`-токени (B&W + CS2-семантика) та стилі, включно з фіксованими `820px` 2D-картами.
- `api/demoApi.js` — HTTP/XHR-клієнт до бекенду (`/api/demo/*`, `/api/history*`) з прогресом завантаження/парсингу.
- `components/AnalysisForm.jsx` — drag-and-drop завантаження `.dem`/`.zst`/`.bz2` (до 1 GB), сканування гравців, SteamID64, мок-демо.
- `components/MatchHeroBanner.jsx` — верхній банер матчу (рахунок, K/D, ADR, KAST%, кнопка експорту PNG).
- `components/MatchScoreboard.jsx` — табло 5v5 з миттєвим перемиканням POV по кліку.
- `components/MetricCards.jsx` — KPI-картки (K/D, ADR, HS%, KPR, Winrate) з фільтром економіки раундів.
- `components/YouVsTeamPanel.jsx` — вердикт матчу («що покращити» vs «помилки команди») і перехід на інциденти на радарі.
- `components/RadarMap.jsx` — **2D-реплей і heatmap** (Canvas `1024×1024` у блоці `820px`, 60 FPS, рівні Nuke/Vertigo, трасери, гранати, черга помилок).
- `components/TacticBoard.jsx` — **інтерактивна 2D тактична дошка** (Canvas `1024×1024` у блоці `820px`, гравці/стрілки/утиліта, жива оцінка тактик, бібліотека в `localStorage`).
- `components/UtilityPanel.jsx` — зведення утиліти та trade kills (`≤4s`).
- `components/TopWeapons.jsx` — топ зброї гравця (kills, частка %, HS%).
- `components/RoundsTimeline.jsx` — таймлайн раундів (`0–115s`, фільтри `<25s`/`open`/`2+`, деталі та стрибок на радар).
- `components/PersonalMistakesPage.jsx` — сторінка помилок і скілу (`mistakes` / `mechanics` / `gamesense`, план тренувань).
- `components/SkillRadarChart.jsx` — 5-осьовий SVG-пентагон навичок (AIM, POSITIONING, UTILITY, IMPACT, KAST%).
- `components/SideComparisonChart.jsx` — порівняльна діаграма CT vs T (K/D, ADR, Open Duels, Survival).
- `components/ProgressPage.jsx` — історія матчів і графіки прогресу з фільтрами по гравцю/мапі.
- `data/mapTacticsData.js` — статична база `1024×1024` координат для 7 мап (`sniperLines`, `ratSpots`, `smokeNuances` по T/CT і поверхах).
- `data/mockDemoData.js` — офлайн-моки аналізу, табло та історії матчів.
- `utils/tacticEvaluator.js` — геометрія та евристична оцінка тактик (перекриття димами LOS, снайперські лінії, rat-споти, трейди).
- `utils/matchCardExporter.js` — генератор PNG-картки матчу `1200×630` на offscreen Canvas.

### Backend (`backend/`)
- `CS2DemoPulse.Api.csproj` — `.NET 10` Web SDK, умовний `WINDOWS_TRAY` (`net10.0-windows` WinExe + WinForms), `DemoFile.Game.Cs`, `ZstdSharp.Port`, `SharpCompress`, ембединг `wwwroot/**` і `app.ico`.
- `Program.cs` — точка входу, single-instance mutex + системний трей, ліміти (1 GB upload / 2 GB розпаковка), CORS (`:5173`, `:4173`, `:3000`), роздача фізичного/вбудованого SPA та роути:
  - `GET /api/health` — стан сервісу й ліміти.
  - `POST /api/demo/players` — швидке витягування списку гравців і мапи.
  - `POST /api/demo/analyze` — повний аналіз під `steamId`, кеш `.dem`, запис в історію.
  - `POST /api/demo/switch-player` — перерахунок під іншого гравця з кешованої сесії (`sessionId`).
  - `GET /api/history`, `DELETE /api/history/{id}` — читання та видалення історії матчів.
- `Models/DemoAnalysisModels.cs` — усі DTO запитів/відповідей (summary, scoreboard, раунди, кадри 2D-реплею, `PersonalAnalysis`, `DeepMistakeAnalysis`, `TeamAnalysis`, `AdvancedAnalytics`, `MatchHistoryEntry`).
- `Services/DemoParserService.cs` — ядро парсингу (`DemoFile.Game.Cs`): швидкий скан гравців і однопрохідний аналіз подій (рейтинг, KAST, економіка, 0.25s кадри 2D-реплею, детектори помилок, pre-aim, CT/T, post-plant/retake).
- `Services/DemoSessionCacheService.cs` — кеш останнього розпакованого `.dem` у `%TEMP%` з ref-counted `SessionLease` та очищенням `cs2dp_*`.
- `Services/MatchHistoryService.cs` — потокобезпечне JSON-сховище історії (до 250 матчів у `%LocalAppData%\CS2DemoPulse\history.json`, дедуплікація по `sha256:steamId`).
- `appsettings.json`, `Properties/launchSettings.json`, `app.ico` — логування/AllowedHosts, dev-профіль `http://localhost:5055`, іконка трею.
