# Vibe Code Simulator — Product Experience & UX Audit Report

> **Audit Scope:** Current UI/UX state of Vibe Code Simulator (`vibe-code-simulator-demo`), evaluated against [`UX_DESIGN_PRINCIPLES.md`](./UX_DESIGN_PRINCIPLES.md) and [`UX_REFERENCE_RESEARCH.md`](./UX_REFERENCE_RESEARCH.md).  
> **Mode:** Inspection and documentation only. No application source code, gameplay balance, or UI layout was modified during this audit.

---

## 1. Screens, Screenshots & Source Modules Inspected

### Visual Captures Inspected (`docs/screenshots/`)
1. `main-menu-dark.png` — Main Menu (Soft Cyber Layers Dark)
2. `new-game-dialog.png` — New Game setup modal (Warm Cream Light)
3. `physical-space.png` — Physical Space 2.5D studio canvas, TopBar, BottomToolbar, ObjectiveTracker
4. `virtual-studio.png` — Virtual Studio canvas, multi-cluster HUD, zoom/recommendation bars
5. `build-studio.png` — Build Studio floorplan editor and isometric furniture catalog
6. `vibe-studio-hierarchy.png` — Vibe Studio Organization Root & 6 industry divisions
7. `project-creation.png` — Project creation wizard (scrolled mid-state, AI selector, cost estimates)
8. `project-workflow.png` — Active project execution workspace, build pipeline, terminal/token telemetry
9. `provider-selection.png` — AI Account Management / Provider Store (25 plans, provider filters)
10. `model-selection.png` — AI Models & Quota / Model Catalog (74 models)
11. `finance-ledger.png` — Financial Ledger modal (KPI strip, dual filter rows, ledger rows)
12. `products-portfolio.png` — Products Portfolio screen (empty state + header chrome)
13. `ai-academy.png` — Skill Academy main catalog (courses, stacked headers/recommendations)
14. `academy-lesson-video.png` — Skill Academy interactive video player & controls
15. `company-chat.png` — Company / Team Chat drawer (agent activity messages)

### Codebase Architecture & Styling Audited
- **Design Tokens & Global Styles:** `src/theme/designTokens.ts`, `src/index.css`
- **Global Shell, HUD & Onboarding:** `TopBar.tsx`, `BottomToolbar.tsx`, `GameWindowModal.tsx`, `ObjectiveTracker.tsx`, `ContextualOnboardingHint.tsx`, `LanguageSelector.tsx`
- **Core Workspaces & Modals (46 components, `33,053` lines total):** Quantitative structural inspection of `StudioProjectsPanel.tsx` (`2,753` lines), `ProductsScreen.tsx` (`2,049`), `AiAgentsPanel.tsx` (`2,031`), `AcademyQuizPanel.tsx` (`1,983`), `FinancialLedgerModal.tsx` (`1,372`), `ProjectDevWorkspace.tsx` (`1,357`), `ProductOperationsPanel.tsx` (`1,279`), `DevWorkspace.tsx` (`1,102`), `BusinessReportModal.tsx` (`1,085`), `CompanyChatDrawer.tsx` (`1,047`), `SettingsModal.tsx` (`1,016`), `OfficeBuildToolbar.tsx` (`926`), `SkillAcademy.tsx`, `GuideCenterModal.tsx`, and `src/components/build/*`.

---

## 2. Existing UX Strengths (Preserve & Build Upon)

Before changing anything, future redesign work should protect what already works strongly in Vibe Code Simulator:

