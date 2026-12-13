# AI Factory Simulator — Audio Asset Manifest & Licensing Ledger

All **39 audio assets** shipped in `/public/audio/` are **100% original compositions and layered sound effects** generated offline via `/scripts/generate_audio_assets.py` (custom pure-Python digital synthesis + stereo mastering via FFmpeg `libmp3lame`, 44,100 Hz stereo MP3, zero clipping).

- **Commercial Use Status**: **100% Cleared & Royalty-Free** (Original Proprietary Work — AI Factory Simulator Audio Studio).
- **Third-Party Copyrighted Samples**: **None** (Zero copyrighted rips, zero watermarked stock previews, zero runtime remote audio URLs).
- **Attribution Required**: No external third-party attribution required; in-game Credits display the Original Soundtrack & Sound Design section cleanly.
- **Unified Musical Identity**: Anchored around the recurring 4-note **Founder's Motif** (`D – F# – A – E` in D Major / B Minor), adapted across all four scenes.

---

## 1. Original Soundtrack (`public/audio/music/`)

| Asset ID | Filename | Scene / Intended Use | Duration | Format | Loop | Peak Level | Creator / License |
| --- | --- | --- | ---: | --- | :---: | ---: | --- |
| `music_main_menu` | `main_menu_theme.mp3` | Main Menu, Title Screen & Pre-Game Settings (*Dawn of the Studio*, 96 BPM Rhodes + marimba motif + warm pads) | 40.05s | Stereo 44.1kHz 160kbps MP3 | Yes | -1.3 dB | AI Factory Simulator Audio Studio — Original Commercial Rights |
| `music_physical_space` | `physical_space_theme.mp3` | Physical Space neighborhood & apartment gameplay (*Neighborhood Morning*, 82 BPM felt piano + lo-fi Rhodes) | 46.86s | Stereo 44.1kHz 160kbps MP3 | Yes | -1.5 dB | AI Factory Simulator Audio Studio — Original Commercial Rights |
| `music_virtual_studio` | `virtual_studio_theme.mp3` | Virtual Studio 42nd-floor operations (*42nd Floor Pulse*, 108 BPM studio plucks + glass pad + motif) | 35.60s | Stereo 44.1kHz 160kbps MP3 | Yes | -1.4 dB | AI Factory Simulator Audio Studio — Original Commercial Rights |
| `music_academy` | `academy_theme.mp3` | Skill Academy interactive learning modal (*Quiet Focus*, 76 BPM calm felt piano + celesta) | 37.93s | Stereo 44.1kHz 128kbps MP3 | Yes | -1.7 dB | AI Factory Simulator Audio Studio — Original Commercial Rights |

---

## 2. Seamless Ambient Soundscapes (`public/audio/ambient/`)

| Asset ID | Filename | Scene / Intended Use | Duration | Format | Loop | Peak Level | Creator / License |
| --- | --- | --- | ---: | --- | :---: | ---: | --- |
| `amb_physical_outdoor` | `amb_physical_outdoor.mp3` | Physical Space outdoor neighborhood bed (soft morning breeze, distant city murmur, sparse birds) | 20.04s | Stereo 44.1kHz 128kbps MP3 | Yes (equal-power crossfade) | -3.6 dB | AI Factory Simulator Audio Studio — Original Commercial Rights |
| `amb_virtual_office` | `amb_virtual_office.mp3` | Virtual Studio 42nd-floor indoor bed (whisper-quiet HVAC & calm studio air) | 20.04s | Stereo 44.1kHz 128kbps MP3 | Yes (equal-power crossfade) | -4.8 dB | AI Factory Simulator Audio Studio — Original Commercial Rights |

---

## 3. UI Audio Vocabulary (`public/audio/sfx/`, `ui` bus)

| Asset ID | Filename | Intended Use | Duration | Format | Loop |
| --- | --- | --- | ---: | --- | :---: |
| `ui_hover` | `ui_hover.mp3` | Subtle throttled hover tick on Main Menu & Pause Menu nav buttons | 0.10s | Stereo 44.1kHz MP3 | No |
| `ui_click` | `ui_click.mp3` | Crisp standard button click & toolbar action | 0.13s | Stereo 44.1kHz MP3 | No |
| `ui_tab` | `ui_tab.mp3` | Settings category tabs, language toggle, build sub-drawers | 0.13s | Stereo 44.1kHz MP3 | No |
| `ui_panel_open` | `ui_panel_open.mp3` | Opening studio modal windows, pause menu, build panel, dialogs | 0.29s | Stereo 44.1kHz MP3 | No |
| `ui_panel_close` | `ui_panel_close.mp3` | Dismissing modal windows, pause menu, build panel, dialogs | 0.29s | Stereo 44.1kHz MP3 | No |
| `ui_confirm` | `ui_confirm.mp3` | Applying settings, loading save, confirming New Game | 0.39s | Stereo 44.1kHz MP3 | No |
| `ui_cancel` | `ui_cancel.mp3` | Canceling dialog, discarding changes, deleting save slot | 0.29s | Stereo 44.1kHz MP3 | No |
| `ui_success` | `ui_success.mp3` | Save completed, export completed, backup recovered, upgrade unlocked | 0.60s | Stereo 44.1kHz MP3 | No |
| `ui_error` | `ui_error.mp3` | Invalid build placement, insufficient funds, blocked action, invalid import | 0.29s | Stereo 44.1kHz MP3 | No |
| `ui_notify` | `ui_notify.mp3` | Informational toast & daily summary notification | 0.50s | Stereo 44.1kHz MP3 | No |

