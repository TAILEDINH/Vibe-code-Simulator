import { isDemoEdition } from '../core/demo';
import { simClockToCalendarView } from '../core/clock';
import { getUi, isVietnameseLocale, tp } from '../i18n';
import type { Locale } from '../i18n/types';

function getSlotStorageKey(key: string): string {
  return isDemoEdition() ? `demo_${key}` : key;
}
import { APP_DISPLAY_VERSION } from '../core/settings/appSettings';
import type { GameState, StudioTier, WorldStageId } from '../types/game';
import { GAME_VERSION } from './simulation';
import {
  LEGACY_SAVE_KEY,
  SAVE_STORAGE_KEY,
  migrateLegacyV1Save,
  parseAndApplyOffline,
  saveGameState,
  validateSerializedGameState,
} from './storage';

export const SAVE_INDEX_STORAGE_KEY = 'ai_factory_save_index_v1';
export const SAVE_SLOT_KEY_PREFIX = 'ai_factory_slot_';
export const AUTOSAVE_SLOT_ID = 'autosave';
export const EXPORT_FORMAT_ID = 'ai-factory-simulator-save';
export const EXPORT_SCHEMA_VERSION = 1;
export const MAX_IMPORT_BYTES = 15 * 1024 * 1024; // 15 MB safety ceiling

export type SaveSlotKind = 'autosave' | 'manual' | 'imported';

export type SaveCompatibilityStatus =
  | 'compatible'
  | 'migratable'
  | 'incompatible'
  | 'corrupted';

export interface SaveSlotMetadata {
  id: string;
  name: string;
  kind: SaveSlotKind;
  createdAt: number;
  savedAt: number;
  playtimeSec: number;
  gameDay: number;
  formattedGameDate: string;
  moneyUsd: number;
  reputation: number;
  worldStage: WorldStageId;
  studioTier: StudioTier;
  productsCount: number;
  saveVersion: number;
  appVersion: string;
  compatibility: SaveCompatibilityStatus;
  compatibilityDetail?: string;
}

export interface SaveSlotIndex {
  version: 1;
  activeSlotId: string | null;
  slots: SaveSlotMetadata[];
}

export interface PortableSaveEnvelope {
  format: typeof EXPORT_FORMAT_ID;
  schemaVersion: typeof EXPORT_SCHEMA_VERSION;
  exportedAt: number;
  appVersion: string;
  checksum: string;
  slotMeta: Pick<
    SaveSlotMetadata,
    'name' | 'createdAt' | 'savedAt' | 'playtimeSec' | 'saveVersion' | 'appVersion'
  >;
  gameState: GameState;
}

export interface SaveLoadResult {
  ok: boolean;
  state?: GameState;
  slot?: SaveSlotMetadata;
  recoveredFromBackup?: boolean;
  migratedFromVersion?: number;
  error?: string;
}

export interface ImportValidationResult {
  ok: boolean;
  error?: string;
  suggestedName?: string;
  saveVersion?: number;
  playtimeSec?: number;
  gameState?: GameState;
  migratedFromLegacy?: boolean;
}

export interface DesktopSaveSlotsBridge {
  readIndex: () => string | null;
  writeIndex: (json: string) => boolean;
  readSlot: (slotId: string) => string | null;
  readSlotBackup?: (slotId: string) => string | null;
  writeSlot: (slotId: string, json: string) => boolean;
  writeSlotAsync?: (slotId: string, json: string) => Promise<boolean>;
  deleteSlot: (slotId: string) => boolean;
  exportSaveDialog?: (defaultFileName: string, jsonContent: string) => Promise<{
    ok: boolean;
    canceled?: boolean;
    filePath?: string;
    error?: string;
  }>;
  importSaveDialog?: () => Promise<{
    ok: boolean;
    canceled?: boolean;
    fileName?: string;
    content?: string;
    error?: string;
  }>;
}

declare global {
  interface Window {
    desktopSaveSlots?: DesktopSaveSlotsBridge;
  }
}

export function computeChecksumFnv1a(input: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

function sanitizeSlotId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64) || `slot_${Date.now()}`;
}

