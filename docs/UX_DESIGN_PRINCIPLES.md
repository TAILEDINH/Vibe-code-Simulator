# Vibe Code Simulator — UX & Design Principles

> **Status:** Official UX/UI Design Foundation & Implementation Standard (Demo & Full Edition)  
> **Scope:** Product experience philosophy, learning architecture, visual language, information architecture, panel rules, data visualization, component patterns, localization readiness, accessibility, and engineering guardrails.  
> **Companion Documents:** [`UX_REFERENCE_RESEARCH.md`](./UX_REFERENCE_RESEARCH.md) · [`UX_AUDIT_REPORT.md`](./UX_AUDIT_REPORT.md) · [`THEME_DESIGN.md`](./THEME_DESIGN.md) · [`LOCALIZATION_AND_CURRENCY.md`](./LOCALIZATION_AND_CURRENCY.md)

---

## 1. Product Experience Philosophy

Vibe Code Simulator is a **2.5D isometric software-development and AI-powered business simulation**. Players grow from a solo founder in a rented apartment into a multi-division studio orchestrating AI agents, managing real-style model billing and quotas, shipping software products, and balancing studio cash flow.

Because the underlying simulation is genuinely deep, the interface must never compound simulation complexity with **interface complexity**. Every screen, modal, HUD strip, and notification must honor four non-negotiable pillars:

### 1.1 Learn Naturally
- Players learn core concepts (subscriptions vs. API credits, token budgets, context modes, development pipelines, recurring revenue) **by taking guided actions inside the game**, not by reading long manuals before they can act.
- New concepts appear **just-in-time** when they become relevant to the player's current decision, with immediate cause-and-effect feedback.

### 1.2 See Clearly
- Every screen has **one unmistakable visual focal point** and a **2-second scannability target**: a player opening any window must immediately grasp *(1) where they are, (2) what matters right now, and (3) what action they can take next*.
- Visual clarity comes from disciplined spacing, stepped tonal elevation, typography hierarchy, and concise visual indicators—not borders-around-borders or walls of competing badges.

### 1.3 Work Intuitively
- Studio screens feel like **crafted game workspaces**, not raw enterprise admin panels or developer debuggers.
- Predictable controls, consistent terminology, calm primary actions, and reversible/safe exploration let players focus on strategy rather than fighting layout quirks.

### 1.4 Preserve Simulation Depth
- Simplicity means **removing noise, redundancy, and premature technical jargon**—never dumbing down the underlying simulation mechanics.
- Power players must still be able to inspect token breakdowns, model per-1M pricing, context cost multipliers, cash-flow reconciliation, and pipeline telemetry on demand through disciplined progressive disclosure.

---

## 2. Learning and Onboarding Principles — The Three-Layer Learning System

Players should never encounter a wall of prose before experiencing gameplay, nor be left stranded when an unfamiliar AI or business mechanic appears. Vibe Code Simulator uses a strict **Three-Layer Learning System**:

| Layer | Name | Purpose | Format & Limits | Trigger |
|---|---|---|---|---|
| **Layer 1** | **Learn by Doing** | Teach core loops through safe, immediate studio actions with live cause-and-effect feedback. | Guided objectives (`ObjectiveTracker`), interactive world highlights, starter presets, instant delta cues (cash, quota, progress). | Active during early studio progression and when unlocking a new system. |
| **Layer 2** | **Contextual Help** | Explain an unfamiliar term, rule, or warning at the exact point of decision without pulling the player out of context. | Concise inline tooltips (`≤ 18 words`), short diagnostic callouts, 1-line "Why this matters" hints, and subtle `?` term definitions. | Hover/focus on unfamiliar controls (`5h window`, `Conc`, `HITL gate`, `Context Mode`, `Prepaid API`), blocked actions, or first visit to a panel. |
| **Layer 3** | **Visual Guide** | Provide an optional, browsable visual reference for players who want deeper mastery of any system. | `GuideCenterModal` using visual diagrams (`GuideTopicVisual`), annotated real screenshots, short key takeaways, and collapsed-by-default deep explanations. | Player-initiated via TopBar `Guide` button, modal header `Guide` action (never duplicated), or `Guide Center` from Main Menu. |