---

## 4. Construction, World Simulation, AI Agents & Milestones (`public/audio/sfx/`)

| Asset ID | Filename | Bus | Category | Intended Use | Duration |
| --- | --- | --- | --- | --- | ---: |
| `build_select` | `build_select.mp3` | `sfx` | Construction | Selecting furniture item, tool category, template, or floor material | 0.16s |
| `build_place_furniture` | `build_place_furniture.mp3` | `sfx` | Construction | Valid placement/repositioning of furniture or room floor repaint | 0.29s |
| `build_rotate` | `build_rotate.mp3` | `sfx` | Construction | Rotating preview or placed furniture item (`R` or toolbar) | 0.16s |
| `build_wall_door` | `build_wall_door.mp3` | `sfx` | Construction | Valid room construction, resize, split, merge, or wall/door/window edge | 0.26s |
| `build_remove` | `build_remove.mp3` | `sfx` | Construction | Removing placed furniture or demolishing an empty room | 0.29s |
| `veh_car_pass` | `veh_car_pass.mp3` | `ambient` | Vehicle | Distance-attenuated stereo pass-by for moving sedans & hatchbacks | 1.38s |
| `veh_van_pass` | `veh_van_pass.mp3` | `ambient` | Vehicle | Deeper stereo pass-by for moving delivery vans & SUVs | 1.59s |
| `veh_scooter_pass` | `veh_scooter_pass.mp3` | `ambient` | Vehicle | Light soft electric/urban whirr for passing scooters | 1.15s |
| `step_sidewalk_1` | `step_sidewalk_1.mp3` | `sfx` | Footstep | Soft pedestrian pavement footstep variation A (walking only) | 0.13s |
| `step_sidewalk_2` | `step_sidewalk_2.mp3` | `sfx` | Footstep | Soft pedestrian pavement footstep variation B (walking only) | 0.13s |
| `step_sidewalk_3` | `step_sidewalk_3.mp3` | `sfx` | Footstep | Soft pedestrian pavement footstep variation C (walking only) | 0.13s |
| `step_wood_1` | `step_wood_1.mp3` | `sfx` | Footstep | Warm interior wood floor footstep A (Founder & walking AI Agents) | 0.13s |
| `step_wood_2` | `step_wood_2.mp3` | `sfx` | Footstep | Warm interior wood floor footstep B (Founder & walking AI Agents) | 0.13s |
| `office_typing_1` | `office_typing_1.mp3` | `sfx` | Office | Soft tactile keyboard burst A (ONLY while Founder/Agent is working) | 0.65s |
| `office_typing_2` | `office_typing_2.mp3` | `sfx` | Office | Soft tactile keyboard burst B (ONLY while Founder/Agent is working) | 0.65s |
| `office_chair_sit` | `office_chair_sit.mp3` | `sfx` | Office | Chair settle sound on Founder sitting transition | 0.29s |
| `office_door` | `office_door.mp3` | `sfx` | Office | Soft modern studio door latch when switching Physical ↔ Virtual space | 0.26s |
| `agent_assign` | `agent_assign.mp3` | `sfx` | Agent | Assigning AI Agent to a room or department | 0.39s |
| `agent_task_done` | `agent_task_done.mp3` | `sfx` | Agent | Task/sprint completion, quiz correct, or HITL gate approval | 0.60s |
| `agent_proposal` | `agent_proposal.mp3` | `sfx` | Agent | Incoming AI Agent proposal / review request chime | 0.44s |
| `chat_message` | `chat_message.mp3` | `ui` | Agent | Company Chat boss instruction sent / team response pop | 0.31s |
| `milestone_launch` | `milestone_launch.mp3` | `sfx` | Milestone | Product publish, studio stage upgrade, plot expansion, lesson completion (triggers subtle 0.54× music ducking) | 1.49s |
| `cash_register` | `cash_register.mp3` | `sfx` | Milestone | Buying studio upgrades & revenue settlement chime | 0.42s |
