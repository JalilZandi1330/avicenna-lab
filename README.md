# Avicenna Lab

A Persian, browser-based educational workspace. The current build is static HTML/CSS/JavaScript and can be hosted on any static web host.

## Included pages

- `index.html` — main learning workspace (math graphing, chemistry, biology, Leitner, planner, timer/audio tools).
- `periodic-table.html` — standalone periodic-table tool.
- `general-plan.html` — study-plan page.
- `leitner-glia.html` — standalone Leitner application.
- `offline.html` — offline fallback page.
- `dashboard.html` — unified learning dashboard with due reviews, weak categories, study-plan progress and a daily goal.

## Run locally

Open the folder through a local static server (recommended) rather than `file://`, so browser storage and external API requests behave consistently. For example, with Python installed:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000/`. Keep the `assets/` folder beside the HTML files.

## Shared engines

- `assets/safe-math.js` parses a limited mathematical grammar without `eval()` or `new Function()`.
- `assets/chemistry.js` parses molecular formulae and balances supported reactions using exact rational arithmetic; it refuses ambiguous or unsupported cases rather than claiming success.
- `assets/storage.js` provides shared guarded access to browser-local progress.
- `assets/animation-fallback.js` keeps the interface usable if the GSAP CDN is unavailable.
- `assets/molecule-viewer-loader.js` lazy-loads 3Dmol only when the compounds view is opened.
- `assets/review-scheduler.js` schedules Leitner reviews with growing intervals and lapse tracking.
- `assets/dashboard-data.js` combines Leitner, study-plan and study-statistics data for the dashboard.
- `assets/periodic-data.js` contains data for all 118 elements and positions lanthanides/actinides in separate rows. Values/configurations for superheavy elements are theoretical/approximate where experimental data are unavailable.

## Tests

Requires Node.js 18 or later. Run:

```bash
npm test
```

Browser smoke tests use Playwright and also run in GitHub Actions:

```bash
npm install
npx playwright install chromium
npm run test:browser
```

The project is static and stores most study progress in browser `localStorage`. Every page now has a shared **Backup & offline** control that exports Leitner progress, study-plan progress, study statistics and related settings to a versioned JSON file and restores it with either merge or full-replace mode. Legacy Leitner-only backup files remain importable. This is a manual file backup, not a secure account system or automatic cloud synchronization.

## PWA and offline use

`manifest.webmanifest` and `service-worker.js` make the site installable where the browser supports PWAs. After the first complete online load over HTTPS (or localhost), the four main pages, shared engines and backup controls are cached for offline use. Previously loaded CDN libraries and fonts may also be reused from the runtime cache. Live services such as PubChem and analytics are not cached and still require a network connection.

## Known limitations

- Chemical balancing supports molecular formulae with parentheses/brackets and ordinary stoichiometric equations. Ionic charges, redox half-reactions, hydrate dot notation and state labels are not supported. Underdetermined reactions are rejected rather than guessed.
- Some electron configurations and values for superheavy elements are theoretical/approximate where experimental data are unavailable.
- There are no user accounts or automatic cloud synchronization; study progress is stored locally in the browser unless the user exports a backup file.

See `CHANGELOG.md` for the maintenance changes and validation notes.

## External services

The main page uses Telegram Web App API, PubChem for 3D molecular structures, 3Dmol.js, Google Analytics, and GSAP. Network access is required for those integrations.
