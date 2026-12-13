import type { StudioProject } from './projectOrchestrator';
import type { ActivePersonalProject, GameState } from '../../types/game';

export interface ActiveProjectsSummary {
  /** Canonical deduplicated count of all active (in-progress, paused, or approval-waiting) projects. */
  totalActiveCount: number;
  /** Active StudioProjects (AI Factory pipeline). */
  activeStudioProjects: StudioProject[];
  /** Active legacy personal project if present and not already represented. */
  activePersonalProject: ActivePersonalProject | null;
  /** Projects actively executing right now. */
  runningCount: number;
  /** Projects waiting on quota/resources. */
  pausedCount: number;
  /** Projects waiting for player gate approval. */
  waitingApprovalCount: number;
  /** Product IDs that currently have an active upgrade/bug-fix project running. */
  upgradingProductIds: Set<string>;
}

const TERMINAL_STUDIO_STATES = new Set<StudioProject['state']>([
  'completed',
  'cancelled',
  'failed',
  'draft',
]);

/**
 * Single authoritative selector for active project counts across SleepConfirmModal,
 * ProjectActivityCenter, TopBar, BottomToolbar, and StudioProjectsPanel.
 * Counts BOTH active StudioProjects and active legacy personal projects cleanly.
 */
export function getActiveProjectsSummary(state: GameState): ActiveProjectsSummary {
  const activeStudioProjects = (state.studioProjects ?? []).filter(
    (p) => !TERMINAL_STUDIO_STATES.has(p.state)
  );

  const activePersonalProject =
    state.activeProject && state.activeProject.idea ? state.activeProject : null;

  let runningCount = 0;
  let pausedCount = 0;
  let waitingApprovalCount = 0;
  const upgradingProductIds = new Set<string>();

  for (const proj of activeStudioProjects) {
    if (proj.activeGate !== null) {
      waitingApprovalCount += 1;
    } else if (proj.state === 'waiting_for_resources') {
      pausedCount += 1;
    } else {
      runningCount += 1;
    }
    if (proj.targetProductId) {
      upgradingProductIds.add(proj.targetProductId);
    }
    if (proj.upgradeMeta?.parentProductId) {
      upgradingProductIds.add(proj.upgradeMeta.parentProductId);
    }
  }

  if (activePersonalProject) {
    runningCount += 1;
  }

  const totalActiveCount = activeStudioProjects.length + (activePersonalProject ? 1 : 0);

  return {
    totalActiveCount,
    activeStudioProjects,
    activePersonalProject,
    runningCount,
    pausedCount,
    waitingApprovalCount,
    upgradingProductIds,
  };
}
