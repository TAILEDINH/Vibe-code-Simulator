# Vibe Code Simulator — Refined Demo Edition Design

## 1. Identity & Core Gameplay Loop

The **Demo Edition** preserves the authentic identity of **Vibe Code Simulator** as a software-development and AI-powered business simulation. It is built as an isolated vertical slice on branch `demo/final-edition` (from Full Game baseline commit `641721a` on `migration/tauri-v2`), gated by `VITE_APP_EDITION=demo` and `src-tauri/tauri.demo.conf.json`.

**Actual Core Loop:**
1. **Stage A — Starting Out:** Begin in a modest rented room (`$120`), earn initial seed capital if needed, and subscribe to a starter AI Provider account (`AetherMind Labs`, `Veridian Research`, or `Solstice AI`).
2. **Stage B — First Product:** Research/select a **Website** or **Mobile App** concept, choose model & scope, and guide the genuine multi-stage development pipeline (planning, UI/UX, architecture, implementation, QA testing/bug fixing, release prep) to launch Product #1.
3. **Stage C — Early Business Growth:** Experience customer acquisition, marketing campaigns, user reviews, and revenue/financial reports on Product #1.
4. **Stage D — Learning & Improvement:** Complete curated **AI Academy** lessons (including video explainers, interactive exercises, and quizzes) to strengthen Design, Technical, Product, Business, or AI skills.
5. **Stage E — Second Product:** Develop and launch a second **Website** or **Mobile App** using the experience, capital, and skills gained from Product #1.
6. **Stage F — Demo Completion:** Upon the second successful product launch, trigger the Demo Ending & **WISHLIST ON STEAM** presentation.

---

## 2. Two Successful Launches & Anti-Bypass Design

- **Playable Product Categories:** `website`, `mobile_app`.
- **Locked Categories (`UNAVAILABLE IN DEMO`):** `desktop_software`, `game`, `automation_tool`, `marketing_campaign`, `content_system`, `research_product`, `data_analysis`, `digital_product`.
- **Two Successful Launches (`DEMO_MAX_LAUNCHED_PRODUCTS = 2`):**
  - Any combination is allowed: `Website + Website`, `Mobile App + Mobile App`, or `Website + Mobile App`.
  - **Failed or abandoned projects do NOT count as a successful launch** — players are never punished for learning or restarting an unsuccessful build, while already spent money/tokens/energy remain spent.
  - **Anti-Bypass Guard (`DEMO_MAX_CONCURRENT_PROJECTS = 1`):** Only 1 active development project is permitted at a time in Demo, and `launchedProductIds` is persisted and reconciled on every save load (`normalizeDemoStateOnLoad`) so reloading or cancelling cannot bypass the 2-launch cap.
  - Once `launchedProductIds.length >= 2`, `demoCompleted = true` locks all new product creation and version upgrades while keeping completed products and business reports fully viewable.

---

## 3. Guided Objectives Mapping (`src/engine/objectives.ts`)

When `isDemoEdition()` is active, `getCurrentObjective(state)` maps the existing progression onto a concise 6-step Demo arc (`1/6` → `6/6`) without adding administrative checklists or affecting the Full Game's 11-step sequence:
- `1/6`: Work first shift (if cash < `$160` and no AI account)
- `2/6`: Purchase starter AI Provider account & plan
- `3/6`: Create & develop Product #1 (`Website` or `Mobile App`)
- `4/6`: Market Product #1 / Complete a curated Academy lesson
- `5/6`: Build & launch Product #2
- `6/6`: Demo Complete — Review Portfolio & Wishlist

---

## 4. Curated AI Ecosystem & Locked AI Router

- **Playable Starter Providers (3):** `openai` (**AetherMind Labs**), `anthropic` (**Veridian Research**), `google` (**Solstice AI**) — Starter, Pro, and Pay-as-you-go API plans.
- **Teaser Locked Providers Shown in Store (`UNAVAILABLE IN DEMO`, 4):** `deepseek` (**Kestrel Compute**), `xai` (**Valkyrie Systems**), `mistral` (**Boreal Labs**), `alibaba_qwen` (**Cinder Cloud**).
- **Reserved for Full Game (+6):** `moonshot_kimi`, `zhipu_glm`, `minimax`, `meta_llama`, `cohere`, `openrouter`.
- **AI Router:** Locked (`UNAVAILABLE IN DEMO`) across UI and `simulation.ts` (`unlockAiRouterAction`, `setAiRouter*`, `isProjectRouterAutomatic()`). Manual multi-account switching remains functional.

---

## 5. Curated AI Academy (10 Self-Contained Lessons)

2 lessons per Academy (10 total, zero missing prerequisites):
- **Design:** `lesson_design_m1_foundations`, `lesson_ui_hierarchy`
- **Technical:** `lesson_tech_m1_programming`, `lesson_tech_m2_web`
- **Product:** `lesson_prod_m1_thinking`, `lesson_prod_m2_research`
- **Business:** `lesson_biz_m1_foundations`, `lesson_biz_m2_monetization`
- **AI:** `lesson_ai_l1_foundations`, `lesson_ai_l2_models`

---

## 6. Physical Space, Virtual Studio & Deliberately Excluded Anti-Patterns

- **Retained:** Physical Space Stages 0–1, Build Studio / Virtual Studio preview, genuine 10-stage pipeline, Business Strategy Simulator, User Reviews, Save Manager.
- **Restricted (`UNAVAILABLE IN DEMO`):** World Stages 2–7 and Autonomous Product Operations Center.
- **Deliberately Excluded:** No random AI disasters, no gacha outcomes, no fake API outages or artificial 99% loading cliffhangers, no inflated token costs, and no unimplemented coffee/negotiation mechanics.

---

## 7. Demo-Only Configuration & Save Isolation

- **Identifier:** `com.aifactory.simulator.demo` (vs. Full Game `com.aifactory.simulator`)
- **Save Directory:** `%APPDATA%\com.aifactory.simulator.demo\saves\`
- **Rust Guard:** `src-tauri/src/storage.rs` skips Electron/Full Game save auto-migration whenever the app identifier ends with `.demo`.
- **Web Storage Isolation:** `storage.ts` and `saveManager.ts` prefix `localStorage` keys with `demo_`.
- **Steam Store CTA:** Configured at build time via `VITE_STEAM_STORE_URL` (clearly reports when unset; no speculative URL or Demo AppID invented).
