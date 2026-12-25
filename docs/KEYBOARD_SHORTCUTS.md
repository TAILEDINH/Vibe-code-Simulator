# Vibe Code Simulator — Keyboard Shortcut & Control System

## Architecture Overview

Vibe Code Simulator Demo Edition uses a centralized, context-aware keyboard shortcut engine located under `src/core/shortcuts/`:

- **`types.ts`** — Typed action identifiers (`ShortcutActionId`), categories (`ShortcutCategory`), contextual scopes (`ShortcutScope`), override maps, and validation contracts.
- **`keyCombo.ts`** — Layout-stable `KeyboardEvent` normalization (`event.code` + `event.key`), keycap display formatting, protected system combo guards, and scope-overlap conflict detection.
- **`registry.ts`** — Single authoritative registry (`SHORTCUT_DEFINITIONS`) defining every shortcut's default key, scope, repeatability, remappability, and platform applicability.
- **`shortcutManager.ts`** — Singleton `KeyboardShortcutManager` (`shortcutManager`) that owns a single `window` `keydown` listener, a prioritized `Escape` dismissal stack, scope-priority resolution, IME/editable-input safety, and a mobile/controller-compatible `dispatchAction(actionId, source)` entry point.
- **`shortcutI18n.ts`** — Complete localized labels, categories, scope tags, and remapping/conflict alerts across all 15 supported locales.

### Why Centralized?

- **Zero duplicate listeners:** Individual modals and canvases register handlers or Escape layers with `shortcutManager` instead of attaching competing `window.addEventListener('keydown')` listeners.
- **Strict Escape priority stack:** Only the topmost overlay closes when pressing `Esc`:
  1. Canvas Context Menu (`500`)
  2. Guided Walkthrough Overlay (`470`)
  3. Glossary Video Modal (`460`)
  4. AI Account Delete Confirmation (`440`)
  5. Settings Modal (`400` — honors key-capture cancel, 10s display confirm, and unsaved-changes discard guard)
  6. Main Menu Modals (`350`)
  7. Guide Center Modal (`340`)
  8. Active Gameplay Stack (`200`: Save/Load → Reset → Sleep → Offline Summary → Chat → Finance → Dock Window → Build Tool/Build Mode → Pause Menu)
- **Mobile & multi-input ready:** UI buttons, touch controls, and future controller adapters can invoke `shortcutManager.dispatchAction(actionId, source)` without touching keyboard listeners.

---

## Default Keyboard Mapping (7 Categories)

### 1. General (`general`)

| Action | Default Key | Scope | Remappable |
|---|---|---|---|
| Close top dialog or toggle Pause Menu | `Esc` | Global | Fixed (System) |
| Open Guide / Help | `F1` | Global | Yes |
| Open Settings | `Ctrl + ,` | Global | Yes |
| Open Finance Center | `F` | Gameplay | Yes |
| Open Jobs | `Alt + 1` | Gameplay | Yes |
| Open Projects / Development | `Alt + 2` | Gameplay | Yes |
| Open My Products | `Alt + 3` | Gameplay | Yes |
| Open AI Operations | `Alt + 4` | Gameplay | Yes |
| Open Studio Upgrades | `Alt + 5` | Gameplay | Yes |
| Open Academy | `Alt + 6` | Gameplay | Yes |

### 2. GameClock (`game_clock`)

| Action | Default Key | Scope | Behavior |
|---|---|---|---|
| Pause / Resume GameClock | `Space` | Gameplay | Pauses simulation (`0×`) and remembers the exact previous non-zero speed (`0.5×`, `1×`, `2×`, or `4×`) on resume. |
| Set GameClock Speed 1× | `1` | Gameplay | Sets simulation speed to `1×` (resumes cleanly if paused). |
| Set GameClock Speed 2× | `2` | Gameplay | Sets simulation speed to `2×` (resumes cleanly if paused). |
| Set GameClock Speed 4× | `3` | Gameplay | Sets simulation speed to `4×` (resumes cleanly if paused). |
| Set GameClock Speed 0.5× (Slow) | `Shift + 1` | Gameplay | Sets simulation speed to `0.5×` (resumes cleanly if paused). |

*Note: Speed shortcuts never directly advance simulated timestamps (`simEpochMs`) and never fire on held key repeat.*

### 3. World Navigation (`world_navigation`)

*Active only in `world_viewport` (gameplay with no blocking window/modal open).*