1. **Distinctive 2.5D Living Studio Identity:** `physical-space.png`, `virtual-studio.png`, and `main-menu-dark.png` establish immediate visual charm and clarity—it looks and feels unmistakably like a crafted studio-builder simulation rather than a generic SaaS template.
2. **Well-Engineered Dual-Theme Token Architecture (`src/theme/designTokens.ts`):** Warm Cream (Light) and Soft Cyber Layers (Dark: `#0D1524 → #243758`, `90%` glass, `blur(8px)`, zero glow) already include an automated `auditThemeContrast()` WCAG 2.2 AA check.
3. **Exemplary Calm Dialog Benchmark (`new-game-dialog.png`):** The *Start New Game* dialog demonstrates ideal Vibe Code Simulator form design—generous padding, crisp Warm Cream framing, clean speed selector, and a single clear emerald primary CTA (`Start New Studio`).
4. **Visual-First Guide Center (`GuideCenterModal.tsx` + `GuideTopicVisual.tsx`):** Recently redesigned around visual diagrams, annotated screenshots, scannable key takeaways, and collapsed-by-default deep notes across all 15 supported locales.
5. **High-Scannability Build Studio Catalog (`build-studio.png`, `BuildItemThumbnail.tsx`):** Crisp isometric furniture sprites paired directly with price, footprint, and studio stat bonuses make office expansion intuitive at a glance.
6. **Strong Top-Level Finance Summary (`finance-ledger.png`):** The 5-card KPI header (`Current Cash Balance`, `Period Income`, `Period Expenses`, `Net Cash Movement`, `Portfolio MRR`) plus `Ledger Reconciled` indicator immediately communicates financial survival.
7. **Clean Language Selector & Guided Objective Hook:** `LanguageSelector.tsx` displays only offline crisp flag SVGs + native language names; `ObjectiveTracker.tsx` gives new founders a clear next action without blocking gameplay.

---

## 3. Prioritized UX Issues (`P0` – `P3`)

### P0 — Critical Usability, Legibility & Language Failures

#### P0-1: Active Tab Label Nearly Invisible in Light Mode (`Model Catalog`)
- **Screen / Component:** `AiAgentsPanel.tsx` (`model-selection.png` — AI Models & Quota modal)
- **Current Behavior:** The third tab (`Model Catalog (74)`) renders light/white text against a light Warm Cream background when active in Light Mode.
- **Actual Problem:** Severe WCAG contrast failure (`< 2:1`). Players cannot read which catalog tab is active, breaking navigation in Light Mode.
- **Relevant Design Principle:** *3.1 Color Semantics & Theme Discipline*, *7. Tabs*, *9.1 WCAG 2.2 AA Contrast Compliance*.
- **Recommended Improvement:** Replace hardcoded light-text tab styles with semantic theme tokens (`--accent-primary` background + `--text-on-accent`, or high-contrast `--text-primary` + bottom indicator bar) and verify both Light and Dark themes.
- **Expected Player Benefit:** Immediate tab legibility and reliable navigation across both themes.
- **Implementation Complexity Estimate:** **S** (Small — localized token/class fix).

#### P0-2: 13 Supported Locales Fall Back to English Inside Core Gameplay Workspaces
- **Screen / Component:** 20+ gameplay modules including `StudioProjectsPanel.tsx`, `ProjectDevWorkspace.tsx`, `DevWorkspace.tsx`, `AiAgentsPanel.tsx`, `ProductsScreen.tsx`, `FinancialLedgerModal.tsx`, `BusinessReportModal.tsx`, `OfficeBuildToolbar.tsx`, `WorkScreen.tsx`, `CompactAiSelectionBar.tsx`, `QuotaReservoir.tsx`, `SkillAcademy.tsx` (including binary `Tiếng Việt / English / Off` subtitle buttons seen in `academy-lesson-video.png`).
- **Current Behavior:** While Main Menu, Settings, Top/Bottom HUD, and Guide Center localize across all 15 languages, deep gameplay screens still branch on `isVietnameseLocale(locale) ? '...' : '...'`.
- **Actual Problem:** Players selecting `zh-CN`, `zh-TW`, `ja-JP`, `ko-KR`, `de-DE`, `fr-FR`, `es-ES`, `es-419`, `pt-BR`, `ru-RU`, `pl-PL`, `tr-TR`, or `th-TH` suddenly hit English-only walls as soon as they open core gameplay panels.
- **Relevant Design Principle:** *8. Localization-Friendly UI (Zero binary locale shortcuts)*.
- **Recommended Improvement:** Incrementally extract binary `isVietnameseLocale` strings into modular i18n namespaces (`projects`, `aiAccounts`, `finance`, `products`, `academy`, `buildStudio`) with automated missing-key checks across all 15 locales.
- **Expected Player Benefit:** Consistent, native-language gameplay across the entire international Steam audience, not just the outer shell.
- **Implementation Complexity Estimate:** **L** (Large — high string volume across 20+ modules; best executed incrementally per workspace).

