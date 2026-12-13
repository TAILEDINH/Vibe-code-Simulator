import assert from 'node:assert/strict';
import {
  APP_SETTINGS_STORAGE_KEY,
  DEFAULT_APP_SETTINGS,
  applyQualityPreset,
  getAmbientPopulationForDensity,
  loadAppSettings,
  saveAppSettings,
} from '../src/core/settings/appSettings';
import {
  AUTOSAVE_SLOT_ID,
  SAVE_INDEX_STORAGE_KEY,
  SAVE_SLOT_KEY_PREFIX,
  buildPortableSaveExport,
  commitImportedSave,
  deleteSaveSlot,
  ensureLegacySaveMigrated,
  getMostRecentValidSave,
  listSaveSlots,
  loadFromSlot,
  recoverSlotFromBackup,
  renameSaveSlot,
  saveToSlot,
  validateImportedSaveJson,
} from '../src/engine/saveManager';
import { createInitialState, GAME_VERSION } from '../src/engine/simulation';
import { SAVE_STORAGE_KEY } from '../src/engine/storage';
import { rotDegToFacing4, velocityToFacing4 } from '../src/office25d/characterRenderer';

// Lightweight in-memory localStorage & window mock for Node test execution
class MemoryStorage {
  private map = new Map<string, string>();
  get length(): number {
    return this.map.size;
  }
  key(i: number): string | null {
    return Array.from(this.map.keys())[i] ?? null;
  }
  getItem(k: string): string | null {
    return this.map.get(k) ?? null;
  }
  setItem(k: string, v: string): void {
    this.map.set(k, String(v));
  }
  removeItem(k: string): void {
    this.map.delete(k);
  }
  clear(): void {
    this.map.clear();
  }
}

const memStorage = new MemoryStorage();
(globalThis as unknown as { window: Record<string, unknown> }).window = {
  localStorage: memStorage,
};

let passed = 0;
let failed = 0;

function test(name: string, fn: () => void) {
  memStorage.clear();
  try {
    fn();
    console.log(`  PASS  ${name}`);
    passed++;
  } catch (err) {
    console.error(`  FAIL  ${name}`);
    console.error(err);
    failed++;
  }
}

console.log('Running Polish Update Verification Suite (Save Manager, Export/Import, Settings, Characters)...');

test('1. Non-destructive migration of existing legacy save_v2 into multi-slot manager', () => {
  const legacy = createInitialState();
  legacy.studioName = 'Legacy Founders Lab';
  legacy.money = 12345.67;
  legacy.reputation = 88;
  legacy.calendar.totalDaysElapsed = 14;
  legacy.version = Math.max(2, GAME_VERSION - 1);
  memStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(legacy));

  const idx = ensureLegacySaveMigrated();
  assert.equal(idx.slots.length, 1);
  assert.equal(idx.slots[0]!.id, AUTOSAVE_SLOT_ID);
  assert.equal(idx.slots[0]!.moneyUsd, 12345.67);
  assert.equal(idx.slots[0]!.gameDay, 15);
  assert.equal(idx.slots[0]!.compatibility, 'migratable');

  const loaded = loadFromSlot(AUTOSAVE_SLOT_ID);
  assert.equal(loaded.ok, true);
  assert.equal(loaded.state?.studioName, 'Legacy Founders Lab');
  assert.equal(loaded.state?.money, 12345.67);
  assert.equal(loaded.state?.reputation, 88);
});

test('2. Multi-slot manual save, rename, load, and isolated delete', () => {
  const s1 = createInitialState();
  s1.studioName = 'Alpha Studio';
  s1.money = 5000;
  const slotA = saveToSlot(s1, {
    slotId: 'slot_alpha',
    name: 'Alpha Run',
    kind: 'manual',
    playtimeSec: 420,
    now: 1700000001000,
  });

  const s2 = createInitialState();
  s2.studioName = 'Beta Studio';
  s2.money = 9900;
  const slotB = saveToSlot(s2, {
    slotId: 'slot_beta',
    name: 'Beta Run',
    kind: 'manual',
    playtimeSec: 900,
    now: 1700000005000,
  });

  const list = listSaveSlots();
  assert.equal(list.length, 2);
  assert.equal(list[0]!.id, slotB.id); // most recent first
  assert.equal(getMostRecentValidSave()?.id, slotB.id);

  const renamed = renameSaveSlot(slotA.id, 'Alpha Renamed');
  assert.equal(renamed?.name, 'Alpha Renamed');

  // Delete slot B; slot A must remain completely intact
  assert.equal(deleteSaveSlot(slotB.id), true);
  const afterDelete = listSaveSlots();
  assert.equal(afterDelete.length, 1);
  assert.equal(afterDelete[0]!.id, slotA.id);
  assert.equal(afterDelete[0]!.name, 'Alpha Renamed');

  const loadedA = loadFromSlot(slotA.id);
  assert.equal(loadedA.ok, true);
  assert.equal(loadedA.state?.money, 5000);
});