### Learning & Onboarding Rules
1. **Never duplicate help triggers on the same viewport:** If a modal header already includes a `Guide` button, do **not** place a second `Guide` button inside a contextual banner directly beneath it.
2. **Teach one system at a time:** Introduce Desk/Freelance → AI Provider Setup → First Product Build → Live Operations → Scaling/Divisions sequentially. Do not expose raw multi-division org controls or 74-model catalogs as the first screen a new founder must parse.
3. **Always pair failure or blocked states with a one-click path forward:** If a player cannot start a project because they lack quota or an AI provider, state the exact reason in one sentence and provide a direct action button (e.g., `Open AI Accounts`) rather than leaving a disabled button unexplained.
4. **Use safe, reversible presets first:** Wizards (New Game, New Project, AI Provider Setup) must default to a sensible, balanced recommendation so beginners can succeed immediately while advanced players can customize.
5. **Respect player agency:** Hints must be dismissible, non-blocking where possible, and never trap players in forced multi-screen lecture modals.

---

## 3. Visual Language

Vibe Code Simulator preserves its approved dual-theme identity defined in `src/theme/designTokens.ts`:
- **Light Mode — Warm Cream:** Calm, paper-warm tactile studio palette (`#FAF3E3` / `#F2E6CE` surfaces, warm stone borders `#D7C8AE`, deep ink `#2C261F`, sage green primary `#3B7A57`).
- **Dark Mode — Soft Cyber Layers:** Layered deep slate-navy surfaces (`#0D1524` → `#141F33` → `#1C2B45` → `#243758`, `90%` translucent glass chrome with `blur(8px)`, zero neon glow, crisp `#E6EDF3` primary ink, `#2F855A` emerald action fill, `#58A6FF` restrained technical accent).

### 3.1 Color Semantics & Theme Discipline
- **100% token-driven colors:** Components must consume semantic CSS variables (`--bg-surface`, `--bg-card`, `--text-primary`, `--text-secondary`, `--accent-primary`, `--color-success`, `--color-warning`, `--color-danger`, `--color-info`) rather than raw hex literals (`#38BDF8`, `#4ADE80`, `#FFFFFF`).
- **Semantic roles are fixed across all screens:**
  - **Primary Action (Sage / Emerald):** Single primary CTA per panel or flow (`Start New Studio`, `Launch Project`, `Subscribe`). Never color 6–9 equal cards with identical bright green primary buttons on the same viewport.
  - **Positive / Revenue / Healthy (`--color-success`):** Income, completed stages, reconciled balance, healthy quota (`> 50%`).
  - **Warning / Attention (`--color-warning`):** Low quota (`15–50%`), awaiting HITL review, pending upgrade, elevated burn rate.
  - **Danger / Error / Deficit (`--color-danger`):** Exhausted quota, failed build/test, negative cash flow, destructive actions.
  - **Informational / Technical (`--color-info`):** AI model telemetry, neutral system callouts, contextual links.
- **Never convey state by color alone:** Always pair status color with an icon, label, or directional symbol (`+`, `−`, checkmark, warning triangle, lock icon).

### 3.2 Typography Hierarchy & Readability Floors
All UI text must use theme-safe fonts (`Inter` / system sans for UI, `JetBrains Mono` / tabular mono for numeric counters, token readouts, and code snippets) with `font-variant-numeric: tabular-nums` on every live number, currency figure, clock, and progress percentage.

| Role | Size Range | Weight | Usage Rules |
|---|---|---|---|
| **Window / Modal Title** | `18px–22px` | `700` | Concise screen title (`1–4` words). Must reflect the active phase/tab dynamically. |
| **Section Heading** | `14px–16px` | `700` | Clear grouping headers inside panels. |
| **Primary KPI Value** | `18px–24px` | `700–800` | Tabular numerals; currency symbol + concise figure. |
| **Body / Control Text** | `13px–14px` | `400–600` | Default readable copy, form labels, buttons, table rows. |
| **Secondary / Helper Text** | `12px` | `400–500` | Captions, subtle metadata, contextual hints. |
| **Micro Label / Badge Floor** | **`11px` minimum** | `600` | Absolute floor for desktop UI (`11px` for short uppercase labels/chips; **never `8px–10px`**). |

