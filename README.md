# Vibe Code Simulator

**An AI development studio simulator where you grow from a rented apartment into a multi-product 2.5D software company.**

![Vibe Code Simulator — Main Gameplay (Dark Mode)](docs/screenshots/dark/main-gameplay.png)

Built with **Tauri v2 (Rust)**, **React 19**, **TypeScript**, and **HTML5 2D Canvas**, **Vibe Code Simulator** runs offline with an original fictional AI ecosystem — no external API keys required.

> **Explore the Evaluation Package:** [**34 Paired Light & Dark Screenshots (68 PNGs)**](docs/screenshots/SCREENSHOT_INDEX.md) · [**Light Gallery**](docs/screenshots/light/) · [**Dark Gallery**](docs/screenshots/dark/) · [**18-Category AI Review Guide**](docs/AI_REVIEW_GUIDE.md)

---

## Game Overview

You begin on Day 1 in a small rented apartment with `$120` in cash. Work early gigs to fund your start, learn practical skills across five academies, subscribe to fictional AI providers and tools, research finite markets, build and ship software products, coordinate a team of AI agents, and steer your company through taxes, banking, and changing world news as you expand into a 42nd-floor **Vibe Studio**.

---

## Core Gameplay Loop

1. **Start small** — Earn seed capital from shifts and freelance gigs while managing founder energy and time.
2. **Learn & improve skills** — Build practical mastery across Design, Technical, Product, Business, and AI academies.
3. **Research opportunities** — Explore industries, customer segments, and market potential before starting a project.
4. **Create software products** — Choose a category, configure your scope and fictional AI stack, and launch products.
5. **Manage development & teams** — Coordinate robot staff in your 2.5D office and give CEO directives in Company Chat.
6. **Operate & grow the business** — Track live revenue, renewals, customer ratings, taxes, loans, and world events while upgrading your studio.

---

## Physical Workspace & Progression

Move from a humble **Day-1 rented apartment** through **7 physical expansion stages**, unlocking larger studios, more concurrent projects, and higher operational capacity.

| Stage 0 — Day 1 Starter Workspace | Physical Space Expansion Roadmap |
| :---: | :---: |
| ![Starter Workspace Light](docs/screenshots/light/starter-workspace.png) | ![Studio Upgrades Light](docs/screenshots/light/studio-upgrades.png) |
| *Fresh Day-1 New Game: `$120` cash, starter apartment, Objective 1/11.* | *Seven expansion milestones from Tiny Rented Room to Vibe Studio Campus.* |

---

## Virtual Studio, Robot Team & Build Studio

Organize products inside the **Vibe Studio** hierarchy (Root → Industry Division → Product Studio), zoom in on your animated robot team at work, design modular office floors on a `32×32` isometric grid inside **Build Studio**, and coordinate directly through a focused **Company Chat**.

| Feature | Light Mode | Dark Mode |
| :--- | :---: | :---: |
| **Virtual Studio Close-Up** | ![Virtual Studio Close-Up Light](docs/screenshots/light/virtual-studio-closeup.png) | ![Virtual Studio Close-Up Dark](docs/screenshots/dark/virtual-studio-closeup.png) |
| **Build Studio (`32×32` Grid)** | ![Build Studio Light](docs/screenshots/light/build-studio.png) | ![Build Studio Dark](docs/screenshots/dark/build-studio.png) |
| **Focused Company Chat** | ![Company Chat Light](docs/screenshots/light/company-chat.png) | ![Company Chat Dark](docs/screenshots/dark/company-chat.png) |

---

## AI-Powered Development & Market Research

Manage original fictional AI providers, accounts, and routing preferences, then run category-integrated **Market Research** before unlocking project setup for websites, apps, software, games, automation tools, and more.

| Feature | Light Mode | Dark Mode |
| :--- | :---: | :---: |
| **Fictional AI Providers & Accounts** | ![AI Providers Light](docs/screenshots/light/ai-providers-accounts.png) | ![AI Providers Dark](docs/screenshots/dark/ai-providers-accounts.png) |
| **AI Router** | ![AI Router Light](docs/screenshots/light/ai-router.png) | ![AI Router Dark](docs/screenshots/dark/ai-router.png) |
| **Category Market Research** | ![Market Research Light](docs/screenshots/light/market-research.png) | ![Market Research Dark](docs/screenshots/dark/market-research.png) |

---

## Learning & Skill Progression

Pair hands-on studio experience with structured learning across five **Skill Academies**, interactive practice labs, and bundled offline bilingual explainer videos.

| Skill Academy Hub | Skill Profile & XP Progression |
| :---: | :---: |
| ![Academy Overview Light](docs/screenshots/light/academy-overview.png) | ![Academy Skills Dark](docs/screenshots/dark/academy-skills.png) |
| *Five practical learning tracks with review reminders.* | *Live balance of hands-on studio experience and course mastery.* |

---

## Products, Operations & Business Reporting