export function extractSlotMetadataFromState(
  state: GameState,
  opts: {
    id: string;
    name: string;
    kind: SaveSlotKind;
    createdAt: number;
    savedAt: number;
    playtimeSec: number;
    rawSaveVersion?: number;
  }
): SaveSlotMetadata {
  const cal = simClockToCalendarView(
    state.gameClock?.simEpochMs ?? Date.UTC(2026, 5, 1, 8, 0)
  );
  const rawVer = opts.rawSaveVersion ?? state.version ?? GAME_VERSION;
  const productsCount =
    (state.productRegistry?.length ?? 0) + (state.publishedProducts?.length ?? 0);

  let compatibility: SaveCompatibilityStatus = 'compatible';
  let compatibilityDetail: string | undefined;
  if (rawVer > GAME_VERSION) {
    compatibility = 'incompatible';
    compatibilityDetail = `Save v${rawVer} requires a newer build (current v${GAME_VERSION})`;
  } else if (rawVer < GAME_VERSION) {
    compatibility = 'migratable';
    compatibilityDetail = `Legacy v${rawVer} (auto-migrates cleanly to v${GAME_VERSION})`;
  }

  return {
    id: sanitizeSlotId(opts.id),
    name: opts.name.trim() || 'Studio Save',
    kind: opts.kind,
    createdAt: opts.createdAt,
    savedAt: opts.savedAt,
    playtimeSec: Math.max(0, Math.round(opts.playtimeSec)),
    gameDay: Math.max(1, (state.calendar?.totalDaysElapsed ?? 0) + 1),
    formattedGameDate: cal.formattedDateDdMmYyyy,
    moneyUsd: Math.round((state.money ?? 0) * 100) / 100,
    reputation: Math.round(state.reputation ?? 0),
    worldStage: state.worldStage ?? 'stage_0_rented_room',
    studioTier: state.studioTier ?? 'struggling_indie',
    productsCount,
    saveVersion: rawVer,
    appVersion: APP_DISPLAY_VERSION,
    compatibility,
    compatibilityDetail,
  };
}

function readIndexRaw(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const desk = window.desktopSaveSlots?.readIndex?.();
    if (desk) return desk;
  } catch {
    // Fallback to localStorage
  }
  try {
    return window.localStorage?.getItem(getSlotStorageKey(SAVE_INDEX_STORAGE_KEY)) ?? null;
  } catch {
    return null;
  }
}

function writeIndexRaw(index: SaveSlotIndex): void {
  if (typeof window === 'undefined') return;
  const serialized = JSON.stringify(index);
  try {
    window.desktopSaveSlots?.writeIndex?.(serialized);
  } catch {
    // Fallback cleanly
  }
  try {
    window.localStorage?.setItem(getSlotStorageKey(SAVE_INDEX_STORAGE_KEY), serialized);
  } catch {
    // Ignore quota errors
  }
}

