# Screenshot Index — Vibe Code Simulator (Official Full Game)

This manifest documents the refreshed **dual-theme (`1920×1080`, 16:9, 1× scale)** screenshot suite for the official **Vibe Code Simulator Full Game**.

## Capture Environment

| Parameter | Value |
| :--- | :--- |
| **Resolution / Aspect** | `1920 × 1080` (16:9), `deviceScaleFactor: 1` |
| **Runtime Bundle** | Production Vite bundle (`dist/`) rendered in headless Chromium/Edge |
| **Themes** | **Light Mode** (`docs/screenshots/light/`) and **Dark Mode — Soft Cyber Layers** (`docs/screenshots/dark/`) |
| **Language / Currency** | English (`en-US`) / USD (`$`) |
| **Reference State** | Sanitized read-only Day-306+ evaluation snapshot (`NovaForge AI Studio`, 3 delivered products: `RentFlow Portal`, `PulseCRM Suite`, `RetailOps Pro`, 26+ published world events, 5 banks) |
| **Pair Integrity** | Each Light/Dark pair was captured back-to-back from the same DOM state, selected product, date, chart period, and scroll position, toggling only the UI theme |
| **Privacy / Security** | No personal data, API keys, credentials, or raw private save files appear in any image |

> **Note on Legacy Screenshots:** Older flat PNG files in `docs/screenshots/` (plus `docs/screenshots/demo/` and `docs/screenshots/tauri/`) are retained solely as historical artifacts from earlier milestones. For current Full Game evaluation, use the refreshed paired collections under `docs/screenshots/light/` and `docs/screenshots/dark/`.

---

## Complete Paired Screenshot Inventory (24 Pairs / 48 PNGs)

