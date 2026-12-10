import { afterEach, describe, expect, it } from 'vitest';
import { createInitialState } from '../simulation';
import {
  DesktopStorageBridge,
  SAVE_STORAGE_KEY,
  clearGameState,
  loadGameState,
  saveGameState,
} from '../storage';

describe('Desktop Storage Bridge & Save Persistence', () => {
  const prevWindow = (globalThis as Record<string, unknown>).window;

  afterEach(() => {
    if (prevWindow === undefined) {
      delete (globalThis as Record<string, unknown>).window;
    } else {
      (globalThis as Record<string, unknown>).window = prevWindow;
    }
  });

  it('writes and restores full GameState through window.desktopStorage atomically', () => {
    let diskBlob: string | null = null;
    const localMap = new Map<string, string>();
    const bridge: DesktopStorageBridge = {
      readSave: () => diskBlob,
      writeSave: (json) => {
        diskBlob = json;
        return true;
      },
      clearSave: () => {
        diskBlob = null;
        return true;
      },
      getSavePath: () => 'C:\\Users\\Test\\AppData\\Roaming\\AI Factory Simulator\\saves\\save_v2.json',
    };

    (globalThis as Record<string, unknown>).window = {
      desktopStorage: bridge,
      localStorage: {
        getItem: (k: string) => localMap.get(k) ?? null,
        setItem: (k: string, v: string) => localMap.set(k, v),
        removeItem: (k: string) => localMap.delete(k),
      },
    };

    const t0 = Date.UTC(2026, 5, 1, 9, 0, 0);
    const state = {
      ...createInitialState(t0, 'vi'),
      money: 9876,
      totalJobsCompleted: 4,
    };

    saveGameState(state, t0 + 1000);
    expect(diskBlob).not.toBeNull();
    expect(localMap.get(SAVE_STORAGE_KEY)).toBe(diskBlob);

    const loaded = loadGameState(t0 + 2000);
    expect(loaded.state.money).toBe(9876);
    expect(loaded.state.totalJobsCompleted).toBe(4);

    clearGameState();
    expect(diskBlob).toBeNull();
    expect(localMap.size).toBe(0);
  });

  it('migrates an existing localStorage v2 save into desktopStorage automatically on first desktop launch', () => {
    let diskBlob: string | null = null;
    const localMap = new Map<string, string>();
    const t0 = Date.UTC(2026, 5, 2, 10, 0, 0);
    const existing = {
      ...createInitialState(t0, 'vi'),
      money: 4321,
      reputation: 17,
    };
    localMap.set(SAVE_STORAGE_KEY, JSON.stringify(existing));

    (globalThis as Record<string, unknown>).window = {
      desktopStorage: {
        readSave: () => diskBlob,
        writeSave: (json: string) => {
          diskBlob = json;
          return true;
        },
        clearSave: () => {
          diskBlob = null;
          return true;
        },
      },
      localStorage: {
        getItem: (k: string) => localMap.get(k) ?? null,
        setItem: (k: string, v: string) => localMap.set(k, v),
        removeItem: (k: string) => localMap.delete(k),
      },
    };

    const loaded = loadGameState(t0 + 5000);
    expect(loaded.state.money).toBe(4321);
    expect(loaded.state.reputation).toBe(17);
    expect(diskBlob).not.toBeNull();
  });
});