function readSlotPayloadRaw(slotId: string, backup = false): string | null {
  if (typeof window === 'undefined') return null;
  const safeId = sanitizeSlotId(slotId);
  try {
    if (backup && window.desktopSaveSlots?.readSlotBackup) {
      const b = window.desktopSaveSlots.readSlotBackup(safeId);
      if (b) return b;
    } else if (!backup && window.desktopSaveSlots?.readSlot) {
      const r = window.desktopSaveSlots.readSlot(safeId);
      if (r) return r;
    }
  } catch {
    // Fallback to localStorage
  }
  try {
    const key = backup
      ? getSlotStorageKey(`${SAVE_SLOT_KEY_PREFIX}${safeId}_bak`)
      : getSlotStorageKey(`${SAVE_SLOT_KEY_PREFIX}${safeId}`);
    return window.localStorage?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

let slotWriteLock = false;

function writeSlotPayloadSync(slotId: string, serialized: string): boolean {
  if (typeof window === 'undefined') return false;
  if (!validateSerializedGameState(serialized)) {
    return false;
  }
  if (slotWriteLock) return false;
  slotWriteLock = true;
  const safeId = sanitizeSlotId(slotId);
  let wroteDesk = false;
  let wroteLocal = false;
  try {
    try {
      if (window.desktopSaveSlots?.writeSlot) {
        wroteDesk = Boolean(window.desktopSaveSlots.writeSlot(safeId, serialized));
      }
    } catch {
      // Fallback to localStorage
    }
    try {
      if (window.localStorage) {
        const key = getSlotStorageKey(`${SAVE_SLOT_KEY_PREFIX}${safeId}`);
        const bakKey = getSlotStorageKey(`${SAVE_SLOT_KEY_PREFIX}${safeId}_bak`);
        const prev = window.localStorage.getItem(key);
        // Only rotate previous primary into _bak when previous primary itself is structurally valid
        if (prev && validateSerializedGameState(prev)) {
          window.localStorage.setItem(bakKey, prev);
        }
        window.localStorage.setItem(key, serialized);
        wroteLocal = window.localStorage.getItem(key) === serialized;
      }
    } catch {
      // Ignore localStorage quota failure if desktop write succeeded
    }
  } finally {
    slotWriteLock = false;
  }
  return wroteDesk || wroteLocal;
}

function deleteSlotPayload(slotId: string): void {
  if (typeof window === 'undefined') return;
  const safeId = sanitizeSlotId(slotId);
  try {
    window.desktopSaveSlots?.deleteSlot?.(safeId);
  } catch {
    // Ignore
  }
  try {
    window.localStorage?.removeItem(getSlotStorageKey(`${SAVE_SLOT_KEY_PREFIX}${safeId}`));
    window.localStorage?.removeItem(getSlotStorageKey(`${SAVE_SLOT_KEY_PREFIX}${safeId}_bak`));
  } catch {
    // Ignore
  }
}

function loadIndex(): SaveSlotIndex {
  const raw = readIndexRaw();
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as Partial<SaveSlotIndex>;
      if (parsed && Array.isArray(parsed.slots)) {
        return {
          version: 1,
          activeSlotId: typeof parsed.activeSlotId === 'string' ? parsed.activeSlotId : null,
          slots: parsed.slots,
        };
      }
    } catch {
      // Rebuild cleanly below
    }
  }
  return { version: 1, activeSlotId: null, slots: [] };
}

/**
 * Non-destructively migrates any existing pre-Main-Menu save (`save_v2.json` or localStorage
 * `ivcs_life_sim_save_v2` / `ivcs_prototype_save_v1`) into the multi-slot manager on first boot,
 * guaranteeing 100% continuity of player progression without resetting or overwriting existing data.
 */
export function ensureLegacySaveMigrated(now = Date.now()): SaveSlotIndex {
  const index = loadIndex();
  if (index.slots.length > 0 || typeof window === 'undefined') {
    return index;
  }

  let legacyRaw: string | null = null;
  let isV1 = false;
  try {
    legacyRaw = window.desktopStorage?.readSave?.() ?? null;
  } catch {
    legacyRaw = null;
  }
  if (!legacyRaw) {
    try {
      legacyRaw = window.localStorage?.getItem(SAVE_STORAGE_KEY) ?? null;
    } catch {
      legacyRaw = null;
    }
  }
  if (!legacyRaw) {
    try {
      const rawV1 = window.localStorage?.getItem(LEGACY_SAVE_KEY) ?? null;
      if (rawV1) {
        legacyRaw = rawV1;
        isV1 = true;
      }
    } catch {
      legacyRaw = null;
    }
  }

  if (!legacyRaw) return index;

  try {
    let hydrated: GameState | null = null;
    let rawVer = GAME_VERSION;
    if (isV1) {
      hydrated = migrateLegacyV1Save(legacyRaw, now);
      rawVer = 1;
    } else {
      const parsedObj = JSON.parse(legacyRaw) as Partial<GameState>;
      if (
        typeof parsedObj?.version === 'number' &&
        typeof parsedObj?.money === 'number' &&
        parsedObj.calendar &&
        parsedObj.skills
      ) {
        rawVer = parsedObj.version;
        hydrated = parseAndApplyOffline(legacyRaw, now).state;
      }
    }
    if (!hydrated) return index;

    const savedAt =
      typeof hydrated.lastSavedAt === 'number' && Number.isFinite(hydrated.lastSavedAt)
        ? hydrated.lastSavedAt
        : now;
    const meta = extractSlotMetadataFromState(hydrated, {
      id: AUTOSAVE_SLOT_ID,
      name: isVietnameseLocale(hydrated.locale)
        ? 'Tự động lưu (Tiến trình hiện có)'
        : `${getUi(hydrated.locale).common.autosavePrefix} (${getUi(hydrated.locale).saveManager.defaultSaveName})`,
      kind: 'autosave',
      createdAt: savedAt,
      savedAt,
      playtimeSec: Math.max(0, (hydrated.calendar?.totalDaysElapsed ?? 0) * 180),
      rawSaveVersion: rawVer,
    });
    writeSlotPayloadSync(meta.id, JSON.stringify(hydrated));
    const nextIndex: SaveSlotIndex = {
      version: 1,
      activeSlotId: meta.id,
      slots: [meta],
    };
    writeIndexRaw(nextIndex);
    return nextIndex;
  } catch {
    return index;
  }
}

