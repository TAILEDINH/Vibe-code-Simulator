import {
  createInitialVirtualOfficeState,
  normalizeVirtualOfficeState,
} from './officeBuilder';
import { VirtualDepartmentId, VirtualOfficeState } from './officeTypes';

interface LegacyV11VirtualOffice {
  rooms?: Array<{
    id?: string;
    departmentId?: string;
    customName?: string | null;
  }>;
  placedItems?: Array<{
    itemId?: string;
  }>;
  productWorkAreas?: Array<{
    id?: string;
    sourceType?: 'product' | 'project';
    targetId?: string;
    title?: string;
    departmentId?: string;
    customLabel?: string | null;
    createdAtSimMs?: number;
  }>;
}

const VALID_DEPTS = new Set<VirtualDepartmentId>([
  'general',
  'command_center',
  'planning',
  'research',
  'design',
  'engineering',
  'qa',
  'security',
  'marketing',
  'operations',
  'meeting',
]);

/**
 * Migrates any v11 predefined-9-room VirtualOffice (or earlier v2..v10 saves)
 * into schemaVersion 2 without auto-constructing a completed 9-room headquarters.
 * Preserves unlocked department flags, product work area bindings (re-linked to starter room),
 * and grants fair cash compensation for legacy rooms/furniture that were replaced by freeform construction.
 */
export function migrateVirtualOfficeToV2(
  rawOffice: unknown,
  simEpochMs = 0
): {
  office: VirtualOfficeState;
  creditCompensationUsd: number;
  migratedFromLegacy: boolean;
} {
  if (!rawOffice || typeof rawOffice !== 'object') {
    return {
      office: createInitialVirtualOfficeState(simEpochMs),
      creditCompensationUsd: 0,
      migratedFromLegacy: false,
    };
  }

  const candidate = rawOffice as Record<string, unknown>;
  if (candidate.schemaVersion === 2) {
    return {
      office: normalizeVirtualOfficeState(candidate, simEpochMs),
      creditCompensationUsd: 0,
      migratedFromLegacy: false,
    };
  }

  // Legacy v11 format -> preserve unlocked departments & compensate spent legacy costs cleanly
  const legacy = rawOffice as LegacyV11VirtualOffice;
  const fresh = createInitialVirtualOfficeState(simEpochMs);
  const starterRoomId = fresh.rooms[0]!.id;

  const unlockedDepts = new Set<VirtualDepartmentId>(fresh.unlockedDepartments);
  for (const r of legacy.rooms ?? []) {
    const d = r.departmentId as VirtualDepartmentId | undefined;
    if (d && VALID_DEPTS.has(d)) {
      unlockedDepts.add(d);
    }
  }

  // Re-bind canonical product work areas safely onto starter workspace so player doesn't lose associations
  const preservedAreas = (legacy.productWorkAreas ?? []).map((area, idx) => ({
    id: area.id || `pwa_mig_${idx + 1}`,
    sourceType: (area.sourceType === 'product' ? 'product' : 'project') as 'product' | 'project',
    targetId: String(area.targetId ?? ''),
    title: String(area.title ?? 'Project Pod'),
    departmentId: (area.departmentId && VALID_DEPTS.has(area.departmentId as VirtualDepartmentId)
      ? area.departmentId
      : 'general') as VirtualDepartmentId,
    roomId: starterRoomId,
    customLabel: area.customLabel ?? null,
    createdAtSimMs: typeof area.createdAtSimMs === 'number' ? area.createdAtSimMs : simEpochMs,
  })).filter((a) => Boolean(a.targetId));

  const legacyRoomsCount = Math.max(0, (legacy.rooms?.length ?? 1) - 1);
  const legacyExtraItemsCount = Math.max(0, (legacy.placedItems?.length ?? 1) - 1);
  const compensation = legacyRoomsCount * 450 + legacyExtraItemsCount * 160;

  return {
    office: {
      ...fresh,
      unlockedDepartments: Array.from(unlockedDepts),
      productWorkAreas: preservedAreas,
      legacyMigrationCreditUsd: compensation > 0 ? compensation : undefined,
      structureVersion: fresh.structureVersion + 1,
    },
    creditCompensationUsd: compensation,
    migratedFromLegacy: true,
  };
}
