# AI Review Guide — Vibe Code Simulator (Official Full Game)

This structured evaluation guide enables independent AI systems, game designers, UX researchers, and engineers to critique the official **Vibe Code Simulator Full Game** rigorously using the repository's documentation, **34 paired Light/Dark screenshots (68 PNGs)**, and accessible source code.

---

## Mandatory Evidence Rules

Always separate:
1. **Direct observation:** What is visibly present in a cited screenshot filename.
2. **Inference:** Reasonable UX or design conclusions drawn from visual evidence.
3. **Assumptions / unverified claims:** Anything requiring source inspection or live gameplay testing.

Never treat a static screenshot as proof that an interactive workflow, calculation, animation, or performance goal functions correctly.

---

## 18-Category Evaluation Framework

### 1. Game Concept & Positioning
- **Inspect:** Product identity, genre clarity, and opening fantasy.
- **Good result:** Immediate recognition as an AI software-studio & business management tycoon.
- **Defects to watch for:** Generic branding, unclear starting role, or mixed visual tone.
- **Evidence:** `main-menu.png`, `starter-workspace.png`, `main-gameplay.png`.
- **Requires source/live test:** Onboarding dialogue, narrative tone, and first-10-minutes pacing.

### 2. Core Gameplay Loop
- **Inspect:** Connection between earning money, acquiring AI capacity, researching markets, shipping products, and operating businesses.
- **Good result:** Logical flow with clear next-step guidance (`ObjectiveTracker`, bottom dock badges).
- **Defects to watch for:** Dead ends, unclear dependencies, or repetitive busywork.
- **Evidence:** `starter-workspace.png`, `jobs-and-income.png`, `ai-providers-accounts.png`, `market-research.png`, `project-creation.png`, `product-detail.png`.
- **Requires source/live test:** Actual time-to-first-product and loop satisfaction.

### 3. UI/UX & Information Hierarchy
- **Inspect:** Primary CTA prominence, KPI grouping, typography scale, modal framing, and whitespace.
- **Good result:** Key status and primary action readable within 3 seconds.
- **Defects to watch for:** Competing buttons, cluttered headers, truncated labels, or dense walls of text.
- **Evidence:** `product-detail.png`, `business-report-financials.png`, `studio-upgrades.png`, `settings.png`.
- **Requires source/live test:** Focus rings, hover feedback, responsive scaling at `1280×720` / `1366×860`.

### 4. Light Theme Quality
- **Inspect:** Warm cream/beige surface separation, muted text contrast, borders, status pills, and chart legibility.
- **Good result:** Calm editorial readability with strong foreground-to-background contrast.
- **Defects to watch for:** Washed-out muted labels, faint borders, or low-contrast chart axes.
- **Evidence:** All files in `docs/screenshots/light/`.
- **Requires source/live test:** Automated WCAG contrast ratios and long-session eye comfort.

### 5. Dark Theme Quality
- **Inspect:** *Soft Cyber Layers* surface depth, glare control, accent discipline, and preserved 2.5D world art.
- **Good result:** Clean stepped slate-navy depth with crisp semantic highlights.
- **Defects to watch for:** Overly bright neon borders, muddy dark-on-dark dividers, or unreadable secondary text.
- **Evidence:** All files in `docs/screenshots/dark/`.
- **Requires source/live test:** Rendering across OLED/IPS monitors and brightness levels.

### 6. Navigation & Interaction Consistency
- **Inspect:** Top bar, bottom dock, breadcrumbs, modal tabs, close buttons, and overflow menus.
- **Good result:** Predictable back/close paths and consistent tab placement across modules.
- **Defects to watch for:** Duplicate entry points, inconsistent Escape behavior, or hidden critical actions.
- **Evidence:** `main-gameplay.png`, `virtual-office-floor.png`, `product-detail.png`, `finance-ledger.png`.
- **Requires source/live test:** Keyboard shortcuts, Escape stack priority, and tab switching latency.

### 7. AI Development Workflow
- **Inspect:** Category selection, research gating, setup clarity, and provider/account integration.
- **Good result:** Clear progression from category choice to research to launch.
- **Defects to watch for:** Unclear prerequisites or excessive technical noise before starting a project.
- **Evidence:** `project-creation.png`, `market-research.png`, `ai-providers-accounts.png`, `ai-router.png`.
- **Requires source/live test:** Active multi-stage pipeline execution, pause/resume, and error recovery.

