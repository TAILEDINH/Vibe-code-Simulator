export type AgentRoleVisualKey =
  | 'planner'
  | 'researcher'
  | 'designer'
  | 'architect'
  | 'coder'
  | 'qa'
  | 'reviewer'
  | 'subagent';

export type AgentVisualStatus = 'working' | 'idle' | 'waiting' | 'paused';

interface RoleVisualTheme {
  accent: string;
  bg: string;
  shirt: string;
  hair: string;
  labelVi: string;
  labelEn: string;
}

export const AGENT_ROLE_THEMES: Record<AgentRoleVisualKey, RoleVisualTheme> = {
  planner: {
    accent: '#4f635e',
    bg: '#e4ebe9',
    shirt: '#566964',
    hair: '#3f2e26',
    labelVi: 'Lập kế hoạch',
    labelEn: 'Planner',
  },
  researcher: {
    accent: '#2563eb',
    bg: '#e6effc',
    shirt: '#3b82f6',
    hair: '#4a3728',
    labelVi: 'Nghiên cứu',
    labelEn: 'Researcher',
  },
  designer: {
    accent: '#c25934',
    bg: '#fbeee8',
    shirt: '#d97b54',
    hair: '#2b252c',
    labelVi: 'Thiết kế UX/UI',
    labelEn: 'Designer',
  },
  architect: {
    accent: '#4f46e5',
    bg: '#eae8fd',
    shirt: '#6366f1',
    hair: '#3a322d',
    labelVi: 'Kiến trúc sư',
    labelEn: 'Architect',
  },
  coder: {
    accent: '#2b7a80',
    bg: '#e2f2f4',
    shirt: '#347d83',
    hair: '#262b33',
    labelVi: 'Lập trình viên',
    labelEn: 'Coder',
  },
  qa: {
    accent: '#a66926',
    bg: '#fbf0e1',
    shirt: '#c9853b',
    hair: '#4b382a',
    labelVi: 'Kiểm thử QA',
    labelEn: 'QA Tester',
  },
  reviewer: {
    accent: '#6d28d9',
    bg: '#efe9fc',
    shirt: '#7c3aed',
    hair: '#2d2638',
    labelVi: 'Thẩm định',
    labelEn: 'Reviewer',
  },
  subagent: {
    accent: '#0369a1',
    bg: '#e0f2fe',
    shirt: '#0284c7',
    hair: '#363c48',
    labelVi: 'Sub-Agent',
    labelEn: 'Subagent',
  },
};

interface AgentRoleAvatarProps {
  role: string;
  size?: number;
  status?: AgentVisualStatus;
  title?: string;
}

function normalizeRole(role: string): AgentRoleVisualKey {
  if (role in AGENT_ROLE_THEMES) return role as AgentRoleVisualKey;
  if (role === 'research') return 'researcher';
  if (role === 'design') return 'designer';
  if (role === 'coding' || role === 'code') return 'coder';
  return 'subagent';
}

function renderRoleToolAccessory(role: AgentRoleVisualKey, accent: string) {
  switch (role) {
    case 'planner':
      // Clipboard badge
      return (
        <g transform="translate(27, 25)">
          <rect x="0" y="2" width="10" height="12" rx="2" fill="#fcfaf5" stroke={accent} strokeWidth="1.5" />
          <line x1="2.5" y1="6" x2="7.5" y2="6" stroke={accent} strokeWidth="1.4" />
          <line x1="2.5" y1="9.5" x2="6.5" y2="9.5" stroke="#e7a45b" strokeWidth="1.4" />
        </g>
      );
    case 'researcher':
      // Magnifier glass
      return (
        <g transform="translate(26, 26)">
          <circle cx="5" cy="5" r="4" fill="#fcfaf5" stroke={accent} strokeWidth="1.7" />
          <line x1="8" y1="8" x2="11.5" y2="11.5" stroke={accent} strokeWidth="1.9" strokeLinecap="round" />
        </g>
      );
    case 'designer':
      // Stylus / color swatch
      return (
        <g transform="translate(26, 26)">
          <circle cx="5.5" cy="5.5" r="5" fill="#fcfaf5" stroke={accent} strokeWidth="1.4" />
          <circle cx="4" cy="4.5" r="1.4" fill="#d97b54" />
          <circle cx="7" cy="5.5" r="1.4" fill="#55aeb5" />
          <circle cx="4.8" cy="7.3" r="1.3" fill="#e7a45b" />
        </g>
      );
    case 'architect':
      // Blueprint grid square
      return (
        <g transform="translate(26, 26)">
          <rect x="0" y="1" width="11" height="10" rx="2" fill={accent} />
          <path d="M2.5 8.5L5.5 3.5L8.5 8.5Z" stroke="#fcfaf5" strokeWidth="1.3" fill="none" />
        </g>
      );
    case 'coder':
      // Code terminal chip
      return (
        <g transform="translate(25, 26)">
          <rect x="0" y="1" width="13" height="10" rx="2.5" fill="#242c37" />
          <path d="M4 4.5L2.4 6L4 7.5M9 4.5L10.6 6L9 7.5" stroke="#72cad1" strokeWidth="1.3" strokeLinecap="round" />
        </g>
      );
    case 'qa':
      // Bug/shield lens
      return (
        <g transform="translate(26, 25)">
          <path d="M5.5 1L10.5 3.2V6.8C10.5 9.6 8.3 11.7 5.5 12.6C2.7 11.7 0.5 9.6 0.5 6.8V3.2L5.5 1Z" fill="#fcfaf5" stroke={accent} strokeWidth="1.5" />
          <path d="M3.5 6.6L5 8.1L7.8 5" stroke="#347d83" strokeWidth="1.5" strokeLinecap="round" />
        </g>
      );
    case 'reviewer':
      // Check seal
      return (
        <g transform="translate(26, 26)">
          <circle cx="5.5" cy="5.5" r="5" fill={accent} />
          <path d="M3.3 5.5L4.9 7.1L7.8 4" stroke="#fcfaf5" strokeWidth="1.6" strokeLinecap="round" />
        </g>
      );
    case 'subagent':
    default:
      // Branching gear node
      return (
        <g transform="translate(26, 26)">
          <circle cx="5.5" cy="5.5" r="5" fill="#fcfaf5" stroke={accent} strokeWidth="1.5" />
          <circle cx="5.5" cy="5.5" r="2" fill={accent} />
        </g>
      );
  }
}