function inspectSlotCompatibility(meta: SaveSlotMetadata): SaveSlotMetadata {
  const raw = readSlotPayloadRaw(meta.id, false);
  const bak = readSlotPayloadRaw(meta.id, true);
  if (!raw && !bak) {
    return {
      ...meta,
      compatibility: 'corrupted',
      compatibilityDetail: 'Save payload missing from storage',
    };
  }

  const probePayload = (
    payload: string | null
  ): { ok: true; version: number } | { ok: false } => {
    if (!payload) return { ok: false };
    try {
      const parsed = JSON.parse(payload) as Partial<GameState>;
      if (
        !parsed ||
        typeof parsed !== 'object' ||
        typeof parsed.money !== 'number' ||
        !Number.isFinite(parsed.money) ||
        !parsed.calendar ||
        !parsed.skills
      ) {
        return { ok: false };
      }
      const v = typeof parsed.version === 'number' ? parsed.version : 0;
      return { ok: true, version: v };
    } catch {
      return { ok: false };
    }
  };

  const primaryProbe = probePayload(raw);
  if (!primaryProbe.ok) {
    const backupProbe = probePayload(bak);
    return {
      ...meta,
      compatibility: 'corrupted',
      compatibilityDetail: backupProbe.ok
        ? 'Primary damaged — valid backup ready for recovery'
        : 'Corrupted save structure and no valid backup found',
    };
  }

  const v = primaryProbe.version;
  if (v > GAME_VERSION) {
    return {
      ...meta,
      saveVersion: v,
      compatibility: 'incompatible',
      compatibilityDetail: `Save v${v} is newer than v${GAME_VERSION}`,
    };
  }
  if (v < GAME_VERSION) {
    return {
      ...meta,
      saveVersion: v,
      compatibility: 'migratable',
      compatibilityDetail: `v${v} -> v${GAME_VERSION} safe migration`,
    };
  }
  return {
    ...meta,
    saveVersion: v,
    compatibility: 'compatible',
    compatibilityDetail: undefined,
  };
}

export function listSaveSlots(): SaveSlotMetadata[] {
  const index = ensureLegacySaveMigrated();
  return index.slots
    .map(inspectSlotCompatibility)
    .sort((a, b) => b.savedAt - a.savedAt);
}

export function getMostRecentValidSave(): SaveSlotMetadata | null {
  const slots = listSaveSlots();
  return (
    slots.find((s) => s.compatibility === 'compatible' || s.compatibility === 'migratable') ??
    null
  );
}

export function getActiveSlotId(): string | null {
  return ensureLegacySaveMigrated().activeSlotId;
}

export function setActiveSlotId(slotId: string | null): void {
  const idx = ensureLegacySaveMigrated();
  writeIndexRaw({ ...idx, activeSlotId: slotId });
}

