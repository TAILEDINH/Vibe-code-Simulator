# Vibe Code Simulator

**Build an autonomous AI software studio from a rented starter apartment to a 42nd-floor multi-product Vibe Studio.**

**Vibe Code Simulator** is a 2.5D isometric desktop management simulation game built with React, TypeScript, HTML5 Canvas, and Tauri v2 (Rust). Start as a solo developer with `$120`, earn seed capital, subscribe to a fictional ecosystem of AI providers and models, design modular 2.5D virtual offices for AI agents, ship software products through a 10-stage development pipeline, operate live products, and learn practical engineering, design, product, business, and AI skills along the way.

> **Consolidated Full Game Baseline:** This repository (`integration/demo-to-full-game`) is the primary active **Full Game** workspace, consolidating all verified Demo Edition improvements (dual-time clock & time-lapse, AI billing & credit overages, negative-balance financial distress, product feedback & iteration loops, 2.5D ambient traffic, 15 locales & multi-currency, interactive Visual Guide, and Tauri v2 security hardening) while preserving the complete Full Game catalog and progression. See [docs/DEMO_TO_FULL_GAME_MIGRATION.md](docs/DEMO_TO_FULL_GAME_MIGRATION.md).

| Light Mode | Dark Mode (Soft Cyber Layers) |
| :---: | :---: |
| ![Vibe Code Simulator — Main Menu (Light Mode)](docs/screenshots/main-menu.png) | ![Vibe Code Simulator — Main Menu (Dark Mode)](docs/screenshots/main-menu-dark.png) |
| *Warm editorial Light Mode over the live 2.5D isometric starter neighborhood.* | *Soft Cyber Layers Dark Mode with full-contrast HUD and preserved isometric world art.* |

---

## Core Gameplay Loop

1. **Earn Seed Capital in Physical Space:** Start in a tiny rented apartment (`$120` cash), take shifts or freelance gigs, and manage energy on a unified `GameClock` across 7 physical progression stages.
2. **Subscribe to AI Providers & Manage Quotas:** Allocate funds across **13 fictional AI providers** and **22 subscription / pay-as-you-go API plans** spanning **74 models**. Balance 5-hour rolling session pools, weekly token pools, concurrency limits, prepaid API credits, and automatic **AI Router** failover.
3. **Design Your 2.5D Virtual Studio:** Expand across a 3-level hierarchy (**Vibe Studio Root → Industry Divisions → 2.5D Product Studios**) and switch into **Build Studio** to draw rooms, place walls/doors/windows, and furnish workstations on a 32×32 isometric grid.
4. **Orchestrate Multi-Agent Development:** Configure product vision, target audience, core features, AI team roles, and model selection, then run a 10-stage pipeline with human approval gates, defect fixing, and per-stage token accounting.
5. **Operate Live Products & Audit Cash Flow:** Launch products, review live customer ratings, test pricing/monetization scenarios in the **Business Strategy Simulator**, coordinate autonomous teams in **Company Chat**, and audit every dollar in the **Finance Center & Cash Ledger**.
6. **Learn Practical Skills:** Complete **42 interactive lessons** across 5 Skill Academies, **6 Interactive Labs**, and **15 offline bilingual explainer videos** that grant permanent studio bonuses.

---

## Studio & World Systems

### Physical Space vs. Virtual Studio & Build Studio

The game separates your founder's real-world living progression (**Physical Space**, 7 stages) from your digital company (**Vibe Studio**, a 42nd-floor 2.5D isometric office tower).

| Physical Space (Starter Apartment & Neighborhood) | Vibe Studio Root (Industry Divisions) |
| :---: | :---: |
| ![Physical Space Starter Room](docs/screenshots/physical-space.png) | ![Vibe Studio Hierarchy Root](docs/screenshots/vibe-studio-hierarchy.png) |
| *Live 2.5D neighborhood with pedestrian/vehicle ambient simulation and bottom HUD dock.* | *Level 1 organization view grouping products and active studios by Industry Division.* |

