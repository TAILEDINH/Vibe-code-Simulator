import type { VirtualDepartmentId } from '../office/officeTypes';

export type ChatSenderType = 'boss' | 'agent' | 'system';

export type ChatMessageType =
  | 'progress_update'
  | 'task_handoff'
  | 'problem_report'
  | 'question'
  | 'recommendation'
  | 'completion_report'
  | 'boss_instruction'
  | 'approval_request';

export type BossInstructionScope =
  | 'bug_fixes'
  | 'ui_ux'
  | 'conversion'
  | 'marketing'
  | 'cost_optimization'
  | 'research'
  | 'feature_upgrade'
  | 'ops_cycle'
  | 'clarification_needed';

export interface ChatAgentIdentity {
  agentId: string;
  name: string;
  roleEn: string;
  roleVi: string;
  departmentId: VirtualDepartmentId;
  archetype: string;
  icon: string;
  accentColor: string;
  responsibilitiesEn: string[];
  responsibilitiesVi: string[];
}

export interface CompanyChatGroup {
  groupId: string;
  productId: string;
  studioId: string;
  groupName: string;
  memberAgentIds: string[];
  createdAt: number;
  lastActivityAt: number;
  unreadCount: number;
  lastReadAt: number;
}

export interface ChatClarificationOption {
  id: string;
  labelEn: string;
  labelVi: string;
  instructionEn: string;
  instructionVi: string;
}

export interface CompanyChatMessage {
  messageId: string;
  groupId: string;
  senderType: ChatSenderType;
  senderId: string;
  senderName: string;
  senderRole: string;
  senderDepartment: string;
  avatarIcon: string;
  messageType: ChatMessageType;
  content: string;
  createdAt: number;
  relatedTaskId?: string | null;
  relatedProjectId?: string | null;
  relatedIssueId?: string | null;
  relatedProposalId?: string | null;
  status?: 'info' | 'pending' | 'resolved' | 'blocked';
  clarificationOptions?: ChatClarificationOption[];
}

export interface ProposalResourceEstimate {
  estimatedTokens: number;
  estimatedCostUsd: number;
  estimatedDurationMin: number;
  modelId: string;
  accountId: string | null;
  accountLabel: string;
  quotaHealthy: boolean;
  blockingReason?: string | null;
  requiresApproval: boolean;
}

export interface AgentProposal {
  proposalId: string;
  dedupKey: string;
  productId: string;
  studioId: string;
  sourceAgentId: string;
  sourceAgentName: string;
  sourceRoleLabel: string;
  proposalType:
    | 'fix_bugs'
    | 'improve_ux'
    | 'improve_conversion'
    | 'grow_traffic'
    | 'optimize_cost'
    | 'new_feature'
    | 'launch_ops';
  title: string;
  reason: string;
  recommendedAction: string;
  draftBossMessage: string;
  affectedArea: string;
  expectedResult: string;
  requiredAgents: string[];
  estimatedResources: ProposalResourceEstimate;
  priority: 'high' | 'medium' | 'low';
  status: 'open' | 'sent' | 'dismissed' | 'completed';
  createdAt: number;
  relatedIssueId?: string | null;
}

export interface BossInstruction {
  instructionId: string;
  groupId: string;
  productId: string;
  playerMessageId: string;
  objective: string;
  scope: BossInstructionScope;
  assignedAgents: string[];
  generatedTaskIds: string[];
  relatedProjectId?: string | null;
  estimatedResources: ProposalResourceEstimate;
  approvalState:
    | 'auto_approved'
    | 'pending_confirmation'
    | 'approved'
    | 'rejected'
    | 'blocked_resources';
  executionStatus:
    | 'queued'
    | 'running'
    | 'waiting_approval'
    | 'completed'
    | 'blocked';
  createdAt: number;
  completedAt?: number | null;
}

export interface CompanyChatState {
  schemaVersion: 1;
  groups: Record<string, CompanyChatGroup>;
  messagesByGroup: Record<string, CompanyChatMessage[]>;
  proposalsByProduct: Record<string, AgentProposal[]>;
  instructions: BossInstruction[];
  dismissedProposalKeys: string[];
  processedEventKeys: string[];
  ambientChatterEnabled: boolean;
  lastAmbientSimDayByGroup: Record<string, string>;
}

export interface CompanyChatIssueItem {
  issueId: string;
  title: string;
  detail: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  productArea: string;
  status: 'open' | 'waiting_approval' | 'blocked';
  assignedAgentId: string;
  assignedAgentName: string;
  assignedDepartment: string;
  draftInstruction: string;
  relatedProjectId?: string | null;
  relatedTaskId?: string | null;
}

export interface CompanyChatBusinessReport {
  hasLiveData: boolean;
  dailyRevenue: number;
  dailyExpenses: number;
  dailyNetProfit: number;
  dailyVisitors: number;
  activeUsers: number;
  payingCustomers: number;
  conversionRatePct: number;
  publicUserRating: number | null;
  totalReviews: number;
  dailyMarketingSpend: number;
  lifetimeRevenue: number;
  lifetimeProfit: number;
  revenueDeltaPct: number | null;
  visitorsDeltaPct: number | null;
  daysLive: number;
}

export interface CompanyChatProductOverview {
  productId: string;
  title: string;
  version: string;
  releaseStatus: string;
  featureSummary: string[];
  technicalQualityScore: number;
  publicUserRating: number | null;
  totalReviewCount: number;
  activeUpgradeTitle: string | null;
  activeUpgradeProgressPct: number | null;
  technologyStack: string[];
  lastUpdatedSimMs: number;
  isPreLaunchProject: boolean;
}

export interface CompanyChatAwaySummary {
  completedCount: number;
  runningCount: number;
  blockedCount: number;
  approvalCount: number;
  highlights: string[];
  topProposalTitle: string | null;
}
