# Vibe Code Simulator — Keyboard Control Validation Report

## Scope & Edition Verification

- **Repository / Target:** `vibe-code-simulator-demo` (Demo Edition, `VITE_APP_EDITION=demo`)
- **Validation Focus:** Centralized keyboard shortcut architecture, required GameClock controls, prioritized Escape stack, contextual screen isolation, text-input & IME safety, Settings → Controls remapping/persistence, 15-locale coverage, Demo Edition restriction integrity, production Demo build, and live dev server availability.

---

## Automated Validation Results

### 1. Shortcut, GameClock, Demo & 15-Locale UI Suites (`vitest run`)

Command executed:
```bash
npm --prefix vibe-code-simulator-demo test -- \
  src/core/shortcuts/ \
  src/core/clock/ \
  src/core/demo/ \
  src/i18n/__tests__/uiRenderSmoke.test.ts \
  src/core/__tests__/uiSimplification.test.ts
```

**Result:** **7 / 7 test files passed — 83 / 83 tests passed**

| Suite | Tests | Status | Key Coverage |
|---|---|---|---|
| `src/core/shortcuts/__tests__/shortcutSystem.test.ts` | 17 | Passed | GameClock (`Space` pause memory for `0.5×`/`1×`/`2×`/`4×`, `1`/`2`/`3`/`Shift+1` resume-on-speed, zero direct `simEpochMs` mutation); prioritized `Escape` stack (`470 > 460 > 400 > 340 > 200`); `F1`/`Ctrl+,`; native `Tab`/`Shift+Tab`/`Enter` preservation; `world_viewport`, `project_workspace`, `ai_panel`, `academy_video` focus preemption (`Space`/`←`/`→`/`Home`/`M`/`C`); `<input>`/`<textarea>`/`contenteditable` & IME safety; repeat guards; zero default conflicts; protected combo blocking & conflict detection; disable optional shortcut & `AppSettings` restart persistence; 15-locale completeness; `SettingsModal` SSR render; idempotent `install()`; Demo Edition safety guardrails. |
| `src/core/clock/__tests__/gameClock.test.ts` | 6 | Passed | Authoritative `GameClock` monotonic advancement, speed multipliers, pause/resume behavior. |
| `src/core/demo/__tests__/demoEdition.test.ts` | 9 | Passed | Demo Edition flags, AI Router lock, category restrictions, 2-product cap. |
| `src/core/demo/__tests__/demoApiClockSleep.test.ts` | 39 | Passed | Demo clock, API quotas, sleep cycle consistency. |
| `src/core/demo/__tests__/demoBalanceSimulation.test.ts` | 2 | Passed | Full 5-scenario × 3-speed-profile balance reconciliation (unchanged by shortcut integration). |
| `src/i18n/__tests__/uiRenderSmoke.test.ts` | 3 | Passed | Full UI SSR render across all 15 supported locales including updated `SettingsModal`, `TopBar`, `BottomToolbar`, `TimeStatusHud`, `MainMenuScreen`, and `PauseMenuModal`. |
| `src/core/__tests__/uiSimplification.test.ts` | 7 | Passed | UI simplification invariants preserved without HUD clutter. |

### 2. Branding & Demo Compliance Audit

Command executed:
```bash
npm --prefix vibe-code-simulator-demo run audit:branding
```

**Result:** `BRANDING AUDIT PASSED (providers checked: 13, checkDist: false).`

### 3. Production Demo Build & Static Check (`build:demo` / TypeScript + Vite)

- Verified via `compile_applet` and `lint_applet` (`npm --prefix vibe-code-simulator-demo run build:demo`): clean TypeScript compilation and Vite production bundle build with zero errors.

### 4. Live Application Server Verification

- Verified live Vite dev server on `http://127.0.0.1:3000/` returns HTTP `200`.

---

## Environment & Manual Desktop Notes

- **Container Environment:** Executed in a headless Linux workspace container. Automated Vitest suites, TypeScript compilation, Vite Demo bundling, branding audits, and HTTP server checks ran directly and passed.
- **Native Windows Tauri / Interactive WebView QA:** Native Tauri desktop binary packaging (`cargo tauri build`) and interactive physical-keyboard visual QA inside a live desktop window should be performed on the Windows target host to confirm OS-level IME candidates and hardware keyboard layouts alongside the automated verification above.