| Level 3: 2.5D Product Studio | Build Studio (32×32 Isometric Designer) |
| :---: | :---: |
| ![Virtual Studio 2.5D Office](docs/screenshots/virtual-studio.png) | ![Build Studio Object Catalog](docs/screenshots/build-studio.png) |
| *Expandable 42nd-floor glass office tower with animated robot staff and room labels.* | *6-category tool rail, room drawing, wall/door/window placement, and searchable furniture catalog.* |

---

## Fictional AI Provider Ecosystem & Model Catalog

Vibe Code Simulator simulates AI infrastructure economics completely offline with a 100% fictional provider and model ecosystem:

- **13 Selectable Providers** (including **AetherMind Labs**, **Veridian Research**, **Solstice AI**, **Kestrel Compute**, **Valkyrie Systems**, **Boreal Labs**, **Cinder Cloud**, **Nocturne AI**, **JadeMatrix**, **Polyrhythm AI**, **OpenHerd Compute**, **Tessera Logic**, and **Switchboard Mesh**) plus **14 model developers** and **19 serving platforms**.
- **74 Data-Driven Models** with distinct context windows, input/cached/output pricing, RPM/TPM limits, vision/audio/tool capabilities, and coding/reasoning/speed/writing/research ratings.
- **Account & Quota Engine:** 5-hour rolling session windows, Monday `00:00` weekly resets, prepaid API credit balances, monthly spending caps, and policy-based **AI Router** failover.

| Provider Store & Active Accounts | 74-Model Catalog & Side-by-Side Comparison |
| :---: | :---: |
| ![AI Provider Store and Accounts](docs/screenshots/provider-selection.png) | ![AI Model Catalog and Comparison](docs/screenshots/model-selection.png) |
| *Compare monthly fixed subscriptions vs. prepaid pay-as-you-go API accounts.* | *Filter 74 models by developer, modality, or task rank and compare specs side by side.* |

---

## Multi-Agent Development, Company Chat & Business Simulation

### Product Development & 10-Stage Orchestrator

Configure projects with structured target audiences, feature scopes, and a **Compact Horizontal AI Setup (Provider → Account → Model)**, then watch specialized agents execute through 10 stages with human-in-the-loop approval gates and live terminal/code logs.

| Project Setup & AI Configuration | 10-Stage Live Execution & Token Breakdown |
| :---: | :---: |
| ![Project Creation and AI Setup](docs/screenshots/project-creation.png) | ![Active Multi-Agent Workflow](docs/screenshots/project-workflow.png) |
| *Select Provider, Account, Model, and Agent Team with preflight token estimates.* | *Live stage progress, terminal/build logs, code artifacts, and token/cost accounting.* |

### Company Chat, Product Portfolio & Finance Center

Communicate directly with department agents in **Company Chat**, track delivered products in **Products**, and audit every inflow and outflow in the **Finance Center & Cash Ledger**.

| Company Group Chat | Finance Center & Cash Ledger |
| :---: | :---: |
| ![Company Group Chat Drawer](docs/screenshots/company-chat.png) | ![Finance Center and Cash Ledger](docs/screenshots/finance-ledger.png) |
| *Agent handoffs, approval alerts, live product overview, and CEO directives.* | *Reconciled cash balance, P&L tabs, category filters, and prepaid API memo tracking.* |

| New Studio Setup | Delivered Products Portfolio |
| :---: | :---: |
| ![New Game Setup Modal](docs/screenshots/new-game-dialog.png) | ![Products Portfolio](docs/screenshots/products-portfolio.png) |
| *Customize studio name, save slot, and starting simulation speed.* | *Manage shipped products, user ratings, upgrades, and autonomous operations.* |

---

## Five Practical Skill Academies & Offline Media

Learning is driven by active participation—no passive wait timers:

