# Screenshot Index — Vibe Code Simulator (Official Full Game)

This manifest catalogs the curated **dual-theme (`1920×1080`, 16:9, 1× scale)** screenshot suite for the official **Vibe Code Simulator Full Game** (Tauri v2 + Rust).

## How the Showcase State Was Prepared

- Source save: A **read-only copy** of a real progressed gameplay save (`Day 306+`), never modifying the player's personal saves.
- Sanitization: Display locale set to **English (`en-US`)** and currency to **USD (`$`)**, studio and product display names normalized to clean non-PII labels (`NovaForge AI Studio`, `RentFlow Portal`, `PulseCRM Suite`, `RetailOps Pro`), and large historical log arrays trimmed solely to fit headless browser storage. No product results, revenue history, or metrics were fabricated.
- Pair integrity: Each Light/Dark pair was captured back-to-back from the same DOM state, selected product, game date, chart period, and scroll position — switching only the UI theme.
- Confidentiality & curation: Screens that exposed raw internal model pricing tables or dense unreadable log walls were intentionally excluded from this public gallery.

> Older single-theme legacy screenshots previously stored directly at `docs/screenshots/*.png` have been removed from the active gallery. Historical milestone captures remain only inside `docs/screenshots/tauri/` and `docs/screenshots/demo/`.

---

## Complete Paired Screenshot Inventory (24 Pairs / 48 PNGs)

