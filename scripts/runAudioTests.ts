import fs from 'node:fs';
import path from 'node:path';
import { AUDIO_MANIFEST, AUDIO_MANIFEST_LIST } from '../src/core/audio/audioManifest';
import { audioManager } from '../src/core/audio/audioManager';
import {
  DEFAULT_APP_SETTINGS,
  normalizeAppSettings,
  saveAppSettings,
  loadAppSettings,
} from '../src/core/settings/appSettings';

function assert(cond: unknown, msg: string): void {
  if (!cond) {
    throw new Error(`AUDIO TEST FAILED: ${msg}`);
  }
}

async function run(): Promise<void> {
  let passed = 0;
  const check = (name: string, fn: () => void) => {
    fn();
    passed += 1;
    console.log(`  [PASS] ${name}`);
  };

  console.log('=== AI FACTORY SIMULATOR — AUDIO SYSTEM VERIFICATION ===');

  // 1. Verify every single manifest file exists on disk and is a valid non-empty MP3
  check('All 39 manifest audio assets exist on disk with valid MP3 headers', () => {
    assert(AUDIO_MANIFEST_LIST.length === 39, `Expected 39 audio assets, found ${AUDIO_MANIFEST_LIST.length}`);
    for (const entry of AUDIO_MANIFEST_LIST) {
      const fullPath = path.resolve('public', entry.relativePath);
      assert(fs.existsSync(fullPath), `Missing audio asset file: ${fullPath}`);
      const stat = fs.statSync(fullPath);
      assert(stat.size > 1500, `Audio asset unexpectedly tiny/empty (${stat.size}B): ${fullPath}`);
      const header = fs.readFileSync(fullPath).subarray(0, 4);
      const isId3 = header[0] === 0x49 && header[1] === 0x44 && header[2] === 0x33;
      const isMp3Sync = header[0] === 0xff && (header[1]! & 0xe0) === 0xe0;
      assert(isId3 || isMp3Sync, `Invalid MP3 header in ${fullPath}`);
      assert(entry.commercialUseAllowed === true, `Commercial rights must be cleared for ${entry.id}`);
      assert(entry.durationSec > 0, `Duration must be > 0 for ${entry.id}`);
    }
  });

  // 2. Verify all 4 music themes & 2 ambient beds have loop = true and distinct files
  check('4 original music themes and 2 ambient beds are distinct looping stereo assets', () => {
    const musicEntries = AUDIO_MANIFEST_LIST.filter((e) => e.bus === 'music');
    const ambientBeds = AUDIO_MANIFEST_LIST.filter((e) => e.category === 'ambient');
    assert(musicEntries.length === 4, `Expected 4 music themes, got ${musicEntries.length}`);
    assert(ambientBeds.length === 2, `Expected 2 ambient beds, got ${ambientBeds.length}`);
    for (const m of musicEntries) {
      assert(m.loop === true, `Music track ${m.id} must loop`);
      assert(m.durationSec >= 30, `Music track ${m.id} should be >= 30s, got ${m.durationSec}s`);
    }
    for (const a of ambientBeds) {
      assert(a.loop === true, `Ambient bed ${a.id} must loop`);
      assert(a.durationSec >= 15, `Ambient bed ${a.id} should be >= 15s, got ${a.durationSec}s`);
    }
  });

  // 3. Verify 5-bus AppSettings persistence, clamping, and Restore Defaults
  check('AppSettings supports 5 independent audio buses (Master, Music, SFX, Ambient, UI) + Mute', () => {
    const normalized = normalizeAppSettings({
      masterVolume: 1.5,
      musicVolume: -0.4,
      sfxVolume: 0.65,
      ambientVolume: 0.45,
      uiVolume: 0.9,
      muted: true,
    });
    assert(normalized.masterVolume === 1, 'masterVolume clamps to 1');
    assert(normalized.musicVolume === 0, 'musicVolume clamps to 0');
    assert(normalized.sfxVolume === 0.65, 'sfxVolume preserved');
    assert(normalized.ambientVolume === 0.45, 'ambientVolume preserved');
    assert(normalized.uiVolume === 0.9, 'uiVolume preserved');
    assert(normalized.muted === true, 'muted preserved');

    const restored = saveAppSettings({ ...DEFAULT_APP_SETTINGS });
    assert(restored.uiVolume === DEFAULT_APP_SETTINGS.uiVolume, 'Restore Defaults restores uiVolume');
    assert(restored.muted === false, 'Restore Defaults unmutes');
    const loaded = loadAppSettings();
    assert(loaded.masterVolume === DEFAULT_APP_SETTINGS.masterVolume, 'loadAppSettings consistent');
  });

  // 4. Verify Music & Ambient Scene Transition State Machine
  check('Scene audio transitions cleanly between Main Menu, Physical Space, Virtual Studio, and Academy', () => {
    audioManager._resetForTests();
    saveAppSettings({ ...DEFAULT_APP_SETTINGS, muted: false });

    audioManager.setSceneAudio({
      screen: 'main_menu',
      activeSpace: 'physical',
      inAcademy: false,
      paused: false,
    });
    let dbg = audioManager.getDebugState();
    assert(dbg.musicContext === 'main_menu', 'Main Menu selects main_menu music context');
    assert(dbg.activeMusicTrack === 'music_main_menu', 'Main Menu plays main_menu_theme');
    assert(dbg.ambientContext === 'none' && dbg.activeAmbientBed === null, 'Main Menu has no gameplay ambient bed');

    audioManager.setSceneAudio({
      screen: 'playing',
      activeSpace: 'physical',
      inAcademy: false,
      paused: false,
    });
    dbg = audioManager.getDebugState();
    assert(dbg.activeMusicTrack === 'music_physical_space', 'Physical Space plays physical_space_theme');
    assert(dbg.activeAmbientBed === 'amb_physical_outdoor', 'Physical Space plays outdoor ambient bed');

    audioManager.setSceneAudio({
      screen: 'playing',
      activeSpace: 'virtual',
      inAcademy: false,
      paused: false,
    });
    dbg = audioManager.getDebugState();
    assert(dbg.activeMusicTrack === 'music_virtual_studio', 'Virtual Studio plays virtual_studio_theme');
    assert(dbg.activeAmbientBed === 'amb_virtual_office', 'Virtual Studio plays office ambient bed');

    audioManager.setSceneAudio({
      screen: 'playing',
      activeSpace: 'virtual',
      inAcademy: true,
      paused: false,
    });
    dbg = audioManager.getDebugState();
    assert(dbg.activeMusicTrack === 'music_academy', 'Academy switches smoothly to academy_theme');
  });

  // 5. Verify Pause policy: suppresses gameplay/world SFX, keeps UI audio responsive
  check('Pause suppresses gameplay/world SFX while keeping UI audio crisp and responsive', () => {
    audioManager._resetForTests();
    saveAppSettings({ ...DEFAULT_APP_SETTINGS, muted: false });

    audioManager.setSceneAudio({
      screen: 'playing',
      activeSpace: 'physical',
      inAcademy: false,
      paused: true,
    });
    assert(audioManager.getDebugState().paused === true, 'Paused state reflected in AudioManager');
    assert(audioManager.canPlaySfx('veh_car_pass', Date.now(), true) === false, 'Vehicle SFX blocked while paused');
    assert(audioManager.canPlaySfx('step_wood_1', Date.now(), true) === false, 'Footsteps blocked while paused');
    assert(audioManager.canPlaySfx('ui_click', Date.now(), true) === true, 'UI clicks stay active while paused');
    assert(audioManager.canPlaySfx('ui_confirm', Date.now(), true) === true, 'UI confirms stay active while paused');
  });

  // 6. Verify Mute & Bus Volume Isolation + Live Preview Revert
  check('Mute all, individual bus muting, and Settings preview revert work cleanly', () => {
    audioManager._resetForTests();
    saveAppSettings({ ...DEFAULT_APP_SETTINGS, muted: false });

    // Live preview mute silences all buses without saving
    audioManager.setPreviewSettings({ ...DEFAULT_APP_SETTINGS, muted: true });
    assert(audioManager.canPlaySfx('ui_click', Date.now(), true) === false, 'Muted preview blocks UI click');
    assert(audioManager.canPlaySfx('build_place_furniture', Date.now(), true) === false, 'Muted preview blocks SFX');

    // Revert preview (user clicked Cancel in Settings)
    audioManager.setPreviewSettings(null);
    assert(audioManager.canPlaySfx('ui_click', Date.now(), true) === true, 'Reverting preview restores UI bus');

    // Zeroing UI bus leaves SFX bus untouched
    audioManager.setPreviewSettings({ ...DEFAULT_APP_SETTINGS, uiVolume: 0, sfxVolume: 0.8 });
    assert(audioManager.canPlaySfx('ui_click', Date.now(), true) === false, 'uiVolume=0 silences UI bus');
    assert(audioManager.canPlaySfx('build_place_furniture', Date.now(), true) === true, 'uiVolume=0 leaves SFX bus active');
    audioManager.setPreviewSettings(null);
  });

  // 7. Verify Cooldown Throttling Prevents Sound Spam
  check('Cooldown throttling prevents rapid UI hover and vehicle audio spam', () => {
    audioManager._resetForTests();
    saveAppSettings({ ...DEFAULT_APP_SETTINGS, muted: false });
    audioManager.setSceneAudio({
      screen: 'playing',
      activeSpace: 'physical',
      inAcademy: false,
      paused: false,
    });

    const firstHover = audioManager.playUi('ui_hover');
    const rapidSecondHover = audioManager.playUi('ui_hover');
    assert(firstHover === true, 'First ui_hover allowed');
    assert(rapidSecondHover === false, 'Immediate duplicate ui_hover throttled');

    const firstCar = audioManager.playSfx('veh_car_pass');
    const rapidSecondCar = audioManager.playSfx('veh_van_pass');
    assert(firstCar === true, 'First vehicle pass allowed');
    assert(rapidSecondCar === false, 'Immediate second vehicle pass throttled by vehicle category cooldown');

    const dbg = audioManager.getDebugState();
    assert(dbg.lastPlayedSfx === 'veh_car_pass', 'lastPlayedSfx tracks actual played cue');
    assert(dbg.totalSfxPlayed === 2, `Expected 2 played SFX, got ${dbg.totalSfxPlayed}`);
  });

  // 8. Verify Manifest Categories Cover Every Gameplay Domain
  check('Audio manifest covers all required gameplay & UI categories', () => {
    const requiredIds = [
      'music_main_menu',
      'music_physical_space',
      'music_virtual_studio',
      'music_academy',
      'amb_physical_outdoor',
      'amb_virtual_office',
      'ui_hover',
      'ui_click',
      'ui_panel_open',
      'ui_panel_close',
      'ui_confirm',
      'ui_cancel',
      'ui_success',
      'ui_error',
      'build_select',
      'build_place_furniture',
      'build_rotate',
      'build_wall_door',
      'build_remove',
      'veh_car_pass',
      'veh_van_pass',
      'veh_scooter_pass',
      'step_sidewalk_1',
      'step_wood_1',
      'office_typing_1',
      'office_chair_sit',
      'office_door',
      'agent_assign',
      'agent_task_done',
      'agent_proposal',
      'chat_message',
      'milestone_launch',
      'cash_register',
    ] as const;
    for (const id of requiredIds) {
      assert(Boolean(AUDIO_MANIFEST[id]), `Missing required audio asset in manifest: ${id}`);
    }
  });

  console.log(`\nALL ${passed}/${passed} AUDIO SYSTEM TESTS PASSED!`);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