### 3.3 Icons, Illustrations, Diagrams & Screenshots
- **Recognizable visual metaphors first:** Use clean inline SVG icons (uniform `1.5px–2px` stroke) and isometric studio thumbnails (`BuildItemThumbnail`) so players identify rooms, furniture, roles, and statuses before reading text.
- **Visual diagrams over text paragraphs:** For workflows (Development Pipeline, Quota vs. API Billing, Studio Growth), use schematic SVG diagrams with short labels (`1–3` words) separated from artwork for clean localization.
- **Media & diagram framing:** Embedded visual diagrams and Academy lesson canvases must use responsive `viewBox` scaling (`aspect-ratio` + `object-contain`) and never clip labels horizontally or vertically.

### 3.4 Motion & Feedback
- **Purposeful, brisk micro-transitions:** `120ms–180ms` for hover/focus/tab switches; `180ms–240ms` for modal/drawer open and close (`cubic-bezier(0.2, 0.8, 0.2, 1)`).
- **Immediate cause-and-effect feedback:** Clicking purchase, subscribe, assign, sleep, or launch must produce an instant visual state transition (updated KPI delta, subtle highlight pulse, or confirmation toast).
- **Zero visual jitter & calm ambient pacing:** Avoid constant pulsing animations on static buttons or competing bouncing badges. Respect `prefers-reduced-motion: reduce`.

---

## 4. Information Hierarchy

Every window and workspace follows a **three-tier visual scan order**:

1. **Primary Anchor (Top / Center Focus):** The core entity or decision of the screen (e.g., active project stage & progress, studio cash summary, starter AI plan recommendation, or current room build canvas).
2. **Actionable Controls & Key Signals:** The `1–3` decisions the player needs right now, plus the `3–5` metrics required to make that decision confidently.
3. **Supporting & Advanced Details (Progressive Disclosure):** Raw logs, 74-model per-token pricing matrices, optimistic/high-rework Monte Carlo estimates, internal breakdown tables, and historical audit lines—collapsed or tabbed behind a clear affordance (`Details`, `Technical Telemetry`, `Full Catalog`).

### Core Hierarchy Rules
- **Single-elevation card discipline:** Avoid nesting cards inside cards inside bordered containers. Use whitespace, subtle `1px` dividers, and background step shifts (`--bg-surface` → `--bg-card`) instead of triple borders.
- **Chrome ceiling:** Never stack more than **2 horizontal control bands** above primary scrollable content (e.g., `Modal Header` + `1 Primary Tab/Filter Bar`). If a screen accumulates 4–6 stacked banners, tabs, recommendation bars, and filter rows, consolidate them.
- **One primary CTA per viewport section:** Distinguish Primary (filled sage/emerald), Secondary (tinted/outlined surface), and Tertiary/Ghost (text + icon) actions clearly.
- **Zero raw internal IDs in player UI:** Never display synthetic database/runtime identifiers (e.g., `sproj_17803879`, `ti_preq_sproj_17`, raw model slugs like `boreal/anvil-code-25`) in conversational messages, notifications, or default headers. Keep slugs inside expandable technical inspectors only.
- **Zero-pill clutter:** Reserve pill badges strictly for **live dynamic statuses** (`Active`, `Paused`, `Low Quota`, `Demo Cap`) or **interactive filter controls**. Never wrap static labels, tags, or metadata pairs in dozens of colorful pills.

---

## 5. Panel & Dashboard Rules

All major studio panels must structure content along the **progressive disclosure ladder**:

> **Overview** (1–2s scan: health, status, next action) → **Important Details** (structured cards/tables for decision-making) → **Advanced Information** (expandable drawers/tabs for power users).

### Standard Specifications for Vibe Code Simulator Workspaces

