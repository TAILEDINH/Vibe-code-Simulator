import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Hammer,
  Lightbulb,
  Moon,
  Rocket,
  Sparkles,
  Star,
  Wrench,
  XCircle,
} from 'lucide-react';
import { BALANCE } from '../config/balance';
import {
  PROVIDER_LIST,
  PROVIDER_REGISTRY,
  getAccountQuotaStatus,
  getActiveSubscriptions,
  getAggregateQuotaSummary,
  getEffectiveQuotaClockMs,
  getSelectableModelsForSubscription,
} from '../core/ai';
import { AI_AGENTS } from '../data/agents';
import { DEV_APPROACHES, DEV_APPROACH_LIST } from '../data/approaches';
import { DISTRIBUTION_CHANNEL_LIST, DISTRIBUTION_CHANNELS } from '../data/channels';
import { MVP_SCOPE_LIST } from '../data/ideas';
import {
  computeQuotaBurnPerSprint,
  computeRequirementsClarity,
  getStageRequiredHours,
} from '../engine/formulas';
import { getDict, getSkillRankText } from '../i18n';
import {
  formatCompactTokens,
  formatCurrency,
  formatHoursShort,
} from '../i18n/format';
import {
  AgentId,
  ApproachId,
  DistributionChannelId,
  GameState,
  MvpScopeId,
  ProjectStage,
  SkillId,
} from '../types/game';
import { QualityReportView } from './QualityReportView';