| # | Filename | Category | Screen Description | Relevant Workflow | Light | Dark | Caveats |
| :-: | :--- | :--- | :--- | :--- | :-: | :-: | :--- |
| 1 | `main-menu.png` | A. Main Experience | Title screen and main entry menu over the live 2.5D starter neighborhood | Launch, Continue, New Game, Load Game, Settings | [Light](light/main-menu.png) | [Dark](dark/main-menu.png) | Theme switched via root `data-theme` for visual parity on menu |
| 2 | `main-gameplay.png` | A. Main Experience | Physical Office apartment view with full HUD, balance, clock, Objective Tracker, and dismissible Market Briefing card | Core daily simulation loop, navigation, time controls | [Light](light/main-gameplay.png) | [Dark](dark/main-gameplay.png) | Top-right news card displays `X` dismissal control |
| 3 | `jobs-and-income.png` | A. Main Experience | Part-time work and freelance gigs window for earning seed capital | Early-game funding and energy management | [Light](light/jobs-and-income.png) | [Dark](dark/jobs-and-income.png) | — |
| 4 | `settings.png` | A. Main Experience | Settings modal covering Display, Graphics, Audio, Language & Currency, Controls, and Gameplay | Theme toggle, UI scale, localization, shortcuts | [Light](light/settings.png) | [Dark](dark/settings.png) | — |
| 5 | `virtual-studio.png` | B. Workspace & World | Level 1 **Vibe Studio Root** organization hierarchy grouping products by Industry Division | Company-wide multi-product studio organization | [Light](light/virtual-studio.png) | [Dark](dark/virtual-studio.png) | Mid-game organization snapshot |
| 6 | `virtual-office-floor.png` | B. Workspace & World | Level 3 **2.5D Product Studio** on the 42nd-floor cutaway glass office tower with animated room & breadcrumb navigation | Spatial workspace management and agent assignment | [Light](light/virtual-office-floor.png) | [Dark](dark/virtual-office-floor.png) | Starter single-room layout shown on full tower floor |
| 7 | `build-studio.png` | B. Workspace & World | **Build Studio** 32×32 isometric room designer and furniture catalog | Drawing rooms, walls, doors, windows, and workstations | [Light](light/build-studio.png) | [Dark](dark/build-studio.png) | — |
| 8 | `project-creation.png` | C. AI Development | Project creation screen with product categories, scope, and development workflow entry | Starting a new software product project | [Light](light/project-creation.png) | [Dark](dark/project-creation.png) | — |
| 9 | `ai-providers-accounts.png` | C. AI Development | Fictional AI Provider Store, subscriptions, and prepaid pay-as-you-go API accounts | Purchasing plans and managing quotas across 13 fictional providers | [Light](light/ai-providers-accounts.png) | [Dark](dark/ai-providers-accounts.png) | 100% fictional providers; no real credentials |
| 10 | `ai-model-catalog.png` | C. AI Development | Fictional AI Model Catalog with Available, Active, Deprecated, and Legacy Archive lifecycle views | Filtering, comparing, archiving, and restoring models | [Light](light/ai-model-catalog.png) | [Dark](dark/ai-model-catalog.png) | — |
| 11 | `academy-overview.png` | D. Learning & Academy | Five Practical Skill Academies hub (Design, Technical, Product, Business, AI), labs, and explainer videos | Active learning, spaced review, mistake-driven recommendations | [Light](light/academy-overview.png) | [Dark](dark/academy-overview.png) | 2/42 lessons completed in evaluation save |
| 12 | `product-portfolio.png` | E. Product & Business | Product portfolio overview showing delivered products, daily net estimate, and portfolio market share summary | Managing multiple shipped products | [Light](light/product-portfolio.png) | [Dark](dark/product-portfolio.png) | Evaluation snapshot includes 3 delivered products |
| 13 | `product-detail.png` | E. Product & Business | Simplified **Product Detail** default view (`RentFlow Portal v2.0.0`): clean header, 4 executive KPIs, 5 above-the-fold tabs, Monetization Stack, and Marketing Hub | Daily product operation, pricing, campaigns, upgrades | [Light](light/product-detail.png) | [Dark](dark/product-detail.png) | Reflects UI simplification pass removing duplicate header/footer actions |
| 14 | `product-reviews-quality.png` | E. Product & Business | Product Detail → **Reviews & Quality** tab with star breakdown, complaints, and upgrade roadmap | Planning quality-driven product iterations | [Light](light/product-reviews-quality.png) | [Dark](dark/product-reviews-quality.png) | Sample capped at 25 recent reviews in sanitized save |
| 15 | `product-versions-specs.png` | E. Product & Business | Product Detail → **Versions & Specs** tab combining Before/After release comparison, version rollback history, QA summary, and token usage | Tracking release improvements and rollbacks | [Light](light/product-versions-specs.png) | [Dark](dark/product-versions-specs.png) | — |
| 16 | `market-research.png` | F. Market & Research | Category-integrated Market Research workspace and opportunity panel | Pre-project research before unlocking Project Setup | [Light](light/market-research.png) | [Dark](dark/market-research.png) | — |
| 17 | `product-market-position.png` | F. Market & Research | Product Detail → **Market & Competition** tab with market share snapshot, multi-series comparison, and competitor rankings | Monitoring competitive positioning over time | [Light](light/product-market-position.png) | [Dark](dark/product-market-position.png) | — |
| 18 | `product-ai-operations.png` | G. Company Operations | Product Detail → **AI Operations** tab managing autonomous operational agent teams, budgets, and approvals | Post-launch autonomous product operations | [Light](light/product-ai-operations.png) | [Dark](dark/product-ai-operations.png) | — |
| 19 | `business-report-financials.png` | H. Financial Reporting | **Product Business Report → Actual Financials**: KPI strip, Revenue Calculation Trace, **Upcoming Renewals** (15d/30d), **Cash Inflow Composition** (Monthly/Quarterly/Yearly), and **Conversion Rate & Actual Cost** charts with permanently mounted fixed-height info rows | Deep product financial auditing and trend inspection | [Light](light/business-report-financials.png) | [Dark](dark/business-report-financials.png) | Shows fixed-height info rows & realistic `8.81%` conversion |
| 20 | `business-strategy-simulator.png` | H. Financial Reporting | **Product Business Report → Strategy Simulator & Forecast** comparing pricing and monetization scenarios | Modeling pricing, conversion, and retention changes | [Light](light/business-strategy-simulator.png) | [Dark](dark/business-strategy-simulator.png) | — |
| 21 | `finance-ledger.png` | H. Financial Reporting | **Finance Center** overview with company balance KPIs, daily/weekly chart, and transaction ledger tabs | Company-wide cash flow auditing | [Light](light/finance-ledger.png) | [Dark](dark/finance-ledger.png) | Recent 120 ledger entries included in evaluation snapshot |
| 22 | `tax-overview.png` | I. Banking & Taxation | **Tax Reporting Center** with progressive corporate tax brackets, Automatic Tax Reserve toggle, and revenue/expense reporting | Managing quarterly tax obligations | [Light](light/tax-overview.png) | [Dark](dark/tax-overview.png) | — |
| 23 | `banking-overview.png` | I. Banking & Taxation | **Banking Center** showing 5 bank tiers, market base rate, credit score, collateral, and loan management tabs | Capital financing and debt management | [Light](light/banking-overview.png) | [Dark](dark/banking-overview.png) | 0 active loans in evaluation snapshot |
| 24 | `news-center.png` | J. News & World Sim | **News Center** with 16 color-coded world/economy categories, News Feed, World Timeline, and AI Release Calendar | Reading dynamic world events affecting demand, rates, and AI models | [Light](light/news-center.png) | [Dark](dark/news-center.png) | 26 published events in evaluation snapshot |
