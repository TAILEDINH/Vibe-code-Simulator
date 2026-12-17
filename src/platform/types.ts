export type PlatformRuntimeKind = 'tauri' | 'electron' | 'web';

export interface HydratedStoragePayload {
  savePath: string;
  legacySave: string | null;
  slotIndex: string | null;
  slots: Record<string, string>;
  slotBackups: Record<string, string>;
  settings: string | null;
  appVersion: string;
  platform: string;
  migrationStatus: string;
}

export interface SteamStatus {
  available: boolean;
  initialized: boolean;
  reason: string;
  steamId: string | null;
  personaName: string | null;
  overlayEnabled: boolean;
  autoCloudDir: string;
}

export interface SteamAchievementResult {
  ok: boolean;
  unlocked: boolean;
  error: string | null;
}

export interface DesktopSteamBridge {
  getStatus: () => Promise<SteamStatus>;
  unlockAchievement: (achievementId: string) => Promise<SteamAchievementResult>;
  getAchievement: (achievementId: string) => Promise<SteamAchievementResult>;
}

declare global {
  interface Window {
    __TAURI_INTERNALS__?: unknown;
    desktopSteam?: DesktopSteamBridge;
  }
}
