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
  const isVi = state.locale === 'vi';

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
      label: isVi ? 'Việc làm' : 'Jobs',
      icon: Briefcase,
    },
    {
      id: 'development',
      label: isVi ? 'Dự án' : 'Build',
      icon: Laptop,
      badge: activeDevCount > 0 ? `${activeDevCount}` : undefined,
    },
    {
      id: 'products',
      label: isVi ? 'Sản phẩm' : 'Products',
      icon: Package,
      badge: totalProducts > 0 ? `${totalProducts}` : undefined,
    },
    {
      id: 'ai_agents',
      label: isVi ? 'AI & Ops' : 'AI & Ops',
      icon: Bot,
      badge: needsAiPlan ? '!' : undefined,
      alert: needsAiPlan,
    },
    {
      id: 'studio',
      label: isVi ? 'Studio' : 'Studio',
      icon: Building2,
      badge:
        state.ownedUpgrades.length > 0
          ? `${state.ownedUpgrades.length}/${UPGRADES.length}`
          : undefined,
    },
    {
      id: 'academy',
      label: isVi ? 'Học viện' : 'Academy',
      icon: GraduationCap,
      badge: `${academyProgress.completedCount}/${academyProgress.totalLessons}`,
    },
  ];

  return (
    <nav
      className="hud-bottom-toolbar hud-glass"
      data-testid="hud-bottom-dock"
      aria-label={d.toolbar.development}
    >
      {items.map((item) => {
        const Icon = item.icon;
        const active = activeWindow === item.id;
        return (
          <button
            key={item.id}
            type="button"
            data-testid={`nav-dock-${item.id}`}
            aria-current={active ? 'page' : undefined}
            className={`toolbar-btn ${active ? 'active' : ''}`}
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