| # | Feature | Theme | Description | Relevant Workflow | Light | Dark | Caveat |
| :-: | :--- | :---: | :--- | :--- | :-: | :-: | :--- |
| 1 | **Main Menu** | Both | Entry title screen over the live 2.5D starter neighborhood | Launch, Continue, New Game, Load, Settings | [Light](light/main-menu.png) | [Dark](dark/main-menu.png) | Theme switched via root `data-theme` on menu for parity |
| 2 | **Main Gameplay HUD** | Both | Physical Office apartment view with balance, clock, Objective Tracker, and dismissible Market Briefing card | Core daily simulation loop & navigation | [Light](light/main-gameplay.png) | [Dark](dark/main-gameplay.png) | — |
| 3 | **Jobs & Income** | Both | Part-time work and freelance gigs window | Early-game seed capital & energy management | [Light](light/jobs-and-income.png) | [Dark](dark/jobs-and-income.png) | — |
| 4 | **Settings** | Both | Display, Graphics, Audio, Language & Currency, Controls, and Gameplay settings | Theme toggle, UI scale, localization, shortcuts | [Light](light/settings.png) | [Dark](dark/settings.png) | Cleanly framed over main HUD |
| 5 | **Vibe Studio Root (L1)** | Both | Organization hierarchy grouping products by Industry Division | Multi-product company structure | [Light](light/virtual-studio.png) | [Dark](dark/virtual-studio.png) | — |
| 6 | **2.5D Office Floor (L3)** | Both | 42nd-floor cutaway glass office tower with animated workspace and breadcrumbs | Spatial office view & room selection | [Light](light/virtual-office-floor.png) | [Dark](dark/virtual-office-floor.png) | Shows starter single-room floor layout |
| 7 | **Build Studio** | Both | `32×32` isometric room designer with top tool rail and left furniture catalog | Drawing rooms, walls, doors, windows, and workstations | [Light](light/build-studio.png) | [Dark](dark/build-studio.png) | — |
| 8 | **Company Chat** | Both | Agent team coordination drawer with product overview, issues, and CEO directives | Communicating with department agents | [Light](light/company-chat.png) | [Dark](dark/company-chat.png) | Right Intel sidebar shown alongside chat |
| 9 | **Project Creation** | Both | Product category selector and Idea Discovery setup entry | Starting a new software product project | [Light](light/project-creation.png) | [Dark](dark/project-creation.png) | — |
| 10 | **Market Research** | Both | Category-integrated market research panel with industry, vertical, region, and opportunity metrics | Mandatory research step prior to project setup | [Light](light/market-research.png) | [Dark](dark/market-research.png) | — |
| 11 | **AI Providers & Accounts** | Both | Fictional AI Provider Store and compact horizontal Provider → Account → Model selector | Managing fictional AI accounts and budgets | [Light](light/ai-providers-accounts.png) | [Dark](dark/ai-providers-accounts.png) | 100% fictional providers; no real credentials |
| 12 | **Academy Overview** | Both | Five Practical Skill Academies hub (Design, Technical, Product, Business, AI), labs, and videos | Active learning and mistake-driven recommendations | [Light](light/academy-overview.png) | [Dark](dark/academy-overview.png) | 2/42 lessons completed in showcase save |
| 13 | **Product Portfolio** | Both | Delivered Studio Products list and portfolio market share summary | Monitoring multiple shipped products | [Light](light/product-portfolio.png) | [Dark](dark/product-portfolio.png) | Reflects active long-run balance calibration (`25321%` legacy pre-rebalance ratio) |
| 14 | **Product Detail** | Both | Simplified Product Detail view (`RentFlow Portal v2.0.0`): clean header, 4 executive KPIs, 5 above-the-fold tabs | Daily operation, pricing, campaigns, and upgrades | [Light](light/product-detail.png) | [Dark](dark/product-detail.png) | Reflects UI simplification removing duplicate controls |
| 15 | **Market & Competition** | Both | Product Detail → Market & Competition tab with share charts and competitor rankings | Tracking competitive positioning over time | [Light](light/product-market-position.png) | [Dark](dark/product-market-position.png) | — |
| 16 | **AI Operations** | Both | Product Detail → AI Operations tab managing post-launch autonomous teams | Budgets, modes, and approval gates | [Light](light/product-ai-operations.png) | [Dark](dark/product-ai-operations.png) | — |
| 17 | **Reviews & Quality** | Both | Product Detail → Reviews & Quality tab with ratings, complaints, and upgrade roadmap | Planning quality-driven version iterations | [Light](light/product-reviews-quality.png) | [Dark](dark/product-reviews-quality.png) | Recent 25 reviews shown |
| 18 | **Versions & Specs** | Both | Product Detail → Versions & Specs tab combining Before/After release comparison, rollbacks, and QA summary | Release history and technical specs | [Light](light/product-versions-specs.png) | [Dark](dark/product-versions-specs.png) | — |
| 19 | **Business Report (Actuals)** | Both | KPI strip, Revenue Calculation Trace, Upcoming Renewals (`15d`/`30d`), Cash Inflow Composition, and Conversion & Actual Cost charts | Deep product financial inspection with stable fixed-height info rows | [Light](light/business-report-financials.png) | [Dark](dark/business-report-financials.png) | Shows fixed-height hover info rows & realistic `8.81%` conversion |
| 20 | **Strategy Simulator** | Both | Business Report → Strategy Simulator & Forecast tab | Modeling pricing and monetization scenarios | [Light](light/business-strategy-simulator.png) | [Dark](dark/business-strategy-simulator.png) | — |
| 21 | **Finance Center & Ledger** | Both | Company-wide cash balance KPIs, daily/weekly Income vs. Expenses chart, and breakdown | Auditing cash inflows and expenses | [Light](light/finance-ledger.png) | [Dark](dark/finance-ledger.png) | Recent 120 ledger entries included |
| 22 | **Tax Reporting Center** | Both | Corporate tax overview with period selector, Auto Tax Reserve toggle, and revenue/expense metrics | Quarterly tax planning and reserves | [Light](light/tax-overview.png) | [Dark](dark/tax-overview.png) | — |
| 23 | **Banking Center** | Both | Five bank tiers, market base rate, credit score, collateral, and loan management tabs | Capital financing and debt review | [Light](light/banking-overview.png) | [Dark](dark/banking-overview.png) | 0 active loans in showcase save |
| 24 | **News Center** | Both | 16 color-coded world/economy categories, News Feed, World Timeline, and AI Release Calendar | Reading dynamic world events | [Light](light/news-center.png) | [Dark](dark/news-center.png) | 26 published events in showcase save |