| Workspace / Panel | Primary Purpose | Default Overview (Always Visible) | Important Details (Primary Workspace) | Advanced Information (On-Demand / Collapsed) | Max Primary Visual Density |
|---|---|---|---|---|---|
| **Project Workspace** (`StudioProjectsPanel`, `ProjectDevWorkspace`) | Guide a software project from idea to launch. | Dynamic window title matching active stage, current phase progress, health/eta, 1 primary action (`Approve Gate` / `Continue` / `Deploy`). | Clean visual stage tracker, current milestone deliverables, human-in-the-loop review actions, assigned team summary. | Raw agent console logs, full token telemetry (`in`/`out`/`cached`), optimistic/expected/high-rework projections, raw prompt/context settings. | 1 sticky left navigation/summary + 1 focused right workspace (no empty dead columns on scroll). |
| **Agent Activity & Chat** (`CompanyChatDrawer`, `ProjectActivityCenter`) | Communicate studio events and agent milestones in-character. | Concise studio feed grouped by time/project with role avatars and human-readable milestone summaries. | Clickable action links (`Review Build`, `Check Quota`) and unread filter (`All`, `Action Needed`, `Milestones`). | Expandable technical receipt per message showing exact token counts, cache hits, and dollar cost (never raw `sproj_*` IDs). | Scannable conversational cards; ≤ 3 lines per message by default. |
| **AI Account Management** (`AiAgentsPanel`, `CompactAiSelectionBar`, `QuotaReservoir`) | Choose AI providers, manage subscriptions/API balance, and monitor quota. | Active provider/plan status, remaining quota gauge, current prepaid API balance, and clear starter recommendation. | Structured 2-path view: **My Accounts & Quota** vs. **Provider Store** (grouped by tier/use-case) vs. **Model Catalog** (preset filters: `Starter`, `Coding`, `Fast`, `Reasoning`). | Full 74-model specification matrix, raw model slugs, exact per-1M input/cache/output pricing, concurrency/5h-window mechanics. | Max 3–4 visible plan cards per viewport row; only 1 recommended card highlighted with primary CTA. |
| **Development Pipeline** (`ProjectDevWorkspace`, `DevWorkspace`) | Visualize automated coding, QA, review, and shipping phases. | Horizontal step flow (`Discovery → Spec → Build → QA → Release`) with active stage badge and overall completion %. | Active stage checklist, quality/bug indicators, current bottleneck warning, HITL approval controls. | Per-step execution duration, retry history, model routing per role, raw build log stream. | 1 horizontal pipeline bar + 1 active-stage detail pane. |
| **Finance Dashboards** (`FinancialLedgerModal`) | Give clear visibility into cash survival, runway, income, and costs. | Top 4–5 KPI summary strip (`Cash`, `Income`, `Expenses`, `Net Flow`, `MRR`) with reconciliation status. | Unified single toolbar (View Switcher + Search + Category dropdown) above clean tabular ledger with clear `+`/`−` alignment. | Granular per-transaction memo metadata, prepaid API memo ledger reconciliation, full P&L line-item breakdown. | 1 KPI strip + 1 control row + 1 data table (eliminate dual 13-pill filter rows). |
| **Business Analytics & Portfolio** (`ProductsScreen`, `ProductOperationsPanel`, `BusinessReportModal`) | Evaluate live products, users, revenue growth, and strategic decisions. | Portfolio KPI header (`Live Products`, `Active Users`, `Monthly Revenue`, `Avg Rating`) + product health list. | Per-product performance cards (users, MRR, stability, growth trend) and actionable operations (`Marketing`, `Updates`, `Pricing`). | Cohort/retention tables, historical period comparisons, strategy simulator sensitivity sliders. | Clear empty state with 1-click `Start First Project` CTA when portfolio is empty. |
| **Physical Space Controls** (`PhysicalSpace`, `OfficeBuildToolbar`, `BuildStudioInspector`, `OfficeRoomInspector`) | Navigate, customize, and upgrade the living 2.5D studio floorplan. | Unobstructed isometric canvas; compact top HUD; clean bottom dock; Build Studio toggle labeled distinctly (`Studio Layout` / `Build Studio`) from software coding (`Projects` / `Develop`). | Visual isometric item catalog (`BuildItemThumbnail`), room capacity/comfort stats, clear placement preview & footprint/price summary. | Detailed adjacency/synergy math, full unlocked/locked progression requirements, fine grid/rotation hotkeys. | World canvas occupies `≥ 75%` of viewport; HUD clusters anchored cleanly to edges with zero overlap. |
| **Virtual Studio & Org Tools** (`VirtualStudio`, `AiFactoryHierarchyView`, `SkillAcademy`) | Inspect studio divisions, virtual agents, and founder skills. | Single clean mode/breadcrumb header (no duplicate root badges) + active division/studio overview. | Active divisions/courses highlighted with progress; inactive/empty divisions styled neutrally (secondary action) rather than competing green buttons; Academy shows ≤ 2 chrome rows above courses. | Organizational deep stats, full 42-lesson curriculum breakdown, quiz analytics and certificates. | Calm hub layout; distinguish active vs. unstarted units visually. |

---

## 6. Data Visualization & Simulation Feedback

