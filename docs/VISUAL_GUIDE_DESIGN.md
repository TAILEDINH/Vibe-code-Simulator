# Visual-First In-Game Guide Design

## 1. Philosophy & Information Hierarchy

The in-game Guide Center (`src/components/GuideCenterModal.tsx`) follows a **Visual-First Learning Architecture**:

1. **Compact Header Bar:** Category eyebrow, concise topic title, single-sentence summary, and direct action triggers (`Start Walkthrough` / `Watch Concept Video`).
2. **Primary Visual Stage (`src/components/guide/GuideTopicVisual.tsx`):** Immediately shows the core gameplay concept through an interactive diagram, comparison board, meter visualization, or annotated real in-game screenshot.
3. **Scannable Quick Steps:** Short, numbered action steps directly beneath the visual stage so players can immediately apply the concept in-game.
4. **Progressive Disclosure (`More details & rules`):** Detailed prose (*What It Does*, *Why It Matters*, *Key Rules*, *Common Mistakes*) is preserved in full but collapsed by default (`aria-expanded="false"`), keeping the initial screen uncluttered while preserving deep reference coverage.
5. **Related Topic Links:** Quick jump buttons at the bottom for cross-topic navigation.

---

## 2. Visual Mapping Across All 17 Guide Topics

| # | Category | Topic ID | Visual Presentation | Interactive Behavior | Reused / Bundled Assets |
|---|---|---|---|---|---|
| 1 | Getting Started | `getting_started` | 5-node progression journey (`Small Room → Old PC → First Job → AI Account → First Product`) | Click any node to highlight and inspect its concise caption | `bedSingle_SE.png`, `laptop_SE.png`, `ProviderEmblem` |
| 2 | Getting Started | `physical_space` | Annotated real in-game spatial screenshot with 3 interactive numbered pins | Click pins `1–3` or callout tabs to inspect HUD, bedroom hotspots, and dock | `public/assets/guide/physical-space.png` |
| 3 | Getting Started | `jobs_daily_life` | 4-step funding cycle (`Work → Cash → AI Plan → Build`) + 3-state Energy/Sleep gauge | Click each cycle step to inspect how jobs fund AI tools without blocking sleep | Semantic icons + live meter bars |
| 4 | Workspace & Studio | `ai_factory_hq` | 3-pillar studio capability board (`Compute + Space + AI Team → Flagship Output`) | Click any pillar or output card to inspect its effect | `local_inference_rack.png`, `micro_studio.png`, `AgentRoleAvatar` (architect, coder, qa) |
| 5 | Workspace & Studio | `virtual_studio` | Annotated real 2.5D Virtual Studio screenshot + 4-tier stage ladder (`0–3`) | Click pins `1–3` or callout tabs to inspect 2.5D office, desks, and Build Mode entry | `public/assets/guide/virtual-studio.png` |
| 6 | Workspace & Studio | `build_studio` | Annotated real Build Studio screenshot + 4 placement layer cards | Click pins `1–3` or tabs; inspect Floor, Furniture, Desk Props, and Wall/Door layers | `public/assets/guide/build-studio.png`, `rugRounded_SE.png`, `desk_SE.png`, `laptop_SE.png`, `doorwayOpen_SE.png` |
| 7 | Workspace & Studio | `workshops_upgrades` | 4-card hardware/infrastructure showcase + live Hosting Capacity headroom meter | Visual comparison of speed/quality/stability/capacity upgrades + server headroom bar | `dual_monitors.png`, `qa_sandbox.png`, `ci_cd_pipeline.png`, `cloud_autoscaler.png` |
| 8 | Building Software | `product_development` | Interactive 9-stage orchestrator pipeline (`Planning → Packaging & Launch`) with HITL gate badges | Click any of the 9 stages to inspect its assigned `AgentRoleAvatar` and stage role | `AgentRoleAvatar` across all 7 implemented roles |
| 9 | Building Software | `audience_features` | Side-by-side **Focused MVP** vs **Over-Scoped Bloat** comparison + iterative feedback loop | Clear green/amber trade-off cards + post-launch upgrade loop strip | Semantic status cards |
| 10 | AI Agents & Providers | `ai_agents` | Interactive 7-role Agent portrait gallery + Priority/Failover routing strip | Click any of the 7 roles (`Planner`, `Researcher`, `Designer`, `Architect`, `Coder`, `QA`, `Reviewer`) to inspect responsibilities | `AgentRoleAvatar` (all 7 roles) + `ProviderEmblem` |
| 11 | AI Agents & Providers | `providers_models` | Fictional provider emblem strip + `Provider → Plan → Model → Agent` hierarchy + Subscription vs API comparison | Side-by-side contrast of Monthly Subscription vs API Pay-As-You-Go | `ProviderEmblem` (`SUPPORTED_PROVIDER_EMBLEMS`) |
| 12 | AI Agents & Providers | `tokens_api_credit` | Separate **Subscription Pool** (`5h` & `Weekly` meters) vs **API Wallet** (`Prepaid Credit` & `Monthly Cap` meters) + Instant Recovery bar | Clearly separates billing pools and shows how to resume paused runs immediately | Semantic progress meters (`tabular-nums`) |
| 13 | Business & Growth | `product_business` | 4-step Product Growth Loop (`Quality → Rating → Users → Revenue`) + 4 KPI cards | Visualizes how product quality drives retention and recurring revenue | Semantic KPI cards |
| 14 | Business & Growth | `finance_ledger` | Inflows (`+`) vs Outflows (`−`) side-by-side ledger + Net Daily Cash Flow takeaway | Visual cash-flow framing without accounting jargon | Semantic inflow/outflow cards |
| 15 | Business & Growth | `marketing` | 4-step Conversion Funnel + Right Timing vs Wrong Timing comparison | Highlights why marketing works best after shipping a high-quality product | Semantic funnel & timing cards |
| 16 | Progression & Controls | `academy` | 5-card visual skill path grid using real bundled workshop/academy artwork | Shows each core discipline paired with its direct gameplay benefit | `design_system_suite.png`, `ci_cd_pipeline.png`, `learning_corner.png`, `analytics_telemetry.png`, `prompt_playbook.png` |
| 17 | Progression & Controls | `saves_settings` | Interactive 5-speed GameClock selector (`0x`, `0.5x`, `1x`, `2x`, `4x`) + Jump/Sleep examples + 4 settings controls | Click any speed multiplier to inspect real-time conversion rates (`120s/h` → `15s/h`) | Interactive clock & settings chips |

