import { memo } from 'react';
import {
  Bot,
  Briefcase,
  Building2,
  GraduationCap,
  Laptop,
  Package,
} from 'lucide-react';
import { getActiveSubscriptions } from '../core/ai';
import { getCanonicalAcademyProgress } from '../core/academy';
import { isActiveDevelopmentProject } from '../core/projects';
import { UPGRADES } from '../data/upgrades';
import { getDict, getUi } from '../i18n';
import { GameState, WindowId } from '../types/game';
import {
  formatComboForDisplay,
  getEffectivePrimaryCombo,
  shortcutManager,
  type ShortcutActionId,
} from '../core/shortcuts';

interface BottomToolbarProps {
  activeWindow: WindowId | null;
  onSelectWindow: (win: WindowId) => void;
  state: GameState;
}

export const BottomToolbar = memo(function BottomToolbar({
  activeWindow,
  onSelectWindow,
  state,
}: BottomToolbarProps) {
  const d = getDict(state.locale);
  const bt = getUi(state.locale).bottomToolbar;

  const activeDevCount = state.studioProjects.filter(isActiveDevelopmentProject).length;
  const academyProgress = getCanonicalAcademyProgress(state.academy);
  const totalProducts =
    (state.productRegistry?.length ?? 0) + state.publishedProducts.length;
  const needsAiPlan =
    getActiveSubscriptions(state.aiCore).length === 0 && state.aiPlanId === 'none';

  const items: Array<{
    id: WindowId;
    label: string;
    icon: typeof Briefcase;
    badge?: string;
    alert?: boolean;
  }> = [
    {
      id: 'work',
      label: bt.jobs,
      icon: Briefcase,
    },
    {
      id: 'development',
      label: bt.build,
      icon: Laptop,
      badge: activeDevCount > 0 ? `${activeDevCount}` : undefined,
    },
    {
      id: 'products',
      label: bt.products,
      icon: Package,
      badge: totalProducts > 0 ? `${totalProducts}` : undefined,
    },
    {
      id: 'ai_agents',
      label: bt.aiOps,
      icon: Bot,
      badge: needsAiPlan ? '!' : undefined,
      alert: needsAiPlan,
    },
    {
      id: 'studio',
      label: bt.studio,
      icon: Building2,
      badge:
        state.ownedUpgrades.length > 0
          ? `${state.ownedUpgrades.length}/${UPGRADES.length}`
          : undefined,
    },
    {
      id: 'academy',
      label: bt.academy,
      icon: GraduationCap,
      badge: `${academyProgress.completedCount}/${academyProgress.totalLessons}`,
    },
  ];

  const shortcutOverrides = shortcutManager.getOverrides();
  const dockShortcutAction: Record<WindowId, ShortcutActionId> = {
    work: 'nav.open_jobs',
    development: 'nav.open_development',
    products: 'nav.open_products',
    ai_agents: 'nav.open_ai',
    studio: 'nav.open_studio',
    academy: 'nav.open_academy',
  };

  return (
    <nav
      className="hud-bottom-toolbar hud-glass"
      data-testid="hud-bottom-dock"
      aria-label={d.toolbar.development}
    >
      {items.map((item) => {
        const Icon = item.icon;
        const active = activeWindow === item.id;
        const combo = getEffectivePrimaryCombo(dockShortcutAction[item.id], shortcutOverrides);
        return (
          <button
            key={item.id}
            type="button"
            data-testid={`nav-dock-${item.id}`}
            aria-current={active ? 'page' : undefined}
            className={`toolbar-btn ${active ? 'active' : ''}`}
            title={combo ? `${item.label} (${formatComboForDisplay(combo)})` : item.label}
            onClick={() => onSelectWindow(item.id)}
          >
            <Icon size={16} />
            <span style={{ whiteSpace: 'nowrap' }}>{item.label}</span>
            {item.badge && (
              <span
                className={`toolbar-badge ${item.alert ? 'alert' : 'teal'}`}
              >
                {item.badge}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
});
