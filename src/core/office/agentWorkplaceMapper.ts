import { isVietnameseLocale } from '../../i18n/locales';
import type { Locale } from '../../i18n/types';
import { ScheduledActivity } from '../clock/gameClock';
import { ProductOperationsState } from '../operations';
import { ProjectAgentRole, StudioProject } from '../projects/projectOrchestrator';
import {
  UsableWorkstationSlot,
  computeUsableWorkstations,
} from './officeBuilder';
import { DEPARTMENT_REQUIREMENTS_BY_ID } from './officeCatalog';
import {
  RoomReadinessReport,
  evaluateRoomReadiness,
  getRoomAccessTile,
} from './officePathfinding';
import { FreeformRoom, VirtualDepartmentId, VirtualOfficeState } from './officeTypes';

export type AgentEmployeeStatus = 'working' | 'reviewing' | 'paused' | 'idle' | 'unassigned';

export type RobotArchetype =
  | 'planner'
  | 'researcher'
  | 'designer'
  | 'coder'
  | 'qa'
  | 'marketing'
  | 'operations'
  | 'manager';

export type RobotAnimState =
  | 'idle'
  | 'walking'
  | 'working_desk'
  | 'typing'
  | 'inspecting_screen'
  | 'reviewing_board'
  | 'meeting'
  | 'testing_device'
  | 'presenting';

export interface VirtualOfficeEmployee {
  id: string;
  agentKey: string;
  name: string;
  roleLabel: string;
  archetype: RobotArchetype;
  animState: RobotAnimState;
  departmentId: VirtualDepartmentId;
  roomId: string | null;
  isManager: boolean;
  source: 'project_task' | 'product_ops' | 'department_lead';
  projectId: string | null;
  productId: string | null;
  taskLabel: string;
  status: AgentEmployeeStatus;
  /** Walkable destination tile inside room or waiting hall */
  targetTileX: number;
  targetTileY: number;
  assignedWorkstationId: string | null;
  unassignedReason?: 'insufficient_workstations' | 'no_matching_room' | null;
}

export interface OrgDepartmentSummary {
  departmentId: VirtualDepartmentId;
  roomId: string;
  roomName: string;
  accentColor: string;
  leadEmployee: VirtualOfficeEmployee | null;
  employees: VirtualOfficeEmployee[];
  workstationCount: number;
  readiness: RoomReadinessReport;
}

export interface VirtualOfficeWorkforce {
  employees: VirtualOfficeEmployee[];
  departments: OrgDepartmentSummary[];
  activeRobotCount: number;
  assignedCount: number;
  unassignedCount: number;
  totalWorkstations: number;
  capacityWarning: boolean;
  totalRobotCount: number;
}

export function mapRoleToDepartment(
  role: ProjectAgentRole | string
): VirtualDepartmentId {
  switch (role) {
    case 'planner':
      return 'planning';
    case 'researcher':
      return 'research';
    case 'designer':
      return 'design';
    case 'architect':
    case 'coder':
      return 'engineering';
    case 'qa':
      return 'qa';
    case 'reviewer':
      return 'security';
    case 'marketing':
    case 'growth':
    case 'marketing_strategy':
    case 'community_distribution':
    case 'content_creative':
    case 'seo_growth':
    case 'social_media':
      return 'marketing';
    case 'support':
    case 'operations':
    case 'analyst':
    case 'ops_manager':
    case 'business_analytics':
    case 'customer_feedback':
    case 'product_monitoring':
      return 'operations';
    default:
      return 'command_center';
  }
}

export function mapRoleToArchetype(
  role: string,
  isManager: boolean
): RobotArchetype {
  if (isManager) return 'manager';
  switch (role) {
    case 'planner':
      return 'planner';
    case 'researcher':
      return 'researcher';
    case 'designer':
      return 'designer';
    case 'qa':
      return 'qa';
    case 'marketing':
    case 'growth':
    case 'marketing_strategy':
    case 'community_distribution':
    case 'content_creative':
    case 'seo_growth':
    case 'social_media':
      return 'marketing';
    case 'support':
    case 'operations':
    case 'analyst':
    case 'ops_manager':
    case 'business_analytics':
    case 'customer_feedback':
    case 'product_monitoring':
      return 'operations';
    default:
      return 'coder';
  }
}

function chooseWorkingAnimation(
  archetype: RobotArchetype,
  status: AgentEmployeeStatus
): RobotAnimState {
  if (status === 'idle' || status === 'paused' || status === 'unassigned') {
    return 'idle';
  }
  if (status === 'reviewing') return 'reviewing_board';
  switch (archetype) {
    case 'planner':
      return 'reviewing_board';
    case 'researcher':
      return 'inspecting_screen';
    case 'designer':
      return 'working_desk';
    case 'coder':
      return 'typing';
    case 'qa':
      return 'testing_device';
    case 'marketing':
      return 'presenting';
    case 'operations':
      return 'inspecting_screen';
    case 'manager':
      return 'meeting';
  }
}