#### P0-3: Project Creation Layout Collapse, Clipped AI Selector & Dense Technical Projections
- **Screen / Component:** `StudioProjectsPanel.tsx` + `CompactAiSelectionBar.tsx` (`project-creation.png`)
- **Current Behavior:** Scrolling down the Project Creation wizard leaves the entire left column blank white/cream dead space while the right column clips horizontal AI provider cards (`Solstice A`, `4 Verse`) and surfaces raw statistical projections (`Optimistic: 329.6M / Expected: 445.4M / High-Rework: 679.1M`, `$2833.042`).
- **Actual Problem:** Broken spatial balance, clipped interactive controls, unrounded currency floats, and premature token math overwhelm founders trying to start their first project.
- **Relevant Design Principle:** *4. Information Hierarchy*, *5. Project Workspace*, *6. Data Visualization*, *7. Panels & Sidebars*.
- **Recommended Improvement:** Make the left project-summary/stepper rail `position: sticky`, replace clipped horizontal carousels with a clean dropdown or wrapping grid selector, format expected cost cleanly via `formatCurrency`, and move Monte Carlo token ranges into an expandable `Cost Breakdown` section.
- **Expected Player Benefit:** Effortless, confidence-building project setup with zero clipped controls or wasted screen space.
- **Implementation Complexity Estimate:** **M** (Medium — layout refactor of wizard shell + selector polish).

#### P0-4: Clipped Interactive Visual Diagram & Overcrowded Control Bar in Skill Academy Lesson Player
- **Screen / Component:** `SkillAcademy.tsx` / `AcademyVisualDemo.tsx` (`academy-lesson-video.png`)
- **Current Behavior:** The left edge of the lesson diagram (`G EXAMPLES`, `please`, `at latte`, `r of coffees`) is horizontally cut off inside the video frame, `9` controls crowd a single playback row, and the bottom navigation row (`← Back to Video` / `Next: Quiz & Certificate →`) clips at the scroll fold while duplicating `Continue to Exercise →`.
- **Actual Problem:** Key educational content is physically unreadable at standard desktop widths, undermining the learning mission of Skill Academy.
- **Relevant Design Principle:** *2. Learning Principles*, *3.3 Media & Diagram Framing*, *4. Information Hierarchy*.
- **Recommended Improvement:** Fit the lesson canvas responsively using aspect-ratio/viewBox scaling so 100% of labels stay inside bounds, keep playback controls concise (`Play/Replay`, scrubber, speed, audio, transcript, fullscreen), and place one single, sticky primary `Continue to Exercise →` action in the footer.
- **Expected Player Benefit:** Crisp, unclipped visual lessons that players can actually read and advance through without hunting for buttons.
- **Implementation Complexity Estimate:** **S–M** (Small to Medium — responsive framing + control bar cleanup).

---

### P1 — Major Learning, Navigation & Cognitive Overload Friction

#### P1-1: "Build" Naming Collision Between Software Development and Office Floorplan Editing
- **Screen / Component:** `BottomToolbar.tsx` (`Build` dock button → software development) vs. `PhysicalSpace` / `VirtualStudio` (`Build Studio` → office furniture/floorplan mode).
- **Current Behavior:** Both software engineering projects and physical room customization use the primary label `Build`.
- **Actual Problem:** New players repeatedly click the wrong entry point when trying to either code a software product or buy a desk/chair.
- **Relevant Design Principle:** *1.3 Work Intuitively*, *7. Navigation & Naming*, *Game UX Usability*.
- **Recommended Improvement:** Rename the bottom dock software entry to **`Projects`** (or **`Develop`**) and label the office editor **`Studio Layout`** (or **`Decorate / Build Studio`**) consistently across dock, tooltips, objectives, and Guide Center.
- **Expected Player Benefit:** Eliminates first-session navigation confusion with a low-risk copy change.
- **Implementation Complexity Estimate:** **S** (Small — i18n label + tooltip sync).