Delivered products appear in a streamlined **Product Detail** dashboard with four executive KPIs and five focused tabs (**Business & Marketing**, **Market & Competition**, **AI Operations**, **Reviews & Quality**, and **Versions & Specs**). Open **Business Report** to inspect rolling upcoming renewals, cash inflow composition, conversion vs. actual cost, product-market fit insights, and strategy forecasts.

| Feature | Light Mode | Dark Mode |
| :--- | :---: | :---: |
| **Product Detail Dashboard** | ![Product Detail Light](docs/screenshots/light/product-detail.png) | ![Product Detail Dark](docs/screenshots/dark/product-detail.png) |
| **Business Report & Charts** | ![Business Report Light](docs/screenshots/light/business-report-financials.png) | ![Business Report Dark](docs/screenshots/dark/business-report-financials.png) |
| **Product Insights & PMF** | ![PMF Insights Light](docs/screenshots/light/business-insights-pmf.png) | ![PMF Insights Dark](docs/screenshots/dark/business-insights-pmf.png) |

---

## Economy, Tax, Banking & World News

Navigate a living business environment featuring a reconciled company cash ledger, quarterly corporate taxes with automatic reserve support, five tiered banks with collateralized loans, and 16 color-coded world & economy news categories.

| Feature | Light Mode | Dark Mode |
| :--- | :---: | :---: |
| **Finance Center & Ledger** | ![Finance Ledger Light](docs/screenshots/light/finance-ledger.png) | ![Finance Ledger Dark](docs/screenshots/dark/finance-ledger.png) |
| **Tax Reporting Center** | ![Tax Center Light](docs/screenshots/light/tax-overview.png) | ![Tax Center Dark](docs/screenshots/dark/tax-overview.png) |
| **Banking & Loan Offers** | ![Banking Loans Light](docs/screenshots/light/banking-loans.png) | ![Banking Loans Dark](docs/screenshots/dark/banking-loans.png) |
| **News Center & Articles** | ![News Article Light](docs/screenshots/light/news-article.png) | ![News Article Dark](docs/screenshots/dark/news-article.png) |

---

## Dual Visual Themes

Switch live between warm editorial **Light Mode** and stepped slate-navy **Dark Mode** (*Soft Cyber Layers*) from the top bar or **Settings**.

| Screen | Light Mode | Dark Mode |
| :--- | :---: | :---: |
| **Main Menu** | ![Main Menu Light](docs/screenshots/light/main-menu.png) | ![Main Menu Dark](docs/screenshots/dark/main-menu.png) |
| **Settings** | ![Settings Light](docs/screenshots/light/settings.png) | ![Settings Dark](docs/screenshots/dark/settings.png) |

---

## Technical Overview

Verified directly from [`package.json`](package.json) and [`src-tauri/tauri.conf.json`](src-tauri/tauri.conf.json):

- **Desktop Runtime:** Tauri v2 (`@tauri-apps/api`, `@tauri-apps/cli`, Rust backend in `src-tauri/`) with Windows x64 NSIS installer and WebView2
- **Frontend:** React 19, TypeScript `~5.7.2`, Vite `6.1.0`, `lucide-react`, bundled `@fontsource/be-vietnam-pro` & `@fontsource/jetbrains-mono`
- **2.5D Rendering:** Custom HTML5 2D Canvas isometric engine (`src/office25d/`)
- **Testing & Checks:** Vitest `3.0.5`, Cargo unit tests, TypeScript strict check, and automated branding audit

---

## Installation & Development

Prerequisites: **Node.js** (18+ / 20+ recommended), **npm**, and (for desktop builds on Windows x64) **Rust** (`x86_64-pc-windows-msvc`), **Visual Studio C++ Build Tools**, and **Microsoft Edge WebView2 Runtime**.

```bash
# Install dependencies
npm install

# Run web dev server (http://localhost:5173/)
npm run dev

# Run Tauri v2 desktop app in development mode
npm run tauri:dev

# Run type checks, tests, and branding audit
npx tsc --noEmit
npm test
npm run test:rust
npm run audit:branding

# Build production bundle & Windows x64 release executable
npm run build
npm run release:win
```

---

## Evaluation Resources

- **[Complete Dual-Theme Screenshot Index (34 pairs / 68 PNGs)](docs/screenshots/SCREENSHOT_INDEX.md)**
- **[Light Theme Collection (`docs/screenshots/light/`)](docs/screenshots/light/)**
- **[Dark Theme Collection (`docs/screenshots/dark/`)](docs/screenshots/dark/)**
- **[18-Category AI Review Guide & Reviewer Prompt](docs/AI_REVIEW_GUIDE.md)**

---

## Known Limitations

- Designed for desktop landscape displays (`1280×720` to `2560×1440`); mobile portrait layouts are not targeted.
- Long-run economy balancing (e.g., multi-hundred-day market share ratios visible in `product-portfolio.png`) remains under active calibration.
- Public documentation intentionally omits internal calculation formulas, balancing constants, and raw event-generation datasets.