function findBestAvailableWorkstation(params: {
  office: VirtualOfficeState;
  allSlots: UsableWorkstationSlot[];
  claimedSlotIds: Set<string>;
  preferredRoomId?: string | null;
  preferredDepartment: VirtualDepartmentId;
}): { slot: UsableWorkstationSlot | null; room: FreeformRoom | null } {
  const { office, allSlots, claimedSlotIds, preferredRoomId, preferredDepartment } =
    params;

  const isOpen = (s: UsableWorkstationSlot) =>
    s.accessible && !claimedSlotIds.has(s.id);

  // 1) Explicit manual room override or assigned product work area room
  if (preferredRoomId) {
    const direct = allSlots.find((s) => s.roomId === preferredRoomId && isOpen(s));
    if (direct) {
      return {
        slot: direct,
        room: office.rooms.find((r) => r.id === direct.roomId) ?? null,
      };
    }
  }

  // 2) Exact matching department room workstation
  const deptMatch = allSlots.find(
    (s) => s.departmentId === preferredDepartment && isOpen(s)
  );
  if (deptMatch) {
    return {
      slot: deptMatch,
      room: office.rooms.find((r) => r.id === deptMatch.roomId) ?? null,
    };
  }

  // 3) Open-plan workspace ('general') or Command Center
  const generalMatch = allSlots.find(
    (s) =>
      (s.departmentId === 'general' || s.departmentId === 'command_center') &&
      isOpen(s)
  );
  if (generalMatch) {
    return {
      slot: generalMatch,
      room: office.rooms.find((r) => r.id === generalMatch.roomId) ?? null,
    };
  }

  // 4) Any open usable workstation in any unlocked room
  const fallback = allSlots.find(isOpen) ?? null;
  return {
    slot: fallback,
    room: fallback
      ? office.rooms.find((r) => r.id === fallback.roomId) ?? null
      : null,
  };
}

/**
 * Maps canonical active Agents/Subagents/Ops onto usable 1:1 workstations inside the
 * player-built Virtual Office HQ. Excess Agents are surfaced as unassigned with a clear
 * capacity warning instead of overlapping at a crowded desk.
 */
