# Vibe Code Simulator — Electron to Tauri v2 Migration Report

**Branch:** `migration/tauri-v2` (Electron baseline preserved on `main` at commit `f343ed5`)  
**Target Platform:** Windows x64 (`x86_64-pc-windows-msvc`)  
**Date:** 2026-12-16

---

## 1. Original Electron Architecture

- **Runtime:** Electron `45.6.1` + `electron-builder` `26.18.0`, packaging `dist/` (`65.17 MB`), `electron/main.cjs` (`2,129` lines), and `electron/preload.cjs` (`41` lines) into an ASAR archive.
- **Asset Serving:** Custom privileged `app://aifactory/` protocol in `electron/main.cjs` mapping URLs to `dist/`.
- **IPC Bridges (`electron/preload.cjs`):** Exposed 4 `window.*` globals (`window.desktopStorage`, `window.desktopSaveSlots`, `window.desktopSettings`, `window.desktopInfo`) backed by 18 synchronous (`ipcRenderer.sendSync`) and asynchronous (`ipcRenderer.invoke` / `ipcRenderer.send`) IPC channels.
- **Process Footprint:** 5 processes (Main, Renderer, GPU, Utility/Network, Crashpad) consuming `470.4–493.5 MB` RAM at idle.

---

## 2. New Tauri Architecture

- **Runtime:** Tauri v2 (`tauri 2.13.1`, `wry 0.58.2`, `tao 0.38.0`) compiled with Rust `1.100.1` (`x86_64-pc-windows-msvc`) + Microsoft Edge WebView2 (`159.0.4402.55` Evergreen).
- **Backend Modules (`src-tauri/src/`):**
  - `lib.rs` / `main.rs`: Application bootstrap, single-instance lock (`tauri-plugin-single-instance`, bypassed under `VIBE_CODE_USER_DATA_DIR` / `--tauri-audit`), Steamworks lifecycle & `RunEvent::Exit` shutdown, and command registration.
  - `storage.rs`: Path-validated atomic file writes (`.tmp` + `sync_all()` + `.bak` rotation), `.bak` fallback recovery, non-destructive first-launch Electron→Tauri migration, and Win32 native import/export dialogs (`rfd 0.15`).
  - `window_ops.rs`: Startup resolution/fullscreen/borderless restoration from `settings.json`, `window_apply_display`, `window_toggle_fullscreen`, `window_show`, `app_quit`, and `open_external_url` (strictly `http://` / `https://` via `tauri-plugin-opener`).
  - `steam.rs`: Dynamic FFI Steamworks integration (`libloading`) loading `steam_api64.dll` when present, with graceful standalone fallback when absent.
- **Frontend Platform Adapter (`src/platform/`):**
  - `types.ts`, `tauriAdapter.ts`, `index.ts`: Hydrates saves, slot index, slot payloads, slot backups, and settings asynchronously via `storage_hydrate_all` before React mounts, exposing synchronous cache reads and an ordered async Rust write queue (flushed on `onCloseRequested` and `app_quit`).

---

## 3. Native Operations Migrated

| Existing Electron Functionality | Current Electron Implementation | Tauri v2 Replacement | Verification |
|---|---|---|---|
| `desktopStorage.readSave` | `ipcMain.on('storage:read')` | `storage_hydrate_all` cache + `storage_read_save` | Verified (`tauriAdapter.test.ts` + live `.exe`) |
| `desktopStorage.writeSave` / `writeSaveAsync` | `storage:write` / `storage:write-async` | Cache update + ordered `storage_write_save` (`.tmp` + `.bak`) | Verified (`storage.rs` unit tests + live `.exe`) |
| `desktopStorage.clearSave` / `getSavePath` | `storage:clear` / `storage:path` | `storage_clear_save` / `storage_get_save_path` | Verified |
| `desktopSaveSlots` index & slot CRUD | `slots:read-index`, `write-index`, `read-slot`, `read-slot-backup`, `write-slot`, `write-slot-async`, `delete-slot` | `slots_read_index`, `slots_write_index`, `slots_read_slot`, `slots_read_slot_backup`, `slots_write_slot`, `slots_delete_slot` | Verified (v14 migration + `.bak` recovery) |
| `desktopSaveSlots` import / export dialogs | `dialog.showSaveDialog` / `showOpenDialog` | `slots_export_dialog` / `slots_import_dialog` (`rfd::AsyncFileDialog`, 15 MB cap) | Compiled & typed |
| `desktopSettings` read / write | `settings:read` / `settings:write` | `settings_read` / `settings_write` + startup window restore | Verified |
| `desktopSettings.applyDisplay` / `quitApp` | `window:apply-display` / `app:quit` | `window_apply_display` / `app_quit` (with write flush) | Verified |
| Single-instance lock | `app.requestSingleInstanceLock()` | `tauri-plugin-single-instance` | Verified |
| External URL opening | `shell.openExternal` | `open_external_url` via `tauri-plugin-opener` | Verified |
| `F11` fullscreen & release shortcut guard | `before-input-event` | `desktopInteractionPolicy.ts` + `window_toggle_fullscreen` | Verified (`tsc --noEmit`) |
| Steamworks runtime | None | `steam.rs` dynamic `steam_api64.dll` loader + fallback | Verified (`cargo test` + live `.exe`) |