- **5 Skill Academies:** Design Skills, Technical Skills, Product Skills, Business Skills, and AI Skills (**42 lessons** total).
- **6 Interactive Labs** & **15 Offline Explainer Videos** with synchronized English and Vietnamese dynamic subtitles (`.vtt` + `.meta.json`).
- **Mistake-Driven Recommendations:** Project rework or high-cost runs recommend targeted lessons that grant permanent UI, Debugging, Scope, Business, and AI Prompt bonuses.

| 5-Academy Learning Hub | Interactive Lesson & Bundled Video Player |
| :---: | :---: |
| ![Five Skill Academies Hub](docs/screenshots/ai-academy.png) | ![Academy Lesson Video Player](docs/screenshots/academy-lesson-video.png) |
| *Track mastery across 5 disciplines with spaced review and mistake recommendations.* | *Bundled offline MP4 player with kinetic EN/VI subtitles, chapters, and exercises.* |

---

## Technology Stack

- **Frontend & UI:** React 19, TypeScript (~5.7), Vite 6.1, Lucide Icons, bundled `@fontsource/be-vietnam-pro` & `@fontsource/jetbrains-mono`
- **2.5D Isometric Renderer:** Custom HTML5 2D Canvas engine (`src/office25d/`) with Kenney CC0 isometric sprite atlases and procedural characters/lighting
- **Desktop Runtime & Packaging:** Tauri v2 (`src-tauri/` Rust host + Microsoft Edge WebView2) with NSIS Windows x64 installer, atomic `.tmp`/`.bak` save storage, non-destructive Electron save migration, and dynamic Steamworks integration (`steam_api64.dll` optional at runtime)
- **Testing & Quality:** Vitest 3.0 (`vitest run`), Cargo unit tests (`npm run test:rust`), TypeScript strict checking (`tsc --noEmit`), and automated branding audit (`scripts/audit-branding.mjs`)

---

## Project Structure

```text
├── build/                      # Source application icons (icon.ico, icon.png)
├── docs/
│   ├── PROJECT_GUIDE.md        # Developer & architecture reference guide
│   ├── TAURI_MIGRATION_REPORT.md # Electron -> Tauri v2 migration & benchmark report
│   └── screenshots/            # Current in-game screenshots (incl. tauri/tauri_main_menu.png)
├── public/
│   ├── academy/                # Bundled offline MP4 videos, VTT subtitles, posters & storyboards
│   ├── assets/                 # 2.5D isometric sprites & upgrade illustrations
│   └── audio/                  # 4 original soundtrack themes, ambient beds & 33 SFX
├── scripts/
│   ├── audit-branding.mjs      # Automated branding & raw-ID regression audit
│   └── ...                     # Icon, audio, video & acceptance test scripts
├── src/
│   ├── components/             # React UI components (menus, HUD, modals, visual cards)
│   ├── config/balance.ts       # Centralized tunable economy & progression constants
│   ├── core/                   # Modular simulation domains (ai, academy, agents, chat, clock,
│   │                           #   errors, finance, guide, office, operations, products, projects, skills)
│   ├── data/                   # Static catalogs (jobs, upgrades, worldProgression, ideas, courses)
│   ├── engine/                 # Top-level simulation loop, objectives, storage & multi-slot saveManager
│   ├── i18n/                   # Full English (en.ts) & Vietnamese (vi.ts) localization
│   ├── office25d/              # 2.5D isometric projection, camera, ambient sim & canvas renderers
│   ├── platform/               # Tauri v2 desktop bridge, cache hydration & Steamworks TS adapter
│   └── theme/                  # Light Mode & Dark Mode (Soft Cyber Layers) design tokens
├── src-tauri/                  # Tauri v2 Rust backend (atomic storage, migration, window ops, Steamworks)
├── index.html
├── package.json
└── vite.config.ts
```

---

## How to Run, Test, and Build

### Prerequisites
- **Node.js** (18+ / 20+ recommended) and **npm**
- **Rust** (`x86_64-pc-windows-msvc` stable toolchain) and **Visual Studio C++ Build Tools**
- **Windows x64** with **Microsoft Edge WebView2 Runtime** (embedded bootstrapper included in installer)

