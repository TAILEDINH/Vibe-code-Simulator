import { useState } from 'react';
import {
  AlertTriangle,
  Cpu,
  Rocket,
  Search,
  Star,
} from 'lucide-react';
import { BALANCE } from '../config/balance';
import {
  getActiveSubscriptions,
  getAggregateQuotaSummary,
  getEffectiveQuotaClockMs,
} from '../core/ai';
import { getDict } from '../i18n';
import { formatCurrency, formatHoursShort } from '../i18n/format';
import { GameState } from '../types/game';

interface IdeaBoardPanelProps {
  state: GameState;
  onResearchIdea: (ideaId: string, useAi: boolean) => void;
  onStartProject: (ideaId: string) => void;
  onOpenWorkspace: () => void;
}

export function IdeaBoardPanel({
  state,
  onResearchIdea,
  onStartProject,
  onOpenWorkspace,
}: IdeaBoardPanelProps) {
  const [selectedId, setSelectedId] = useState<string>(
    state.ideas[0]?.id ?? ''
  );
  const d = getDict(state.locale);

  const starterIdeas = state.ideas.filter((i) => i.complexity === 1);
  const advancedIdeas = state.ideas.filter((i) => i.complexity > 1);
  const selectedIdea =
    state.ideas.find((i) => i.id === selectedId) ?? state.ideas[0];

  const renderIdeaRow = (idea: (typeof state.ideas)[number]) => {
    const locIdea = d.catalogs.ideas[idea.id as keyof typeof d.catalogs.ideas];
    const active = selectedIdea?.id === idea.id;

    return (
      <button
        key={idea.id}
        type="button"
        className={`idea-row ${active ? 'selected' : ''}`}
        onClick={() => setSelectedId(idea.id)}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
          <strong style={{ fontSize: 13.5, color: 'var(--graphite)' }}>
            {locIdea?.title ?? idea.title}
          </strong>
          <span className="pill mono" style={{ fontSize: 10.5 }}>
            {d.ideas.researchLabel} {idea.researchLevel}/2
          </span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11.5, color: 'var(--ink-secondary)' }}>
          <span>{locIdea?.cat ?? idea.categoryLabel}</span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 2 }}>
            {Array.from({ length: 3 }).map((_, idx) => (
              <Star
                key={idx}
                size={10}
                fill={idx < idea.complexity ? '#A66926' : 'none'}
                color="#A66926"
              />
            ))}
          </span>
        </div>
      </button>
    );
  };

  if (!selectedIdea) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: 28 }}>
        {d.ideas.selectIdeaPrompt}
      </div>
    );
  }

  const rLv = selectedIdea.researchLevel;
  const locIdea =
    d.catalogs.ideas[selectedIdea.id as keyof typeof d.catalogs.ideas];
  const canDeskResearch =
    rLv < 2 &&
    state.calendar.hoursRemaining >= BALANCE.researchHours &&
    state.calendar.energy >= BALANCE.researchEnergyCost &&
    state.money >= BALANCE.researchDeskCost;
  const quotaNowMs = getEffectiveQuotaClockMs(
    state.aiCore,
    state.gameClock.simEpochMs
  );
  const quotaAgg = getAggregateQuotaSummary(state.aiCore, quotaNowMs);
  const hasActiveAi =
    getActiveSubscriptions(state.aiCore).length > 0 || state.aiPlanId !== 'none';

  const canAiResearch =
    rLv < 2 &&
    hasActiveAi &&
    state.calendar.hoursRemaining >= BALANCE.researchHours &&
    state.calendar.energy >= BALANCE.researchEnergyCost &&
    quotaAgg.weekly.remainingTokens > 0 &&
    quotaAgg.session.remainingTokens > 0;

  const preferAiResearch = hasActiveAi;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {state.activeProject && (
        <div
          className="next-step-banner"
          style={{ background: 'var(--teal-soft)', borderColor: 'var(--teal)' }}
        >
          <div style={{ fontSize: 13 }}>
            <strong>{d.ideas.activeBuildNotice}</strong>{' '}
            {d.catalogs.ideas[
              state.activeProject.idea.id as keyof typeof d.catalogs.ideas
            ]?.title ?? state.activeProject.idea.title}
          </div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={onOpenWorkspace}
          >
            {d.ideas.openWorkspace}
          </button>
        </div>
      )}

      {/* Master-Detail Idea Selection & Market Validation */}
      <div className="master-detail">
        {/* Left List with Progressive Grouping */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="stat-chip-label">{d.ideas.starterGroupTitle}</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
            {starterIdeas.map(renderIdeaRow)}
          </div>

          {advancedIdeas.length > 0 && (
            <details
              className="disclosure-details"
              open={state.completedProjects.length > 0 || selectedIdea.complexity > 1}
            >
              <summary>
                {d.ideas.advancedGroupTitle} ({advancedIdeas.length})
              </summary>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 7, marginTop: 6 }}>
                {advancedIdeas.map(renderIdeaRow)}
              </div>
            </details>
          )}
        </div>

        {/* Right Detail Panel with 1 Primary Action */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, flexWrap: 'wrap' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 6 }}>
                <span className="pill pill-teal">{locIdea?.cat ?? selectedIdea.categoryLabel}</span>
                {selectedIdea.complexity === 1 && (
                  <span className="pill pill-sage">{d.ideas.starterRecommended}</span>
                )}
                <span className="pill pill-amber">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <Star
                      key={i}
                      size={11}
                      fill={i < selectedIdea.complexity ? '#A66926' : 'none'}
                      color="#A66926"
                    />
                  ))}
                  {d.ideas.complexity} {selectedIdea.complexity}/3
                </span>
              </div>
              <h2 style={{ margin: 0, fontSize: 19, fontWeight: 800 }}>
                {locIdea?.title ?? selectedIdea.title}
              </h2>
              <div style={{ fontSize: 12.5, color: 'var(--ink-muted)', marginTop: 3 }}>
                {d.ideas.audience} {locIdea?.audience ?? selectedIdea.targetAudience}
              </div>
            </div>

            <span className="pill mono">
              {d.ideas.estDevLabel} ~
              {formatHoursShort(selectedIdea.estimatedDevHours, state.locale)}
            </span>
          </div>

          <p style={{ margin: 0, fontSize: 13.5, color: 'var(--ink-secondary)', lineHeight: 1.55 }}>
            {locIdea?.tagline ?? selectedIdea.tagline}
          </p>

          {/* Market Signals Inset */}
          <div
            className="inset-panel"
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
              gap: 10,
              fontSize: 13,
            }}
          >
            <div>
              <div className="stat-chip-label">{d.ideas.researchLabel}</div>
              <strong className="mono">{rLv}/2</strong>
            </div>
            <div>
              <div className="stat-chip-label">{d.ideas.demandLabel}</div>
              <strong className="mono">
                {rLv >= 1 ? `${selectedIdea.trueMarketDemand}/100` : d.ideas.unverified}
              </strong>
            </div>
            <div>
              <div className="stat-chip-label">{d.ideas.competitionLabel}</div>
              <strong className="mono">
                {rLv >= 1 ? `${selectedIdea.competitorPressure}/100` : d.ideas.unknown}
              </strong>
            </div>
            <div>
              <div className="stat-chip-label">{d.ideas.monetizationLabel}</div>
              <strong className="mono">
                {rLv >= 2
                  ? `${selectedIdea.monetizationPotential.toFixed(2)}x`
                  : d.ideas.needResearch2}
              </strong>
            </div>
          </div>

          {rLv >= 2 ? (
            <div style={{ fontSize: 12.5, color: 'var(--amber-dark)', display: 'flex', gap: 7, alignItems: 'flex-start' }}>
              <AlertTriangle size={15} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{locIdea?.risk ?? selectedIdea.hiddenRiskSummary}</span>
            </div>
          ) : (
            <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
              {d.ideas.blindRiskTip}
            </div>
          )}

          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: 'var(--ink-secondary)', fontWeight: 700 }}>
              {d.workspace.contextSkillsTitle}:
            </span>
            {selectedIdea.primarySkills.map((sk) => (
              <span key={sk} className="pill" style={{ fontSize: 11.5 }}>
                {d.skills[sk].shortName} ({d.academy.levelPrefix}
                {state.skills[sk].level})
              </span>
            ))}
          </div>

          {/* Primary Action Area (1 Dominant CTA) */}
          <div className="section-divider" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            {rLv === 0 ? (
              <>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    disabled={preferAiResearch ? !canDeskResearch : !canAiResearch}
                    onClick={() => onResearchIdea(selectedIdea.id, !preferAiResearch)}
                  >
                    {preferAiResearch ? <Search size={13} /> : <Cpu size={13} />}
                    {preferAiResearch
                      ? `${d.ideas.deskResearch} (${formatHoursShort(BALANCE.researchHours, state.locale)}, ${formatCurrency(BALANCE.researchDeskCost, state.locale)})`
                      : `${d.ideas.aiResearch} (${formatHoursShort(BALANCE.researchHours, state.locale)}, ${BALANCE.researchAiQuotaCost} ${d.ideas.quotaShort})`}
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    disabled={Boolean(state.activeProject)}
                    onClick={() => onStartProject(selectedIdea.id)}
                  >
                    {d.ideas.skipResearchBtn}
                  </button>
                </div>

                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={preferAiResearch ? !canAiResearch : !canDeskResearch}
                  onClick={() => onResearchIdea(selectedIdea.id, preferAiResearch)}
                >
                  {preferAiResearch ? <Cpu size={15} /> : <Search size={15} />}
                  {preferAiResearch
                    ? `${d.ideas.aiResearch} (${formatHoursShort(BALANCE.researchHours, state.locale)}, ${BALANCE.researchAiQuotaCost} ${d.ideas.quotaShort})`
                    : `${d.ideas.deskResearch} (${formatHoursShort(BALANCE.researchHours, state.locale)}, ${formatCurrency(BALANCE.researchDeskCost, state.locale)})`}
                </button>
              </>
            ) : (
              <>
                {rLv === 1 ? (
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      disabled={preferAiResearch ? !canAiResearch : !canDeskResearch}
                      onClick={() => onResearchIdea(selectedIdea.id, preferAiResearch)}
                    >
                      <Search size={13} />
                      {d.ideas.deepResearchBtn}
                    </button>
                  </div>
                ) : (
                  <span />
                )}

                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={Boolean(state.activeProject)}
                  onClick={() => onStartProject(selectedIdea.id)}
                >
                  <Rocket size={15} />
                  {state.activeProject ? d.ideas.workspaceBusy : d.ideas.planAndBuild}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