#### P1-2: Skill Academy 6-Layer Header Chrome Stack Pushes Courses Below the Fold
- **Screen / Component:** `SkillAcademy.tsx` (`ai-academy.png`)
- **Current Behavior:** Six stacked horizontal bars (Modal Header, Onboarding Banner, Main Tabs, Sub-Tabs, Recommendation Strip, Domain Progress Summary) sit above the actual course cards, compressing the 4 cards into the bottom half of the viewport.
- **Actual Problem:** Violates the 2-bar chrome ceiling; players see administrative chrome instead of courses they can take.
- **Relevant Design Principle:** *4. Information Hierarchy (Chrome ceiling)*, *MUJI Restraint*, *5. Virtual Studio & Org Tools*.
- **Recommended Improvement:** Collapse into **2 clean layers**: Modal Header + 1 unified Tab/Filter bar, and highlight the recommended next course inline via a subtle badge on the course card itself rather than a separate full-width banner.
- **Expected Player Benefit:** Immediate access to courses above the fold with dramatically calmer visual rhythm.
- **Implementation Complexity Estimate:** **M** (Medium — header consolidation in `SkillAcademy.tsx`).

#### P1-3: AI Provider Store Overwhelm & 9 Competing Primary Green CTAs
- **Screen / Component:** `AiAgentsPanel.tsx` (`provider-selection.png`)
- **Current Behavior:** Displays 25 plans across 13+ overflowing horizontal provider pills with up to `9` identical bright-green `+ Subscribe ($X/mo)` buttons visible on one screen, exposing domain jargon (`5h window`, `Conc 4`) without inline explanations.
- **Actual Problem:** Choice paralysis and zero visual hierarchy—every plan shouts equally loudly, making it hard for a beginner to pick a sensible starter plan.
- **Relevant Design Principle:** *2. Layer-2 Contextual Help*, *3.1 Primary Action discipline*, *5. AI Account Management*, *Notion Progressive Disclosure*.
- **Recommended Improvement:** Feature 1 clearly badged **Recommended Starter Plan** with a primary CTA, demote remaining plan buttons to clean secondary buttons, replace 13 overflowing provider pills with a compact filter dropdown or segmented tier tabs (`Starter`, `Pro Studio`, `Enterprise`, `Pay-As-You-Go`), and add `?` inline tooltips for `5h window` and `Concurrency`.
- **Expected Player Benefit:** Beginners pick their first AI plan in 10 seconds instead of hesitating across 25 identical cards.
- **Implementation Complexity Estimate:** **M** (Medium — layout + CTA hierarchy + Layer-2 tooltips).

#### P1-4: Active Project Workspace Feels Like a Developer Debugger & Shows Stale Window Title
- **Screen / Component:** `ProjectDevWorkspace.tsx` / `StudioProjectsPanel.tsx` (`project-workflow.png`)
- **Current Behavior:** During active build execution, the window header still displays `Idea Discovery`, while the workspace surfaces raw scrolling terminal logs, deeply nested cards, and an 11-pill token telemetry cluster by default.
- **Actual Problem:** Breaks mental model (header disagrees with active phase) and drowns strategic progress in raw developer telemetry.
- **Relevant Design Principle:** *1.3 Work Intuitively*, *4. Information Hierarchy*, *5. Development Pipeline*, *Notion Progressive Disclosure*.
- **Recommended Improvement:** Bind window title dynamically to the active project name and stage (`<Project> · Build & QA`), foreground a clean horizontal pipeline stepper + active deliverable checklist + HITL action bar, and fold raw logs and the 11-pill token cluster into an expandable `Live Console & Telemetry` drawer.
- **Expected Player Benefit:** Players immediately understand whether their project is on track and what decision is needed, while power users can still inspect live logs in 1 click.
- **Implementation Complexity Estimate:** **M–L** (Medium to Large — modularizing execution summary vs. expandable console).

