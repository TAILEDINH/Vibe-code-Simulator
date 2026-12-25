# Vibe Code Simulator — UX Reference Research Matrix

> **Purpose:** Document concise, source-backed UX lessons from **Duolingo**, **MUJI**, **Notion**, and **Game UX cognitive research**, and translate them into concrete adaptations tailored exclusively to Vibe Code Simulator.  
> **Guiding Rule:** These products are **principle references, not visual templates**. Source-backed product observations are explicitly separated from Vibe Code Simulator design recommendations.

---

## 1. Quick-Reference Comparison Matrix

| Reference | Core UX Superpower | What Vibe Code Simulator Learns | What Vibe Code Simulator Must NOT Copy | Primary Application Areas |
|---|---|---|---|---|
| **Duolingo** | Active learning, gradual engagement, bite-sized feedback | Let players take a real first studio action immediately; explain unfamiliar AI/business terms inline when errors or decisions happen; use short, crisp feedback loops. | Streak guilt mechanics, mascot interruptions, mobile-first cartoon UI, XP/confetti celebration walls, leaderboard pressure. | Early onboarding (`ObjectiveTracker`), Skill Academy lessons/quizzes (`SkillAcademy`, `AcademyQuizPanel`), blocked-action hints (`ContextualOnboardingHint`). |
| **MUJI** | Functional simplicity, restraint, clarity through removal (*su* / *kara*) | Strip duplicate badges, redundant headers, nested borders, and decorative pills so studio state and player decisions breathe naturally. | Stark empty minimalism, monochrome-only palettes, removing labels needed for complex simulation strategy, low-contrast styling. | Top HUD consolidation (`TopBar`, `VirtualStudio`), modal headers (`GameWindowModal`), Finance toolbar (`FinancialLedgerModal`), Organization root (`AiFactoryHierarchyView`), Build Studio (`OfficeBuildToolbar`). |
| **Notion** | Structured workspace IA, decoupled views, progressive disclosure | Organize dense simulation systems into `Overview → Important Details → Advanced Information`; keep advanced telemetry/catalogs 1 click away instead of dumping them upfront. | Notion's white-page document aesthetic, nested infinite sidebars, slash-command editor paradigm, enterprise SaaS chrome. | Project Workspace (`StudioProjectsPanel`, `ProjectDevWorkspace`), AI Account & 74-Model Catalog (`AiAgentsPanel`), Financial Ledger & Business Reports (`FinancialLedgerModal`, `BusinessReportModal`), Products Portfolio (`ProductsScreen`). |
| **Game UX** *(Celia Hodent & NN/g)* | Cognitive load budgeting, usability before engagement, teaching through play | Respect working-memory limits; teach mechanics *just-in-time* inside gameplay; ensure crisp affordances, predictable controls, and legible contrast so UI never breaks simulation flow. | Over-tutorialized hand-holding that blocks veteran players, action-game HUD gimmicks, hiding strategic data behind opaque diegetic-only guesswork. | Physical & Virtual 2.5D studio canvas (`PhysicalSpace`, `VirtualStudio`), navigation naming (`BottomToolbar`), modal/HUD layering, Three-Layer Learning System (`GuideCenterModal`). |

---

## 2. Detailed Reference Breakdown

### 2.1 Duolingo — Active Learning & Immediate Feedback

#### Source-Backed Observations
- **Learning by Doing ("The Duolingo Method"):** Official Duolingo learning-science documentation emphasizes plunging learners straight into short, interactive exercises so they recognize patterns naturally through practice rather than front-loading abstract rules *(Duolingo Blog — Learning Science & Design Principles, `blog.duolingo.com`)*.
- **Gradual Engagement & Bite-Sized Load:** Rather than forcing heavy upfront setup before showing value, Duolingo lets users experience the core loop immediately in small, manageable cognitive chunks *(Duolingo Blog; Appcues onboarding analyses)*.
- **Contextual Error Explanation (*Explain My Answer*):** When a learner makes a mistake or faces an unfamiliar rule, Duolingo explains *why* right inside the moment of action, tailored to the user's context *(Duolingo Blog — Explain My Answer)*.
- **Global Accessibility ("Reduce Complexity"):** Duolingo maintains radical interface clarity so diverse international audiences with varying technical literacy can navigate effortlessly *(Duolingo Blog — Operating & Design Principles)*.

