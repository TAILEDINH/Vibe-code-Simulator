import { memo, useState } from 'react';
import { ArrowRight, ChevronDown, ChevronUp, Target } from 'lucide-react';
import { getCurrentObjective } from '../engine/objectives';
import { getDict } from '../i18n';
import { formatHoursShort } from '../i18n/format';
import { DevView, GameState, WindowId } from '../types/game';

interface ObjectiveTrackerProps {
  state: GameState;
  onNavigate: (win: WindowId, devView?: DevView) => void;
}

export const ObjectiveTracker = memo(function ObjectiveTracker({ state, onNavigate }: ObjectiveTrackerProps) {
  const [collapsed, setCollapsed] = useState(false);
  const d = getDict(state.locale);
  const objective = getCurrentObjective(state);

  if (collapsed) {
    return (
      <aside className="hud-objectives collapsed hud-glass">
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          style={{ padding: '2px 4px', justifyContent: 'space-between', width: '100%' }}
          onClick={() => setCollapsed(false)}
          aria-label={d.hud.expandTracker}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
            <Target size={13} color="var(--teal-dark)" />
            <span>
              {d.hud.stepLabel} {objective.stepIndex}/{objective.totalSteps}:{' '}
              {d.objectives[objective.titleKey]}
            </span>
          </span>
          <ChevronDown size={14} />
        </button>
      </aside>
    );
  }

  return (
    <aside className="hud-objectives hud-glass" aria-label={d.hud.activeObjective}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
        <span className="pill pill-teal" style={{ fontSize: 10.5 }}>
          <Target size={11} />
          {d.hud.activeObjective} • {objective.stepIndex}/{objective.totalSteps}
        </span>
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

      <div>
        <div style={{ fontSize: 13.5, fontWeight: 800, color: 'var(--graphite)', lineHeight: 1.3 }}>
          {d.objectives[objective.titleKey]}
        </div>
        <div style={{ fontSize: 11.5, color: 'var(--ink-secondary)', marginTop: 3, lineHeight: 1.4 }}>
          {d.objectives[objective.detailKey]}
        </div>
      </div>

      {state.activeProject && (
        <div
          className="inset-panel"
          style={{ padding: '6px 9px', fontSize: 11.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}
        >
          <span style={{ fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {d.catalogs.ideas[
              state.activeProject.idea.id as keyof typeof d.catalogs.ideas
            ]?.title ?? state.activeProject.idea.title}
          </span>
          <span className="mono" style={{ flexShrink: 0, color: 'var(--teal-dark)', fontWeight: 800 }}>
            {state.activeProject.stageHoursDone.toFixed(0)}/
            {formatHoursShort(state.activeProject.stageHoursRequired, state.locale)}
          </span>
        </div>
      )}

      {state.activeCourse && (
        <div
          className="inset-panel"
          style={{ padding: '6px 9px', fontSize: 11.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}
        >
          <span style={{ fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {d.catalogs.courses[
              state.activeCourse.courseId as keyof typeof d.catalogs.courses
            ]?.title}
          </span>
          <span className="mono" style={{ flexShrink: 0 }}>
            {state.activeCourse.modulesCompleted}/{state.activeCourse.modulesTotal}
          </span>
        </div>
      )}

      {state.totalJobsCompleted === 0 && state.activityLog.length === 0 && (
        <div style={{ fontSize: 11, color: 'var(--ink-muted)', lineHeight: 1.35 }}>
          {d.overview.welcomeBody}
        </div>
      )}

      <button
        type="button"
        className="btn btn-primary btn-sm"
        style={{ width: '100%' }}
        onClick={() => onNavigate(objective.targetWindow, objective.targetDevView)}
      >
        <span>{d.objectives[objective.ctaKey]}</span>
        <ArrowRight size={13} />
      </button>
    </aside>
  );
});