export function saveToSlot(
  state: GameState,
  opts: {
    slotId?: string;
    name: string;
    kind: SaveSlotKind;
    playtimeSec: number;
    now?: number;
    mirrorLegacy?: boolean;
  }
): SaveSlotMetadata {
  const now = opts.now ?? Date.now();
  const idx = ensureLegacySaveMigrated(now);
  const slotId = sanitizeSlotId(
    opts.slotId || (opts.kind === 'autosave' ? AUTOSAVE_SLOT_ID : `slot_${now}_${Math.floor(Math.random() * 1000)}`)
  );
  const existing = idx.slots.find((s) => s.id === slotId);
  const payloadState: GameState = {
    ...state,
    lastSavedAt: now,
  };
  const serialized = JSON.stringify(payloadState);
  writeSlotPayloadSync(slotId, serialized);

  if (opts.mirrorLegacy !== false) {
    // Keep legacy single-file save synchronized for zero-regression compatibility
    saveGameState(payloadState, now);
  }

  const meta = extractSlotMetadataFromState(payloadState, {
    id: slotId,
    name: opts.name,
    kind: opts.kind,
    createdAt: existing?.createdAt ?? now,
    savedAt: now,
    playtimeSec: opts.playtimeSec,
  });

  const nextSlots = [
    ...idx.slots.filter((s) => s.id !== slotId),
    meta,
  ].sort((a, b) => b.savedAt - a.savedAt);

  writeIndexRaw({
    version: 1,
    activeSlotId: slotId,
    slots: nextSlots,
  });

  return meta;
}

export function loadFromSlot(slotId: string, now = Date.now()): SaveLoadResult {
  const idx = ensureLegacySaveMigrated(now);
  const meta = idx.slots.find((s) => s.id === slotId);
  if (!meta) {
    return { ok: false, error: 'Save slot not found.' };
  }

  const tryParse = (raw: string | null): { state: GameState; rawVersion: number } | null => {
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw) as Partial<GameState>;
      if (!parsed || typeof parsed !== 'object') return null;
      const rawVer = typeof parsed.version === 'number' ? parsed.version : 0;
      if (rawVer > GAME_VERSION) return null;
      if (typeof parsed.money !== 'number' || !parsed.calendar || !parsed.skills) {
        return null;
      }
      const res = parseAndApplyOffline(raw, now);
      return { state: res.state, rawVersion: rawVer };
    } catch {
      return null;
    }
  };

  const primaryRaw = readSlotPayloadRaw(slotId, false);
  if (primaryRaw) {
    try {
      const probe = JSON.parse(primaryRaw) as Partial<GameState>;
      if (typeof probe?.version === 'number' && probe.version > GAME_VERSION) {
        return {
          ok: false,
          error: `Incompatible save version v${probe.version} (this build supports up to v${GAME_VERSION}).`,
        };
      }
    } catch {
      // Fall through to backup check
    }
  }

  const primary = tryParse(primaryRaw);
  if (primary) {
    setActiveSlotId(slotId);
    return {
      ok: true,
      state: primary.state,
      slot: meta,
      migratedFromVersion:
        primary.rawVersion < GAME_VERSION ? primary.rawVersion : undefined,
    };
  }

  // Safe automatic backup recovery (does NOT overwrite the primary file blindly)
  const backup = tryParse(readSlotPayloadRaw(slotId, true));
  if (backup) {
    setActiveSlotId(slotId);
    return {
      ok: true,
      state: backup.state,
      slot: meta,
      recoveredFromBackup: true,
      migratedFromVersion:
        backup.rawVersion < GAME_VERSION ? backup.rawVersion : undefined,
    };
  }

  return {
    ok: false,
    error: 'Save file is corrupted and no valid backup was found. Original data was left untouched.',
  };
}

export function renameSaveSlot(slotId: string, newName: string): SaveSlotMetadata | null {
  const trimmed = newName.trim();
  if (!trimmed) return null;
  const idx = ensureLegacySaveMigrated();
  let updated: SaveSlotMetadata | null = null;
  const nextSlots = idx.slots.map((s) => {
    if (s.id === slotId) {
      updated = { ...s, name: trimmed.slice(0, 48) };
      return updated;
    }
    return s;
  });
  if (!updated) return null;
  writeIndexRaw({ ...idx, slots: nextSlots });
  return updated;
}

export function deleteSaveSlot(slotId: string): boolean {
  const idx = ensureLegacySaveMigrated();
  const existed = idx.slots.some((s) => s.id === slotId);
  if (!existed) return false;
  deleteSlotPayload(slotId);
  const nextSlots = idx.slots.filter((s) => s.id !== slotId);
  const nextActive =
    idx.activeSlotId === slotId ? (nextSlots[0]?.id ?? null) : idx.activeSlotId;
  writeIndexRaw({
    version: 1,
    activeSlotId: nextActive,
    slots: nextSlots,
  });
  return true;
}

