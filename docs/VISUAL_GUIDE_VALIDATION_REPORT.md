# Visual-First Guide Validation Report

## 1. Summary of Redesign

All **17 Guide topics across 6 categories** in `GuideCenterModal` have been redesigned into a **Visual-First Learning Experience** powered by `GuideTopicVisual` and 15-locale visual label bundles:

- **Visual-First Hierarchy:** Every topic leads immediately with a concept-specific interactive visual diagram or annotated real in-game screenshot right below a compact header bar.
- **Reduced Initial Text Wall:** Concise numbered quick steps sit directly beneath the visual stage. Detailed reference sections (*What It Does*, *Why It Matters*, *Key Rules*, *Common Mistakes*) are preserved intact inside a **collapsed-by-default progressive disclosure toggle** (`data-testid="guide-details-toggle"`, `aria-expanded="false"`), automatically resetting to collapsed whenever switching topics.
- **100% Gameplay Accuracy:** All visual diagrams reflect verified live game mechanics — the real 9-stage orchestrator pipeline with 6 HITL gates (`projectOrchestrator.ts`), all 7 implemented agent roles (`AgentRoleAvatar`), strict separation between Monthly Subscription (`5h` + `Weekly` rolling pools) and API Pay-As-You-Go (`Prepaid Credit` + `Monthly Cap`), real GameClock speed multipliers (`0x`, `0.5x`, `1x`, `2x`, `4x`, `Sleep → 08:00`), and 100% fictional AI branding.

---

## 2. Coverage Across All 17 Topics

| Category | Topics Covered | Visual Formats Used |
|---|---|---|
| Getting Started | `getting_started`, `physical_space`, `jobs_daily_life` | Interactive 5-node progression flowchart, annotated real bedroom screenshot (`physical-space.png`), 4-step cash loop + 3-state Energy/Sleep gauge |
| Workspace & Studio | `ai_factory_hq`, `virtual_studio`, `build_studio`, `workshops_upgrades` | 3-pillar Studio HQ diagram, annotated real 2.5D Studio screenshot (`virtual-studio.png`) + 4-stage ladder, annotated Build Studio screenshot (`build-studio.png`) + 4 isometric layer cards, 4 bundled upgrade art cards + live Hosting Capacity meter |
| Building Software | `product_development`, `audience_features` | Interactive 9-stage orchestrator pipeline with agent portraits & HITL gate badges, Focused MVP vs Bloat comparison + post-launch feedback loop |
| AI Agents & Providers | `ai_agents`, `providers_models`, `tokens_api_credit` | Interactive 7-role Agent gallery + failover routing strip, provider emblem strip + hierarchy + Subscription vs API comparison, dual Subscription vs API meters + Instant Recovery bar |
| Business & Growth | `product_business`, `finance_ledger`, `marketing` | 4-step Product Growth Loop + 4 KPI cards, Inflows vs Outflows cash-flow diagram, 4-step Conversion Funnel + Right vs Wrong Timing cards |
| Progression & Controls | `academy`, `saves_settings` | 5-card Academy skill artwork grid, interactive 5-speed GameClock visualizer + jump/sleep examples + 4 settings controls |

---

## 3. Localization Coverage (15 Locales)

All visual diagram headings, node labels, captions, screenshot callout titles/details, pipeline stages, agent roles, billing labels, clock speeds, and progressive disclosure labels are natively localized across all **15 supported locales**:

`en-US`, `zh-CN`, `ru-RU`, `es-ES`, `pt-BR`, `de-DE`, `fr-FR`, `ja-JP`, `pl-PL`, `ko-KR`, `tr-TR`, `zh-TW`, `es-419`, `th-TH`, `vi-VN`.

- **Zero Silent English Fallback:** Automated tests confirm all 14 non-English locales translate key visual chrome, headings, and interactive diagram labels cleanly.
- **Regional Variant Fidelity:** Verified distinct translations between `zh-CN` vs `zh-TW` and `es-ES` vs `es-419` in both prose bundles and visual bundles.
- **Multilingual Overflow Protection:** All `.vg-*` cards, tabs, badges, and buttons apply `min-width: 0; overflow-wrap: anywhere;` and responsive mobile breakpoints (`@media (max-width: 820px)`).

---

## 4. Automated Verification Results

| Check | Scope | Result |
|---|---|---|
| `npm run test` (Vitest) | 13 test files (`guideLocalization15Locales.test.ts` + localization, multi-currency, UI render smoke, Demo balance/API/Clock/Sleep, accounting/theme, storage, Tauri adapter) | **PASSED (13/13 files, 101/101 tests)** |
| Visual Bundle Completeness & Fallback Check | All 15 `GUIDE_VISUAL_BUNDLES`, non-empty strings, zero raw placeholders, zero `undefined`, zero silent English fallback, `zh-CN`/`zh-TW` & `es-ES`/`es-419` checks | **PASSED** |
| 17 Topics × 15 Locales Render + Asset Disk Check | All **255** `<GuideTopicVisual />` render combinations + `fs.existsSync` check on every referenced `./assets/...` PNG (17 distinct local PNGs verified on disk) | **PASSED** |
| `GuideCenterModal` Visual-First & Disclosure Check | All 15 locales verified in both default collapsed state (`aria-expanded="false"`, visual stage visible, detail panel hidden) and expanded state (`aria-expanded="true"`, full rules/mistakes rendered) | **PASSED** |
| `npm run audit:branding` | Full fictional AI branding scan (13 providers + `src/core/guide` + `GuideTopicVisual.tsx`) | **PASSED (0 violations)** |
| `npm run build:demo` | TypeScript project build (`tsc -b`) + Vite production bundle (`vite build`) | **PASSED** |

### Environment Note on Live GUI Captures
This Linux build container does not include a headless Chromium/Playwright browser binary, so automated live-rendered GUI screenshots could not be captured inside the container. To ensure genuine visual fidelity without mockups, the 3 spatial Guide screenshots bundled under `public/assets/guide/` (`physical-space.png`, `virtual-studio.png`, `build-studio.png`) are reused directly from the verified in-game screenshots in `docs/screenshots/`, and every rendered component, relative asset path, and live HTTP asset endpoint on port `3000` is verified programmatically.
