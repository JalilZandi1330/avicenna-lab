# Changelog — Avicenna Lab maintenance build

## Improvements

- Replaced dynamic JavaScript evaluation in the graphing calculator with a restricted mathematical expression parser. It supports the existing `x`, `xx`, arithmetic, powers, implicit multiplication, roots, absolute values, constants and common one-argument functions.
- Replaced the three-example chemistry placeholder with a stoichiometric equation balancer using exact rational arithmetic and an independent atom-conservation verification. Unsupported or ambiguous equations now return an error instead of being reported as balanced.
- Consolidated periodic-table data into `assets/periodic-data.js` and added records for all 118 elements. Lanthanides and actinides are displayed in dedicated rows in both table views.
- Removed duplicate periodic-table and Leitner code from the main page.
- Improved handling of failed PubChem requests: the molecule viewer no longer silently displays a water model for an unrelated query.
- Added guards around local browser storage for study statistics, study plans and Leitner preferences.
- Corrected study-session statistics so a completed work interval is counted as a session.
- Expanded the README and added automated tests for the shared engines and project integrity.

## Backup and PWA update

- Added a shared backup control to every page. It exports all Avicenna Lab browser-local progress keys to a versioned JSON file and restores them in merge or full-replace mode.
- Kept compatibility with older Leitner-only backup files.
- Added a web app manifest, app icon, offline fallback page and service worker. The main pages and shared engines are precached after the first online load; live APIs are excluded from the cache.
- Added automated tests for backup export/import, legacy backup compatibility, manifest/page wiring and service-worker precache integrity.

## Modularization and CI update

- Extracted shared browser-storage helpers into `assets/storage.js` and migrated Leitner, study-plan and study-statistics code to use them.
- Added a GSAP-compatible animation fallback so CDN or offline failures do not block the interface.
- Lazy-load 3Dmol only when the compounds view is opened, with a clear offline error message.
- Added Playwright browser smoke tests covering the chemistry balancer, backup dialog, periodic table, study-plan persistence, Leitner entry, blocked CDNs and offline reload.
- Added GitHub Actions CI to run unit/integrity tests and browser smoke tests on every push and pull request.

## Dashboard and smart-review update

- Added an SM-2-inspired spaced-repetition scheduler. Judging a Leitner card now records its box, interval, ease, repetitions, lapses, category and next due date inside the existing backed-up `lt_memory` record.
- Added `dashboard.html`, a unified learning dashboard showing due and overdue reviews, learned and difficult cards, streak, today's study time and sessions, daily-goal progress, study-plan progress, weak categories, next review time and prioritized next steps.
- Added the dashboard to the shared backup/offline panel, PWA shortcuts and offline precache.
- Extended unit and browser tests to cover scheduling, dashboard calculations and seeded dashboard rendering.

## Validation

- `node --test tests/*.test.js` — automated unit and integrity tests.
- `node --check` — JavaScript syntax checks for shared scripts and test files.
- Inline JavaScript blocks in all four HTML pages were compiled together to detect syntax errors and duplicate global lexical declarations.
- Representative chemistry reactions were checked, including combustion, nested groups, redox-style molecular equations and precipitation reactions.

A full interactive browser test was not completed in the build environment because Chromium navigation was blocked by the environment (`ERR_BLOCKED_BY_ADMINISTRATOR`). The project should still be smoke-tested in a normal browser before public deployment.

## Known limitations

- The chemistry balancer currently handles molecular formulae and ordinary stoichiometric equations. It does not handle ionic charges, half-reactions, hydrates written with dot notation, state labels, or every underdetermined reaction. It intentionally reports unsupported/ambiguous inputs instead of inventing an answer.
- Electron configurations and some data for superheavy elements are approximate/theoretical where experimental values are not firmly established.
- Study progress remains browser-local unless exported manually. This build does not provide user accounts or automatic cloud synchronization.
- External services (Telegram Web App API, PubChem, 3Dmol.js, GSAP and Google Analytics) still require network access and should be tested in the deployment environment.