---

## 4. TypeScript Systems Intentionally Preserved

All game simulation, rendering, and UI modules remain 100% TypeScript without Rust/WASM rewrites:
- `src/core/` (GameClock, AI providers/accounts/models/quotas/router, Academy curriculum/videos/quizzes, Business Simulator, Skill XP, Settings, Desktop Interaction Policy)
- `src/engine/` (`simulation.ts`, `storage.ts`, `saveManager.ts`, `tickWorker.ts`)
- `src/office25d/` (HTML5 Canvas 2.5D rendering engine, Physical Space, Virtual Studio, Build Studio camera/zoom/placement)
- `src/components/` & `src/i18n/` (React 19 UI and EN/VI localization)

---

## 5. Save Compatibility Results

Tested in an isolated `VIBE_CODE_USER_DATA_DIR` using a cloned snapshot of real `%APPDATA%\Vibe Code Simulator` v14 saves (never mutating live user saves):
1. **First-launch Electron→Tauri migration:** Automatically detected and copied `settings.json`, `saves/save_v2.json`, `saves/save_v2.json.bak`, `saves/index.json`, `saves/index.json.bak`, and `saves/slots/*` (`8` files), wrote `.electron_migration_v1.json`, preserved original source files, and hydrated `hasSaveData: true` in the Tauri `.exe`.
2. **2nd-launch idempotency:** Returned `already_migrated` without overwriting newer Tauri saves.
3. **Corrupted primary save recovery:** Replaced `saves/save_v2.json` with `{corrupted_primary_test` while keeping `saves/save_v2.json.bak`; Tauri recovered the valid backup automatically (`ok: true`, `hasSaveData: true`, `errors: 0`).
4. **Clean new game:** Empty user-data dir boots cleanly to Main Menu and initializes a new v14 save.

---

## 6. Steamworks Integration Status

- **Implementation:** `src-tauri/src/steam.rs` loads `steam_api64.dll` dynamically at runtime via `libloading` (`SteamAPI_InitFlat` / `SteamAPI_Init`, `SteamAPI_Shutdown`, `SteamAPI_RunCallbacks`, `ISteamUser`, `ISteamFriends`, `ISteamUserStats`, `ISteamUtils`).
- **Standalone / Dev Safety:** Verified both in `cargo test` and in the production `.exe` that when `steam_api64.dll` or the Steam client is absent, `steam_get_status` returns `available: false, initialized: false` without crashing or blocking offline play.
- **Steam Auto-Cloud Configuration (Deployment Step):**
  - **Root Override:** `WinAppDataRoaming`
  - **Subdirectory:** `com.aifactory.simulator/saves`
  - **File Pattern:** `*.json` (and optionally `*.bak`)
  - **Platform:** Windows
  - *Note:* Steamworks partner dashboard configuration and placing Valve's `steam_api64.dll` into `steam-depot/` are deployment steps handled at Steam release time. No fake Steam AppID was invented.

---

## 7. WebView2 Deployment Strategy

- **Chosen Strategy:** `embedBootstrapper` in `src-tauri/tauri.conf.json` for `Vibe-Code-Simulator-Tauri-Setup.exe`, paired with Steamworks' built-in Microsoft Edge WebView2 Runtime redistributable option for `steam-depot/`.
- **Trade-offs:**
  - Keeps the standalone `Vibe Code Simulator.exe` at **69.80 MiB** and the NSIS installer at **65.62 MiB** (vs. bundling the ~150+ MB Fixed Version runtime).
  - Windows 10/11 machines with Evergreen WebView2 installed (verified `159.0.4402.55` on host) run 100% offline with zero network calls.
  - On clean machines lacking WebView2, the embedded bootstrapper installs Evergreen WebView2 during setup.

