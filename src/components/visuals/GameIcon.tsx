import type { ComponentType } from 'react';
import {
  Activity,
  Award,
  BadgeDollarSign,
  BookOpen,
  Bot,
  Boxes,
  Bug,
  Building2,
  CalendarClock,
  CheckCircle2,
  Code2,
  Cpu,
  Database,
  FileText,
  FlaskConical,
  Gauge,
  GitBranch,
  GraduationCap,
  KeyRound,
  Layers,
  Megaphone,
  Network,
  Package,
  Plug,
  Rocket,
  Search,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Workflow,
  Wrench,
} from 'lucide-react';

export type GameIconKey =
  | 'provider'
  | 'account'
  | 'plan'
  | 'model'
  | 'tokens'
  | 'context_window'
  | 'quota'
  | 'api'
  | 'router'
  | 'agent'
  | 'subagent'
  | 'tool'
  | 'memory'
  | 'knowledge'
  | 'workflow'
  | 'orchestration'
  | 'approval'
  | 'testing'
  | 'debugging'
  | 'dev'
  | 'marketing'
  | 'research'
  | 'content'
  | 'automation'
  | 'money'
  | 'skills'
  | 'upgrades'
  | 'time'
  | 'milestone'
  | 'launch'
  | 'lab';

const ICON_MAP: Record<GameIconKey, ComponentType<{ size?: number; strokeWidth?: number; className?: string }>> = {
  provider: Building2,
  account: KeyRound,
  plan: Layers,
  model: Cpu,
  tokens: Boxes,
  context_window: Package,
  quota: Gauge,
  api: Plug,
  router: Network,
  agent: Bot,
  subagent: GitBranch,
  tool: Wrench,
  memory: Database,
  knowledge: BookOpen,
  workflow: Workflow,
  orchestration: Activity,
  approval: UserCheck,
  testing: ShieldCheck,
  debugging: Bug,
  dev: Code2,
  marketing: Megaphone,
  research: Search,
  content: FileText,
  automation: Sparkles,
  money: BadgeDollarSign,
  skills: GraduationCap,
  upgrades: Rocket,
  time: CalendarClock,
  milestone: Award,
  launch: Rocket,
  lab: FlaskConical,
};

interface GameIconProps {
  name: GameIconKey;
  size?: number;
  color?: string;
  label?: string;
  className?: string;
}

/**
 * Unified single-family Lucide icon wrapper (`strokeWidth={1.75}`) for consistent
 * visual weight, accessibility labels, and alignment across the entire UI.
 */
export function GameIcon({
  name,
  size = 15,
  color,
  label,
  className,
}: GameIconProps) {
  const IconComp = ICON_MAP[name] ?? Cpu;
  return (
    <span
      className={className ? `game-icon ${className}` : 'game-icon'}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        color,
        flexShrink: 0,
        lineHeight: 1,
      }}
      title={label}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <IconComp size={size} strokeWidth={1.75} />
    </span>
  );
}

export const GAME_ICON_KEYS = Object.keys(ICON_MAP) as GameIconKey[];
export const SUCCESS_ICON = CheckCircle2;
