import { invoke as tauriInvoke } from '@tauri-apps/api/core';
import { getCurrentWindow } from '@tauri-apps/api/window';
import type { DesktopSettingsBridge } from '../core/settings/appSettings';
import type { DesktopSaveSlotsBridge } from '../engine/saveManager';
import type { DesktopStorageBridge } from '../engine/storage';
import type {
  DesktopSteamBridge,
  HydratedStoragePayload,
  SteamAchievementResult,
  SteamStatus,
} from './types';

export type InvokeFn = <T>(cmd: string, args?: Record<string, unknown>) => Promise<T>;

export function isTauriRuntime(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

interface TauriStorageCache {
  savePath: string;
  legacySave: string | null;
  slotIndex: string | null;
  slots: Map<string, string>;
  slotBackups: Map<string, string>;
  settings: string | null;
}

export interface TauriAdapterController {
  flushPendingWrites: (timeoutMs?: number) => Promise<void>;
  revealWindow: () => Promise<void>;
  toggleFullscreen: () => Promise<boolean>;
  openExternalUrl: (url: string) => Promise<void>;
  getSteamBridge: () => DesktopSteamBridge;
  getPendingWriteCount: () => number;
}

function sanitizeSlotId(raw: string): string {
  const cleaned = String(raw || '')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 64);
  if (!cleaned || cleaned === '.' || cleaned === '..') {
    return 'slot_default';
  }
  return cleaned;
}