export function recoverSlotFromBackup(slotId: string): boolean {
  const bak = readSlotPayloadRaw(slotId, true);
  if (!bak) return false;
  try {
    const parsed = JSON.parse(bak) as Partial<GameState>;
    if (typeof parsed?.money !== 'number' || !parsed.calendar || !parsed.skills) {
      return false;
    }
    return writeSlotPayloadSync(slotId, bak);
  } catch {
    return false;
  }
}

export function buildPortableSaveExport(slotId: string, now = Date.now()): {
  ok: boolean;
  fileName?: string;
  json?: string;
  error?: string;
} {
  const loaded = loadFromSlot(slotId, now);
  if (!loaded.ok || !loaded.state || !loaded.slot) {
    return { ok: false, error: loaded.error || 'Could not load slot for export.' };
  }
  const stateJson = JSON.stringify(loaded.state);
  const envelope: PortableSaveEnvelope = {
    format: EXPORT_FORMAT_ID,
    schemaVersion: EXPORT_SCHEMA_VERSION,
    exportedAt: now,
    appVersion: APP_DISPLAY_VERSION,
    checksum: computeChecksumFnv1a(stateJson),
    slotMeta: {
      name: loaded.slot.name,
      createdAt: loaded.slot.createdAt,
      savedAt: loaded.slot.savedAt,
      playtimeSec: loaded.slot.playtimeSec,
      saveVersion: loaded.slot.saveVersion,
      appVersion: loaded.slot.appVersion,
    },
    gameState: loaded.state,
  };
  const safeName = loaded.slot.name
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 32) || 'StudioSave';
  const dateStamp = new Date(now).toISOString().slice(0, 10);
  const fileName = `AI-Factory_${safeName}_Day${loaded.slot.gameDay}_${dateStamp}.aifs.json`;
  return {
    ok: true,
    fileName,
    json: JSON.stringify(envelope, null, 2),
  };
}

