import {
  AgentId,
  AgentRole,
  ProductCategory,
  QualityMetricId,
  SkillId,
} from './game';

/**
 * PHASE 2 ROADMAP ARCHITECTURE TYPES
 *
 * These interfaces establish clean extension points for the four approved Phase 2
 * systems without altering Phase 1 save compatibility (`ivcs_prototype_save_v1`).
 */

// ---------------------------------------------------------------------------
// A. Multi-Agent Teams & Workflow Pipelines
// ---------------------------------------------------------------------------

export type WorkflowStage = 'research' | 'design' | 'build' | 'qa';

export interface AgentTeamSlot {
  role: AgentRole;
  agentId: AgentId;
  stage: WorkflowStage;
  allocationPct: number; // 0-100
}

export interface RoleSynergyBonus {
  pair: [AgentRole, AgentRole];
  bonusLabel: string;
  metricModifiers: Partial<Record<QualityMetricId, number>>;
  speedMultiplier: number;
}

export interface ReviewGatePolicy {
  stage: WorkflowStage;
  requireManualApproval: boolean;
  minClarityThreshold: number;
  autoReworkOnFail: boolean;
}

export interface TeamPipelineConfig {
  id: string;
  name: string;
  slots: AgentTeamSlot[];
  reviewGates: ReviewGatePolicy[];
  compatibilityScore: number; // 0-100 computed from role pairs + AI Craft skill
}

// ---------------------------------------------------------------------------
// B. Sub-Skill Specialization & Certifications
// ---------------------------------------------------------------------------

export interface SubSkillProgress {
  id: string;
  parentSkillId: SkillId;
  label: string;
  level: number; // 0-100
  xp: number;
}

export interface CertificationDef {
  id: string;
  title: string;
  domain: SkillId;
  requiredSkillLevel: number;
  requiredMinOverallScore: number;
  requiredCompletedCount: number;
  unlocksContractCategories: Array<'saas_platform' | 'enterprise_suite'>;
  badgeSummary: string;
}

export interface EarnedCertification {
  certificationId: string;
  earnedAt: number;
  qualifyingProjectId: string;
}

// ---------------------------------------------------------------------------
// C. Live Product Updates & Dynamic Market Trends
// ---------------------------------------------------------------------------

export interface ProductReleaseVersion {
  version: string; // e.g. '1.0', '1.1', '2.0'
  releaseType: 'patch_update' | 'major_redesign';
  releasedAt: number;
  summary: string;
  qualityDelta: Partial<Record<QualityMetricId, number>>;
  regressionOccurred: boolean;
}

export interface ProductUpdatePlan {
  targetProductId: string;
  nextVersion: string;
  releaseType: 'patch_update' | 'major_redesign';
  estimatedCost: number;
  estimatedDurationSec: number;
  regressionRiskPct: number;
  expectedDemandBoost: number;
}

export interface CategoryMarketTrend {
  category: ProductCategory;
  demandMultiplier: number; // e.g. 0.75 to 1.35
  trendDirection: 'rising' | 'steady' | 'cooling';
  headline: string;
}

export interface MarketCycleState {
  cycleNumber: number;
  nextShiftAtSec: number;
  trends: Record<ProductCategory, CategoryMarketTrend>;
}

// ---------------------------------------------------------------------------
// D. Startup & Scale-Up Room Expansion
// ---------------------------------------------------------------------------

export type StudioRoomId =
  | 'qa_room'
  | 'server_room'
  | 'marketing_office'
  | 'research_lab'
  | 'design_studio';

export interface StudioRoomBlueprint {
  id: StudioRoomId;
  name: string;
  cost: number;
  requiredReputation: number;
  requiredStudioTier: 'freelancer' | 'micro_studio' | 'ai_startup';
  gridAnchor: { x: number; z: number; width: number; depth: number };
  gameplayAdvantage: string;
  parallelProjectBonus: number;
}

export interface MultiRoomStudioState {
  unlockedRooms: StudioRoomId[];
  maxConcurrentProjects: number;
  roomLevels: Partial<Record<StudioRoomId, number>>;
}
