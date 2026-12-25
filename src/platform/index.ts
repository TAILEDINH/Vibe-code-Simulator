import {
  initTauriPlatform,
  isTauriRuntime,
  type TauriAdapterController,
} from './tauriAdapter';
import type { DesktopSteamBridge, PlatformRuntimeKind } from './types';

let activeRuntime: PlatformRuntimeKind = 'web';
let tauriController: TauriAdapterController | null = null;

export function detectPlatformRuntime(): PlatformRuntimeKind {
  if (isTauriRuntime()) return 'tauri';
  if (typeof window !== 'undefined' && window.desktopInfo?.isElectron) {
    return 'electron';
  }
  return 'web';
}

export async function initDesktopPlatform(): Promise<PlatformRuntimeKind> {
  if (isTauriRuntime()) {
    tauriController = await initTauriPlatform();
    activeRuntime = 'tauri';
    return activeRuntime;
  }

  activeRuntime = detectPlatformRuntime();
  return activeRuntime;
}

export function getPlatformRuntime(): PlatformRuntimeKind {
  return activeRuntime;
}

export async function revealDesktopWindow(): Promise<void> {
  if (tauriController) {
    await tauriController.revealWindow();
  }
}

export async function toggleDesktopFullscreen(): Promise<boolean> {
  if (tauriController) {
    return tauriController.toggleFullscreen();
  }
  if (typeof document !== 'undefined') {
    if (!document.fullscreenElement) {
      await document.documentElement.requestFullscreen?.().catch(() => undefined);
      return true;
    } else {
      await document.exitFullscreen?.().catch(() => undefined);
      return false;
    }
  }
  return false;
}

export async function openExternalUrl(url: string): Promise<void> {
  if (tauriController) {
    await tauriController.openExternalUrl(url);
    return;
  }
  if (typeof window !== 'undefined' && /^https?:\/\//i.test(url)) {
    window.open(url, '_blank', 'noopener,noreferrer');
  }
}

export async function flushPendingDesktopWrites(): Promise<void> {
  if (tauriController) {
    await tauriController.flushPendingWrites();
  }
}

export function getSteamBridge(): DesktopSteamBridge | null {
  if (tauriController) {
    return tauriController.getSteamBridge();
  }
  if (typeof window !== 'undefined' && window.desktopSteam) {
    return window.desktopSteam;
  }
  return null;
}