export function deriveVirtualOfficeWorkforce(params: {
  office: VirtualOfficeState;
  studioProjects: StudioProject[];
  scheduledActivities: ScheduledActivity[];
  productOperations?: ProductOperationsState;
  locale: Locale;
  scopeProductId?: string | null;
  scopeProjectId?: string | null;
}): VirtualOfficeWorkforce {
  const {
    office,
    studioProjects,
    scheduledActivities,
    productOperations,
    locale,
    scopeProductId,
    scopeProjectId,
  } = params;
  const scopedTarget =
    scopeProductId && scopeProductId !== 'studio_flagship_hq'
      ? scopeProductId
      : null;
  const isVi = isVietnameseLocale(locale);
  const employees: VirtualOfficeEmployee[] = [];
  const allWorkstations = computeUsableWorkstations(office);
  const claimedSlotIds = new Set<string>();
  const readinessByRoom = new Map<string, RoomReadinessReport>();
  for (const room of office.rooms) {
    readinessByRoom.set(room.id, evaluateRoomReadiness(office, room));
  }

  const waitingSpot = (room: FreeformRoom | null, idx: number) => {
    if (room) {
      const tile = getRoomAccessTile(office, room);
      return { x: tile.x + (idx % 2) * 0.25, y: tile.y + Math.floor(idx / 2) * 0.2 };
    }
    return {
      x: office.mainEntrance.x + ((idx % 3) - 1) * 0.35,
      y: Math.min(office.unlockedBounds.maxY - 1, office.mainEntrance.y),
    };
  };

  const assignWorker = (cfg: {
    id: string;
    agentKey: string;
    name: string;
    roleLabel: string;
    archetype: RobotArchetype;
    preferredDepartment: VirtualDepartmentId;
    preferredRoomId?: string | null;
    isManager: boolean;
    source: VirtualOfficeEmployee['source'];
    projectId: string | null;
    productId: string | null;
    taskLabel: string;
    baseStatus: AgentEmployeeStatus;
  }) => {
    const manualRoom = office.manualAgentAssignments[cfg.agentKey] ?? null;
    const chosen = findBestAvailableWorkstation({
      office,
      allSlots: allWorkstations,
      claimedSlotIds,
      preferredRoomId: manualRoom ?? cfg.preferredRoomId,
      preferredDepartment: cfg.preferredDepartment,
    });

    if (chosen.slot) {
      claimedSlotIds.add(chosen.slot.id);
      const status = cfg.baseStatus;
      employees.push({
        id: cfg.id,
        agentKey: cfg.agentKey,
        name: cfg.name,
        roleLabel: cfg.roleLabel,
        archetype: cfg.archetype,
        animState: chooseWorkingAnimation(cfg.archetype, status),
        departmentId: chosen.room?.departmentId ?? cfg.preferredDepartment,
        roomId: chosen.slot.roomId,
        isManager: cfg.isManager,
        source: cfg.source,
        projectId: cfg.projectId,
        productId: cfg.productId,
        taskLabel: cfg.taskLabel,
        status,
        targetTileX: chosen.slot.sitX,
        targetTileY: chosen.slot.sitY,
        assignedWorkstationId: chosen.slot.id,
        unassignedReason: null,
      });
      return;
    }

    // No open usable workstation -> place near department/entrance & warn cleanly
    const targetRoom =
      (manualRoom ? office.rooms.find((r) => r.id === manualRoom) : null) ??
      office.rooms.find((r) => r.departmentId === cfg.preferredDepartment) ??
      office.rooms[0] ??
      null;
    const spot = waitingSpot(targetRoom, employees.length);
    const status: AgentEmployeeStatus =
      cfg.baseStatus === 'idle' ? 'idle' : 'unassigned';
    employees.push({
      id: cfg.id,
      agentKey: cfg.agentKey,
      name: cfg.name,
      roleLabel: cfg.roleLabel,
      archetype: cfg.archetype,
      animState: 'idle',
      departmentId: targetRoom?.departmentId ?? cfg.preferredDepartment,
      roomId: targetRoom?.id ?? null,
      isManager: cfg.isManager,
      source: cfg.source,
      projectId: cfg.projectId,
      productId: cfg.productId,
      taskLabel: cfg.taskLabel,
      status,
      targetTileX: spot.x,
      targetTileY: spot.y,
      assignedWorkstationId: null,
      unassignedReason: 'insufficient_workstations',
    });
  };

  // 1) Active scheduled AI project tasks -> canonical robotic workers
  const seenKeys = new Set<string>();
  const activeTaskByProject = new Map<string, ScheduledActivity[]>();
  for (const act of scheduledActivities) {
    if (act.status !== 'in_progress') continue;
    const pid = act.payload?.studioProjectId ? String(act.payload.studioProjectId) : null;
    if (pid) {
      const list = activeTaskByProject.get(pid) ?? [];
      list.push(act);
      activeTaskByProject.set(pid, list);
    }
  }

  for (const proj of studioProjects) {
    if (
      proj.state === 'completed' ||
      proj.state === 'cancelled' ||
      proj.state === 'failed'
    ) {
      continue;
    }
    if (
      scopedTarget &&
      proj.id !== scopedTarget &&
      proj.targetProductId !== scopedTarget &&
      (!scopeProjectId || proj.id !== scopeProjectId)
    ) {
      continue;
    }
    const acts = activeTaskByProject.get(proj.id) ?? [];
    const productArea = office.productWorkAreas.find(
      (a) =>
        (a.sourceType === 'project' && a.targetId === proj.id) ||
        (proj.targetProductId &&
          a.sourceType === 'product' &&
          a.targetId === proj.targetProductId)
    );

    if (acts.length > 0) {
      for (const act of acts) {
        const role = String(act.payload?.agentRole ?? 'coder');
        const subKey = act.payload?.subKey ? String(act.payload.subKey) : '';
        const name = String(act.payload?.subAgentName ?? `${role.toUpperCase()}-Bot`);
        const dedup = `${proj.id}_${role}_${subKey}_${name}`;
        if (seenKeys.has(dedup)) continue;
        seenKeys.add(dedup);

        const prefDept = productArea
          ? productArea.departmentId
          : mapRoleToDepartment(role);
        assignWorker({
          id: `emp_${dedup}`,
          agentKey: dedup,
          name,
          roleLabel: role,
          archetype: mapRoleToArchetype(role, false),
          preferredDepartment: prefDept,
          preferredRoomId: productArea?.roomId ?? null,
          isManager: false,
          source: 'project_task',
          projectId: proj.id,
          productId: proj.targetProductId ?? null,
          taskLabel: String(act.payload?.taskName ?? act.title),
          baseStatus: proj.activeGate ? 'reviewing' : 'working',
        });
      }
    } else if (proj.activeGate !== null || proj.state === 'waiting_for_resources') {
      const role = proj.activeGate ? 'reviewer' : 'planner';
      assignWorker({
        id: `emp_wait_${proj.id}`,
        agentKey: `wait_${proj.id}`,
        name: `Coord-${proj.title.slice(0, 8)}`,
        roleLabel: role,
        archetype: 'manager',
        preferredDepartment: productArea?.departmentId ?? 'command_center',
        preferredRoomId: productArea?.roomId ?? null,
        isManager: true,
        source: 'project_task',
        projectId: proj.id,
        productId: proj.targetProductId ?? null,
        taskLabel: proj.activeGate
          ? isVi
            ? 'Chờ Founder duyệt Gate'
            : 'Awaiting Founder Gate'
          : isVi
          ? 'Chờ Quota Reset'
          : 'Waiting for Quota Reset',
        baseStatus: proj.activeGate ? 'reviewing' : 'paused',
      });
    }
  }

  // 2) Active autonomous Product Operations Agents
  for (const team of productOperations?.teams ?? []) {
    if (team.status !== 'active') continue;
    if (scopedTarget && team.productId !== scopedTarget) continue;
    const opsAssignments = (productOperations?.assignments ?? []).filter(
      (a) => a.operationsTeamId === team.operationsTeamId && a.enabled
    );
    for (const assign of opsAssignments) {
      const roleDept = mapRoleToDepartment(assign.role);
      const agentKey = `ops_${team.operationsTeamId}_${assign.role}`;
      assignWorker({
        id: `emp_${agentKey}`,
        agentKey,
        name: `Ops-${assign.role.split('_')[0]!.toUpperCase()}`,
        roleLabel: assign.role,
        archetype: mapRoleToArchetype(assign.role, false),
        preferredDepartment: roleDept,
        isManager: false,
        source: 'product_ops',
        projectId: null,
        productId: team.productId,
        taskLabel: isVi
          ? `Vận hành sản phẩm (${assign.role})`
          : `Product Ops (${assign.role})`,
        baseStatus: 'working',
      });
    }
  }

  // 3) One permanent Department Supervisor Lead for the Command Center or first active room
  if (office.rooms.length > 0 && employees.length === 0) {
    const starter = office.rooms[0]!;
    const starterWs = allWorkstations.find((s) => s.roomId === starter.id && s.accessible);
    const tile = starterWs
      ? { x: starterWs.sitX, y: starterWs.sitY }
      : getRoomAccessTile(office, starter);
    if (starterWs) claimedSlotIds.add(starterWs.id);
    employees.push({
      id: `lead_${starter.id}`,
      agentKey: `lead_${starter.id}`,
      name: 'HQ-LEAD',
      roleLabel: isVi ? 'Điều Phối Viên HQ' : 'HQ Coordinator',
      archetype: 'manager',
      animState: 'idle',
      departmentId: starter.departmentId,
      roomId: starter.id,
      isManager: true,
      source: 'department_lead',
      projectId: null,
      productId: null,
      taskLabel: isVi ? 'Sẵn sàng điều phối' : 'Ready for project dispatch',
      status: 'idle',
      targetTileX: tile.x,
      targetTileY: tile.y,
      assignedWorkstationId: starterWs?.id ?? null,
      unassignedReason: null,
    });
  }

  const departments: OrgDepartmentSummary[] = office.rooms.map((room) => {
    const req = DEPARTMENT_REQUIREMENTS_BY_ID[room.departmentId];
    const deptEmployees = employees.filter((e) => e.roomId === room.id);
    const wsCount = allWorkstations.filter(
      (s) => s.roomId === room.id && s.accessible
    ).length;
    return {
      departmentId: room.departmentId,
      roomId: room.id,
      roomName:
        room.customName ?? (isVi ? req?.nameVi ?? room.departmentId : req?.nameEn ?? room.departmentId),
      accentColor: room.accentColor,
      leadEmployee: deptEmployees.find((e) => e.isManager) ?? null,
      employees: deptEmployees,
      workstationCount: wsCount,
      readiness: readinessByRoom.get(room.id) ?? evaluateRoomReadiness(office, room),
    };
  });

  const assignedCount = employees.filter((e) => e.assignedWorkstationId !== null).length;
  const unassignedCount = employees.filter(
    (e) => e.unassignedReason === 'insufficient_workstations'
  ).length;
  const activeRobotCount = employees.filter((e) => e.status === 'working').length;

  return {
    employees,
    departments,
    activeRobotCount,
    assignedCount,
    unassignedCount,
    totalWorkstations: allWorkstations.filter((w) => w.accessible).length,
    capacityWarning: unassignedCount > 0,
    totalRobotCount: employees.length,
  };
}