### Development
```bash
npm install
npm run tauri:dev
```
Or run only the web dev server (`npm run dev`) at `http://localhost:5173/`.

### Verification & Automated Audits
```bash
npx tsc --noEmit                         # TypeScript strict check
npm test                                 # Run Vitest unit & integration suites
npm run test:rust                        # Run Rust storage & Steamworks unit tests
npm run audit:branding                   # Verify zero real-world AI brands or raw ID leaks
```

### Production Build, Windows Release & Steam Packaging
```bash
# Full Game
npm run build                            # Build production dist/ bundle
npm run tauri:build                      # Build Windows x64 Full Game EXE & NSIS Setup
npm run audit:branding -- --check-dist   # Verify dist/ bundle cleanliness

# Demo Edition (isolated app identity & save namespace)
npm run build:demo                       # Build Demo dist-demo/ bundle
npm run tauri:build:demo                 # Build Windows x64 Demo EXE & NSIS Setup
```

### Full Game vs. Demo Edition
| Aspect | Full Game (`com.aifactory.simulator`) | Demo Edition (`com.aifactory.simulator.demo`) |
|---|---|---|
| **Product Categories** | All 10 categories (incl. Desktop, Games, Automation) | **Website** & **Mobile App** (others marked `UNAVAILABLE IN DEMO`) |
| **Product Limit** | Unlimited | **2 universal product slots** (any mix of Website / Mobile App) |
| **AI Providers & Models** | All 13 providers / 74 models | **3 starter providers** playable + 4 locked teaser (`UNAVAILABLE IN DEMO`) |
| **AI Router Automation** | Unlockable | Locked (`UNAVAILABLE IN DEMO`; manual switching works) |
| **AI Academy** | All 5 tracks / 42 lessons | **10 curated lessons** (2 per track) playable |
| **World & Operations** | Stages 0–7 & Autonomous Product Ops | Stages 0–1; Stages 2–7 & Ops `UNAVAILABLE IN DEMO` |
| **Save Directory** | `%APPDATA%\com.aifactory.simulator\saves\` | `%APPDATA%\com.aifactory.simulator.demo\saves\` |

Windows build outputs:
- Full Game: `release/Vibe-Code-Simulator-Tauri-Windows/` (`Vibe Code Simulator.exe`, `Vibe-Code-Simulator-Tauri-Setup.exe`)
- Demo Edition: `release/Vibe-Code-Simulator-Demo-Windows/` (`Vibe Code Simulator Demo.exe`, `Vibe-Code-Simulator-Demo-Setup.exe`)

---

## Developer Documentation & Status

- **Architecture & Developer Reference:** See [docs/PROJECT_GUIDE.md](docs/PROJECT_GUIDE.md) for module responsibilities, source-of-truth file tables, data flows, and persistence details.
- **Demo Design & Validation:** See [docs/DEMO_DESIGN.md](docs/DEMO_DESIGN.md), [docs/DEMO_VALIDATION_REPORT.md](docs/DEMO_VALIDATION_REPORT.md), and [docs/screenshots/demo/demo_main_menu.png](docs/screenshots/demo/demo_main_menu.png).
- **Tauri Migration & Benchmark Report:** See [docs/TAURI_MIGRATION_REPORT.md](docs/TAURI_MIGRATION_REPORT.md) and [docs/screenshots/tauri/tauri_main_menu.png](docs/screenshots/tauri/tauri_main_menu.png).
- **Current Status:** Offline-first Windows desktop & web build (`v1.4.0` Studio Edition / save schema `v14`). All AI providers, models, token metering, and agent workflows run deterministically offline without external API keys.
- **Known Limitations:** Designed for desktop landscape viewports (`1280×720` to `2560×1440`); mobile portrait layouts are not targeted. Note that some legacy unit tests in `src/i18n/__tests__/` and `src/office25d/__tests__/worldBackdropAlignment.test.ts` reflect pre-rebalance fixture expectations.