export async function exportSaveSlotToFile(slotId: string): Promise<{
  ok: boolean;
  canceled?: boolean;
  fileName?: string;
  filePath?: string;
  error?: string;
}> {
  const built = buildPortableSaveExport(slotId);
  if (!built.ok || !built.json || !built.fileName) {
    return { ok: false, error: built.error };
  }

  // Native Electron save dialog when running on desktop
  if (typeof window !== 'undefined' && window.desktopSaveSlots?.exportSaveDialog) {
    const res = await window.desktopSaveSlots.exportSaveDialog(built.fileName, built.json);
    return {
      ok: res.ok,
      canceled: res.canceled,
      fileName: built.fileName,
      filePath: res.filePath,
      error: res.error,
    };
  }

  // Browser Blob download fallback
  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    const blob = new Blob([built.json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = built.fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
    return { ok: true, fileName: built.fileName };
  }

  return { ok: false, error: 'File export is unavailable in this environment.' };
}

/**
 * Strictly validates an imported save JSON string before accepting it.
 * Rejects non-JSON, executable scripts, oversized payloads, invalid versions,
 * tampered checksums, or missing core simulation fields.
 */
export function validateImportedSaveJson(
  rawText: string,
  now = Date.now()
): ImportValidationResult {
  if (typeof rawText !== 'string' || !rawText.trim()) {
    return { ok: false, error: 'Imported file is empty.' };
  }
  if (rawText.length > MAX_IMPORT_BYTES) {
    return { ok: false, error: 'Imported file exceeds maximum allowed save size (15 MB).' };
  }
  const trimmed = rawText.trim();
  if (!trimmed.startsWith('{') || !trimmed.endsWith('}')) {
    return { ok: false, error: 'Invalid save format: file must be a valid JSON save object.' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return { ok: false, error: 'Corrupted save file: JSON syntax could not be parsed.' };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: 'Invalid save structure.' };
  }

  const obj = parsed as Record<string, unknown>;

  // Case 1: Portable AI Factory Simulator Envelope (.aifs.json)
  if (obj.format === EXPORT_FORMAT_ID) {
    if (
      typeof obj.schemaVersion !== 'number' ||
      obj.schemaVersion > EXPORT_SCHEMA_VERSION
    ) {
      return {
        ok: false,
        error: `Unsupported export schema version (${String(obj.schemaVersion)}).`,
      };
    }
    const rawState = obj.gameState as Partial<GameState> | undefined;
    if (!rawState || typeof rawState !== 'object') {
      return { ok: false, error: 'Export envelope is missing gameState payload.' };
    }
    if (typeof obj.checksum === 'string' && obj.checksum.length > 0) {
      const expected = computeChecksumFnv1a(JSON.stringify(rawState));
      if (expected !== obj.checksum) {
        return {
          ok: false,
          error: 'Checksum verification failed: the save file may be corrupted or modified.',
        };
      }
    }
    const saveVer = typeof rawState.version === 'number' ? rawState.version : 0;
    if (!Number.isInteger(saveVer) || saveVer < 2 || saveVer > GAME_VERSION) {
      return {
        ok: false,
        error: `Unsupported save version v${saveVer} (supported: v2..v${GAME_VERSION}).`,
      };
    }
    if (typeof rawState.money !== 'number' || !rawState.calendar || !rawState.skills) {
      return { ok: false, error: 'Save payload is missing required progression fields.' };
    }
    const hydrated = parseAndApplyOffline(JSON.stringify(rawState), now).state;
    const meta = (obj.slotMeta ?? {}) as Partial<SaveSlotMetadata>;
    return {
      ok: true,
      suggestedName: typeof meta.name === 'string' && meta.name.trim() ? meta.name.trim() : 'Imported Studio',
      saveVersion: saveVer,
      playtimeSec: typeof meta.playtimeSec === 'number' ? meta.playtimeSec : 0,
      gameState: hydrated,
      migratedFromLegacy: saveVer < GAME_VERSION,
    };
  }

  // Case 2: Raw save_v2.json (legacy single-file backup)
  const rawLegacy = obj as Partial<GameState>;
  if (
    typeof rawLegacy.version === 'number' &&
    typeof rawLegacy.money === 'number' &&
    rawLegacy.calendar &&
    rawLegacy.skills
  ) {
    if (rawLegacy.version > GAME_VERSION || rawLegacy.version < 2) {
      return {
        ok: false,
        error: `Unsupported save version v${rawLegacy.version} (supported: v2..v${GAME_VERSION}).`,
      };
    }
    const hydrated = parseAndApplyOffline(trimmed, now).state;
    return {
      ok: true,
      suggestedName: 'Imported Backup',
      saveVersion: rawLegacy.version,
      playtimeSec: Math.max(0, (hydrated.calendar?.totalDaysElapsed ?? 0) * 180),
      gameState: hydrated,
      migratedFromLegacy: rawLegacy.version < GAME_VERSION,
    };
  }

  return {
    ok: false,
    error: 'Unrecognized file: not a valid Vibe Code Simulator save file.',
  };
}

export function commitImportedSave(
  validated: ImportValidationResult,
  opts?: { targetSlotId?: string; customName?: string; now?: number }
): SaveSlotMetadata | null {
  if (!validated.ok || !validated.gameState) return null;
  const now = opts?.now ?? Date.now();
  const name =
    opts?.customName?.trim() ||
    `${validated.suggestedName || 'Imported Save'} (Import)`;
  return saveToSlot(validated.gameState, {
    slotId: opts?.targetSlotId || `imp_${now}_${Math.floor(Math.random() * 1000)}`,
    name,
    kind: 'imported',
    playtimeSec: validated.playtimeSec ?? 0,
    now,
    mirrorLegacy: false,
  });
}

export function formatPlaytime(seconds: number, locale: Locale): string {
  const s = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  if (hrs > 0) {
    return isVietnameseLocale(locale) ? `${hrs}g ${mins}p` : `${hrs}h ${mins}m`;
  }
  if (mins > 0) {
    return tp(locale, 'minutes', mins);
  }
  return isVietnameseLocale(locale) ? '< 1 phút' : '< 1 min';
}