test('3. Automatic backup creation & safe recovery when primary slot JSON is corrupted', () => {
  const s1 = createInitialState();
  s1.money = 4400;
  saveToSlot(s1, { slotId: 'slot_safe', name: 'Safe Slot', kind: 'manual', playtimeSec: 120 });

  // Second save rotates first save into _bak
  const s2 = createInitialState();
  s2.money = 7700;
  saveToSlot(s2, { slotId: 'slot_safe', name: 'Safe Slot', kind: 'manual', playtimeSec: 240 });

  // Corrupt primary payload
  memStorage.setItem(`${SAVE_SLOT_KEY_PREFIX}slot_safe`, '{corrupted_json!!!');

  const slots = listSaveSlots();
  assert.equal(slots[0]!.compatibility, 'corrupted');

  // Loading recovers cleanly from backup
  const loaded = loadFromSlot('slot_safe');
  assert.equal(loaded.ok, true);
  assert.equal(loaded.recoveredFromBackup, true);
  assert.equal(loaded.state?.money, 4400);

  // Explicit recover restores primary storage
  assert.equal(recoverSlotFromBackup('slot_safe'), true);
  const slotsAfter = listSaveSlots();
  assert.equal(slotsAfter[0]!.compatibility, 'compatible');
});

test('4. Portable .aifs.json Export -> Validate -> Import round-trip without overwriting existing slots', () => {
  const original = createInitialState();
  original.studioName = 'Exported Empire';
  original.money = 28500;
  original.reputation = 72;
  const origSlot = saveToSlot(original, {
    slotId: 'slot_origin',
    name: 'Empire Save',
    kind: 'manual',
    playtimeSec: 3660,
  });

  const exp = buildPortableSaveExport(origSlot.id);
  assert.equal(exp.ok, true);
  assert.ok(exp.fileName?.endsWith('.aifs.json'));
  assert.ok(exp.json);

  const validated = validateImportedSaveJson(exp.json!);
  assert.equal(validated.ok, true);
  assert.equal(validated.suggestedName, 'Empire Save');
  assert.equal(validated.gameState?.money, 28500);

  const importedSlot = commitImportedSave(validated, {
    customName: 'Empire Backup Import',
  });
  assert.ok(importedSlot);
  assert.notEqual(importedSlot!.id, origSlot.id);

  // Both original and imported coexist cleanly
  const all = listSaveSlots();
  assert.equal(all.length, 2);
});

test('5. Strict Import validation rejects tampered checksum, malformed JSON, future version, and non-save files', () => {
  const s = createInitialState();
  saveToSlot(s, { slotId: 'slot_chk', name: 'Chk', kind: 'manual', playtimeSec: 60 });
  const exp = buildPortableSaveExport('slot_chk');
  assert.equal(exp.ok, true);

  // Tamper money inside exported JSON without updating checksum
  const parsed = JSON.parse(exp.json!);
  parsed.gameState.money = 999999999;
  const tamperedRes = validateImportedSaveJson(JSON.stringify(parsed));
  assert.equal(tamperedRes.ok, false);
  assert.match(tamperedRes.error ?? '', /checksum/i);

  // Malformed text / script
  assert.equal(validateImportedSaveJson('<script>alert(1)</script>').ok, false);
  assert.equal(validateImportedSaveJson('{invalid').ok, false);
  assert.equal(validateImportedSaveJson('').ok, false);
  assert.equal(validateImportedSaveJson('{"hello":"world"}').ok, false);

  // Future save version
  const futureState = createInitialState();
  futureState.version = GAME_VERSION + 5;
  const futureRes = validateImportedSaveJson(JSON.stringify(futureState));
  assert.equal(futureRes.ok, false);
  assert.match(futureRes.error ?? '', /version/i);
});

test('6. Persistent AppSettings remain independent of save slots and support quality presets', () => {
  const base = loadAppSettings();
  assert.equal(base.qualityPreset, DEFAULT_APP_SETTINGS.qualityPreset);

  const low = applyQualityPreset(base, 'low');
  assert.equal(low.shadowQuality, 'off');
  assert.equal(low.antiAliasing, false);
  assert.equal(low.ambientDensity, 'low');
  assert.deepEqual(getAmbientPopulationForDensity('low'), { maxVehicles: 6, maxPedestrians: 10 });

  const custom = saveAppSettings({
    ...low,
    locale: 'en',
    masterVolume: 0.65,
    fpsLimit: 30,
    uiScale: 1.1,
    highReadabilityText: true,
    reducedMotion: true,
  });
  assert.equal(custom.locale, 'en');
  assert.ok(memStorage.getItem(APP_SETTINGS_STORAGE_KEY));

  // Clearing save index never wipes user settings
  memStorage.removeItem(SAVE_INDEX_STORAGE_KEY);
  const reloaded = loadAppSettings();
  assert.equal(reloaded.locale, 'en');
  assert.equal(reloaded.masterVolume, 0.65);
  assert.equal(reloaded.fpsLimit, 30);
  assert.equal(reloaded.uiScale, 1.1);
  assert.equal(reloaded.highReadabilityText, true);
  assert.equal(reloaded.reducedMotion, true);
});

test('7. Character 4-direction orientation helpers map isometric axes cleanly', () => {
  assert.equal(rotDegToFacing4(0), 'SE');
  assert.equal(rotDegToFacing4(90), 'SW');
  assert.equal(rotDegToFacing4(180), 'NW');
  assert.equal(rotDegToFacing4(270), 'NE');

  assert.equal(velocityToFacing4(1, 0), 'SE');
  assert.equal(velocityToFacing4(-1, 0), 'NW');
  assert.equal(velocityToFacing4(0, 1), 'SW');
  assert.equal(velocityToFacing4(0, -1), 'NE');
  assert.equal(velocityToFacing4(0, 0, 'SW'), 'SW');
});

console.log(`\nPolish Suite Summary: ${passed} passed, ${failed} failed.`);
if (failed > 0) {
  process.exit(1);
}
