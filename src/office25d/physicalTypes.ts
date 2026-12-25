import type { Locale } from '../i18n/types';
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
  locale?: Locale;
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
  /** True while global world acceleration (+1h/+2h/+5h/Sleep) is actively running */
  isAccelerating?: boolean;
  /** True while Sleep global world acceleration to 08:00 is actively running */
  isSleeping?: boolean;
  /** Active timed player work shift for real outdoor Café walking & Delivery scooter visualization */
  activeWorkShift?: {
    activityId: string;
    jobId: string;
    locationMode: 'home' | 'cafe' | 'delivery';
    title: string;
    progress: number;
  } | null;
}