interface DevWorkspaceProps {
  state: GameState;
  onConfigure: (config: {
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
  onBrowseIdeas: () => void;
  onOpenAiPlans: () => void;
  onTrainSkill: (skillId: SkillId) => void;
}

const STAGE_ORDER: ProjectStage[] = [
  'scope',
  'ui_ux',
  'development',
  'testing_debug',
  'deployment',
];

function computeOverallProjectPct(state: GameState): number {
  const proj = state.activeProject;
  if (!proj) return 0;
  const weights: Record<ProjectStage, [number, number]> = {
    scope: [10, 22],
    ui_ux: [22, 42],
    development: [42, 72],
    testing_debug: [72, 92],
    deployment: [92, 100],
  };
  const [start, end] = weights[proj.stage];
  if (proj.stage === 'scope') {
    const done =
      (proj.requirementsDefined ? 0.5 : 0) + (proj.promptPrepared ? 0.5 : 0);
    return Math.round(start + (end - start) * done);
  }
  if (proj.stage === 'deployment') {
    return proj.deploymentPrepped ? 98 : 92;
  }
  const ratio =
    proj.stageHoursRequired > 0
      ? Math.min(1, proj.stageHoursDone / proj.stageHoursRequired)
      : 0;
  return Math.round(start + (end - start) * ratio);
}

export function DevWorkspace({
  state,
  onConfigure,
  onPrepareSpec,
  onBeginDev,
  onWorkSprint,
  onResolveIncident,
  onPrepareDeploy,
  onPublish,
  onShelveProject,
  onEndDay,
  onBrowseIdeas,
  onOpenAiPlans,
  onTrainSkill,
}: DevWorkspaceProps) {
  const [selectedChannel, setSelectedChannel] =
    useState<DistributionChannelId>('personal_site');
  const d = getDict(state.locale);
  const project = state.activeProject;

  if (!project) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: '42px 22px' }}>
        <h3 className="section-title" style={{ marginBottom: 8 }}>
          {d.workspace.emptyTitle}
        </h3>
        <p className="section-subtitle" style={{ maxWidth: 460, margin: '0 auto 18px' }}>
          {d.workspace.emptyBody}
        </p>
        <button type="button" className="btn btn-primary" onClick={onBrowseIdeas}>
          <Lightbulb size={15} />
          {d.workspace.browseIdeasBtn}
        </button>
      </div>
    );
  }

  const { idea, stage } = project;
  const locIdea = d.catalogs.ideas[idea.id as keyof typeof d.catalogs.ideas];
  const agent = AI_AGENTS[project.selectedAgentId];
  const approach = DEV_APPROACHES[project.selectedApproachId];

  const clarity = computeRequirementsClarity({
    skills: state.skills,
    approach,
    idea,
    requirementsDefined: project.requirementsDefined,
    promptPrepared: project.promptPrepared,
  });

  const estUiUxHours = getStageRequiredHours(
    idea,
    project.scopeId,
    'ui_ux',
    agent,
    approach,
    state.ownedUpgrades
  );
  const estDevHours = getStageRequiredHours(
    idea,
    project.scopeId,
    'development',
    agent,
    approach,
    state.ownedUpgrades
  );
  const estTestHours = getStageRequiredHours(
    idea,
    project.scopeId,
    'testing_debug',
    agent,
    approach,
    state.ownedUpgrades
  );

  const quotaNowMs = getEffectiveQuotaClockMs(
    state.aiCore,
    state.gameClock.simEpochMs
  );
  const quotaAgg = getAggregateQuotaSummary(state.aiCore, quotaNowMs);
  const activeSubs = getActiveSubscriptions(state.aiCore);
  const hasActiveAi = activeSubs.length > 0;

  const selectedSub =
    (project.selectedSubscriptionId
      ? activeSubs.find((s) => s.id === project.selectedSubscriptionId)
      : undefined) ??
    (project.selectedAccountId
      ? activeSubs.find((s) => s.accountId === project.selectedAccountId)
      : undefined) ??
    activeSubs[0];
  const selectedAcct = selectedSub
    ? state.aiCore.accounts[selectedSub.accountId]
    : undefined;
  const selectedProviderId =
    project.selectedProviderId ?? selectedSub?.providerId ?? '';
  const accountsForProvider = activeSubs.filter(
    (s) => s.providerId === selectedProviderId
  );
  const permittedModels = selectedSub
    ? getSelectableModelsForSubscription(state.aiCore, selectedSub.id)
    : [];
  const resolvedModelId =
    project.selectedModelId &&
    permittedModels.some((m) => m.id === project.selectedModelId)
      ? project.selectedModelId
      : permittedModels[0]?.id ?? '';
  const selectedAcctQuota = selectedAcct
    ? getAccountQuotaStatus(state.aiCore, selectedAcct.id, quotaNowMs)
    : null;

  const quotaPerSprint = computeQuotaBurnPerSprint(
    agent,
    state.aiPlanId,
    state.ownedUpgrades
  );
  const modelUnlocked = Boolean(selectedSub && resolvedModelId && hasActiveAi);
  const unresolvedIncidents = project.incidents.filter((i) => !i.resolved);
  const previousReport =
    state.completedProjects.length > 0 ? state.completedProjects[0].report : null;
  const currentStageIdx = STAGE_ORDER.indexOf(stage);
  const overallPct = computeOverallProjectPct(state);

  const hasEnoughAiTokens =
    quotaAgg.weekly.remainingTokens > 0 && quotaAgg.session.remainingTokens > 0;

  const canAiSprint =
    modelUnlocked &&
    hasEnoughAiTokens &&
    state.calendar.hoursRemaining >= BALANCE.sprintHours &&
    state.calendar.energy >= BALANCE.sprintEnergyCost;
  const canManualSprint =
    state.calendar.hoursRemaining >= BALANCE.sprintHours &&
    state.calendar.energy >= BALANCE.sprintEnergyCost;

  const isLowTimeOrEnergy =
    state.calendar.hoursRemaining < BALANCE.sprintHours ||
    state.calendar.energy < BALANCE.sprintEnergyCost;

  // Determine the single primary action in stages 2-4
  const highlightIncidentFix =
    stage === 'testing_debug' && unresolvedIncidents.length > 0;
  const primaryWorkMode: 'ai' | 'manual' | 'end_day' | 'fix' = highlightIncidentFix
    ? 'fix'
    : canAiSprint
    ? 'ai'
    : canManualSprint
    ? 'manual'
    : 'end_day';

  const chDef = DISTRIBUTION_CHANNELS[selectedChannel];
  const canLaunchSelected =
    Boolean(project.report) &&
    state.money >= chDef.launchCost &&
    (project.report?.overallScore ?? 0) >= chDef.minQualityScore &&
    (project.report?.metrics.stability ?? 0) >= chDef.minStabilityScore;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* PROJECT HEADER */}
      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <strong style={{ fontSize: 18 }}>{locIdea?.title ?? idea.title}</strong>
              <span className="pill pill-teal">{locIdea?.cat ?? idea.categoryLabel}</span>
              <span className="pill pill-amber">
                {Array.from({ length: 3 }).map((_, idx) => (
                  <Star
                    key={idx}
                    size={11}
                    fill={idx < idea.complexity ? '#A66926' : 'none'}
                    color="#A66926"
                  />
                ))}
                {idea.complexity}/3
              </span>
            </div>
            <div style={{ fontSize: 12.5, color: 'var(--ink-secondary)', marginTop: 4 }}>
              {d.workspace.stageHeaderLabel}:{' '}
              <strong style={{ color: 'var(--graphite)' }}>
                {d.workspace.stages[stage]}
              </strong>{' '}
              • {d.workspace.overallProgressLabel}{' '}
              <strong className="mono">{overallPct}%</strong>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onShelveProject}
          >
            <XCircle size={14} />
            {d.workspace.shelveBtn}
          </button>
        </div>

        {/* 6-Stage Project Stepper (Research + 5 Build Stages) */}
        <div className="stage-stepper" aria-label={d.workspace.stageHeaderLabel}>
          <div className={`stage-step-pill ${idea.researchLevel > 0 ? 'done' : ''}`}>
            {d.workspace.researchStageShort} {idea.researchLevel > 0 ? `${idea.researchLevel}/2` : ''}
          </div>
          {STAGE_ORDER.map((stId, idx) => {
            const active = idx === currentStageIdx;
            const done = idx < currentStageIdx;
            return (
              <div
                key={stId}
                className={`stage-step-pill ${
                  active ? 'active' : done ? 'done' : ''
                }`}
              >
                {d.workspace.stages[stId]}
              </div>
            );
          })}
        </div>
      </div>

      {/* 2-COLUMN WORKSPACE + CONTEXTUAL PANEL */}
      <div className="two-col-screen">
        {/* MAIN WORKSPACE */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {/* STAGE: PLANNING (SCOPE, REQUIREMENTS, MODEL, APPROACH) */}
          {stage === 'scope' && (
            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <h2 style={{ margin: 0, fontSize: 16.5, fontWeight: 800 }}>
                  {d.workspace.stepATitle}
                </h2>
                <div style={{ fontSize: 12.5, color: 'var(--ink-secondary)', marginTop: 3 }}>
                  {d.workspace.clarityLabel}{' '}
                  <strong className="mono">{clarity}/100</strong> ({d.workspace.clarityHint})
                </div>
                <div className="grid-2" style={{ marginTop: 10 }}>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    disabled={
                      project.requirementsDefined ||
                      state.calendar.hoursRemaining < BALANCE.specHours ||
                      state.calendar.energy < BALANCE.specEnergyCost
                    }
                    onClick={() => onPrepareSpec('requirements')}
                  >
                    {project.requirementsDefined ? (
                      <>
                        <CheckCircle2 size={14} color="var(--teal-dark)" />
                        {d.workspace.reqDefinedDone}
                      </>
                    ) : (
                      `${d.workspace.defineReqBtn} (${formatHoursShort(BALANCE.specHours, state.locale)})`
                    )}
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    disabled={
                      project.promptPrepared ||
                      state.calendar.hoursRemaining < BALANCE.specHours ||
                      state.calendar.energy < BALANCE.specEnergyCost
                    }
                    onClick={() => onPrepareSpec('prompt')}
                  >
                    {project.promptPrepared ? (
                      <>
                        <CheckCircle2 size={14} color="var(--teal-dark)" />
                        {d.workspace.promptDone}
                      </>
                    ) : (
                      `${d.workspace.prepPromptBtn} (${formatHoursShort(BALANCE.specHours, state.locale)})`
                    )}
                  </button>
                </div>
              </div>

              <div className="section-divider" style={{ marginTop: 0 }}>
                <h3 style={{ margin: '0 0 8px', fontSize: 15, fontWeight: 800 }}>
                  {d.workspace.stepBTitle}
                </h3>
                <div className="grid-3" style={{ gap: 8 }}>
                  {MVP_SCOPE_LIST.map((sc) => {
                    const locScope = d.catalogs.scopes[sc.id];
                    return (
                      <button
                        key={sc.id}
                        type="button"
                        className={`selectable-card ${
                          project.scopeId === sc.id ? 'selected' : ''
                        }`}
                        onClick={() => onConfigure({ scopeId: sc.id })}
                      >
                        <strong style={{ fontSize: 13 }}>{locScope.name}</strong>
                        <div style={{ fontSize: 11.5, color: 'var(--ink-secondary)', marginTop: 3 }}>
                          {locScope.desc}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="section-divider" style={{ marginTop: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, gap: 8, flexWrap: 'wrap' }}>
                  <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800 }}>
                    {d.workspace.stepCTitle}
                  </h3>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={onOpenAiPlans}
                  >
                    {d.workspace.subscribeStarterCta}
                  </button>
                </div>

                {activeSubs.length === 0 ? (
                  <div className="inset-panel" style={{ fontSize: 12.5, background: 'var(--amber-soft)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span>
                      {state.locale === 'vi'
                        ? 'Bạn chưa sở hữu tài khoản AI nào. Hãy mở Cửa hàng Nhà cung cấp để mua tài khoản (Google, OpenAI, Anthropic...).'
                        : 'No AI accounts owned yet. Open the Provider Store to purchase an account.'}
                    </span>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={onOpenAiPlans}
                    >
                      {d.workspace.subscribeStarterCta}
                    </button>
                  </div>
                ) : (
                  <div className="grid-3" style={{ gap: 8 }}>
                    <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12 }}>
                      <strong>1. {state.locale === 'vi' ? 'Nhà cung cấp' : 'Provider'}</strong>
                      <select
                        value={selectedProviderId}
                        onChange={(e) => {
                          const provId = e.target.value;
                          const firstSub = activeSubs.find((s) => s.providerId === provId);
                          const firstModels = firstSub
                            ? getSelectableModelsForSubscription(state.aiCore, firstSub.id)
                            : [];
                          onConfigure({
                            providerId: provId,
                            accountId: firstSub?.accountId ?? null,
                            subscriptionId: firstSub?.id ?? null,
                            modelId: firstSub?.selectedModelId ?? firstModels[0]?.id ?? null,
                          });
                        }}
                        style={{ padding: '6px 8px', borderRadius: 8, border: '1px solid var(--border-soft)', background: 'white' }}
                      >
                        {PROVIDER_LIST.filter((p) =>
                          activeSubs.some((s) => s.providerId === p.id)
                        ).map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12 }}>
                      <strong>2. {state.locale === 'vi' ? 'Tài khoản' : 'Account'}</strong>
                      <select
                        value={selectedAcct?.id ?? ''}
                        onChange={(e) => {
                          const acct = state.aiCore.accounts[e.target.value];
                          const sub = acct?.subscriptionInstanceId
                            ? state.aiCore.subscriptions?.[acct.subscriptionInstanceId]
                            : undefined;
                          const subModels = sub
                            ? getSelectableModelsForSubscription(state.aiCore, sub.id)
                            : [];
                          onConfigure({
                            providerId: acct?.providerId ?? selectedProviderId,
                            accountId: acct?.id ?? null,
                            subscriptionId: sub?.id ?? null,
                            modelId:
                              sub && resolvedModelId && subModels.some((m) => m.id === resolvedModelId)
                                ? resolvedModelId
                                : sub?.selectedModelId ?? subModels[0]?.id ?? null,
                          });
                        }}
                        style={{ padding: '6px 8px', borderRadius: 8, border: '1px solid var(--border-soft)', background: 'white' }}
                      >
                        {(accountsForProvider.length > 0 ? accountsForProvider : activeSubs).map((s) => {
                          const a = state.aiCore.accounts[s.accountId];
                          const wk = state.aiCore.weeklyPools[s.weeklyPoolId];
                          return (
                            <option key={s.id} value={s.accountId}>
                              {a?.displayName ?? s.accountId} ({formatCompactTokens(wk?.remainingTokens ?? 0, state.locale)})
                            </option>
                          );
                        })}
                      </select>
                    </label>

                    <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12 }}>
                      <strong>3. {state.locale === 'vi' ? 'Mô hình hợp lệ' : 'Supported Model'}</strong>
                      <select
                        value={resolvedModelId}
                        onChange={(e) =>
                          onConfigure({
                            providerId: selectedProviderId,
                            accountId: selectedAcct?.id ?? null,
                            subscriptionId: selectedSub?.id ?? null,
                            modelId: e.target.value,
                          })
                        }
                        style={{ padding: '6px 8px', borderRadius: 8, border: '1px solid var(--border-soft)', background: 'white' }}
                      >
                        {permittedModels.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.officialName} ({m.id})
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                )}
              </div>

              <div className="section-divider" style={{ marginTop: 0 }}>
                <h3 style={{ margin: '0 0 8px', fontSize: 15, fontWeight: 800 }}>
                  {d.workspace.stepDTitle}
                </h3>
                <div className="grid-3" style={{ gap: 8 }}>
                  {DEV_APPROACH_LIST.map((ap) => {
                    const selected = project.selectedApproachId === ap.id;
                    const locAp = d.catalogs.approaches[ap.id];
                    return (
                      <button
                        key={ap.id}
                        type="button"
                        className={`selectable-card ${selected ? 'selected' : ''}`}
                        onClick={() => onConfigure({ approachId: ap.id })}
                      >
                        <strong style={{ fontSize: 13 }}>{locAp.name}</strong>
                        <div style={{ fontSize: 11.5, color: 'var(--teal-dark)', fontWeight: 700, marginTop: 2 }}>
                          {locAp.subtitle}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Single Dominant Primary Action for Planning */}
              <div
                className="inset-panel"
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 12,
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ fontSize: 12.5 }}>
                  <div>
                    {d.workspace.estTimeSummary}{' '}
                    <strong className="mono">
                      {formatHoursShort(estUiUxHours + estDevHours + estTestHours, state.locale)}
                    </strong>
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--ink-secondary)', marginTop: 2 }}>
                    {!hasActiveAi
                      ? d.workspace.noAiPlanHint
                      : `${d.workspace.aiSprintPreview} ${formatHoursShort(quotaPerSprint, state.locale, 1)}`}
                  </div>
                </div>
                <button type="button" className="btn btn-primary" onClick={onBeginDev}>
                  {d.workspace.beginBuildBtn}
                </button>
              </div>
            </div>
          )}

          {/* STAGES 3-5: UI/UX, DEVELOPMENT, TESTING & DEBUGGING */}
          {(stage === 'ui_ux' ||
            stage === 'development' ||
            stage === 'testing_debug') && (
            <>
              <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div
                    style={{
                      width: 42,
                      height: 42,
                      borderRadius: 12,
                      background: 'var(--teal-soft)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <Cpu size={22} color="var(--teal-dark)" />
                  </div>
                  <div style={{ flex: 1 }}>
                    <h2 style={{ margin: 0, fontSize: 16.5, fontWeight: 800 }}>
                      {d.workspace.stageTitles[stage]}
                    </h2>
                    <p style={{ margin: '3px 0 0', fontSize: 12.5, color: 'var(--ink-secondary)' }}>
                      {d.workspace.stageEffects[stage]}
                    </p>
                  </div>
                </div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 6 }}>
                    <span>{d.workspace.stageProgressLabel}</span>
                    <strong className="mono">
                      {project.stageHoursDone.toFixed(1)} / {project.stageHoursRequired}
                    </strong>
                  </div>
                  <div className="progress-track" style={{ height: 11 }}>
                    <div
                      className="progress-fill"
                      style={{
                        width: `${Math.min(
                          100,
                          Math.round(
                            (project.stageHoursDone /
                              Math.max(1, project.stageHoursRequired)) *
                              100
                          )
                        )}%`,
                        background: 'var(--teal)',
                      }}
                    />
                  </div>
                </div>

                {/* Single Dominant Primary Action + Quiet Secondary Fallback */}
                <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                  {primaryWorkMode === 'end_day' ? (
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={onEndDay}
                    >
                      <Moon size={15} />
                      {d.hud.endDay}
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        className={`btn ${
                          primaryWorkMode === 'ai' ? 'btn-primary' : 'btn-outline'
                        }`}
                        disabled={!canAiSprint}
                        onClick={() => onWorkSprint('ai_sprint')}
                      >
                        <Cpu size={15} />
                        {!modelUnlocked
                          ? `${d.ai.requiresPlan} ${d.catalogs.aiPlans[agent.requiredPlan].name}`
                          : !hasEnoughAiTokens
                          ? d.workspace.noQuotaBtn
                          : `${stage === 'testing_debug' ? d.workspace.testActionBtn : d.workspace.aiSprintBtn} (${formatHoursShort(BALANCE.sprintHours, state.locale)}, -${formatHoursShort(quotaPerSprint, state.locale, 1)})`}
                      </button>

                      <button
                        type="button"
                        className={`btn ${
                          primaryWorkMode === 'manual' ? 'btn-primary' : 'btn-outline'
                        }`}
                        disabled={!canManualSprint}
                        onClick={() => onWorkSprint('manual_sprint')}
                      >
                        <Hammer size={15} />
                        {d.workspace.manualSprintBtn} ({formatHoursShort(BALANCE.sprintHours, state.locale)}, +
                        {(BALANCE.sprintHours * BALANCE.manualSprintSpeedFactor).toFixed(1)})
                      </button>
                    </>
                  )}
                </div>

                {isLowTimeOrEnergy && (
                  <div className="inset-panel" style={{ background: 'var(--amber-soft)', fontSize: 12.5 }}>
                    {d.workspace.lowTimeBanner}
                  </div>
                )}
              </div>

              {/* Incidents Panel (shown when relevant or issues exist) */}
              {(project.incidents.length > 0 || stage === 'testing_debug') && (
                <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 800, fontSize: 15 }}>
                    <AlertTriangle size={16} color="var(--amber-dark)" />
                    <span>
                      {d.workspace.incidentsTitle} ({unresolvedIncidents.length}{' '}
                      {d.workspace.openCount} / {project.incidents.length}{' '}
                      {d.workspace.totalCount})
                    </span>
                  </div>

                  {project.incidents.length === 0 ? (
                    <div style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>
                      {d.workspace.noIncidents}
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
                      {project.incidents.map((inc, idx) => {
                        const locInc =
                          d.catalogs.incidents[inc.type as keyof typeof d.catalogs.incidents];
                        const isFirstOpen =
                          !inc.resolved &&
                          highlightIncidentFix &&
                          unresolvedIncidents[0]?.id === inc.id;
                        return (
                          <div
                            key={inc.id}
                            className="inset-panel"
                            style={{
                              border: `1px solid ${
                                inc.resolved ? 'var(--border-soft)' : 'var(--amber)'
                              }`,
                              background: inc.resolved ? 'var(--bg-tint)' : '#fff9f0',
                            }}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                              <strong style={{ fontSize: 13.5 }}>
                                #{idx + 1} {locInc?.title ?? inc.title}
                              </strong>
                              <div style={{ display: 'flex', gap: 5 }}>
                                <span className="pill pill-amber">
                                  -{inc.penalty} {d.metrics[inc.affectedMetric]}
                                </span>
                                {inc.resolved && (
                                  <span className="pill pill-teal">
                                    {inc.resolutionMethod === 'ship_known'
                                      ? d.workspace.knownIssueBadge
                                      : d.workspace.resolvedBadge}
                                  </span>
                                )}
                              </div>
                            </div>
                            <p style={{ margin: '5px 0 8px', fontSize: 12, color: 'var(--ink-secondary)' }}>
                              {locInc?.desc ?? inc.description}
                            </p>

                            {!inc.resolved && (
                              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                                <button
                                  type="button"
                                  className={`btn btn-sm ${
                                    isFirstOpen ? 'btn-primary' : 'btn-outline'
                                  }`}
                                  disabled={
                                    state.calendar.hoursRemaining < inc.manualFixHours ||
                                    state.calendar.energy < inc.manualFixEnergy
                                  }
                                  onClick={() => onResolveIncident(inc.id, 'manual')}
                                >
                                  <Wrench size={12} />
                                  {d.workspace.fixManual} (
                                  {formatHoursShort(inc.manualFixHours, state.locale)}, -
                                  {inc.manualFixEnergy})
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-outline btn-sm"
                                  disabled={
                                    !hasActiveAi ||
                                    !hasEnoughAiTokens ||
                                    state.calendar.hoursRemaining < inc.aiFixHours
                                  }
                                  onClick={() => onResolveIncident(inc.id, 'ai')}
                                >
                                  <Cpu size={12} />
                                  {d.workspace.fixAi} (
                                  {formatHoursShort(inc.aiFixHours, state.locale)}, -
                                  {formatHoursShort(inc.aiFixQuota, state.locale, 1)})
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-outline btn-sm"
                                  disabled={state.money < inc.hireCost}
                                  onClick={() => onResolveIncident(inc.id, 'hire')}
                                >
                                  {d.workspace.fixHire} (
                                  {formatCurrency(inc.hireCost, state.locale)})
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-ghost btn-sm"
                                  onClick={() => onResolveIncident(inc.id, 'ship_known')}
                                >
                                  {d.workspace.keepKnown}
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Build Log */}
              <details className="card disclosure-details">
                <summary>
                  {d.workspace.buildLogTitle} ({project.buildLog.length})
                </summary>
                <div className="build-log" style={{ marginTop: 8 }}>
                  {project.buildLog.map((line, i) => (
                    <div key={i}>• {line}</div>
                  ))}
                </div>
              </details>
            </>
          )}

          {/* STAGE 6: DEPLOYMENT PREP & LAUNCH */}
          {stage === 'deployment' && !project.deploymentPrepped && (
            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Sparkles size={18} color="var(--teal-dark)" />
                <h2 style={{ margin: 0, fontSize: 16.5, fontWeight: 800 }}>
                  {d.workspace.deployPrepTitle}
                </h2>
              </div>
              <p style={{ margin: 0, fontSize: 13, color: 'var(--ink-secondary)', lineHeight: 1.5 }}>
                {d.workspace.deployPrepBody}
              </p>
              <div>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={state.calendar.hoursRemaining < 1 || state.calendar.energy < 8}
                  onClick={onPrepareDeploy}
                >
                  <Rocket size={15} />
                  {d.workspace.deployPrepBtn}
                </button>
              </div>
            </div>
          )}

          {stage === 'deployment' && project.deploymentPrepped && project.report && (
            <>
              <div className="card">
                <QualityReportView
                  locale={state.locale}
                  report={project.report}
                  previousReport={previousReport}
                  onTrainSkill={onTrainSkill}
                />
              </div>

              {unresolvedIncidents.length > 0 && (
                <div className="card" style={{ borderColor: 'var(--status-warning)', background: 'var(--status-warning-soft)' }}>
                  <strong style={{ fontSize: 14 }}>
                    {unresolvedIncidents.length} {d.workspace.openIncidentsWarning}
                  </strong>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
                    {unresolvedIncidents.map((inc) => {
                      const locInc =
                        d.catalogs.incidents[inc.type as keyof typeof d.catalogs.incidents];
                      return (
                        <button
                          key={inc.id}
                          type="button"
                          className="btn btn-outline btn-sm"
                          disabled={
                            state.calendar.hoursRemaining < inc.manualFixHours ||
                            state.calendar.energy < inc.manualFixEnergy
                          }
                          onClick={() => onResolveIncident(inc.id, 'manual')}
                        >
                          {d.workspace.quickFixBtn}: {locInc?.title ?? inc.title} (
                          {formatHoursShort(inc.manualFixHours, state.locale)})
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="card">
                <h3 style={{ margin: '0 0 6px', fontSize: 15.5, fontWeight: 800 }}>
                  {d.workspace.chooseChannelTitle}
                </h3>
                <p style={{ margin: '0 0 12px', fontSize: 12.5, color: 'var(--ink-secondary)' }}>
                  {d.workspace.chooseChannelSubtitle}
                </p>

                <div className="grid-2" style={{ gap: 10 }}>
                  {DISTRIBUTION_CHANNEL_LIST.map((ch) => {
                    const selected = selectedChannel === ch.id;
                    const meetsQuality =
                      project.report!.overallScore >= ch.minQualityScore &&
                      project.report!.metrics.stability >= ch.minStabilityScore;
                    const locCh = d.catalogs.channels[ch.id];

                    return (
                      <button
                        key={ch.id}
                        type="button"
                        className={`selectable-card ${selected ? 'selected' : ''}`}
                        onClick={() => setSelectedChannel(ch.id)}
                        style={{ opacity: meetsQuality ? 1 : 0.72 }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                          <strong style={{ fontSize: 14 }}>{locCh.name}</strong>
                          <span className="pill mono">
                            {formatCurrency(ch.launchCost, state.locale)}
                          </span>
                        </div>
                        <p style={{ margin: '5px 0 6px', fontSize: 12, color: 'var(--ink-secondary)' }}>
                          {locCh.desc}
                        </p>
                        <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                          <span className="pill mono">
                            {d.workspace.initialUsersLabel} {ch.initialUsersMin}–{ch.initialUsersMax}
                          </span>
                          <span className="pill mono">
                            {d.workspace.hostingLabel}{' '}
                            {formatCurrency(ch.weeklyHostingCost, state.locale)}
                            {d.life.perWeek}
                          </span>
                          {!meetsQuality && (
                            <span className="pill pill-amber">
                              {d.workspace.minQualityShort} {ch.minQualityScore}+ /{' '}
                              {d.metrics.stability} {ch.minStabilityScore}+
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 14 }}>
                  <button
                    type="button"
                    className="btn btn-primary"
                    disabled={!canLaunchSelected}
                    onClick={() => onPublish(selectedChannel)}
                  >
                    <Rocket size={15} />
                    {d.workspace.publishBtn} {d.catalogs.channels[selectedChannel].name}
                  </button>
                </div>
              </div>
            </>
          )}
        </div>

        {/* CONTEXTUAL SIDE PANEL (Resources, Skills, Risks, Effort) */}
        <aside style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            <div className="stat-chip-label">{d.workspace.contextResourcesTitle}</div>
            <div className="inset-panel" style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12.5 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>{d.life.hoursRemainingLabel}</span>
                <strong className="mono">
                  {formatHoursShort(state.calendar.hoursRemaining, state.locale)}
                </strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>{d.life.energyLabel}</span>
                <strong className="mono">{state.calendar.energy}/100</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>{d.hud.weeklyQuota}</span>
                <strong className="mono">
                  {selectedAcctQuota
                    ? `${formatCompactTokens(selectedAcctQuota.weekly.quotaRemaining, state.locale)}/${formatCompactTokens(selectedAcctQuota.weekly.quotaTotal, state.locale)}`
                    : `${formatCompactTokens(quotaAgg.weekly.remainingTokens, state.locale)}/${formatCompactTokens(quotaAgg.weekly.limitTokens, state.locale)}`}
                </strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>{d.workspace.assignedModelLabel}</span>
                <strong>
                  {resolvedModelId
                    ? state.aiCore.models[resolvedModelId]?.officialName ?? resolvedModelId
                    : state.locale === 'vi'
                    ? 'Chưa chọn'
                    : 'Unassigned'}
                </strong>
              </div>
              {selectedAcct && (
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>{state.locale === 'vi' ? 'Tài khoản:' : 'Account:'}</span>
                  <strong>
                    {PROVIDER_REGISTRY[selectedAcct.providerId]?.name ?? selectedAcct.providerId} · {selectedAcct.displayName}
                  </strong>
                </div>
              )}
            </div>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={onOpenAiPlans}
            >
              <Cpu size={13} />
              {d.workspace.manageAiLink}
            </button>
          </div>

          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            <div className="stat-chip-label">{d.workspace.contextSkillsTitle}</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {idea.primarySkills.map((sk) => {
                const level = state.skills[sk].level;
                return (
                  <div
                    key={sk}
                    className="inset-panel"
                    style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}
                  >
                    <div>
                      <div style={{ fontSize: 12.5, fontWeight: 700 }}>{d.skills[sk].name}</div>
                      <div style={{ fontSize: 11, color: 'var(--ink-secondary)' }}>
                        {getSkillRankText(level, state.locale)}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm mono"
                      onClick={() => onTrainSkill(sk)}
                    >
                      {d.academy.levelPrefix}
                      {level}
                    </button>
                  </div>
                );
              })}
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => onTrainSkill(idea.primarySkills[0])}
            >
              {d.workspace.trainSkillLink}
            </button>
          </div>

          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div className="stat-chip-label">{d.workspace.contextIssuesTitle}</div>
            <div style={{ fontSize: 12.5, display: 'flex', justifyContent: 'space-between' }}>
              <span>{d.workspace.clarityLabel}</span>
              <strong className="mono">{clarity}/100</strong>
            </div>
            <div style={{ fontSize: 12.5, display: 'flex', justifyContent: 'space-between' }}>
              <span>{d.workspace.incidentsTitle}</span>
              <strong className="mono">
                {unresolvedIncidents.length} {d.workspace.openCount}
              </strong>
            </div>
            <div className="section-divider" style={{ marginTop: 4, paddingTop: 10 }}>
              <div className="stat-chip-label" style={{ marginBottom: 4 }}>
                {d.workspace.contextForecastTitle}
              </div>
              <div className="mono" style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>
                {formatHoursShort(estUiUxHours, state.locale)} UI/UX +{' '}
                {formatHoursShort(estDevHours, state.locale)} {d.workspace.devStageShort} +{' '}
                {formatHoursShort(estTestHours, state.locale)} {d.workspace.testStageShort}
              </div>
              <div style={{ fontSize: 11.5, color: 'var(--ink-muted)', marginTop: 4 }}>
                {d.workspace.spentLabel}{' '}
                <strong className="mono">
                  {formatHoursShort(project.totalHoursSpent, state.locale)}
                </strong>{' '}
                • {d.workspace.aiQuotaSpentLabel}{' '}
                <strong className="mono">
                  {formatHoursShort(project.totalAiQuotaSpent, state.locale, 1)}
                </strong>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