#### Vibe Code Simulator Design Recommendations
- **What to Learn:**
  - Let a Day-1 founder start their first freelance job or starter AI project within seconds using sensible defaults (`New Game` dialog already does this well).
  - Keep Skill Academy lessons and exercises tight and interactive, fixing visual diagram clipping and unifying media/next-step controls into one calm bar.
  - Pair every blocked studio action (e.g., `Insufficient Quota`, `No Provider Active`, `Demo Product Cap`) with a 1-sentence contextual explanation and a direct fix button.
- **What NOT to Copy:**
  - Do **not** add streak counters, guilt-inducing reminders, mascot commentary popups, or mobile-game celebration overlays that disrupt a calm desktop studio simulation.
- **Where It Applies:**
  - `ObjectiveTracker.tsx`, `ContextualOnboardingHint.tsx`, `SkillAcademy.tsx`, `AcademyQuizPanel.tsx`, and blocked/empty states across `StudioProjectsPanel.tsx` and `AiAgentsPanel.tsx`.

---

### 2.2 MUJI — Functional Simplicity & Clarity Through Restraint

#### Source-Backed Observations
- **"No-Brand Quality Goods" & Three Pillars:** Official MUJI philosophy (`muji.com` / `muji.eu`) centers on *material selection*, *streamlining processes*, and *simplification*—removing unnecessary decoration or waste so the object's real utility is self-evident.
- **Suchness (*Su*) & Emptiness (*Kara / Kyohaku*):** Art director Kenya Hara articulates MUJI's simplicity not as austere Western minimalism, but as intentional restraint that leaves mental space for the user's own choices *(MUJI official philosophy; Kenya Hara essays on "Emptiness")*.
- **Clarity Without Pretense:** Purpose is immediately legible without loud branding, duplicate labels, or artificial ornamentation.

#### Vibe Code Simulator Design Recommendations
- **What to Learn:**
  - Audit every modal and HUD bar by asking: *"If we remove this label, border, or pill, does the player lose any decision-making power?"*
  - Eliminate duplicate chrome (e.g., two stacked `Guide` buttons, double `Vibe Studio Root` badges, 6 stacked Skill Academy headers, 5 competing floating HUD clusters in Virtual Studio).
  - Reserve saturated sage/emerald primary fills strictly for the single most important action on screen so calm Warm Cream and Soft Cyber Layers surfaces let the 2.5D studio and key numbers stand out naturally.
- **What NOT to Copy:**
  - Do **not** flatten Vibe Code Simulator into sterile monochrome minimalism or strip away visual personality, isometric studio warmth, or clear semantic status cues (`Success`, `Warning`, `Danger`).
- **Where It Applies:**
  - `TopBar.tsx`, `VirtualStudio.tsx`, `GameWindowModal.tsx`, `SkillAcademy.tsx`, `AiFactoryHierarchyView.tsx`, `FinancialLedgerModal.tsx`, and `OfficeBuildToolbar.tsx`.

---

### 2.3 Notion — Information Architecture & Progressive Disclosure

#### Source-Backed Observations
- **Decoupled Data & Views:** Notion's architecture separates underlying structured data from how it is presented (table, board, timeline, gallery), allowing complex records to stay comprehensible through focused views *(Notion workspace architecture & design analyses; Nielsen Norman Group Progressive Disclosure research, `nngroup.com`)*.
- **Progressive Disclosure by Default:** As formalized by Jakob Nielsen (NN/g) and applied across Notion's workspace design, default views expose only the most common, essential controls—deferring advanced filters, formulas, and deep metadata behind explicit, recognizable triggers (`Advanced`, expandable toggles, secondary views) to prevent cognitive overload without hiding power-user tools.
- **Calm Chrome, Content Forward:** Muted chrome, generous vertical rhythm, and consistent atomic patterns let structured information take priority over UI borders.

