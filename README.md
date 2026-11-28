# CS2DemoPulse

**CS2DemoPulse** — локальний full-stack вебдодаток для аналізу демо-файлів (`.dem`) **Counter-Strike 2** із фокусом на індивідуальні метрики, Open Duels, ранні смерті (<25с) та інтерактивний 2D-радар позицій.

Працює повністю локально на вашому ПК або в Docker: перетягніть `.dem` файл у браузер (до **1 ГБ**), оберіть свій нік зі списку гравців матчу — і отримайте детальний розбір без завантаження демок на сторонні сервери.

---

## Швидкий запуск для гравців

Не потрібно встановлювати `.NET SDK`, `Node.js` чи налаштовувати Docker — достатньо одного файлу **`CS2DemoPulse.exe`**.

[![Завантажити CS2DemoPulse.exe (Latest Release)](https://img.shields.io/badge/Download-CS2DemoPulse.exe_(Windows_x64)-06b6d4?style=for-the-badge&logo=github)](https://github.com/Fawakha/cs.demo/releases/latest)

👉 **Пряме посилання на останній реліз:** [https://github.com/Fawakha/cs.demo/releases/latest](https://github.com/Fawakha/cs.demo/releases/latest)

1. Перейдіть на сторінку [**Releases**](https://github.com/Fawakha/cs.demo/releases/latest) та завантажте **`CS2DemoPulse.exe`**.
2. Запустіть **`CS2DemoPulse.exe`** — браузер **автоматично відкриється** на `http://localhost:5055`.
3. Перетягніть `.dem` файл (зазвичай знаходиться в `Steam\steamapps\common\Counter-Strike Global Offensive\game\csgo\replays`).
4. Клікніть по своєму ніку в автоматично визначеному списку гравців і натисніть **«Аналізувати демку»**.

> Щоб вимкнути автоматичне відкриття браузера, встановіть змінну середовища `CS2DEMOPULSE_NO_BROWSER=true`.

---

## Скріншоти інтерфейсу

> Замініть плейсхолдери нижче на актуальні скріншоти у папці `docs/screenshots/`.

| Головний екран, Drag & Drop та список гравців | Дашборд метрик і топ зброї |
| --- | --- |
| ![Екран завантаження демки](docs/screenshots/upload-screen.png) | ![Дашборд метрик CS2DemoPulse](docs/screenshots/dashboard-metrics.png) |

| Інтерактивний 2D-радар дуелей | Таймлайн раундів (ранні смерті <25с) |
| --- | --- |
| ![2D-радар дуелей CS2DemoPulse](docs/screenshots/duel-radar.png) | ![Таймлайн раундів CS2DemoPulse](docs/screenshots/rounds-timeline.png) |

## Основні можливості

- **Drag & Drop завантаження `.dem` до 1 ГБ** із прогресом передачі та гарантованим видаленням тимчасового файлу одразу після парсингу.
- **Автоматичне визначення гравців матчу:** миттєвий прохід по демці (без ботів і HLTV/SourceTV) із вибором гравця в один клік та резервним ручним вводом `SteamID64`.
- **Ключові метрики:** K/D, Kills / Deaths / Assists, ADR, Headshot %, Open Kills / Open Deaths та Open Duels Winrate.
- **Топ зброї:** розподіл фрагів, частка кілів та відсоток хедшотів із прогрес-барами.
- **Інтерактивний 2D-радар (HTML5 Canvas):** схеми 7 змагальних карт (`de_mirage`, `de_dust2`, `de_inferno`, `de_ancient`, `de_anubis`, `de_nuke`, `de_vertigo`) + автоматична тактична сітка для інших карт, вектори дуелей, фільтри та пульсуюче підсвічування ранніх смертей `<25с`.
- **Пораундовий таймлайн дуелей:** точна секунда кожної дії після freeze time (`0с — 115с`), фільтри та червоне підсвічування ранніх смертей `<25с`.
- **Демо-режим (Mock):** кнопка «Завантажити приклад звіту» для перевірки інтерфейсу без `.dem` файлу.

## Стек технологій

- **Backend:** C# ASP.NET Core Minimal API (`.NET 10`) + [`DemoFile.Game.Cs`](https://www.nuget.org/packages/DemoFile.Game.Cs) `0.47.1`
- **Frontend:** React 18 + Vite + HTML5 Canvas + чистий сучасний CSS
- **Production-поставка:** React SPA збирається в `backend/wwwroot` і вбудовується в один self-contained файл `CS2DemoPulse.exe`.

---

## Запуск через Docker

```bash
git clone https://github.com/Fawakha/cs.demo.git
cd cs.demo
docker compose up --build
```

Після запуску відкрийте **[http://localhost:5055](http://localhost:5055)**. Для зупинки: `docker compose down`.

---

## Запуск для розробників (Dev Mode)

### Вимоги
- [.NET 10 SDK](https://dotnet.microsoft.com/download) (`DemoFile.Game.Cs 0.47.1` вимагає `net9.0+`)
- [Node.js 20 LTS+](https://nodejs.org/) та `npm`

### Швидка перезбірка та запуск на Windows
```bat
build_and_run.bat
```

### Запуск із hot-reload

У першому терміналі (бекенд на `http://localhost:5055`):
```bash
cd backend
dotnet restore
dotnet run
```

У другому терміналі (фронтенд на `http://localhost:5173`):
```bash
cd frontend
npm install
npm run dev
```

### API-ендпоінти
- `GET /api/health` — статус сервера та максимальний розмір завантаження.
- `POST /api/demo/players` (`multipart/form-data`, ліміт **1 ГБ**) — швидке визначення карти та списку реальних гравців матчу:
  - `demoFile` — `.dem` файл (`IFormFile`)
- `POST /api/demo/analyze` (`multipart/form-data`, ліміт **1 ГБ**) — повний аналіз демки, пораундовий таймлайн і координати для 2D-радару:
  - `demoFile` — `.dem` файл (`IFormFile`)
  - `steamId` — 17-значний `SteamID64` гравця

## Структура репозиторію

```text
cs.demo/
├── .github/workflows/release.yml
├── Dockerfile
├── docker-compose.yml
├── build_and_run.bat
├── backend/
│   ├── CS2DemoPulse.Api.csproj
│   ├── Program.cs
│   ├── Models/DemoAnalysisModels.cs
│   ├── Services/DemoParserService.cs
│   └── Properties/launchSettings.json
├── frontend/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── public/radars/*.svg
│   └── src/
│       ├── App.jsx
│       ├── index.css
│       ├── api/demoApi.js
│       ├── data/mockDemoData.js
│       └── components/
│           ├── AnalysisForm.jsx
│           ├── MetricCards.jsx
│           ├── TopWeapons.jsx
│           ├── RadarMap.jsx
│           └── RoundsTimeline.jsx
└── README.md
```
