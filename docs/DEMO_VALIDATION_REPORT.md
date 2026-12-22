# Vibe Code Simulator — Refined Demo Validation Report

## 1. What Changed in This Refinement
- **Two *Successful Launches* Limit (Replacing Creation-Time Slot Burn):** Updated `src/core/demo/demoConfig.ts` and `src/engine/simulation.ts` so failed or abandoned projects do not consume one of the 2 allowed Demo product launches. Replaced creation-time slot burning with a 1 active development project cap (`DEMO_MAX_CONCURRENT_PROJECTS = 1`) + persisted `launchedProductIds` reconciled on every save load.
- **Guided Objectives Mapped to Demo Arc:** Updated `src/engine/objectives.ts` and `src/components/ObjectiveTracker.tsx` so Demo Mode follows a concise 6-step progression (`Start → AI Account → Product #1 → Marketing/Academy → Product #2 → Demo Complete`), while leaving Full Game objectives untouched.
- **Authentic Copy & Ending Tone:** Updated `StudioProjectsPanel.tsx`, `TopBar.tsx`, and `DemoEndingModal.tsx` (`"You have built your first two products. This is only the beginning."`).

## 2. Retained Existing Systems
- Genuine multi-stage product development lifecycle (planning, UI/UX, implementation, QA testing/bug fixing, release prep, HITL gates).
- Real token consumption, 5h/weekly quota pools, model capability/pricing differences, Business Strategy Simulator, Marketing campaigns, User Reviews, Financial Ledger, and multi-slot atomic Tauri save/backup storage.
- Physical Space Stages 0–1, Build Studio / Virtual Studio preview, and 39 bundled local fonts + offline MP4/VTT Academy videos + audio SFX.

## 3. Restricted or Hidden Systems
- **Product Categories:** Only `website` and `mobile_app` are playable; the other 8 categories remain visible with disabled/blurred styling and `UNAVAILABLE IN DEMO`.
- **AI Ecosystem:** 3 starter providers (`openai`, `anthropic`, `google`) playable; 4 teaser providers (`deepseek`, `xai`, `mistral`, `alibaba_qwen`) shown with `UNAVAILABLE IN DEMO`; 6 specialty providers reserved for Full Game.
- **AI Router:** Locked (`UNAVAILABLE IN DEMO`) across UI and `simulation.ts`.
- **AI Academy:** 10 self-contained lessons (2 per track) playable; remaining 32 lessons locked with `UNAVAILABLE IN DEMO`.
- **Expansion & Ops:** World Stages 2–7 and Autonomous Product Operations Center locked (`UNAVAILABLE IN DEMO`).

## 4. Demo-Only Mechanisms Added
- `src/core/demo/demoConfig.ts` (compile-time `VITE_APP_EDITION=demo` gate, category/provider/lesson/stage guards, `getDemoLaunchesCompleted`, `getDemoActiveProjectCount`, `normalizeDemoStateOnLoad`).
- `src-tauri/tauri.demo.conf.json` (`com.aifactory.simulator.demo`) + `src-tauri/src/storage.rs` identifier check skipping Electron save migration in Demo.
- `src/components/DemoEndingModal.tsx` (post-2nd-launch recap, Full Game preview, `WISHLIST ON STEAM`).

## 5. How the Two-Successful-Launch Limit Works
1. Only 1 active project (`studioProjects` in progress or `activeProject`) can run at a time in Demo.
2. Abandoning or cancelling an unsuccessful project preserves spent money/tokens/energy and leaves `launchedProductIds` unchanged.
3. Completing and delivering a non-upgrade product appends its `productId` to `demoState.launchedProductIds`.
4. When `launchedProductIds.length >= 2`, `demoCompleted` becomes `true`, triggering `DemoEndingModal` and blocking all new product creation and version upgrades (even across save/reload/restart) while keeping completed products and reports readable.

## 6. Verification Results
- **TypeScript (`npx.cmd tsc --noEmit`):** Passed (0 errors).
- **Vitest (`src/core/demo/__tests__/demoEdition.test.ts`, `tauriAdapter.test.ts`, `desktopStorage.test.ts`):** **11/11 passed**, validating:
  - Full Game preservation when Demo flag is OFF.
  - `website` & `mobile_app` playable; all 8 other categories blocked.
  - 1 active project at a time enforced; cancelled/failed projects do not consume a launch; spent resources remain spent.
  - `website + website`, `mobile_app + mobile_app`, and `website + mobile_app` all launch 2 products, trigger `demoCompleted = true`, and block 3rd product creation & version upgrades after reload.
  - Guided Objectives (`getCurrentObjective`) step cleanly `1/6` → `6/6`.
  - Locked providers, locked AI Router, 10 curated Academy lessons (0 missing prerequisites), World Stages 2–7, and Product Operations enforced.
- **Rust Unit Tests (`npm.cmd run test:rust`):** **5/5 passed** (including `demo_identifier_skips_electron_migration`).
- **Live Packaged `Vibe Code Simulator Demo.exe` (`--tauri-audit`):** Passed (`ok: true`, `appEdition: "demo"`, `demoBadgeFound: true`, `errors: []`, 60.0 FPS Physical Space & Build Studio, offline MP4 `22.434s` + WebVTT + audio verified, and `.electron_migration_v1.json` confirmed `False` for save isolation).
- **Full Game Build & Branding Audit (`npm.cmd run build` + `npm.cmd run audit:branding -- --check-dist`):** Passed (`13` providers).

## 7. Playtime Observation
- Real-time manual playthrough was not timed end-to-end; programmatic lifecycle verification (`demoEdition.test.ts`) validated the complete 2-product pipeline and Guided Objectives transitions, while live `.exe` startup/rendering/media were verified via `--tauri-audit`.

## 8. Known Issues & Remaining Configuration
- **`VITE_STEAM_STORE_URL`:** Currently unset (`""`). Build Demo with `$env:VITE_STEAM_STORE_URL="https://store.steampowered.com/app/<APP_ID>/"` to enable the live Steam Store link on `WISHLIST ON STEAM`.
- **Demo Steam AppID & `steam_api64.dll`:** Supply your dedicated Demo AppID in Steamworks and copy Valve's `steam_api64.dll` into `release/Vibe-Code-Simulator-Demo-Windows/steam-depot/` before Steam upload.

## 9. Build Output Paths & Actual Package Sizes

| Edition | Branch / Commit | Standalone EXE | NSIS Setup Installer |
|---|---|---|---|
| **Full Game** | `migration/tauri-v2` (`641721a`) | `release/Vibe-Code-Simulator-Tauri-Windows/steam-depot/Vibe Code Simulator.exe` (`69.80 MiB` / `73,188,352` bytes) | `release/Vibe-Code-Simulator-Tauri-Windows/Vibe-Code-Simulator-Tauri-Setup.exe` (`65.62 MiB` / `68,804,403` bytes) |
| **Demo Edition** | `demo/final-edition` | `release/Vibe-Code-Simulator-Demo-Windows/steam-depot/Vibe Code Simulator Demo.exe` (`69.80 MiB` / `73,195,008` bytes) | `release/Vibe-Code-Simulator-Demo-Windows/Vibe-Code-Simulator-Demo-Setup.exe` (`65.62 MiB` / `68,811,535` bytes) |

## 10. Full Game Independence Confirmation
- Full Game `dist/` builds cleanly with zero Demo restrictions, `migration/tauri-v2` (`641721a`) retains the complete Full Game desktop build, and Demo uses isolated identifier `com.aifactory.simulator.demo` and save path `%APPDATA%\com.aifactory.simulator.demo\saves\`.
