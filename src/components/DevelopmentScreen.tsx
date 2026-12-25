import { Bot, Cpu, GraduationCap, Sparkles } from 'lucide-react';
import {
  getAggregateQuotaSummary,
  getEffectiveQuotaClockMs,
} from '../core/ai';
import type { ProjectSetupConfig, StudioIdeaCategory } from '../core/projects';
import type { MarketResearchDepth } from '../core/economy/types';
import { getDict } from '../i18n';
import { formatCompactTokens } from '../i18n/format';
import {
  AgentId,
  ApproachId,
  DevView,
  DistributionChannelId,
  GameState,
  MvpScopeId,
  SkillId,
} from '../types/game';
import { StudioProjectsPanel } from './StudioProjectsPanel';
import {
  formatComboForDisplay,
  getEffectivePrimaryCombo,
  shortcutManager,
} from '../core/shortcuts';

interface DevelopmentScreenProps {
  state: GameState;
  activeView: DevView;
  onChangeView: (view: DevView) => void;
  onResearchIdea: (ideaId: string, useAi: boolean) => void;
  onStartProject: (ideaId: string) => void;
  onConfigureProject: (cfg: {
    scopeId?: MvpScopeId;
    agentId?: AgentId;
    approachId?: ApproachId;
    providerId?: string | null;
    accountId?: string | null;
    subscriptionId?: string | null;
    modelId?: string | null;
  }) => void;
  onPrepareSpec: (step: 'requirements' | 'prompt') => void;
  onBeginDev: () => void;
  onWorkSprint: (mode: 'ai_sprint' | 'manual_sprint') => void;
  onResolveIncident: (
    incidentId: string,
    method: 'manual' | 'ai' | 'hire' | 'ship_known'
  ) => void;
  onPrepareDeploy: () => void;
  onPublish: (channelId: DistributionChannelId) => void;
  onShelveProject: () => void;
  onEndDay: () => void;
  onOpenAiWindow: () => void;
  onTrainSkillJump: (skillId: SkillId) => void;
  onLaunchStudioProject?: (setup: ProjectSetupConfig) => void;
  onSubmitHumanGate?: (projectId: string, optionId: string) => void;
  onSwitchProjectAccount?: (
    projectId: string,
    targetAccountId: string,
    newModelId?: string
  ) => void;
  onCancelStudioProject?: (projectId: string) => void;
  onWaitForQuotaReset?: (projectId: string) => void;
  onRefreshAiAccountStatus?: (accountId: string) => void;
  onTopUpApiCredits?: (accountId: string, amountUsd: number) => void;
  onUpdateApiBillingSettings?: (
    accountId: string,
    settings: {
      monthlyBudgetUsd?: number | null;
      creditOveragesEnabled?: boolean;
      autoRechargeEnabled?: boolean;
      autoRechargeThresholdUsd?: number;
      autoRechargeAmountUsd?: number;
    }
  ) => void;
  onFastForward?: (simMinutes: number) => void;
  isTimeLapseActive?: boolean;
  onOpenMyProducts?: () => void;
  onOpenAcademyConcept?: (conceptId: string) => void;
  focusedProjectId?: string | null;
  onFocusProject?: (projectId: string | null) => void;
  onStartMarketResearch?: (params: {
    productCategoryId: StudioIdeaCategory;
    industryId: string;
    regionId: string;
    segmentId: string;
    depth: MarketResearchDepth;
  }) => void;
  onCancelMarketResearch?: (reportId: string) => void;
  onConfirmResearchProductName?: (reportId: string, productName: string) => void;
}

