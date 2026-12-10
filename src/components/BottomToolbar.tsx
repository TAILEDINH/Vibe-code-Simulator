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
import { isActiveDevelopmentProject } from '../core/projects';
import { UPGRADES } from '../data/upgrades';
import { getDict } from '../i18n';
import { GameState, WindowId } from '../types/game';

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

  const activeDevCount = state.studioProjects.filter(isActiveDevelopmentProject).length;

  const items: Array<{
    id: WindowId;
    label: string;
    icon: typeof Briefcase;
    badge?: string;
    tealBadge?: boolean;
  }> = [
    { id: 'work', label: d.toolbar.work, icon: Briefcase },
    {
      id: 'development',
      label: d.toolbar.development,
      icon: Laptop,
      badge: activeDevCount > 0 ? `${activeDevCount}` : undefined,
    },
    {
      id: 'academy',
      label: d.toolbar.academy,
      icon: GraduationCap,
      badge: state.activeCourse
        ? `${state.activeCourse.modulesCompleted}/${state.activeCourse.modulesTotal}`
        : undefined,
      tealBadge: true,
    },
    {
      id: 'products',
      label: d.toolbar.products,
      icon: Package,
      badge:
        (state.productRegistry?.length ?? 0) + state.publishedProducts.length > 0
          ? `${(state.productRegistry?.length ?? 0) + state.publishedProducts.length}`
          : undefined,
      tealBadge: true,
    },
    {
      id: 'ai_agents',
      label: d.toolbar.aiAgents,
      icon: Bot,
      badge:
        getActiveSubscriptions(state.aiCore).length === 0 &&
        state.aiPlanId === 'none'
          ? '!'
          : undefined,
    },
    {
      id: 'studio',
      label: d.toolbar.studio,
      icon: Building2,
      badge:
        state.ownedUpgrades.length > 0
          ? `${state.ownedUpgrades.length}/${UPGRADES.length}`
          : undefined,
      tealBadge: true,
    },
  ];

  return (
    <nav className="hud-bottom-toolbar hud-glass" aria-label={d.toolbar.development}>
      {items.map((item) => {
        const Icon = item.icon;
        const active = activeWindow === item.id;
        return (
          <button
            key={item.id}
            type="button"
            className={`toolbar-btn ${active ? 'active' : ''}`}
            onClick={() => onSelectWindow(item.id)}
          >
            <Icon size={17} />
            <span>{item.label}</span>
            {item.badge && (
              <span className={`toolbar-badge ${item.tealBadge ? 'teal' : ''}`}>
                {item.badge}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
});