Choose the visual encoding that matches the **decision the player is making**, not the raw shape of the internal state object:

| Simulation Data Type | Best Visual Encoding | Avoid |
|---|---|---|
| **Studio Cash, Net Flow, MRR, Runway** | Top KPI stat cards (`tabular-nums`, localized currency) + signed delta (`+` / `−`) with semantic color + directional arrow. | Multi-decimal raw floats (`$2833.042`) in primary summaries; round display values consistently via the active currency formatter (`formatCurrency`). |
| **Quota & Subscription Windows** | Segmented or linear progress bar (`QuotaReservoir`) showing `% remaining`, refill timer, and clear threshold states (`Healthy`, `Low`, `Empty`). | Bare numbers like `500k/500k` without explaining what consumes quota or when it resets. |
| **Token Usage & Cost Estimates** | Single concise expected cost + visual bar (`Low / Medium / High` budget impact) in primary view; expandable breakdown for `Input / Cached / Output` tokens. | Dumping 3 statistical scenarios (`Optimistic: 329.6M / Expected: 445.4M / High-Rework: 679.1M`) and 11 telemetry pills onto the default wizard or active build view. |
| **API Credit Balances** | Balance badge + burn-rate indicator (e.g., estimated runway or recent spend) with 1-click `Top Up`. | Mixing subscription quota and pay-as-you-go API balance without visual separation. |
| **Project & Pipeline Progress** | Horizontal milestone stepper (`Discovery → Spec → Build → QA → Ship`) + active stage progress bar. | Scrolling terminal output as the primary indicator of whether a project is healthy. |
| **Customer Growth, Revenue vs. Expenses** | Clean dual-series trend chart (line/area or grouped bar) with clear axis labels, legend, and localized currency tooltips. | Dense multi-column spreadsheets where trend direction cannot be read in 2 seconds. |
| **Product Portfolio & Model Comparison** | Sortable comparison table or compact stat cards with scannable 1–5 ratings / tier indicators and task presets (`Best for Coding`, `Budget`). | Unfiltered 74-row matrices with raw provider slugs and 3-decimal pricing as the default view. |

### Formatting & Simulation Feedback Rules
- **Always use the centralized currency & locale formatters** (`src/i18n/currency.ts`, `src/i18n/formatters.ts`) so every chart tooltip, KPI card, table cell, and cost estimate honors the player's active locale (`15` locales) and selected currency (`23` currencies).
- **Feedback must tie cause to effect:** When a player finishes a freelance job, ships a product, upgrades a desk, or pays a monthly subscription, show both *what changed* and *why* (e.g., `+$450 · Client Milestone Paid`).

---

## 7. Interaction Patterns & Component Consistency

To eliminate the current drift across `1,500+` inline `style={{` blocks and `14+` ad-hoc dialogs, all future UI work must standardize on shared primitives with consistent behavior:

