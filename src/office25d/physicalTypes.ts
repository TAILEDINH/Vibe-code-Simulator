import type { VirtualOfficeEmployee } from '../core/office/agentWorkplaceMapper';
import type { VirtualOfficeState } from '../core/office/officeTypes';
import type {
  ActiveSpaceMode,
  AgentId,
  SimSpeed,
  StudioTier,
  UpgradeId,
  VirtualStudioStageId,
  WorldStageId,
} from '../types/game';

export type StudioZoneKey =
  | 'computer'
  | 'notice_board'
  | 'academy'
  | 'ai_agents'
  | 'server_rack'
  | 'products'
  | 'bed';

export interface StudioSceneState {
  locale?: 'en' | 'vi';
  ownedUpgrades: UpgradeId[];
  studioTier: StudioTier;
  worldStage?: WorldStageId;
  activeSpace?: ActiveSpaceMode;
  virtualStudioStage?: VirtualStudioStageId;
  viewingPhysicalStage?: WorldStageId | null;
  viewingVirtualStage?: VirtualStudioStageId | null;
  virtualOffice?: VirtualOfficeState;
  virtualEmployees?: VirtualOfficeEmployee[];
  isBuilding: boolean;
  buildStage: 'idle' | 'planning' | 'building' | 'review';
  buildProgress: number;
  isTraining: boolean;
  activeAgentId: AgentId;
  publishedCount: number;
  celebrationNonce: number;
  simSpeed: SimSpeed;
  isPaused?: boolean;
  activeStudioProjectsCount?: number;
  activeAgentRoles?: string[];
  hasPendingHitlGate?: boolean;
  hasPausedQuotaProject?: boolean;
  routerUnlocked?: boolean;
  routerEnabled?: boolean;
  ownedAccountsCount?: number;
  /** Authoritative GameClock epoch ms used by 24h traffic/pedestrian population schedule */
  simEpochMs?: number;
  /** Active timed player work shift for real outdoor Café walking & Delivery scooter visualization */
  activeWorkShift?: {
    activityId: string;
    jobId: string;
    locationMode: 'home' | 'cafe' | 'delivery';
    title: string;
    progress: number;
  } | null;
}