#### P1-5: Fragmented Top HUD Islands & Modal-Behind-HUD Clipping
- **Screen / Component:** `TopBar.tsx`, `VirtualStudio.tsx`, `ObjectiveTracker.tsx`, `GameWindowModal.tsx` (`virtual-studio.png`, `project-workflow.png`, `finance-ledger.png`, `academy-lesson-video.png`)
- **Current Behavior:** Virtual Studio displays up to 5 separate floating top clusters (`TopBar`, `Projects`, `Zoom`, `Recommendation`, dual stacked studio/breadcrumb bars), and when any `GameWindowModal` opens, `ObjectiveTracker` remains partially exposed behind the top-right edge of the modal.
- **Actual Problem:** Visual clutter obscures the 2.5D canvas, and floating HUD widgets poking out behind open modals make layering feel accidental.
- **Relevant Design Principle:** *5. Physical Space & Virtual Studio*, *7. Dialogs & Modals (unified z-index & backdrop shielding)*, *MUJI Restraint*.
- **Recommended Improvement:** Consolidate Virtual Studio's stacked top controls into 1 clean secondary strip (or anchor zoom/quick toggles cleanly to canvas corners), and dim or hide floating canvas widgets (`ObjectiveTracker`, floating zoom controls) while a full `GameWindowModal` is open.
- **Expected Player Benefit:** Cleaner canvas sightlines and crisp, distraction-free modal focus.
- **Implementation Complexity Estimate:** **M** (Medium — HUD layout + modal backdrop coordination).

#### P1-6: Duplicate `Guide` Buttons & Missing Layer-2 Term Tooltips
- **Screen / Component:** `GameWindowModal.tsx` + `ContextualOnboardingHint.tsx` (`products-portfolio.png`, `ai-academy.png`, `model-selection.png`)
- **Current Behavior:** Both the modal top-right header AND the dismissible onboarding banner directly underneath render identical `Guide` buttons ~40px apart, while domain terms (`HITL gates`, `Context: Focused/Auto/Broad`, `Prepaid API (Memo)`, `5h window`, `Conc`) have no inline tooltips.
- **Actual Problem:** Redundant help chrome wastes vertical space without answering the specific term the player is confused about right where they are looking.
- **Relevant Design Principle:** *2. Three-Layer Learning System (Never duplicate help triggers)*, *MUJI Restraint*.
- **Recommended Improvement:** Keep one single `Guide` trigger in `GameWindowModal`'s header (contextualized to the open screen's Guide topic), remove the duplicate `Guide` button from `ContextualOnboardingHint`, and introduce a reusable `<TermTooltip />` component for technical simulation terms.
- **Expected Player Benefit:** Cleaner modal headers and instant, non-disruptive explanations right at the point of decision.
- **Implementation Complexity Estimate:** **S** (Small — remove duplicate button + create reusable tooltip primitive).

---

### P2 — Visual Inconsistency, Anti-Patterns & Maintainability Debt

#### P2-1: Raw Internal IDs & Token Dumps Leaked in Team Chat
- **Screen / Component:** `CompanyChatDrawer.tsx` (`company-chat.png`)
- **Current Behavior:** Agent chat messages print raw runtime identifiers (`sproj_17803879`, `ti_preq_sproj_17`) alongside inline verbose telemetry (`54,365 tok, in 36,905, cached 19,485, $0.3200`).
- **Actual Problem:** Breaks studio immersion and makes team updates read like raw JSON logs.
- **Relevant Design Principle:** *4. Zero raw internal IDs in player UI*, *5. Agent Activity & Chat*.
- **Recommended Improvement:** Always resolve project/task IDs to human-readable project titles, show a concise 1–2 line natural studio message, and tuck token/cost receipts into a compact clickable badge (`Cost receipt`) that expands on demand.
- **Expected Player Benefit:** Team chat feels alive, readable, and immersive while retaining full cost transparency.
- **Implementation Complexity Estimate:** **S** (Small — message formatter + collapsible receipt).

#### P2-2: 74-Model Catalog Raw Slugs & Spreadsheet Overload Without Task Presets
- **Screen / Component:** `AiAgentsPanel.tsx` (`model-selection.png`)
- **Current Behavior:** Lists 74 models upfront with raw provider slugs (`boreal/anvil-code-25`, `tessera/atlas-a`) and 3-decimal per-1M pricing (`$3.000 / $0.300 / $15.000`) without beginner-friendly task filters.
- **Actual Problem:** Forces players to parse an overwhelming engineering pricing sheet just to pick a good coding or writing model.
- **Relevant Design Principle:** *5. AI Account Management*, *6. Data Visualization*, *Notion Progressive Disclosure*.
- **Recommended Improvement:** Display clean human-friendly model names with subtle capability indicators (`Coding`, `Reasoning`, `Fast`, `Budget`), add 4 one-click preset filter chips at the top, and place raw model slugs + detailed 3-tier per-1M pricing into row expansion or a `Technical Specs` toggle.
- **Expected Player Benefit:** Fast, confident model selection for beginners and full comparison fidelity for optimizers.
- **Implementation Complexity Estimate:** **M** (Medium — filter presets + row presentation cleanup).