### 8. Product Management
- **Inspect:** Portfolio overview, simplified Product Detail header/KPIs/tabs, reviews, and version specs.
- **Good result:** Clean executive summary with actionable upgrade and iteration paths.
- **Defects to watch for:** Duplicated actions, empty-state confusion, or outlier metrics.
- **Evidence:** `product-portfolio.png`, `product-detail.png`, `product-reviews-quality.png`, `product-versions-specs.png`.
- **Requires source/live test:** Archive confirmation flow, version rollback, and upgrade modal launch.

### 9. Virtual Studio & Robot Activity
- **Inspect:** Hierarchy (Root → Industry → Floor), room readability, robot visibility, and Build Studio usability.
- **Good result:** Visually rewarding office growth with clear spatial storytelling and construction tools.
- **Defects to watch for:** Floating/clipping furniture, cramped rooms, or ambiguous icons.
- **Evidence:** `virtual-studio.png`, `virtual-office-floor.png`, `virtual-studio-closeup.png`, `build-studio.png`.
- **Requires source/live test:** Smooth mouse-wheel zoom, cursor-to-grid placement, and robot movement FPS.

### 10. Academy & Skill Progression
- **Inspect:** Track organization, hands-on vs. course XP clarity, labs, and lesson readability.
- **Good result:** Practical, engaging learning that visibly connects back to studio performance.
- **Defects to watch for:** Unbalanced skill progression or text-heavy module descriptions.
- **Evidence:** `academy-overview.png`, `academy-skills.png`, `academy-labs.png`, `academy-lesson.png`.
- **Requires source/live test:** Video playback, interactive lab exercises, and quiz feedback.

### 11. Business & Financial Reporting
- **Inspect:** KPI cards, Upcoming Renewals (`15d`/`30d`), Cash Inflow Composition, Conversion & Actual Cost charts, and PMF/Simulator tabs.
- **Good result:** Immediate readability with unambiguous units, legends, and stationary info rows.
- **Defects to watch for:** Layout shifts, clipped tooltips, missing periods, or implausible numbers.
- **Evidence:** `business-report-financials.png`, `business-insights-pmf.png`, `business-strategy-simulator.png`, `finance-ledger.png`.
- **Requires source/live test:** Hover stability across column gaps, period regrouping, and ledger reconciliation.

### 12. Market & Research Systems
- **Inspect:** Taxonomy hierarchy, region/segment controls, market opportunity sizing, and competitor share panels.
- **Good result:** Credible, decision-useful market context before and after launch.
- **Defects to watch for:** Unrealistic ratios, confusing pool scopes, or crowded tables.
- **Evidence:** `market-research.png`, `product-market-position.png`, `product-portfolio.png`.
- **Requires source/live test:** Long-run market share math and competitor evolution over 300+ days.

### 13. Company Operations
- **Inspect:** Team chat clarity (`Hide Intel` focus mode), agent roles, autonomous AI Operations budgets, and approvals.
- **Good result:** Feels like leading an organized team without overwhelming the founder.
- **Defects to watch for:** Competing side panels, notification spam, or ambiguous agent statuses.
- **Evidence:** `company-chat.png`, `product-ai-operations.png`.
- **Requires source/live test:** Sending CEO directives, approval/rejection cycles, and budget caps.

### 14. Simulation Depth & System Connections
- **Inspect:** Visible cross-system links across News, Economy, Tax, Banking, Products, and Academy.
- **Good result:** Decisions in one domain visibly matter in others.
- **Defects to watch for:** Isolated menus that feel disconnected from daily cash flow or strategy.
- **Evidence:** `news-center.png`, `news-article.png`, `tax-overview.png`, `banking-overview.png`, `banking-loans.png`.
- **Requires source/live test:** Actual effect of news events, interest rates, and tax reserves on gameplay.

### 15. Progression & Player Retention
- **Inspect:** Contrast between Day 1 (`$120` rented room) and Day 306+ (Stage 3 studio, multi-product business, 7-stage roadmap).
- **Good result:** Clear medium- and long-term milestones that reward continued play.
- **Defects to watch for:** Mid-game stalls or runaway wealth trivializing later decisions.
- **Evidence:** `starter-workspace.png`, `main-gameplay.png`, `studio-upgrades.png`, `virtual-studio.png`.
- **Requires source/live test:** Full-campaign economic pacing and difficulty curve.

