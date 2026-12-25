# AI Review Guide — Vibe Code Simulator (Official Full Game)

This guide enables independent AI reviewers, game designers, UX researchers, and software engineers to evaluate **Vibe Code Simulator** rigorously using the repository's documentation, paired Light/Dark screenshots, and accessible source code.

---

## Copy-Ready External AI Reviewer Prompt

> Evaluate Vibe Code Simulator as an independent game design, UX, and software product reviewer. Read the README, review the screenshot index, compare both themes, and inspect available source code where possible. Identify strengths, weaknesses, usability issues, missing evidence, and high-impact improvements. Support every visual observation with exact screenshot references. Separate verified facts from assumptions. Do not invent features or claim that screenshots prove functionality. Provide a prioritized and evidence-based assessment.

---

## Mandatory Reviewer Rules

1. **Read the README first** ([README.md](../README.md)) to understand the product scope, architecture, and stated limitations.
2. **Consult the Screenshot Index** ([SCREENSHOT_INDEX.md](screenshots/SCREENSHOT_INDEX.md)) before judging missing or partial flows.
3. **Compare Light and Dark themes side by side** using matching pairs from `docs/screenshots/light/` and `docs/screenshots/dark/`.
4. **Inspect source code when available** to verify behavior beyond static pixels.
5. **Distinguish verified facts from assumptions**—explicitly label what you directly observed versus what you inferred.
6. **Cite exact screenshot filenames** (e.g., `docs/screenshots/dark/product-detail.png`) for every visual strength or defect.
7. **Do not invent features** not visible in the current build or verified in source.
8. **Do not treat a screenshot as proof of interactivity or simulation correctness** (e.g., a chart screenshot shows layout, not necessarily live rollover math).
9. **Call out missing evidence** (screens, interaction states, audio, performance, or edge cases that could not be verified from static images).
10. **Deliver prioritized, actionable recommendations** (P0 Critical / P1 High / P2 Medium / P3 Polish) rather than generic praise.

---

## Structured Evaluation Dimensions

### A. Game Concept & Positioning
- Is the game identity (**Vibe Code Simulator**) immediately understandable from `main-menu.png` and `main-gameplay.png`?
- Is the genre (software-development & AI business management simulation) clear?
- Does the fictional AI ecosystem feel cohesive and distinct?
- Is the target audience (strategy/tycoon/indie-dev players) apparent?

### B. Core Gameplay Loop
- Can a first-time player understand what to do next (`main-gameplay.png`, Objective Tracker, bottom dock)?
- Are early-game income (`jobs-and-income.png`), AI tool procurement (`ai-providers-accounts.png`), market research (`market-research.png`), product development (`project-creation.png`), and post-launch operations (`product-detail.png`, `product-ai-operations.png`) clearly connected?
- Where do you see unnecessary friction, repetition, or cognitive overload?

### C. UI/UX & Information Architecture
- Visual hierarchy across top bar, bottom dock, floating right-stack notifications, and modals.
- Navigation clarity inside **Products → Product Detail** (`product-detail.png` and its 4 sibling tabs).
- Button hierarchy (primary CTA vs. secondary actions vs. overflow `⋯` menu).
- Redundant controls, cramped text, truncation, or clipped elements at `1920×1080`.
- Layout stability (e.g., permanently mounted info rows beneath Business Report charts in `business-report-financials.png`).

### D. Light & Dark Themes
Evaluate **both** themes independently—do not assume Dark is automatically better or Light is automatically more readable:
- Text contrast (primary, secondary, muted labels, monospace numerals).
- Background separation and panel depth (*Soft Cyber Layers* Dark vs. warm editorial Light).
- Border visibility and subtle divider clarity.
- Chart color legibility and status colors (success, warning, danger, info).
- Selected tab, pill, and button state clarity.
- Any theme-specific defects or inconsistencies across paired shots.

### E. Data Visualization & Business Reporting
Evaluate `business-report-financials.png`, `business-strategy-simulator.png`, `product-market-position.png`, `finance-ledger.png`, `tax-overview.png`, and `banking-overview.png`:
- Are chart titles, axes, units (`$`, `%`, `D31`, `M1`), and periods unambiguous?
- Do the permanently mounted fixed-height info rows clearly explain the displayed data point?
- Can a player diagnose product profitability, upcoming renewals, conversion rate, and costs within a few seconds?
- Are there any visual anomalies, misleading scales, or overcrowded legends?

### F. Simulation Depth & Connectedness
Assess how visibly the systems reinforce one another:
- Product development (`project-creation.png`) ↔ AI providers & model lifecycle (`ai-providers-accounts.png`, `ai-model-catalog.png`)
- Skill Academies (`academy-overview.png`) ↔ product quality & upgrade roadmap (`product-reviews-quality.png`)
- Market Research (`market-research.png`) ↔ live market share & competitors (`product-market-position.png`)
- World News (`news-center.png`, top-right briefing in `main-gameplay.png`) ↔ economy, banking (`banking-overview.png`), and tax obligations (`tax-overview.png`)

### G. Progression & Retention
- Does moving from the starter apartment (`main-gameplay.png`) to the 42nd-floor Vibe Studio (`virtual-studio.png`, `virtual-office-floor.png`) feel like meaningful progression?
- Are long-term goals, financial milestones, and mastery tracks clearly communicated?

### H. Competitive Positioning
- Which features feel distinctive compared to traditional software-company tycoons?
- Which screens or systems feel overly dense, generic, or unpolished?
- Where would focused polish yield the highest perceived differentiation?

### I. Professional Quality & Risks
- Perceived production polish, visual consistency across older vs. newer panels, and typography harmony.
- Potential usability or readability risks at smaller desktop resolutions (`1280×720` / `1366×860`).
- Any evident data-sanity or UI-copy concerns visible in screenshots.

---

## Evidence-Based Scorecard (0–10 Scale)

| Dimension | Score (0–10) | Key Evidence (Exact Filenames) | Primary Strength | Top Actionable Improvement |
| :--- | :---: | :--- | :--- | :--- |
| A. Game Concept & Positioning | — | | | |
| B. Core Gameplay Loop | — | | | |
| C. UI/UX & Information Architecture | — | | | |
| D. Light Theme Readability | — | | | |
| E. Dark Theme Readability | — | | | |
| F. Data Visualization & Reporting | — | | | |
| G. Simulation Depth & Connectedness | — | | | |
| H. Progression & Retention | — | | | |
| I. Overall Production Polish | — | | | |

**Scoring Guide:** `0–2` Broken/unusable · `3–4` Weak, major redesign needed · `5–6` Functional baseline with notable friction · `7–8` Strong, targeted polish needed · `9–10` Benchmark-grade execution.
