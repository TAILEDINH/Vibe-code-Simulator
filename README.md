# Vibe Code Simulator

**Build and operate an AI-powered software studio — from a rented starter apartment to a multi-product 2.5D office tower.**

**Vibe Code Simulator** is an offline-first desktop management and business simulation game built with **React 19**, **TypeScript**, **HTML5 2D Canvas**, and **Tauri v2 (Rust)**. Start as a solo developer with limited cash, earn seed capital, subscribe to a fictional ecosystem of AI providers and models, research finite markets, develop and ship software products, manage live customer businesses, navigate world events, taxes, and banking, and build practical skills along the way.

> **Evaluation Package (Official Full Game):** This README and the paired **Light & Dark (`1920×1080`)** screenshot suite under [`docs/screenshots/light/`](docs/screenshots/light/) and [`docs/screenshots/dark/`](docs/screenshots/dark/) document the current Full Game codebase for independent human and AI review. See the [Screenshot Index](docs/screenshots/SCREENSHOT_INDEX.md) and [AI Review Guide](docs/AI_REVIEW_GUIDE.md).

| Light Mode (Editorial) | Dark Mode (Soft Cyber Layers) |
| :---: | :---: |
| ![Vibe Code Simulator — Main Gameplay (Light)](docs/screenshots/light/main-gameplay.png) | ![Vibe Code Simulator — Main Gameplay (Dark)](docs/screenshots/dark/main-gameplay.png) |
| *Warm editorial Light Mode over the live 2.5D starter neighborhood.* | *Stepped slate-navy Dark Mode with preserved isometric world art.* |

---

## Game Overview

In **Vibe Code Simulator**, you manage both the **maker** side of software creation and the **operator** side of running a software company:

- **Physical Space** tracks your founder's living and working progression in a 2.5D isometric neighborhood.
- **Virtual Studio & Build Studio** let you organize products across Industry Divisions and design modular 2.5D office floors on a `32×32` grid.
- **Fictional AI Ecosystem** simulates subscription vs. pay-as-you-go API economics across 13 original fictional providers, rolling session/weekly quotas, prepaid credits, and model lifecycle archiving (Active / Deprecated / Legacy Archive).
- **Dynamic Economy & World Simulation** connects finite market pools, market research, competitive positioning, corporate taxation, tiered banking, and color-coded world news events.

All AI providers, models, and workflows run **100% deterministically offline** — no external API keys are required to play.

---

## Core Gameplay Loop

1. **Fund Your Start:** Begin in a starter apartment, take shifts or freelance jobs (`jobs-and-income.png`), and manage founder energy on a unified `GameClock`.
2. **Acquire AI Capacity:** Choose fictional AI providers, monthly plans, or prepaid pay-as-you-go API accounts (`ai-providers-accounts.png`) and select/compare models across lifecycle states (`ai-model-catalog.png`).
3. **Research & Scope:** Select a product category and run category-integrated **Market Research** (`market-research.png`) to inspect demand and opportunity before starting development (`project-creation.png`).
4. **Build & Ship Products:** Orchestrate multi-stage development workflows with specialized agent roles, approval gates, QA scoring, and token cost accounting.
5. **Operate & Optimize:** Monitor delivered products from the simplified **Product Detail** dashboard (`product-detail.png`), respond to customer reviews (`product-reviews-quality.png`), manage autonomous **AI Operations** (`product-ai-operations.png`), and audit cash flow, renewals, and conversion in **Business Reports** (`business-report-financials.png`).
6. **Grow the Business:** Handle progressive taxes (`tax-overview.png`), evaluate tiered bank loans (`banking-overview.png`), react to dynamic world news (`news-center.png`), expand your 2.5D studio (`virtual-studio.png`, `virtual-office-floor.png`), and level up through 5 practical **Skill Academies** (`academy-overview.png`).

---

## Major Game Systems