---

## 3. Bundled Local Asset Inventory

All assets are bundled locally under `public/assets/` and referenced via relative paths (`./assets/...`) to stay compatible with `vite.config.ts` (`base: './'`) across Web and Tauri desktop Demo builds:

- **Real In-Game Screenshots (`public/assets/guide/`):**
  - `physical-space.png`
  - `virtual-studio.png`
  - `build-studio.png`
- **Reused 2.5D Isometric Furniture Sprites (`public/assets/office25d/sprites/furniture/`):**
  - `bedSingle_SE.png`, `laptop_SE.png`, `rugRounded_SE.png`, `desk_SE.png`, `doorwayOpen_SE.png`
- **Reused Upgrade & Workshop Artwork (`public/assets/upgrades/`):**
  - `local_inference_rack.png`, `micro_studio.png`, `dual_monitors.png`, `qa_sandbox.png`, `ci_cd_pipeline.png`, `cloud_autoscaler.png`, `design_system_suite.png`, `learning_corner.png`, `analytics_telemetry.png`, `prompt_playbook.png`
- **Reusable Vector Game Components:**
  - `AgentRoleAvatar` (`src/components/visuals/AgentRoleAvatar.tsx`)
  - `ProviderEmblem` (`src/components/visuals/ProviderEmblem.tsx`, resolved dynamically via `SUPPORTED_PROVIDER_EMBLEMS` to preserve strict fictional-branding compliance)

---

## 4. 15-Locale Visual Label Architecture

Visual diagrams remain **language-independent in layout and artwork** while resolving 100% of labels, node titles, captions, callouts, and disclosure controls from typed 15-locale visual bundles:

- **Schema:** `src/core/guide/visualTypes.ts` (`GuideVisualBundle` — strict non-partial TypeScript interface)
- **Resolver:** `src/core/guide/visualI18n.ts` (`GUIDE_VISUAL_BUNDLES`, `getGuideVisualBundle(locale)`)
- **Locale Bundles (`src/core/guide/visualLocales/*.ts`):**
  - `en-US.ts`, `zh-CN.ts`, `ru-RU.ts`, `es-ES.ts`, `pt-BR.ts`, `de-DE.ts`, `fr-FR.ts`, `ja-JP.ts`, `pl-PL.ts`, `ko-KR.ts`, `tr-TR.ts`, `zh-TW.ts`, `es-419.ts`, `th-TH.ts`, `vi-VN.ts`

### Multilingual Layout & Theme Resilience
- Every `.vg-*` container uses `min-width: 0; overflow-wrap: anywhere;` and responsive CSS grids so longer German, Russian, Polish, Portuguese, and French strings wrap gracefully without overlapping or horizontal overflow.
- All `.vg-*` and `.guide-disclosure-*` rules in `src/index.css` rely exclusively on canonical theme CSS custom properties (`--surface-panel`, `--surface-secondary`, `--surface-recessed`, `--border-subtle`, `--border-default`, `--text-primary`, `--text-secondary`, `--text-muted`, `--action-primary*`, `--status-*`), guaranteeing crisp contrast in both **Warm Cream Light Mode** and **Soft Cyber Dark Mode**.

---

## 5. How to Add a New Visual Explanation

1. Add the topic's typed visual fields to `GuideVisualBundle` in `src/core/guide/visualTypes.ts`.
2. Populate concise, native translations in all 15 files under `src/core/guide/visualLocales/`.
3. Add a `case '<topic_id>':` renderer in `src/components/guide/GuideTopicVisual.tsx` using existing `.vg-*` primitives and locally bundled `./assets/...` paths or vector game components.
4. Run `npm run test`, `npm run audit:branding`, and `npm run build:demo` — the automated test suite in `src/core/guide/__tests__/guideLocalization15Locales.test.ts` will verify 15-locale completeness, zero English fallback, zero placeholder leaks, and on-disk asset existence automatically.