| Primitive | Standard Behavior & Visual Rules |
|---|---|
| **Buttons** | Strict 4-tier hierarchy: **Primary** (filled accent, max 1 per panel/form), **Secondary** (subtle surface + border), **Ghost/Tertiary** (icon/text for utility controls), **Danger** (destructive confirmation only). Minimum target height `34px` (`32px` compact toolbar floor). Always show `:hover`, `:active`, `:focus-visible`, and `:disabled` states. |
| **Dropdowns & Selectors** | Follow `LanguageSelector.tsx` as the gold standard: clean closed state, crisp focus ring, full keyboard navigation (`Arrow`, `Enter`, `Escape`), checkmark on selected item, explicit portal/z-index discipline, and collision-safe positioning. |
| **Tabs** | Underline or segmented control with guaranteed WCAG AA contrast in **both** Light (Warm Cream) and Dark (Soft Cyber Layers) themes. Active tab uses high-contrast text on an unmistakable active fill/indicator—never light text on cream. |
| **Cards** | Flat or single-step surface elevation (`--bg-card`) with `1px solid var(--border-subtle)`, `12px–16px` padding, consistent `10px–12px` radius. Never nest cards more than 1 level deep. |
| **Panels & Sidebars** | Sticky navigation/summary rails stay anchored while content scrolls; never leave an empty half-screen dead zone during scroll. |
| **Dialogs & Modals** | Standardize on `GameWindowModal` (full workspaces) and a compact `ConfirmDialog` (like `New Game` in `new-game-dialog.png`). Every modal must dim/shield underlying HUD trackers (e.g., `ObjectiveTracker`) cleanly so floating widgets do not bleed awkwardly behind modal edges, support `Escape` to close, trap focus, and use a unified z-index scale (`HUD: 100`, `Drawer: 200`, `Modal: 300`, `Popover/Select: 400`, `Toast: 500`). |
| **Tooltips** | Appear on hover + keyboard focus within `250ms`, max width `260px`, concise `1–2` sentence plain-language explanation, auto-flipped to stay inside the viewport. |
| **Expandable Sections** | Clear chevron affordance (`Show Technical Details` / `Hide`), smooth height/opacity reveal, collapsed by default for secondary telemetry (matching `GuideCenterModal`). |
| **Tables** | Sticky column header, generous row height (`≥ 40px`), right-aligned `tabular-nums` for currency/numbers, left-aligned text, subtle hover highlight, horizontal scroll wrapper on narrow viewports. |
| **Progress Indicators** | Determinate bars with clear `%` or `X / Y` label; indeterminate spinner only for brief async transitions. |
| **Notifications & Toasts** | Non-blocking, auto-dismissing (`4s–6s`, pause on hover), max `3` stacked at once, crisp icon + 1-line summary + optional action button. |
| **Empty States** | Follow `ProductsScreen` (`products-portfolio.png`): calm icon/illustration, 1-line headline explaining what lives here, 1-line hint, and 1 primary CTA to create the first item. |
| **Loading States** | Subtle inline skeleton or spinner inside the affected region—never flash a blank white screen or shift layout height abruptly. |
| **Locked / Demo States** | Calm lock icon + clear reason (`Demo Edition Limit` or `Unlocks at Studio Level 3`) + muted card styling; never fake a clickable green CTA that dead-ends into an error. |
| **Navigation & Naming** | Every dock button and top-bar mode must have a **unique, unambiguous name**. Resolve the `Build` collision: distinguish **Projects / Develop** (software creation) from **Build Studio / Layout** (physical office floorplan editing). |

---

## 8. Localization-Friendly UI

Vibe Code Simulator officially supports **15 locales** (`en-US`, `zh-CN`, `ru-RU`, `es-ES`, `pt-BR`, `de-DE`, `fr-FR`, `ja-JP`, `pl-PL`, `ko-KR`, `tr-TR`, `zh-TW`, `es-419`, `th-TH`, `vi-VN`) and **23 currencies**. UI architecture must treat localization as a structural constraint, not an afterthought:

1. **Zero binary locale shortcuts (`isVietnameseLocale`):** All player-visible strings across gameplay workspaces, dialogs, Academy lessons/subtitles, tooltips, and notifications must use the centralized `i18n` dictionary (`t(...)`), never `isVietnameseLocale(locale) ? '...' : '...'` fallbacks that leave 13 languages in English.
2. **Design for +35% to +50% text expansion:** German (`de-DE`), Russian (`ru-RU`), French (`fr-FR`), Spanish (`es-ES` / `es-419`), Polish (`pl-PL`), and Portuguese (`pt-BR`) strings frequently run `30–50%` longer than English.
   - Never lock buttons, tabs, or badges to fixed pixel widths (`width: 84px`); use `min-width`, `flex-wrap`, and `padding`.
   - Allow headers and labels to wrap cleanly up to `2` lines or use graceful `text-overflow: ellipsis` paired with a tooltip showing the full text.
3. **Multi-script typography & vertical rhythm:**
   - Ensure line-height (`1.45–1.6`) accommodates Thai tone marks (`th-TH`), Vietnamese stacked diacritics (`vi-VN`), and CJK/Hangul glyphs (`zh-CN`, `zh-TW`, `ja-JP`, `ko-KR`) without clipping ascenders or descenders.
   - Avoid `text-transform: uppercase` on scripts where casing alters meaning or breaks diacritics (notably Turkish `i/İ` and `ı/I`).
4. **Currency & numeric formatting:**
   - Always format amounts through the localization currency engine so high-digit currencies (`VND`, `KRW`, `JPY`, `IDR`) and multi-character symbols (`MX$`, `NT$`, `R$`, `zł`, `₺`, `฿`) never overflow KPI cards or ledger columns.
   - Use compact notation (`1.2M`, `450k` localized) where space is tight (HUD pill, chart axis) and exact formatted values in tooltips and financial ledgers.
