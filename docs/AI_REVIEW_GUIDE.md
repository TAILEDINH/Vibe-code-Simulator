# AI Review Guide — Vibe Code Simulator (Official Full Game)

This guide helps independent AI models, game designers, UX researchers, and engineers perform an honest, evidence-based evaluation of the official **Vibe Code Simulator Full Game**.

---

## Evidence Boundaries (Read First)

Always distinguish explicitly between:

- **What the screenshots prove:** Visual layout, hierarchy, theme contrast, chart presentation, visible labels, and UI density at `1920×1080`.
- **What requires source inspection:** Simulation logic, save migration, keyboard shortcuts, security boundaries, and architecture.
- **What requires live gameplay testing:** Responsiveness, camera zoom feel, chart hover stability, dismissal interactions, audio, pacing, and balance over time.
- **What cannot be established from static images:** Frame rate, runtime bugs, edge-case handling, long-session fun, and commercial potential.

---

## Structured Evaluation Criteria

1. **Game Concept:** Is the software-studio & AI-business tycoon fantasy immediately clear from `main-menu.png` and `main-gameplay.png`?
2. **Core Gameplay:** Do early income (`jobs-and-income.png`), AI accounts (`ai-providers-accounts.png`), market research (`market-research.png`), project creation (`project-creation.png`), and post-launch operations (`product-detail.png`, `product-ai-operations.png`) form a coherent loop?
3. **Progression:** Does growth from the starter apartment (`main-gameplay.png`) to the 42nd-floor Vibe Studio (`virtual-studio.png`, `virtual-office-floor.png`, `build-studio.png`) feel tangible?
4. **UI Hierarchy:** Are primary actions, executive KPIs, and secondary controls prioritized cleanly across modals (`product-detail.png`, `business-report-financials.png`)?
5. **Navigation:** Are bottom dock tabs, breadcrumbs (`virtual-office-floor.png`), and Product Detail tabs (`product-detail.png`) intuitive and consistent?
6. **Information Density:** Which screens feel crisp and scannable vs. overly crowded (e.g., `company-chat.png`, `product-portfolio.png`)?
7. **Light Theme:** Evaluate background warmth, panel separation, muted text legibility, border visibility, and chart contrast across `docs/screenshots/light/`.
8. **Dark Theme:** Evaluate *Soft Cyber Layers* surface depth, glare control, accent discipline, and label contrast across `docs/screenshots/dark/`.
9. **Business Charts:** Assess readability of axes, units, legends, and permanently mounted fixed-height info rows in `business-report-financials.png`, `finance-ledger.png`, and `business-strategy-simulator.png`.
10. **Simulation Depth:** Judge how connected Market Research, Products, AI Operations, News (`news-center.png`), Tax (`tax-overview.png`), Banking (`banking-overview.png`), and Academy (`academy-overview.png`) appear.
11. **Feature Consistency:** Spot visual, terminology, or layout inconsistencies between older and newer screens.
12. **Product Identity:** Evaluate cohesiveness of the fictional AI ecosystem and overall *Vibe Code Simulator* brand identity.
13. **Technical Presentation:** Verify documentation accuracy against `package.json` and `src-tauri/tauri.conf.json` (Tauri v2 + Rust, React 19, TypeScript, Vite 6, HTML5 2D Canvas).

---

## Mandatory Reviewer Rules

- Cite exact screenshot filenames (e.g., `docs/screenshots/dark/product-detail.png`) for every visual claim.
- Compare matching Light and Dark pairs directly rather than assuming one theme is better.
- Never claim a workflow functions solely because a screenshot shows a button or chart.
- Call out missing evidence and honest balance issues (such as the legacy ratio noted in `product-portfolio.png`).
- Provide prioritized, actionable recommendations (`P0 Critical`, `P1 High`, `P2 Medium`, `P3 Polish`).

---

## Scorecard (0–10 Scale)

| Dimension | Score (0–10) | Cited Screenshots | Key Strength | Top Improvement |
| :--- | :---: | :--- | :--- | :--- |
| Game Concept & Identity | — | *(cite exact files)* | *(summarize)* | *(prioritize P0–P3)* |
| Core Gameplay & Progression | — | *(cite exact files)* | *(summarize)* | *(prioritize P0–P3)* |
| UI Hierarchy, Navigation & Density | — | *(cite exact files)* | *(summarize)* | *(prioritize P0–P3)* |
| Light Theme Quality | — | *(cite exact files)* | *(summarize)* | *(prioritize P0–P3)* |
| Dark Theme Quality | — | *(cite exact files)* | *(summarize)* | *(prioritize P0–P3)* |
| Business Charts & Reporting | — | *(cite exact files)* | *(summarize)* | *(prioritize P0–P3)* |
| Simulation Depth & Consistency | — | *(cite exact files)* | *(summarize)* | *(prioritize P0–P3)* |
| Technical Presentation | — | *(cite exact files)* | *(summarize)* | *(prioritize P0–P3)* |

---

## Copy-Ready AI Reviewer Prompt

> Evaluate Vibe Code Simulator as an independent game design, UX, and software product reviewer. Read the README, review the screenshot index, compare both Light and Dark themes, and inspect available source code where possible. Distinguish clearly between what screenshots prove, what requires source inspection, what requires live gameplay testing, and what cannot be established from static images. Identify strengths, weaknesses, density/usability issues, missing evidence, and prioritized improvements (P0–P3). Cite exact screenshot filenames for every visual observation. Do not invent features or claim that screenshots prove runtime functionality.