---

## 8. Offline Verification Results

- **Bundle Check:** `dist/index.html` and `dist/assets/*.css` contain **0** external `http://` / `https://` URLs; `@fontsource/be-vietnam-pro` and `@fontsource/jetbrains-mono` (`39` font faces) are bundled locally.
- **Production `.exe` Offline Audit (`--tauri-audit`):**
  - Fonts loaded: `39`
  - Academy MP4 video (`./academy/videos/ai_what_is_model.mp4`): `videoOk: true`, `videoDuration: 22.434s`
  - Academy WebVTT subtitles (`./academy/videos/ai_what_is_model.en.vtt`): `vttOk: true`
  - Audio SFX (`./audio/sfx/ui_click.mp3`): `audioOk: true`

---

## 9. Electron versus Tauri Performance Measurements

Measured on the same Windows x64 host (`1366x860`, isolated user-data directories):

| Metric | Electron 45.6.1 Baseline | Tauri v2 + Rust (WebView2) | Delta |
|---|---|---|---|
| Cold Start (window ready) | `697 ms` | `145 ms` | **4.8× faster** |
| Warm Start (window ready) | `450 ms` | `43 ms` | **10.5× faster** |
| Process Count | `5` | `8` (1 Rust host + 7 WebView2) | +3 WebView2 helpers |
| Total Idle RAM (process tree) | `493.5 MB` | `399.1 MB` (`24.1 MB` host + `375 MB` WebView2) | **-94.4 MB (-19.1%)** |
| Total Active RAM (process tree) | `470.4 MB` | `416.6 MB` | **-53.8 MB (-11.4%)** |
| Physical Space 2.5D FPS | ~60 FPS | `60.0 FPS` (`16.67 ms` avg, `17.0 ms` p95) | Smooth |
| Build Studio 2.5D FPS | ~60 FPS | `60.0 FPS` (`16.66 ms` avg, `17.0 ms` p95) | Smooth |
| Unpacked / Standalone Binary | `476.28 MB` unpacked (`171.81 MiB` portable `.exe`) | `69.80 MiB` single `.exe` | **-59.4% vs portable** |
| Windows Setup Installer | `185.75 MiB` | `65.62 MiB` | **-64.7% smaller** |

---

## 10. Known Limitations

- **WebView2 Runtime Prerequisite:** Requires Microsoft Edge WebView2 Evergreen Runtime on Windows (automatically handled by NSIS `embedBootstrapper` or Steam redistributable config).
- **Steamworks Live Overlay Test:** `steam_api64.dll` is not bundled in the repository; dynamic FFI loading and graceful fallback are verified, while live Steam Overlay / Achievement store calls require Valve's `steam_api64.dll` + a registered Steam AppID at Steam depot packaging time.
- **Pre-existing Vitest Failures:** 10 older gameplay/UI unit test files in `src/` were already failing on `main` prior to migration and remain unrelated to the desktop runtime.

---

## 11. Exact Build Commands

```powershell
# Ensure Rust MSVC toolchain is on PATH
$env:PATH = "$env:USERPROFILE\.cargo\bin;" + $env:PATH

# Run Rust unit tests
npm.cmd run test:rust

# Run TypeScript check & production frontend build
npx.cmd tsc --noEmit
npm.cmd run build

# Verify zero real-world branding leaks in dist/
npm.cmd run audit:branding -- --check-dist

# Build Windows x64 Tauri executable & NSIS installer
npm.cmd run tauri:build
```

---

## 12. Final Production Build Locations

- **Raw Tauri Executable:** `src-tauri/target/release/vibe-code-simulator.exe`
- **Raw NSIS Installer:** `src-tauri/target/release/bundle/nsis/Vibe Code Simulator_0.1.0_x64-setup.exe`
- **Steam Depot Staging Folder:** `release/Vibe-Code-Simulator-Tauri-Windows/steam-depot/Vibe Code Simulator.exe` (`69.80 MiB`) + `README_STEAM_DEPOT.txt`
- **Distributable Windows Installer:** `release/Vibe-Code-Simulator-Tauri-Windows/Vibe-Code-Simulator-Tauri-Setup.exe` (`65.62 MiB`)
- **Captured Tauri Production Screenshot:** `docs/screenshots/tauri/tauri_main_menu.png`