| System | Status | What Players Do | Representative View |
| :--- | :---: | :--- | :--- |
| **Main Menu, HUD & Dual Themes** | Implemented | Manage studio identity, balance, clock speeds, objective tracker, dismissible top-right news briefing, and Light/Dark theme switching | [Light](docs/screenshots/light/main-gameplay.png) · [Dark](docs/screenshots/dark/main-gameplay.png) |
| **Physical Space & Starter Jobs** | Implemented | Live 2.5D isometric apartment & neighborhood with ambient pedestrians/vehicles and income gigs | [Light](docs/screenshots/light/jobs-and-income.png) · [Dark](docs/screenshots/dark/jobs-and-income.png) |
| **Vibe Studio Hierarchy & 2.5D Office** | Implemented | Organize products by Industry Division (Root → Division → Product Studio) and expand 42nd-floor workspaces | [Root](docs/screenshots/dark/virtual-studio.png) · [Floor](docs/screenshots/dark/virtual-office-floor.png) |
| **Build Studio (`32×32` Grid)** | Implemented | Draw rooms, place walls/doors/windows, and furnish workstations from a categorized catalog | [Light](docs/screenshots/light/build-studio.png) · [Dark](docs/screenshots/dark/build-studio.png) |
| **AI Provider Store & Model Lifecycle** | Implemented | Manage 13 fictional providers, subscriptions/API credits, and Active/Deprecated/Legacy Archive model states | [Providers](docs/screenshots/dark/ai-providers-accounts.png) · [Catalog](docs/screenshots/dark/ai-model-catalog.png) |
| **Project Creation & Market Research** | Implemented | Select product categories, run pre-project market research, and configure project scope | [Research](docs/screenshots/light/market-research.png) · [Setup](docs/screenshots/dark/project-creation.png) |
| **Product Portfolio & Simplified Detail** | Implemented | View 4 executive KPIs, 5 above-the-fold tabs, overflow `⋯` archive menu, reviews, versions, and specs | [Light](docs/screenshots/light/product-detail.png) · [Dark](docs/screenshots/dark/product-detail.png) |
| **Autonomous Product AI Operations** | Implemented | Configure post-launch operational teams, budgets, and human-in-the-loop task approvals | [Light](docs/screenshots/light/product-ai-operations.png) · [Dark](docs/screenshots/dark/product-ai-operations.png) |
| **Business Reports & Strategy Simulator** | Implemented | Inspect rolling 15d/30d renewals, Monthly/Quarterly/Yearly cash inflows, conversion vs. actual cost (with stable fixed-height info rows), and strategy forecasts | [Actuals](docs/screenshots/dark/business-report-financials.png) · [Simulator](docs/screenshots/light/business-strategy-simulator.png) |
| **Finance Center, Tax & Banking** | Implemented | Audit ledger transactions, manage progressive corporate tax brackets and Auto Tax Reserve, and evaluate 5 tiered banks | [Tax](docs/screenshots/dark/tax-overview.png) · [Banking](docs/screenshots/light/banking-overview.png) |
| **Dynamic World & Economy News** | Implemented | Follow 16 color-coded world/economy categories, World Timeline, AI Release Calendar, and dismissible HUD notifications | [Light](docs/screenshots/light/news-center.png) · [Dark](docs/screenshots/dark/news-center.png) |
| **Five Practical Skill Academies** | Implemented | Complete 42 lessons across Design, Technical, Product, Business, and AI tracks plus 6 interactive labs and 15 bilingual explainer videos | [Light](docs/screenshots/light/academy-overview.png) · [Dark](docs/screenshots/dark/academy-overview.png) |
| **Settings, Saves & Localization** | Implemented | Configure Light/Dark theme, UI scale, audio, multi-slot saves, keyboard shortcuts, and English/Vietnamese localization | [Light](docs/screenshots/light/settings.png) · [Dark](docs/screenshots/dark/settings.png) |

---

## Visual Design & Dual Themes

The interface pairs two cohesive themes toggled live from the top bar or Settings:

- **Light Mode:** Warm cream and soft beige surfaces with sage-green primary actions and dark slate typography.
- **Dark Mode (*Soft Cyber Layers*):** Stepped slate-navy translucent glass panels with restrained cyan/emerald/violet semantic accents while preserving the isometric world art.

### Curated Paired Gallery

| Screen | Light Mode | Dark Mode |
| :--- | :---: | :---: |
| **Simplified Product Detail** | ![Product Detail Light](docs/screenshots/light/product-detail.png) | ![Product Detail Dark](docs/screenshots/dark/product-detail.png) |
| **Product Business Report** | ![Business Report Light](docs/screenshots/light/business-report-financials.png) | ![Business Report Dark](docs/screenshots/dark/business-report-financials.png) |
| **Tax Reporting Center** | ![Tax Center Light](docs/screenshots/light/tax-overview.png) | ![Tax Center Dark](docs/screenshots/dark/tax-overview.png) |
| **Banking Center** | ![Banking Center Light](docs/screenshots/light/banking-overview.png) | ![Banking Center Dark](docs/screenshots/dark/banking-overview.png) |
| **World & Economy News Center** | ![News Center Light](docs/screenshots/light/news-center.png) | ![News Center Dark](docs/screenshots/dark/news-center.png) |
| **Five Skill Academies** | ![Academy Light](docs/screenshots/light/academy-overview.png) | ![Academy Dark](docs/screenshots/dark/academy-overview.png) |

