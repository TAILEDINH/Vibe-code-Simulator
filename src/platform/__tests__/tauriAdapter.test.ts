import { afterEach, describe, expect, it, vi } from 'vitest';
import { initTauriPlatform } from '../tauriAdapter';
import type { HydratedStoragePayload } from '../types';

describe('Tauri Platform Adapter', () => {
  afterEach(() => {
    delete (globalThis as { window?: unknown }).window;
  });

  it('hydrates saves, slots, settings, and steam bridge, and flushes ordered writes', async () => {
    const fakeWindow: Record<string, unknown> = {};
    (globalThis as { window?: unknown }).window = fakeWindow;

    const calls: Array<{ cmd: string; args?: Record<string, unknown> }> = [];
    const payload: HydratedStoragePayload = {
      savePath: 'C:\\Users\\Test\\AppData\\Roaming\\com.aifactory.simulator\\saves\\save_v2.json',
      legacySave: '{"version":14,"money":500}',
      slotIndex: '{"version":1,"activeSlotId":"autosave","slots":[]}',
      slots: {
        autosave: '{"version":14,"money":500}',
      },
      slotBackups: {
        autosave: '{"version":14,"money":450}',
      },
      settings: '{"windowMode":"windowed","resolution":"1366x860"}',
      appVersion: '0.1.0',
      platform: 'windows',
      migrationStatus: 'migrated_3_files',
    };

    const mockInvoke = vi.fn(async <T>(cmd: string, args?: Record<string, unknown>): Promise<T> => {
      calls.push({ cmd, args });
      if (cmd === 'storage_hydrate_all') return payload as unknown as T;
      if (cmd === 'steam_get_status') {
        return {
          available: false,
          initialized: false,
          reason: 'steam_api64.dll not bundled',
          steamId: null,
          personaName: null,
          overlayEnabled: false,
          autoCloudDir: 'C:\\saves',
        } as unknown as T;
      }
      return true as unknown as T;
    });

    const controller = await initTauriPlatform(mockInvoke);
    const w = fakeWindow as unknown as Window;

    expect(w.desktopInfo?.isElectron).toBe(false);
    expect(w.desktopInfo?.isTauri).toBe(true);
    expect(w.desktopInfo?.platform).toBe('win32');
    expect(w.desktopStorage?.readSave()).toBe('{"version":14,"money":500}');
    expect(w.desktopSaveSlots?.readSlot('autosave')).toBe('{"version":14,"money":500}');
    expect(w.desktopSaveSlots?.readSlotBackup?.('autosave')).toBe('{"version":14,"money":450}');
    expect(w.desktopSettings?.readSettings()).toBe('{"windowMode":"windowed","resolution":"1366x860"}');

    // Sync write updates cache immediately & rotates previous primary to backup
    expect(w.desktopSaveSlots?.writeSlot('autosave', '{"version":14,"money":900}')).toBe(true);
    expect(w.desktopSaveSlots?.readSlot('autosave')).toBe('{"version":14,"money":900}');
    expect(w.desktopSaveSlots?.readSlotBackup?.('autosave')).toBe('{"version":14,"money":500}');

    await controller.flushPendingWrites();
    expect(calls.some((c) => c.cmd === 'slots_write_slot')).toBe(true);

    const steamStatus = await w.desktopSteam?.getStatus();
    expect(steamStatus?.initialized).toBe(false);
  });
});