/**
 * Friendly stylized adult-casual SVG portrait for each Agent role with recognizable
 * workstation accessory/tool and optional live activity ring.
 */
export function AgentRoleAvatar({
  role,
  size = 40,
  status,
  title,
}: AgentRoleAvatarProps) {
  const key = normalizeRole(role);
  const theme = AGENT_ROLE_THEMES[key];

  const statusColor =
    status === 'working'
      ? '#347d83'
      : status === 'waiting'
      ? '#d97706'
      : status === 'paused'
      ? '#c44536'
      : '#768291';

  return (
    <span
      title={title ?? theme.labelEn}
      aria-label={title ?? theme.labelEn}
      style={{
        position: 'relative',
        width: size,
        height: size,
        borderRadius: Math.max(10, Math.round(size * 0.28)),
        background: theme.bg,
        border: `1.5px solid ${theme.accent}45`,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      <svg width={size} height={size} viewBox="0 0 42 42" fill="none">
        {/* Soft collar & sweater torso */}
        <path
          d="M8.5 38C9.5 30.8 14.2 27.5 21 27.5C27.8 27.5 32.5 30.8 33.5 38H8.5Z"
          fill={theme.shirt}
        />
        <path d="M17 27.8L21 31L25 27.8" stroke="#fcfaf5" strokeWidth="1.8" strokeLinecap="round" />

        {/* Adult casual stylized head & hair */}
        <circle cx="21" cy="17.5" r="7.5" fill="#f0c5a5" />
        <path
          d="M13.5 16.5C13.8 11.2 17.2 8.8 21.2 8.8C25.5 8.8 28.5 11.4 28.6 16.2C26.3 14.3 23.6 13.7 20.6 13.7C17.8 13.7 15.5 14.6 13.5 16.5Z"
          fill={theme.hair}
        />

        {/* Role-specific eyewear or headset accent */}
        {(key === 'coder' || key === 'architect') && (
          <g stroke="#242c37" strokeWidth="1.2">
            <rect x="15.5" y="16" width="4.2" height="3" rx="1" fill="#e2f2f4" fillOpacity="0.45" />
            <rect x="22.3" y="16" width="4.2" height="3" rx="1" fill="#e2f2f4" fillOpacity="0.45" />
            <line x1="19.7" y1="17.3" x2="22.3" y2="17.3" />
          </g>
        )}
        {key === 'qa' && (
          <path d="M13 17V14C13 9.8 16.5 7.5 21 7.5C25.5 7.5 29 9.8 29 14V17" stroke={theme.accent} strokeWidth="1.5" fill="none" />
        )}

        {/* Calm friendly eyes */}
        <circle cx="17.8" cy="17.6" r="1" fill="#242c37" />
        <circle cx="24.2" cy="17.6" r="1" fill="#242c37" />
        <path d="M19 21.2C20.2 22.1 21.8 22.1 23 21.2" stroke="#8e6644" strokeWidth="1.3" strokeLinecap="round" />

        {/* Distinct tool badge */}
        {renderRoleToolAccessory(key, theme.accent)}
      </svg>

      {status && (
        <span
          className={status === 'working' ? 'pulse-dot' : undefined}
          style={{
            position: 'absolute',
            top: -3,
            right: -3,
            width: 10,
            height: 10,
            borderRadius: '50%',
            background: statusColor,
            border: '2px solid #fcfaf5',
          }}
        />
      )}
    </span>
  );
}