5. **Decouple text from visual diagrams:** Never bake English text into static PNG illustrations or fixed-width SVG boxes that cannot accommodate longer localized labels. Keep all diagram callouts in localized strings (following the `GuideTopicVisual` pattern).

---

## 9. Accessibility & Readability

1. **WCAG 2.2 AA Contrast Compliance (Both Themes):**
   - Normal text (`< 18px`): minimum **`4.5:1`** contrast ratio against its immediate surface.
   - Large text (`≥ 18px` bold or `≥ 24px`) and UI controls/icons/borders: minimum **`3.0:1`** contrast ratio.
   - Validate all new theme tokens using the existing `auditThemeContrast()` utility in `src/theme/designTokens.ts` across both Warm Cream Light and Soft Cyber Layers Dark.
2. **Desktop Gaming Readability:**
   - Maintain a strict **`11px` absolute minimum** for micro-labels and **`13px–14px`** for primary reading copy so players on `1280×720`, `1440×900`, `1920×1080`, and Steam Deck / narrow desktop splits never squint.
3. **Non-Color Signaling:** Statuses, deltas, errors, and locked items must always include an icon, text label, or pattern in addition to color.
4. **Keyboard & Focus Accessibility:**
   - Every interactive element must be reachable via `Tab`, display a high-contrast `:focus-visible` ring, and close overlays via `Escape`.
   - Never attach click handlers exclusively to non-semantic `<div>` elements without `role`, `tabIndex`, and keyboard activation (`Enter` / `Space`).
5. **Motion & Sensory Comfort:** Honor `@media (prefers-reduced-motion: reduce)` across animations and canvas transitions, and keep audio cues toggleable from the top bar.

---

## 10. Design Reference Principles

Vibe Code Simulator draws targeted structural lessons from four proven UX traditions while retaining its own 2.5D studio simulation identity (full source analysis in [`UX_REFERENCE_RESEARCH.md`](./UX_REFERENCE_RESEARCH.md)):

- **From Duolingo — Active Learning & Bite-Sized Feedback:** Teach studio mechanics through bite-sized interactive actions (`Learn by Doing`), give immediate clear feedback when something succeeds or fails, and keep explanatory copy short and encouraging. *Do not copy* streak guilt, mascot popups, or mobile-app XP celebration screens.
- **From MUJI — Restraint & Functional Clarity:** Remove redundant labels, duplicate buttons, decorative chrome, and nested boxes so the player's studio and decisions stand forward with quiet confidence. *Do not copy* stark empty minimalism or low-contrast monochrome aesthetics.
- **From Notion — Workspace IA & Progressive Disclosure:** Organize complex systems into predictable views with clean separation between *Overview*, *Important Details*, and *Advanced Information*, letting power tools stay one click away without cluttering the default view. *Do not copy* Notion's document-editor look, endless nested sidebars, or SaaS productivity chrome.
- **From Game UX — In-World Signposting & Usability Before Engagement:** Respect cognitive load limits, teach mechanics just-in-time inside gameplay, make controls feel invisible so players stay in flow, and never blame the player for UI friction.

---

## 11. Common Anti-Patterns to Avoid

The following patterns were identified as active UX hazards during the repository audit and are **prohibited** in new or refactored UI:

1. **Developer-Debugger Leakage:** Rendering raw object IDs (`sproj_*`, `ti_preq_*`), raw model slugs, unrounded floats (`$2833.042`), or live terminal logs as the primary player-facing interface.
2. **Duplicate Help & Navigation Triggers:** Showing two `Guide` buttons stacked in the same modal, two `Vibe Studio Root` badges in one header, or reusing the word `Build` for two unrelated modes.
3. **Primary-CTA Inflation:** Putting 6–9 identical bright-green primary buttons on screen at once (`Subscribe`, `Open Industry Division ->`), destroying visual priority.
4. **Chrome Stacking:** Stacking 4–6 horizontal strips (header + banner + tabs + sub-tabs + recommendation + filter pills) before the player sees actual content.
5. **Invisible / Single-Theme Contrast Assumptions:** Hardcoding light-text-on-dark hex values (`#FFFFFF`, `#38BDF8`, `#4ADE80`) that fail contrast or vanish on Warm Cream Light surfaces.
6. **Micro-Typography (`8px–10px`):** Shrinking metadata to fit overloaded cards instead of simplifying the card or moving details to an expandable section.
7. **Binary `isVietnameseLocale` UI Branches:** Hardcoding `vi` vs. `en` conditionals inside React components instead of registering keys in the 15-locale i18n system.
8. **Floating HUD Collisions:** Letting floating canvas widgets (`ObjectiveTracker`, zoom bars, room banners) overlap or poke out from behind open modal windows.

