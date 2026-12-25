import { isVietnameseLocale } from '../i18n/locales';
import { memo, useState } from 'react';
import { ArrowRight, ChevronDown, ChevronUp, HelpCircle, Target } from 'lucide-react';
import {
  formatGuideUi,
  getDemoObjectiveCopy,
  getGuideUi,
  type GuideTopicId,
} from '../core/guide';
import { getCurrentObjective } from '../engine/objectives';
import { getDict } from '../i18n';
import { formatHoursShort } from '../i18n/format';
import { DevView, GameState, WindowId } from '../types/game';

interface ObjectiveTrackerProps {
  state: GameState;
  onNavigate: (win: WindowId, devView?: DevView) => void;
  onOpenGuide?: (topicId?: GuideTopicId) => void;
}

function mapWindowToGuideTopic(win: WindowId): GuideTopicId {
  switch (win) {
    case 'work':
      return 'jobs_daily_life';
    case 'development':
      return 'product_development';
    case 'products':
      return 'product_business';
    case 'ai_agents':
      return 'providers_models';
    case 'studio':
      return 'workshops_upgrades';
    case 'academy':
      return 'academy';
    default:
      return 'getting_started';
  }
}

export const ObjectiveTracker = memo(function ObjectiveTracker({
  state,
  onNavigate,
  onOpenGuide,
}: ObjectiveTrackerProps) {
  const [collapsed, setCollapsed] = useState(false);
  const d = getDict(state.locale);
  const isVi = isVietnameseLocale(state.locale);
  const guideUi = getGuideUi(state.locale);
  const demoCopy = getDemoObjectiveCopy(state.locale);
  const objective = getCurrentObjective(state);

  let resolvedTitle =
    (isVi ? objective.overrideTitleVi : objective.overrideTitleEn) ??
    d.objectives[objective.titleKey];
  let resolvedDetail =
    (isVi ? objective.overrideDetailVi : objective.overrideDetailEn) ??
    d.objectives[objective.detailKey];
  let resolvedCta =
    (isVi ? objective.overrideCtaVi : objective.overrideCtaEn) ??
    d.objectives[objective.ctaKey];

  if (objective.demoOverrideId === 'demo_complete') {
    resolvedTitle = demoCopy.demoCompleteTitle;
    resolvedDetail = demoCopy.demoCompleteDetail;
    resolvedCta = demoCopy.demoCompleteCta;
  } else if (objective.demoOverrideId === 'active_product_1') {
    resolvedTitle = formatGuideUi(demoCopy.activeProduct1Title, {
      title: objective.demoOverrideTitleParam ?? '',
    });
    resolvedDetail = demoCopy.activeProductDetail;
    resolvedCta = demoCopy.activeProductCta;
  } else if (objective.demoOverrideId === 'active_product_2') {
    resolvedTitle = formatGuideUi(demoCopy.activeProduct2Title, {
      title: objective.demoOverrideTitleParam ?? '',
    });
    resolvedDetail = demoCopy.activeProductDetail;
    resolvedCta = demoCopy.activeProductCta;
  } else if (objective.demoOverrideId === 'first_product') {
    resolvedTitle = demoCopy.firstProductTitle;
    resolvedDetail = demoCopy.firstProductDetail;
    resolvedCta = demoCopy.firstProductCta;
  } else if (objective.demoOverrideId === 'academy_lesson') {
    resolvedDetail = demoCopy.academyLessonDetail;
  } else if (objective.demoOverrideId === 'second_product') {
    resolvedTitle = demoCopy.secondProductTitle;
    resolvedDetail = demoCopy.secondProductDetail;
  }

  if (collapsed) {
    return (
      <aside className="hud-objectives collapsed hud-glass" data-testid="hud-objective-tracker">
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          style={{ padding: '2px 4px', justifyContent: 'space-between', width: '100%' }}
          onClick={() => setCollapsed(false)}
          aria-label={d.hud.expandTracker}
        >
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              fontSize: 12,
              minWidth: 0,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            <Target size={13} color="#4ADE80" style={{ flexShrink: 0 }} />
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {objective.stepIndex}/{objective.totalSteps} · {resolvedTitle}
            </span>
          </span>
          <ChevronDown size={14} style={{ flexShrink: 0 }} />
        </button>
      </aside>
    );
  }

  return (
    <aside
      className="hud-objectives hud-glass"
      data-testid="hud-objective-tracker"
      aria-label={d.hud.activeObjective}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 5,
            fontSize: 11,
            fontWeight: 700,
            color: 'var(--status-success-fg)',
          }}
        >
          <Target size={12} />
          <span>
            {guideUi.objectiveLabel} {objective.stepIndex}/{objective.totalSteps}
          </span>
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          {onOpenGuide && (
            <button
              type="button"
              className="btn-icon"
              style={{ width: 24, height: 24, borderRadius: 7 }}
              onClick={() => onOpenGuide(mapWindowToGuideTopic(objective.targetWindow))}
              aria-label={guideUi.objectiveOpenGuideAria}
              title={resolvedDetail}
            >
              <HelpCircle size={12} color="var(--status-info)" />
            </button>
          )}
          <button
            type="button"
            className="btn-icon"
            style={{ width: 24, height: 24, borderRadius: 7 }}
            onClick={() => setCollapsed(true)}
            aria-label={d.hud.collapseTracker}
            title={d.hud.collapseTracker}
          >
            <ChevronUp size={13} />
          </button>
        </div>
      </div>

      <div
        style={{
          fontSize: 13,
          fontWeight: 800,
          color: 'var(--text-primary)',
          lineHeight: 1.3,
        }}
        title={resolvedDetail}
      >
        {resolvedTitle}
      </div>

      {state.activeProject && (
        <div
          className="inset-panel"
          style={{
            padding: '5px 8px',
            fontSize: 11,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 6,
          }}
        >
          <span
            style={{
              fontWeight: 700,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {d.catalogs.ideas[
              state.activeProject.idea.id as keyof typeof d.catalogs.ideas
            ]?.title ?? state.activeProject.idea.title}
          </span>
          <span className="mono" style={{ flexShrink: 0, color: 'var(--status-success-fg)', fontWeight: 800 }}>
            {state.activeProject.stageHoursDone.toFixed(0)}/
            {formatHoursShort(state.activeProject.stageHoursRequired, state.locale)}
          </span>
        </div>
      )}

      {state.activeCourse && (
        <div
          className="inset-panel"
          style={{
            padding: '5px 8px',
            fontSize: 11,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 6,
          }}
        >
          <span
            style={{
              fontWeight: 700,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {d.catalogs.courses[
              state.activeCourse.courseId as keyof typeof d.catalogs.courses
            ]?.title}
          </span>
          <span className="mono" style={{ flexShrink: 0 }}>
            {state.activeCourse.modulesCompleted}/{state.activeCourse.modulesTotal}
          </span>
        </div>
      )}

      <button
        type="button"
        className="btn btn-primary btn-sm"
        style={{ width: '100%' }}
        onClick={() => onNavigate(objective.targetWindow, objective.targetDevView)}
      >
        <span>{resolvedCta}</span>
        <ArrowRight size={13} />
      </button>
    </aside>
  );
});