#### P2-3: Widespread Micro-Typography (`8px–10px`) & Hardcoded Hex Color Overrides
- **Screen / Component:** `180+` `fontSize <= 10px` occurrences across `StudioProjectsPanel.tsx` (28), `ProductsScreen.tsx` (22), `ProductOperationsPanel.tsx` (22), `AiAgentsPanel.tsx` (21), `ProjectDevWorkspace.tsx` (20), `CompanyChatDrawer.tsx` (19), `FinancialLedgerModal.tsx` (15), `src/index.css` (11), plus hardcoded dark-mode hex literals (`#38BDF8`, `#4ADE80`, `#94A3B8`) in `ContextualOnboardingHint.tsx`, `ObjectiveTracker.tsx`, `OfficeBuildToolbar.tsx`, `StudioProjectsPanel.tsx`, and `AiAgentsPanel.tsx`.
- **Actual Problem:** Causes eye strain on `1080p`/`1440p` desktop monitors and degrades contrast on Warm Cream Light surfaces.
- **Relevant Design Principle:** *3.1 Token-driven colors*, *3.2 Typography Floor (`≥ 11px`)*, *9. Accessibility*.
- **Recommended Improvement:** Enforce a minimum `11px` utility/token floor across CSS and components, and replace all raw hex accents with semantic CSS variables audited via `auditThemeContrast()`.
- **Expected Player Benefit:** Noticeably crisper readability and consistent Warm Cream / Soft Cyber Layers harmony across every screen.
- **Implementation Complexity Estimate:** **M** (Medium — systematic token sweep across components).

#### P2-4: Inline Styling Proliferation (`1,500+` `style={{` Blocks) & 14 Unstandardized Dialog Wrappers
- **Screen / Component:** Monolithic UI files (`StudioProjectsPanel.tsx`, `ProductsScreen.tsx`, `AiAgentsPanel.tsx`, `ProductOperationsPanel.tsx`, `AcademyQuizPanel.tsx`, `BusinessReportModal.tsx`, `FinancialLedgerModal.tsx`) + `14+` separate `role="dialog"` implementations with scattered `z-index` values (`1` through `1400`).
- **Actual Problem:** Causes subtle spacing, radius, button, and overlay-stacking drift across screens and slows down safe UX improvements.
- **Relevant Design Principle:** *7. Interaction Patterns & Component Consistency*.
- **Recommended Improvement:** Introduce a thin shared UI primitive set (`Button`, `Tabs`, `Card`, `Badge`, `TermTooltip`, `EmptyState`, `CollapsibleSection`) backed by CSS classes/tokens and a documented z-index scale, adopting them incrementally as panels are refactored.
- **Expected Player Benefit:** Every studio window behaves and feels cohesive—eliminating visual friction when moving between screens.
- **Implementation Complexity Estimate:** **L** (Large — foundational refactor done progressively alongside workspace cleanups).

#### P2-5: Vibe Studio Organization Root Over-Highlights Empty Divisions
- **Screen / Component:** `AiFactoryHierarchyView.tsx` (`vibe-studio-hierarchy.png`)
- **Current Behavior:** Repeats the `Vibe Studio Root` badge twice in the header and renders 6 identical bright-green `Open Industry Division ->` primary buttons even when 5 divisions have `0` active projects/products.
- **Actual Problem:** Feels like an empty enterprise admin grid and hides which division actually has live studio activity.
- **Relevant Design Principle:** *3.1 Primary Action discipline*, *4. Information Hierarchy*, *5. Virtual Studio & Org Tools*.
- **Recommended Improvement:** Remove the duplicate root badge, highlight active divisions with live stats and a primary button, and style empty/unstarted divisions calmly with a muted card state and secondary `Explore Division` action.
- **Expected Player Benefit:** Instant clarity on where active studio operations live.
- **Implementation Complexity Estimate:** **S** (Small — conditional card emphasis + header deduplication).