---

## 12. Rules for Future UI Implementation

Every future UI feature, modal, or redesign PR in Vibe Code Simulator must pass this **UX Definition of Done** before merge:

- [ ] **Theme Parity:** Verified visually in **both** Light Mode (Warm Cream) and Dark Mode (Soft Cyber Layers) with zero hardcoded hex color overrides and WCAG 2.2 AA contrast.
- [ ] **2-Second Hierarchy:** Has one clear primary focal point, at most `2` header/control bars above primary content, and at most `1` primary CTA per decision group.
- [ ] **Progressive Disclosure:** Default view shows Overview + Important Details; advanced telemetry, raw logs, and bulk specifications live behind an explicit expandable toggle or secondary tab.
- [ ] **Typography Floor:** Zero `fontSize` declarations below `11px`; all numbers and currencies use `tabular-nums`.
- [ ] **15-Locale & 23-Currency Ready:** Zero hardcoded UI strings or `isVietnameseLocale` branches; all copy comes from `i18n` dictionaries and survives `+40%` expansion (tested with `de-DE` / `ru-RU` / `vi-VN` / `ja-JP` / `th-TH`).
- [ ] **Shared Primitives & Token Styles:** Uses semantic CSS classes/tokens and `GameWindowModal` / standard dialogs rather than ad-hoc inline `style={{` styling or custom z-index hacks.
- [ ] **Three-Layer Learning Alignment:** Unfamiliar domain concepts include a concise Layer-2 tooltip or link cleanly to the relevant Layer-3 Visual Guide topic without duplicating help buttons.
- [ ] **Clean Empty, Loading & Locked States:** All non-happy-path states guide the player clearly with calm visual styling and a concrete next step.
- [ ] **Demo Edition Boundaries Preserved:** Every UI and execution path honors `isDemoEdition()` guards (`DEMO_DESIGN.md`) and never unlocks Full Game categories, providers, models, AI Router, locked Academy lessons, World Stages 2–7, or a 3rd product launch in this Demo repository.

---

## 13. Demo Edition Scope Boundaries (Mandatory for This Repository)

This repository is the standalone **Demo Edition** (`VITE_APP_EDITION=demo`, `com.aifactory.simulator.demo`). All UX designs and future implementation waves must clearly distinguish between:

| Tier | Systems & Content | UX Treatment |
|---|---|---|
| **Playable in Demo** | `Website` & `Mobile Application` categories (max **2** successful releases, **1** active project at a time); 3 curated AI providers (`AetherMind Labs`, `Veridian Research`, `Solstice AI`) with Starter/Pro/PAYG manual selection; 10 curated Skill Academy lessons (2 per academy); Physical Space Stages 0–1; Build Studio & Virtual Studio preview; Finance Ledger, Business Reports, User Reviews, Visual Guide Center, 15 locales & 23 currencies, Demo Completion & Steam Wishlist flow. | Full interactive clarity, calm guidance, and responsive desktop polish. |
| **Visible but `UNAVAILABLE IN DEMO`** | `Desktop Software` and 7 other locked product categories; 4 teaser AI providers & their catalog models (`Kestrel Compute`, `Valkyrie Systems`, `Boreal Labs`, `Cinder Cloud`); AI Router panel; non-curated Academy lessons (32 locked lessons); World Stages 2–7; Autonomous Product Operations Center; 3rd product / post-completion version upgrades. | Calm muted lock styling, explicit `UNAVAILABLE IN DEMO` badge, non-interactive disabled controls, and zero dead-end errors. |
| **Not Included / Hidden in Demo** | Remaining 6 enterprise/specialty Full Game providers (`moonshot_kimi`, `zhipu_glm`, `minimax`, `meta_llama`, `cohere`, `openrouter`) and their catalog models; Full Game 11-step progression arc; Electron/Full Game save auto-migration; unlimited product slots. | Keep hidden from Demo UI surfaces; never expose or unlock them in this repository. |