export async function initTauriPlatform(
  customInvoke?: InvokeFn
): Promise<TauriAdapterController> {
  const invoke = customInvoke ?? tauriInvoke;
  const hydrated = await invoke<HydratedStoragePayload>('storage_hydrate_all');

  const cache: TauriStorageCache = {
    savePath: hydrated.savePath,
    legacySave: hydrated.legacySave ?? null,
    slotIndex: hydrated.slotIndex ?? null,
    slots: new Map(Object.entries(hydrated.slots ?? {})),
    slotBackups: new Map(Object.entries(hydrated.slotBackups ?? {})),
    settings: hydrated.settings ?? null,
  };

  let writeChain: Promise<unknown> = Promise.resolve();
  let pendingWrites = 0;

  const enqueueWrite = <T>(task: () => Promise<T>): Promise<T> => {
    pendingWrites += 1;
    const next = writeChain.then(task, task);
    writeChain = next.then(
      () => {
        pendingWrites = Math.max(0, pendingWrites - 1);
      },
      () => {
        pendingWrites = Math.max(0, pendingWrites - 1);
      }
    );
    return next;
  };

  const flushPendingWrites = async (timeoutMs = 2000): Promise<void> => {
    if (pendingWrites === 0) return;
    await Promise.race([
      writeChain.catch(() => undefined),
      new Promise<void>((resolve) => setTimeout(resolve, timeoutMs)),
    ]);
  };

  const desktopStorage: DesktopStorageBridge = {
    readSave: () => cache.legacySave,
    writeSave: (json: string) => {
      if (typeof json !== 'string' || !json.trim()) return false;
      cache.legacySave = json;
      void enqueueWrite(() =>
        invoke<boolean>('storage_write_save', { jsonString: json })
      ).catch((err) => {
        console.error('[TauriStorage] Failed to write save_v2.json:', err);
      });
      return true;
    },
    writeSaveAsync: (json: string) => {
      if (typeof json !== 'string' || !json.trim()) {
        return Promise.resolve(false);
      }
      cache.legacySave = json;
      return enqueueWrite(() =>
        invoke<boolean>('storage_write_save', { jsonString: json })
      ).catch(() => false);
    },
    clearSave: () => {
      cache.legacySave = null;
      void enqueueWrite(() => invoke<boolean>('storage_clear_save')).catch(
        () => false
      );
      return true;
    },
    getSavePath: () => cache.savePath,
  };

  const desktopSaveSlots: DesktopSaveSlotsBridge = {
    readIndex: () => cache.slotIndex,
    writeIndex: (json: string) => {
      if (typeof json !== 'string' || !json.trim()) return false;
      cache.slotIndex = json;
      void enqueueWrite(() =>
        invoke<boolean>('slots_write_index', { jsonString: json })
      ).catch((err) => {
        console.error('[TauriStorage] Failed to write slot index:', err);
      });
      return true;
    },
    readSlot: (slotId: string) => {
      const safeId = sanitizeSlotId(slotId);
      return cache.slots.get(safeId) ?? null;
    },
    readSlotBackup: (slotId: string) => {
      const safeId = sanitizeSlotId(slotId);
      return cache.slotBackups.get(safeId) ?? null;
    },
    writeSlot: (slotId: string, json: string) => {
      if (typeof json !== 'string' || !json.trim()) return false;
      const safeId = sanitizeSlotId(slotId);
      const prev = cache.slots.get(safeId);
      if (prev) {
        cache.slotBackups.set(safeId, prev);
      }
      cache.slots.set(safeId, json);
      void enqueueWrite(() =>
        invoke<boolean>('slots_write_slot', {
          slotId: safeId,
          jsonString: json,
        })
      ).catch((err) => {
        console.error(`[TauriStorage] Failed to write slot ${safeId}:`, err);
      });
      return true;
    },
    writeSlotAsync: (slotId: string, json: string) => {
      if (typeof json !== 'string' || !json.trim()) {
        return Promise.resolve(false);
      }
      const safeId = sanitizeSlotId(slotId);
      const prev = cache.slots.get(safeId);
      if (prev) {
        cache.slotBackups.set(safeId, prev);
      }
      cache.slots.set(safeId, json);
      return enqueueWrite(() =>
        invoke<boolean>('slots_write_slot', {
          slotId: safeId,
          jsonString: json,
        })
      ).catch(() => false);
    },
    deleteSlot: (slotId: string) => {
      const safeId = sanitizeSlotId(slotId);
      cache.slots.delete(safeId);
      cache.slotBackups.delete(safeId);
      void enqueueWrite(() =>
        invoke<boolean>('slots_delete_slot', { slotId: safeId })
      ).catch(() => false);
      return true;
    },
    exportSaveDialog: (defaultFileName: string, jsonContent: string) =>
      invoke('slots_export_dialog', { defaultFileName, jsonContent }),
    importSaveDialog: () => invoke('slots_import_dialog'),
  };

  const desktopSettings: DesktopSettingsBridge = {
    readSettings: () => cache.settings,
    writeSettings: (json: string) => {
      if (typeof json !== 'string' || !json.trim()) return false;
      cache.settings = json;
      void enqueueWrite(() =>
        invoke<boolean>('settings_write', { jsonString: json })
      ).catch((err) => {
        console.error('[TauriStorage] Failed to write settings.json:', err);
      });
      return true;
    },
    applyDisplay: (opts) => invoke<{ ok: boolean }>('window_apply_display', { opts }),
    quitApp: () => {
      void flushPendingWrites(1800).finally(() => {
        void invoke('app_quit');
      });
    },
  };

  const desktopSteam: DesktopSteamBridge = {
    getStatus: () => invoke<SteamStatus>('steam_get_status'),
    unlockAchievement: (achievementId: string) =>
      invoke<SteamAchievementResult>('steam_unlock_achievement', {
        achievementId,
      }),
    getAchievement: (achievementId: string) =>
      invoke<SteamAchievementResult>('steam_get_achievement', {
        achievementId,
      }),
  };

  window.desktopStorage = desktopStorage;
  window.desktopSaveSlots = desktopSaveSlots;
  window.desktopSettings = desktopSettings;
  window.desktopSteam = desktopSteam;
  window.desktopInfo = {
    isElectron: false,
    isTauri: true,
    runtime: 'tauri',
    version: hydrated.appVersion,
    platform: hydrated.platform === 'windows' ? 'win32' : hydrated.platform,
  };

  if (!customInvoke) {
    try {
      let closingCleanly = false;
      void getCurrentWindow().onCloseRequested(async (event) => {
        if (closingCleanly) return;
        if (pendingWrites > 0) {
          event.preventDefault();
          closingCleanly = true;
          await flushPendingWrites(1800);
          await getCurrentWindow().destroy();
        }
      });
    } catch {
      // Non-fatal in test/headless environments
    }
  }

  return {
    flushPendingWrites,
    revealWindow: () => invoke<void>('window_show').catch(() => undefined),
    toggleFullscreen: () =>
      invoke<boolean>('window_toggle_fullscreen').catch(() => false),
    openExternalUrl: (url: string) =>
      invoke<void>('open_external_url', { url }).catch(() => undefined),
    getSteamBridge: () => desktopSteam,
    getPendingWriteCount: () => pendingWrites,
  };
}