For all **24 paired Light/Dark screenshots (48 PNGs)**, see the [Screenshot Index](docs/screenshots/SCREENSHOT_INDEX.md), or browse [`docs/screenshots/light/`](docs/screenshots/light/) and [`docs/screenshots/dark/`](docs/screenshots/dark/) directly.

---

## Technology Stack

Verified directly from [`package.json`](package.json) and [`src-tauri/tauri.conf.json`](src-tauri/tauri.conf.json):

- **Frontend & UI:** React `19`, TypeScript `~5.7.2`, Vite `6.1.0`, `lucide-react`, bundled `@fontsource/be-vietnam-pro` & `@fontsource/jetbrains-mono`
- **2.5D Isometric Engine:** Custom HTML5 2D Canvas renderer (`src/office25d/`)
- **Desktop Runtime & Packaging:** Tauri v2 (`@tauri-apps/api`, `@tauri-apps/cli`, Rust backend in `src-tauri/`) targeting Windows x64 NSIS installers and WebView2
- **Testing & Quality:** Vitest `3.0.5`, Cargo unit tests (`npm run test:rust`), TypeScript strict check (`tsc --noEmit`), and automated branding audit (`scripts/audit-branding.mjs`)

---

## Running & Building the Project

### Prerequisites
- **Node.js** (18+ / 20+ recommended) and **npm**
- **Rust** (`x86_64-pc-windows-msvc` stable toolchain) + **Visual Studio C++ Build Tools** (for Tauri desktop builds)
- **Windows x64** with **Microsoft Edge WebView2 Runtime** (embedded bootstrapper configured for NSIS)

### Commands
```bash
# Install dependencies
npm install

# Web development server (http://localhost:5173/)
npm run dev

# Desktop development window (Tauri v2)
npm run tauri:dev

# Type check, unit tests, Rust tests & branding audit
npx tsc --noEmit
npm test
npm run test:rust
npm run audit:branding

# Production web bundle & Windows x64 release executable
npm run build
npm run audit:branding -- --check-dist
npm run release:win
```

Canonical Windows x64 output: `release/Vibe Code Simulator.exe` (generated locally by `npm run release:win`; not committed to Git).

---

## Verified Controls & Keyboard Shortcuts

Verified from [`src/core/shortcuts/registry.ts`](src/core/shortcuts/registry.ts) (customizable in **Settings → Controls**):

| Shortcut | Action | Scope |
| :--- | :--- | :--- |
| `Escape` | Close topmost modal / panel / drawer | Global |
| `F1` | Open Guide Center | Global |
| `Ctrl+,` | Open Settings | Global |
| `F` | Open Finance Center & Cash Ledger | Gameplay |
| `Alt+1` – `Alt+6` | Switch bottom dock windows (`Jobs`, `Build`, `Products`, `AI & Ops`, `Studio`, `Academy`) | Gameplay |
| `Space` | Toggle simulation pause / resume | Gameplay |
| `ArrowLeft` / `ArrowRight` / `Home` / `End` / `Escape` | Step / pin / clear selected column in focused Business Report charts | Focused Chart |

---

## Evaluation Resources

- **[Screenshot Index (24 Light/Dark pairs)](docs/screenshots/SCREENSHOT_INDEX.md)**
- **[Light Theme Screenshots (`docs/screenshots/light/`)](docs/screenshots/light/)**
- **[Dark Theme Screenshots (`docs/screenshots/dark/`)](docs/screenshots/dark/)**
- **[AI Review Guide & Copy-Ready Reviewer Prompt](docs/AI_REVIEW_GUIDE.md)**
- **[Developer & Architecture Guide](docs/PROJECT_GUIDE.md)**

---

## Current Limitations

- **Desktop-first layout:** Designed for landscape desktop viewports (`1280×720` to `2560×1440`); mobile portrait layouts are not targeted.
- **Active development & balancing:** Advanced economy calibration (e.g., long-run market share ratios after 300+ simulated days visible in `product-portfolio.png`) and visual polish remain under active iteration.
- **Automated browser capture notes:** Screenshots in this package were captured from a sanitized English (`en-US` / USD) evaluation copy of a real Day-306+ save. Some older historical screenshots remain directly inside `docs/screenshots/` for archival context.
- **No public roadmap or private credentials:** Internal balancing tables, event-generation rules, and private saves are intentionally excluded from this public documentation package.