#### Vibe Code Simulator Design Recommendations
- **What to Learn:**
  - Enforce the three-step **Overview → Important Details → Advanced Information** ladder on every complex studio panel.
  - Keep primary project creation and execution clean: show stage progress, expected budget impact, and current HITL review actions first; tuck Monte Carlo token ranges (`Optimistic / Expected / High-Rework`), raw terminal logs, and 11-pill token telemetry into an expandable `Technical Telemetry` panel.
  - Give the 74-model catalog task-oriented presets (`Starter`, `Best for Coding`, `Fast & Low Cost`, `Deep Reasoning`) before exposing the full multi-column per-1M pricing table.
  - Consolidate Finance Ledger's 13 stacked filter pills into a single clean view switcher + category filter + search bar.
- **What NOT to Copy:**
  - Do **not** adopt Notion's white-page document look, multi-level left-hand nested page trees, hover-only mystery meat controls, or generic productivity-app styling.
- **Where It Applies:**
  - `StudioProjectsPanel.tsx`, `ProjectDevWorkspace.tsx`, `AiAgentsPanel.tsx`, `FinancialLedgerModal.tsx`, `ProductsScreen.tsx`, and `BusinessReportModal.tsx`.

---

### 2.4 Game UX — Cognitive Load, Usability & Teaching Through Play

#### Source-Backed Observations
- **Cognitive Load & Working Memory:** In *The Gamer's Brain* and GDC onboarding talks (`celiahodent.com`), UX lead Celia Hodent explains that playing a game is a continuous cognitive task constrained by limited working memory. Dumping rules *just-in-case* causes players to skim or disengage; pacing information *just-in-time* builds durable mental models.
- **Usability Precedes Engage-Ability:** Players cannot enjoy deep strategy or simulation systems if basic usability (contrast, clear navigation labels, predictable windows, legible typography) forces them to fight the interface.
- **Show, Don't Tell & Safe Exploration:** Teaching mechanics through interactive studio scenarios with immediate audio-visual cause-and-effect feedback outperforms prose tutorials—and when players misunderstand a screen, the interface design (not the player) is responsible.

#### Vibe Code Simulator Design Recommendations
- **What to Learn:**
  - Resolve cognitive traps immediately: eliminate the `Build` naming collision between software development and office floorplan editing; ensure active modal titles match the active project phase; shield background HUD trackers cleanly when modals open.
  - Respect visual perception and reading comfort across desktop resolutions (`≥ 11px` floor, strict WCAG 2.2 AA contrast in both Light and Dark themes, clear visual grouping).
  - Anchor the **Three-Layer Learning System** (Layer 1: in-world guided actions → Layer 2: inline term tooltips at moment of relevance → Layer 3: visual-first `GuideCenterModal` on demand).
- **What NOT to Copy:**
  - Do **not** force unskippable linear tutorial lockouts that frustrate returning founders, nor replace clean numeric strategy panels with vague purely diegetic indicators.
- **Where It Applies:**
  - Global HUD & Navigation (`BottomToolbar.tsx`, `TopBar.tsx`, `ObjectiveTracker.tsx`), `GuideCenterModal.tsx`, `PhysicalSpace.tsx`, `VirtualStudio.tsx`, and all workspace modals.

---

## 3. Source Attribution & Methodology Note

- **Verified External References Consulted:**
  1. Duolingo Official Blog (`blog.duolingo.com`) — Learning science ("The Duolingo Method"), design principles ("Learners First", "Reduce Complexity"), gradual engagement onboarding, and *Explain My Answer*.
  2. MUJI Official Brand Philosophy (`muji.com`, `muji.eu`) — Core pillars (*material selection, process streamlining, simplification*), Ikko Tanaka & Kenya Hara's concepts of *su* (suchness) and *kara* (emptiness).
  3. Nielsen Norman Group (`nngroup.com`) & Notion Workspace Design Analyses — Progressive disclosure, cognitive load theory, staged vs. on-demand disclosure, and decoupled workspace views.
  4. Celia Hodent (`celiahodent.com`, *The Gamer's Brain* / GDC Onboarding Talks) — Game UX usability vs. engage-ability, cognitive load limits, just-in-time onboarding, and teaching through gameplay.
- **Epistemic Boundary:** Every item under *"Source-Backed Observations"* reflects documented external principles from the sources above. Every item under *"Vibe Code Simulator Design Recommendations"* is an original engineering/UX synthesis mapped to concrete files and screenshots inspected in this repository.