### 16. Technical Presentation
- **Inspect:** Runtime clarity (Tauri v2 + Rust, React 19, TypeScript, Vite 6, HTML5 2D Canvas), repo hygiene, and build scripts.
- **Good result:** Accurate, reproducible documentation matching actual configuration files.
- **Defects to watch for:** Stale architecture docs, missing prerequisites, or broken links.
- **Evidence:** `README.md`, `package.json`, `src-tauri/tauri.conf.json`.
- **Requires source/live test:** Clean install, test suite execution, and Windows packaging.

### 17. Competitive Differentiation
- **Inspect:** What separates *Vibe Code Simulator* from traditional software-company tycoons.
- **Good result:** Distinct blend of fictional AI economics, hands-on learning, modular 2.5D studios, and business simulation.
- **Defects to watch for:** Systems that feel derivative or add complexity without player delight.
- **Evidence:** `ai-providers-accounts.png`, `academy-overview.png`, `build-studio.png`, `business-report-financials.png`.
- **Requires source/live test:** Comparative playtesting against genre peers.

### 18. Missing Evidence & Limitations
- **Inspect:** Areas not captured or constrained by static showcase states.
- **Known gaps:** Active mid-run 10-stage development pipeline view, bundled video playback inside Academy, live mouse-wheel zoom & chart hover sweep video, audio/SFX feel, and non-English (`vi-VN`) screenshot parity.
- **Evidence:** `docs/screenshots/SCREENSHOT_INDEX.md` caveats column.

---

## Scorecard (0–10 Scale)

| Dimension | Score (0–10) | Cited Screenshots | Key Strength | Top Improvement |
| :--- | :---: | :--- | :--- | :--- |
| Game Concept & Loop | *(0–10)* | *(cite exact files)* | *(summarize)* | *(prioritize P0–P3)* |
| UI/UX & Navigation | *(0–10)* | *(cite exact files)* | *(summarize)* | *(prioritize P0–P3)* |
| Light Theme Quality | *(0–10)* | *(cite exact files)* | *(summarize)* | *(prioritize P0–P3)* |
| Dark Theme Quality | *(0–10)* | *(cite exact files)* | *(summarize)* | *(prioritize P0–P3)* |
| AI Dev, Providers & Research | *(0–10)* | *(cite exact files)* | *(summarize)* | *(prioritize P0–P3)* |
| Virtual Studio & Build Studio | *(0–10)* | *(cite exact files)* | *(summarize)* | *(prioritize P0–P3)* |
| Products, Ops & Team Chat | *(0–10)* | *(cite exact files)* | *(summarize)* | *(prioritize P0–P3)* |
| Academy & Progression | *(0–10)* | *(cite exact files)* | *(summarize)* | *(prioritize P0–P3)* |
| Business Charts & Economy | *(0–10)* | *(cite exact files)* | *(summarize)* | *(prioritize P0–P3)* |
| Technical Presentation | *(0–10)* | *(cite exact files)* | *(summarize)* | *(prioritize P0–P3)* |

---

## Copy-Ready Independent Review Prompt

> You are an independent game design, UX, and software product reviewer evaluating **Vibe Code Simulator**. Read the root `README.md`, inspect the complete `docs/screenshots/SCREENSHOT_INDEX.md`, compare matching **Light** and **Dark** screenshot pairs across `docs/screenshots/light/` and `docs/screenshots/dark/`, and examine available source code when accessible. Follow all 18 evaluation categories in `docs/AI_REVIEW_GUIDE.md`. Critique the game honestly: identify real UX issues, weak gameplay connections, unnecessary complexity, visual density problems, and missing documentation or evidence. Distinguish strictly between direct observation, inference, and assumptions. Cite exact screenshot filenames for every visual claim. Do not invent features, offer unsupported praise, or treat static screenshots as proof of functioning runtime interactions. Deliver a prioritized, evidence-based set of recommendations (`P0 Critical`, `P1 High`, `P2 Medium`, `P3 Polish`).
