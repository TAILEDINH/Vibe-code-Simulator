import { getAppSettings } from '../core/settings/appSettings';
import { audioManager } from '../core/audio/audioManager';
import type { SfxAssetId } from '../core/audio/audioManifest';

export { audioManager };
export type { SfxAssetId };

export function getEffectiveSfxGain(enabledOverride?: boolean): number {
  const s = getAppSettings();
  if (s.muted || enabledOverride === false) return 0;
  return Math.max(0, Math.min(1, s.masterVolume * s.sfxVolume));
}

export function getEffectiveUiGain(enabledOverride?: boolean): number {
  const s = getAppSettings();
  if (s.muted || enabledOverride === false) return 0;
  return Math.max(0, Math.min(1, s.masterVolume * s.uiVolume));
}

export function getEffectiveMusicGain(): number {
  const s = getAppSettings();
  if (s.muted) return 0;
  return Math.max(0, Math.min(1, s.masterVolume * s.musicVolume));
}

export function getEffectiveAmbientGain(): number {
  const s = getAppSettings();
  if (s.muted) return 0;
  return Math.max(0, Math.min(1, s.masterVolume * s.ambientVolume));
}

export function syncSoundscapeGains(): void {
  audioManager.syncBusGains();
}

/**
 * Legacy helper retained for backwards compatibility; scene music and ambient
 * transitions are now driven directly by audioManager.setSceneAudio(...).
 */
export function ensureSoundscapeRunning(active: boolean): void {
  audioManager.setPaused(!active);
}

export type SoundCue = 'complete' | 'levelup' | 'publish' | 'click';

const LEGACY_CUE_MAP: Record<SoundCue, SfxAssetId> = {
  click: 'ui_click',
  complete: 'agent_task_done',
  levelup: 'ui_success',
  publish: 'milestone_launch',
};

export function playCue(cue: SoundCue, enabled = true): void {
  if (!enabled) return;
  audioManager.playSfx(LEGACY_CUE_MAP[cue]);
}