| Action | Default Key | Repeatable | Notes |
|---|---|---|---|
| Pan Camera Up | `W` | Yes | Scales with Settings → Camera Sensitivity |
| Pan Camera Left | `A` | Yes | Scales with Settings → Camera Sensitivity |
| Pan Camera Down | `S` | Yes | Scales with Settings → Camera Sensitivity |
| Pan Camera Right | `D` | Yes | Scales with Settings → Camera Sensitivity |
| Zoom In | `+` (or `=`) | Yes | Respects existing min/max canvas zoom bounds |
| Zoom Out | `-` | Yes | Respects existing min/max canvas zoom bounds |
| Reset Camera View | `0` | No | Resets pan and zoom to scene defaults |
| Switch Physical Office / Virtual Studio | `V` | No | Exits Build Mode automatically when returning to Physical Office |
| Toggle Virtual Studio Build Mode | `B` | No | Active only when inside Virtual Studio Product Studio view |

### 4. Project Workflow (`project_workflow`)

*Active only inside the Projects / Development window (`project_workspace`).*

| Action | Default Key | Scope |
|---|---|---|
| Switch to Studio Ideas | `[` | Contextual (`project_workspace`) |
| Switch to Active Projects | `]` | Contextual (`project_workspace`) |
| Previous Active Project | `Alt + ↑` | Contextual (`project_workspace`) |
| Next Active Project | `Alt + ↓` | Contextual (`project_workspace`) |
| Toggle Project Live Logs | `L` | Contextual (`project_workspace`) |

### 5. AI Management (`ai_management`)

*Active only inside the AI Operations panel (`ai_panel`) or searchable views (`searchable_panel`).*

| Action | Default Key | Scope |
|---|---|---|
| Switch to AI Accounts Tab | `Alt + Q` | Contextual (`ai_panel`) |
| Switch to Model Catalog Tab | `Alt + W` | Contextual (`ai_panel`) |
| Focus Search Input | `Ctrl + F` (or `/`) | Contextual (`searchable_panel`: AI Catalog, Guide Center, Build Catalog) |

*Note: Pressing `Esc` inside a non-empty search box clears the search text first before dismissing the modal.*

### 6. Academy (`academy`)

*Active ONLY when focus is inside the Academy Video Player (`[data-academy-video-root="true"]`). When focused, `Space` cleanly preempts GameClock pause so players can control playback without pausing the studio.*

| Action | Default Key | Repeatable |
|---|---|---|
| Play / Pause Video | `Space` | No |
| Seek Video Backward 5s | `←` | Yes |
| Seek Video Forward 5s | `→` | Yes |
| Restart Video from Beginning | `Home` | No |
| Mute / Unmute Video | `M` | No |
| Toggle Video Subtitles | `C` | No |

### 7. Other Contextual Actions (`contextual`)

*Active only while Virtual Studio Build Mode is open (`virtual_build`).*

| Action | Default Key | Remappable |
|---|---|---|
| Rotate Selected Object 90° | `R` | Yes |
| Undo Build Action | `Ctrl + Z` | Fixed (System) |
| Redo Build Action | `Ctrl + Y` (or `Ctrl + Shift + Z`) | Fixed (System) |

---

## Safety & Demo Edition Guardrails

1. **Text Input & IME Protection:** Typing inside `<input>`, `<textarea>`, or `[contenteditable]` suppresses all gameplay/navigation/world/build/bare-`/` shortcuts. Standard OS editing keys (`Ctrl+C`, `Ctrl+V`, `Ctrl+X`, `Ctrl+A`, `Ctrl+Z`, `Ctrl+Y`, `Backspace`, `Delete`) and IME composition (`isComposing` / `keyCode === 229`) are never hijacked.
2. **Native Accessibility Preserved:** `Tab`, `Shift+Tab`, and `Enter` remain native across all screens, forms, and dialogs. Focused buttons/checkboxes/radios retain native `Space` activation (with an intentional exception for GameClock `.speed-btn` buttons and the focused Academy Video Player stage).
3. **Zero Unsafe or Restricted Demo Shortcuts:** No shortcut triggers purchases, credit top-ups, AI model spend, unconfirmed project releases, account deletions, locked Full Game categories, or the Demo-locked AI Router.
4. **Customization & Persistence:** Players can inspect, rebind, disable optional shortcuts, or reset to defaults under **Settings → Controls**. Rebinding prevents protected system keys and overlapping-scope conflicts, and saves custom overrides in `AppSettings.keyboardShortcuts` (persisted via `localStorage` and Tauri desktop settings).