export function DevelopmentScreen({
  state,
  activeView,
  onChangeView,
  onOpenAiWindow,
  onTrainSkillJump,
  onLaunchStudioProject,
  onSubmitHumanGate,
  onSwitchProjectAccount,
  onCancelStudioProject,
  onWaitForQuotaReset,
  onRefreshAiAccountStatus,
  onTopUpApiCredits,
  onUpdateApiBillingSettings,
  onFastForward,
  isTimeLapseActive = false,
  onOpenMyProducts,
  onOpenAcademyConcept,
  focusedProjectId,
  onFocusProject,
  onStartMarketResearch,
  onCancelMarketResearch,
  onConfirmResearchProductName,
}: DevelopmentScreenProps) {
  const d = getDict(state.locale);
  const resolvedView: 'studio_ideas' | 'studio_projects' =
    activeView === 'studio_projects' || activeView === 'project'
      ? 'studio_projects'
      : 'studio_ideas';
  const quotaNowMs = getEffectiveQuotaClockMs(
    state.aiCore,
    state.gameClock.simEpochMs
  );
  const quotaAgg = getAggregateQuotaSummary(state.aiCore, quotaNowMs);
  const pendingGatesCount = state.studioProjects.filter(
    (p) => p.activeGate !== null
  ).length;
  const activeDevCount = state.studioProjects.filter(
    (p) => p.state !== 'completed' && p.state !== 'cancelled' && p.state !== 'failed'
  ).length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Clean Contextual Sub-Bar inside Development Window */}
      <div className="screen-header">
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`btn btn-sm ${
              resolvedView === 'studio_ideas' ? 'btn-secondary' : 'btn-outline'
            }`}
            title={`${d.subtabs.studioIdeas} (${formatComboForDisplay(getEffectivePrimaryCombo('project.tab_ideas', shortcutManager.getOverrides()))})`}
            onClick={() => onChangeView('studio_ideas')}
          >
            <Sparkles size={13} />
            {d.subtabs.studioIdeas}
          </button>
          <button
            type="button"
            className={`btn btn-sm ${
              resolvedView === 'studio_projects' ? 'btn-secondary' : 'btn-outline'
            }`}
            title={`${d.subtabs.studioProjects} (${formatComboForDisplay(getEffectivePrimaryCombo('project.tab_active', shortcutManager.getOverrides()))})`}
            onClick={() => onChangeView('studio_projects')}
          >
            <Bot size={13} />
            {d.subtabs.studioProjects} ({activeDevCount})
            {pendingGatesCount > 0 && (
              <span className="pill pill-amber mono" style={{ padding: '0 5px', fontSize: 10 }}>
                {pendingGatesCount} HITL
              </span>
            )}
          </button>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={onOpenAiWindow}
          >
            <Cpu size={13} />
            <span>{d.subtabs.aiModels}</span>
            <span className="pill mono" style={{ padding: '1px 6px', fontSize: 10.5 }}>
              {formatCompactTokens(quotaAgg.weekly.remainingTokens, state.locale)}/
              {formatCompactTokens(quotaAgg.weekly.limitTokens, state.locale)}
            </span>
          </button>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => onTrainSkillJump('technical')}
          >
            <GraduationCap size={13} />
            <span>{d.subtabs.academy}</span>
          </button>
        </div>
      </div>

      <StudioProjectsPanel
        state={state}
        mode={resolvedView}
        focusedProjectId={focusedProjectId}
        onFocusProject={onFocusProject}
        onLaunchProject={(setup) => onLaunchStudioProject?.(setup)}
        onSubmitHumanGate={(projectId, optionId) =>
          onSubmitHumanGate?.(projectId, optionId)
        }
        onSwitchProjectAccount={(projectId, targetAccountId, newModelId) =>
          onSwitchProjectAccount?.(projectId, targetAccountId, newModelId)
        }
        onCancelProject={onCancelStudioProject}
        onWaitForQuotaReset={(projectId) => onWaitForQuotaReset?.(projectId)}
        onRefreshAiAccountStatus={onRefreshAiAccountStatus}
        onTopUpApiCredits={onTopUpApiCredits}
        onUpdateApiBillingSettings={onUpdateApiBillingSettings}
        onFastForward={(mins) => onFastForward?.(mins)}
        isTimeLapseActive={isTimeLapseActive}
        onOpenAiWindow={onOpenAiWindow}
        onSwitchMode={onChangeView}
        onOpenMyProducts={onOpenMyProducts}
        onOpenAcademyConcept={onOpenAcademyConcept}
        onStartMarketResearch={onStartMarketResearch}
        onCancelMarketResearch={onCancelMarketResearch}
        onConfirmResearchProductName={onConfirmResearchProductName}
      />
    </div>
  );
}
