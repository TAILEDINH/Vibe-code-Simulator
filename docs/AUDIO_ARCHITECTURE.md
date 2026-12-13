# AI Factory Simulator — Audio Architecture

## 1. Centralized Engine & 5-Bus Mastering Topology

All game audio flows through a **single singleton** (`audioManager` in `src/core/audio/audioManager.ts`). Legacy helpers in `src/engine/sound.ts` delegate directly to `audioManager`, ensuring **zero duplicate `AudioContext` instances** and **zero per-component audio engines**.

```text
[Music Sources]   --> musicGain   (musicVolume * pauseMul * duckMul) --+
[Ambient Sources] --> ambientGain (ambientVolume * pauseAmbientMul)  --+--> masterGain --> DynamicsCompressor --> AudioContext.destination
[World/Build SFX] --> sfxGain     (sfxVolume)                        --+    (masterVolume * !muted)
[UI Audio Cues]   --> uiGain      (uiVolume)                         --+
```

- **Soft Mastering Limiter**: `DynamicsCompressorNode` (`threshold -8 dB`, `ratio 3.5:1`) prevents overlapping playback from ever clipping.
- **Browser Autoplay Policy**: One-time `pointerdown` and `keydown` unlock listeners resume `AudioContext` cleanly on first interaction and smoothly fade in the active scene's soundtrack and ambient bed.
- **Page Visibility Hygiene**: When the window/tab is hidden (`document.hidden`), `AudioContext` suspends cleanly and resumes smoothly on return.

---

## 2. Music & Ambient State Machines

Driven centrally from `App.tsx` via `audioManager.setSceneAudio({ screen, activeSpace, inAcademy, paused })`:

| Game Context | Active Music Track | Crossfade | Active Ambient Bed |
| --- | --- | ---: | --- |
| Main Menu | `music_main_menu` | 1.65s | `none` |
| Physical Space (Gameplay) | `music_physical_space` | 1.65s | `amb_physical_outdoor` (1.3s fade) |
| Virtual Studio (Gameplay) | `music_virtual_studio` | 1.65s | `amb_virtual_office` (1.3s fade) |
| Skill Academy Modal | `music_academy` | 1.65s | Preserves active space bed |

- **No Duplicate Full-Volume Tracks**: Every transition uses a monotonic transition token (`musicTransitionToken` / `ambientTransitionToken`) and fades out the previous voice cleanly.
- **No Unnecessary Restart**: Calling `setMusicContext` with the already-active context is a no-op.
- **Subtle Milestone Ducking**: Playing `milestone_launch` smoothly ducks music to `0.54×` for `1.65s`, then restores smoothly without interrupting playback.

---

## 3. Pause, Speed & Spatial Policies

- **Pause Menu & Game Pause**:
  - Music softens smoothly to `0.50×` volume (stays warm and continuous).
  - Gameplay ambient bed (`ambientGain`) fades to `0`.
  - World & spatial SFX (`vehicle`, `footstep`, `office`) are suppressed cleanly.
  - UI bus (`uiGain`) remains fully responsive for Pause Menu, Save Manager, and Settings buttons.
- **Simulation Speed Independence (`0.25x` – `4x`)**:
  - Music `playbackRate` and ambient `playbackRate` are locked strictly to `1.0`.
  - SFX `playbackRate` uses only subtle natural pitch jitter (`±4%`–`±6%` for footsteps/typing/passing vehicles) and NEVER scales with `GameClock.speedMultiplier`.
- **Spatial Attenuation & Concurrency Limits**:
  - `StereoPannerNode` maps entity screen-X relative to viewport center (`[-0.85, +0.85]`).
  - Distance falloff attenuates vehicles and pedestrians smoothly toward the camera center.
  - Per-category concurrency caps (`vehicle: 2`, `footstep: 3`, `office: 2`, `construction: 3`, `ui: 4`) and cooldowns (`ui_hover: 75ms`, `vehicle: 1450ms`, `footstep: 260ms`, `office: 1150ms`) prevent audio mud or spam.
  - Stopped vehicles (`speed < 0.45`) and idle characters emit zero movement sounds.
  - Invalid construction actions emit `ui_error` and never trigger placement audio.

---

## 4. Settings Integration & Live Preview

- All 5 bus levels (`masterVolume`, `musicVolume`, `sfxVolume`, `ambientVolume`, `uiVolume`) plus `muted` persist independently in `AppSettings` (`localStorage` / desktop settings bridge).
- Dragging any audio slider in `SettingsModal` updates `audioManager.setPreviewSettings(draft)` in real time; canceling or discarding reverts `previewSettings` back to `null` immediately.