#### P2-6: Finance Ledger Dual Stacked Filter Pill Rows (13 Filter Pills)
- **Screen / Component:** `FinancialLedgerModal.tsx` (`finance-ledger.png`)
- **Current Behavior:** Stacks 2 dense rows of `13` separate filter pills (`Cash Ledger`, `Cash Flow & P&L`, `Product Breakdown`, plus 10 category/period filters) between the strong KPI header and the ledger table.
- **Actual Problem:** Visual noise competes with the clean KPI summary and pushes transaction rows down.
- **Relevant Design Principle:** *5. Finance Dashboards*, *4. Chrome ceiling*, *Notion Decoupled Views*.
- **Recommended Improvement:** Consolidate into **1 clean toolbar**: left segmented view switcher (`Ledger`, `Cash Flow & P&L`, `By Product`) + right compact `Category` dropdown + `Period` selector + search input.
- **Expected Player Benefit:** Faster financial scanning and more visible ledger rows per screen.
- **Implementation Complexity Estimate:** **S–M** (Small to Medium — toolbar consolidation).

---

### P3 — Optional Polish & Future Consistency

#### P3-1: Standardize Demo-Locked & Progression-Locked States
- **Screen / Component:** Demo caps across `ProductsScreen.tsx`, `AiAgentsPanel.tsx`, `OfficeBuildToolbar.tsx`, `StudioProjectsPanel.tsx`.
- **Current Behavior:** Locked Demo items vary in badge styling and explanation clarity across panels.
- **Actual Problem:** Players occasionally click a locked item expecting it to work, only to hit inconsistent lock phrasing.
- **Relevant Design Principle:** *7. Locked / Demo States*.
- **Recommended Improvement:** Use one shared calm locked-card pattern (subtle lock icon + short reason `Demo Edition Limit` or `Unlocks at Level X` + optional non-intrusive Full Edition note).
- **Expected Player Benefit:** Honest, frustration-free boundaries inside the Demo Edition.
- **Implementation Complexity Estimate:** **S** (Small).

#### P3-2: Standardize Empty States & Unify Narrow-Desktop Breakpoints (`1024px–1280px`)
- **Screen / Component:** `src/index.css` (`1320px`, `1080px`, `920px`, `820px`, `720px` breakpoints) + empty panels across Finance, Chat, and Divisions.
- **Current Behavior:** `ProductsScreen` (`products-portfolio.png`) already has a welcoming empty state, whereas other empty views show sparse tables or blank lists; CSS breakpoints vary inconsistently across panels.
- **Actual Problem:** Uneven visual polish on empty states and occasional horizontal cramping at `1280×720` or narrow split windows.
- **Relevant Design Principle:** *7. Empty States*, *8. Localization-Friendly UI*.
- **Recommended Improvement:** Extract `ProductsScreen`'s empty state into a reusable `<EmptyState />` component and standardize responsive layout breakpoints (`1280px`, `1024px`).
- **Expected Player Benefit:** Polished first-time experience across every screen and reliable narrow-desktop playability.
- **Implementation Complexity Estimate:** **S–M** (Small to Medium).

---

## 4. Suggested First Implementation Targets (Phased Roadmap)

Rather than attempting a risky big-bang UI rewrite, implement improvements in **three focused, high-leverage waves**:

### Wave 1 — Immediate High-Impact Quick Wins (Low Risk, Highest Player Relief)
1. **Fix `Model Catalog` Light-Mode active tab contrast (`P0-1`).**
2. **Fix Skill Academy lesson diagram horizontal clipping & redundant footer button (`P0-4`).**
3. **Resolve the `Build` vs. `Build Studio` naming collision (`P1-1`).**
4. **Remove duplicate `Guide` button in modals (`P1-6`) and duplicate `Vibe Studio Root` badge (`P2-5`).**
5. **Strip raw `sproj_*` / `ti_preq_*` internal IDs from Team Chat (`P2-1`).**
6. **Hide/shield floating `ObjectiveTracker` while a full `GameWindowModal` is open (`P1-5`).**

### Wave 2 — Learning Clarity, Progressive Disclosure & Visual Restraint
1. **Project Creation & Active Execution Cleanup (`P0-3`, `P1-4`):** Sticky left wizard rail, unclipped AI selector, dynamic active-stage header, and collapsible `Live Console & Telemetry` drawer.
2. **AI Accounts & Model Catalog Hierarchy (`P1-3`, `P2-2`):** Highlight 1 recommended starter plan, demote competing green CTAs, add task presets (`Starter`, `Coding`, `Fast`, `Reasoning`), and add Layer-2 `<TermTooltip />` definitions (`5h window`, `Conc`, `HITL gate`, `Context Mode`).
3. **Skill Academy & Finance Toolbar Consolidation (`P1-2`, `P2-6`):** Reduce chrome stacks to `≤ 2` bands above content.
4. **Typography Floor (`≥ 11px`) & Hardcoded Hex Audit (`P2-3`).**

### Wave 3 — Full 15-Locale Workspace Parity & Shared UI Primitives
1. **Eliminate binary `isVietnameseLocale` branches (`P0-2`)** workspace-by-workspace (`Projects` → `AI Accounts` → `Finance` → `Products` → `Academy` → `Build Studio`).
2. **Consolidate shared UI primitives & z-index tokens (`P2-4`)** while progressively decomposing the largest monolithic TSX files (`StudioProjectsPanel`, `ProductsScreen`, `AiAgentsPanel`).

---

## 5. Demo Edition Scope Distinction (Playable vs. Locked vs. Excluded)

Because this repository is the **Demo Edition** (`VITE_APP_EDITION=demo`), every UX recommendation in this audit respects the approved Demo feature boundary ([`DEMO_DESIGN.md`](./DEMO_DESIGN.md)):

- **Currently Playable in Demo (Primary UX Focus):** `Website` & `Mobile Application` creation (up to 2 successful launches, 1 concurrent project), 3 starter AI providers (`AetherMind Labs`, `Veridian Research`, `Solstice AI`) with manual account/model switching, 10 curated Skill Academy lessons, Physical Space Stages 0–1, Build Studio / Virtual Studio preview, Finance Ledger, Products Portfolio & Reviews, 15-locale/23-currency UI, Visual Guide Center, and the Demo Completion / Wishlist flow.
- **Visible but `UNAVAILABLE IN DEMO` (Calm Teaser Lock Only — Never Unlock):** `Desktop Software` and 7 other categories, 4 teaser AI providers (`Kestrel Compute`, `Valkyrie Systems`, `Boreal Labs`, `Cinder Cloud`) and their catalog models, AI Router, 32 locked Academy lessons, Physical World Stages 2–7, Autonomous Product Operations Center, and post-completion 3rd-product/version starts.
- **Not Included / Hidden in This Demo Build:** 6 additional enterprise/specialty Full Game AI providers and their models, unlimited product slots, Full Game 11-step objective arc, and Full Game save namespace (`com.aifactory.simulator`).

---

## 6. Known Limitations & Audit Boundaries

- **Historical Screenshot Note:** Several legacy reference screenshots in `docs/screenshots/` (e.g., `provider-selection.png`, `model-selection.png`, `project-creation.png`, `vibe-studio-hierarchy.png`) were originally captured against an unrestricted Full Game build state (displaying 13+ providers and 74 models). All live Demo builds and future UI validation captures in this repository **must** run strictly under `VITE_APP_EDITION=demo` so restricted catalogs and progression locks remain enforced.
- **Static Screenshot + Code Inspection Boundary:** Visual inspection was conducted against the `15` captured desktop screenshots in `docs/screenshots/` paired with direct inspection of `src/theme/designTokens.ts`, `src/index.css`, and all `46` React components in `src/components/`.
- **Dark Mode Workspace Parity Verification:** While `main-menu-dark.png` and `designTokens.ts` confirm the Soft Cyber Layers Dark architecture, most gameplay workspace captures in `docs/screenshots/` are in Light Mode; future implementation waves should verify **both** Light and Dark screenshots for every touched modal in Demo Edition.
