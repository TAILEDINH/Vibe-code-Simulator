import { Code2, Compass, Palette, ShieldCheck } from 'lucide-react';
import { getDict } from '../i18n';
import { Locale } from '../i18n/types';
import { AgentId, AgentRole } from '../types/game';

interface AgentAvatarProps {
  agentId: AgentId;
  size?: number;
}

export function AgentAvatar({ agentId, size = 48 }: AgentAvatarProps) {
  if (agentId === 'sparky_basic') {
    return (
      <svg width={size} height={size} viewBox="0 0 56 56" aria-hidden="true" style={{ flexShrink: 0 }}>
        <rect width="56" height="56" rx="14" fill="#F5ECD9" />
        <line x1="33" y1="8" x2="33" y2="15" stroke="#333D4B" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="33" cy="8" r="3" fill="#E7A45B" />
        <rect x="13" y="29" width="30" height="19" rx="5" fill="#F6F2EA" stroke="#333D4B" strokeWidth="2" />
        <rect x="14" y="37" width="28" height="10" rx="3" fill="#E7A45B" />
        <rect x="15" y="14" width="26" height="17" rx="5" fill="#F6F2EA" stroke="#333D4B" strokeWidth="2" />
        <circle cx="28" cy="22.5" r="5.5" fill="#333D4B" />
        <circle cx="28" cy="22.5" r="3.2" fill="#F2BF7D" />
      </svg>
    );
  }

  if (agentId === 'nova_advanced') {
    return (
      <svg width={size} height={size} viewBox="0 0 56 56" aria-hidden="true" style={{ flexShrink: 0 }}>
        <rect width="56" height="56" rx="14" fill="#E2EFF1" />
        <polygon points="7,26 14,20 14,35 7,33" fill="#55AEB5" />
        <polygon points="49,26 42,20 42,35 49,33" fill="#55AEB5" />
        <polygon points="16,28 40,28 35,49 21,49" fill="#333D4B" />
        <polygon points="28,33 32,38 28,43 24,38" fill="#55AEB5" />
        <polygon points="18,12 38,12 40,26 16,26" fill="#333D4B" />
        <rect x="19" y="17" width="18" height="5" rx="2" fill="#72CAD1" />
      </svg>
    );
  }

  if (agentId === 'muse_design') {
    return (
      <svg width={size} height={size} viewBox="0 0 56 56" aria-hidden="true" style={{ flexShrink: 0 }}>
        <rect width="56" height="56" rx="14" fill="#F8E7DF" />
        <path d="M16 49 L21 31 L35 31 L40 49 Z" fill="#D97B54" />
        <ellipse cx="28" cy="31" rx="9" ry="3.5" fill="#E7A45B" />
        <circle cx="28" cy="22" r="9.5" fill="#F6F2EA" stroke="#333D4B" strokeWidth="1.8" />
        <circle cx="25" cy="22" r="1.4" fill="#333D4B" />
        <circle cx="31" cy="22" r="1.4" fill="#333D4B" />
        <ellipse cx="26" cy="12.5" rx="11.5" ry="4.5" transform="rotate(-14 26 12.5)" fill="#D97B54" />
        <line x1="38" y1="42" x2="47" y2="23" stroke="#E7A45B" strokeWidth="3" strokeLinecap="round" />
        <circle cx="11" cy="20" r="3" fill="#55AEB5" />
      </svg>
    );
  }

  return (
    <svg width={size} height={size} viewBox="0 0 56 56" aria-hidden="true" style={{ flexShrink: 0 }}>
      <rect width="56" height="56" rx="14" fill="#E3EAE8" />
      <rect x="10" y="28" width="9" height="10" rx="2.5" fill="#333D4B" />
      <rect x="37" y="28" width="9" height="10" rx="2.5" fill="#333D4B" />
      <polygon points="15,28 41,28 38,49 18,49" fill="#758A85" />
      <polygon points="18,12 38,12 40,27 16,27" fill="#333D4B" />
      <rect x="19" y="18" width="6" height="3" rx="1" fill="#E9E2D5" />
      <circle cx="32.5" cy="19.5" r="5" fill="#55AEB5" stroke="#72CAD1" strokeWidth="1.8" />
      <rect x="21" y="34" width="14" height="12" rx="2" fill="#333D4B" />
      <rect x="23" y="36" width="10" height="8" rx="1" fill="#55AEB5" />
    </svg>
  );
}

export function RoleBadge({ role, locale }: { role: AgentRole; locale: Locale }) {
  const d = getDict(locale).roles;
  const map: Record<AgentRole, { label: string; icon: typeof Code2; cls: string }> = {
    builder: { label: d.builder, icon: Code2, cls: 'pill-teal' },
    designer: { label: d.designer, icon: Palette, cls: 'pill-amber' },
    qa: { label: d.qa, icon: ShieldCheck, cls: 'pill-sage' },
    researcher: { label: d.researcher, icon: Compass, cls: 'pill-teal' },
  };
  const item = map[role];
  const Icon = item.icon;
  return (
    <span className={`pill ${item.cls}`}>
      <Icon size={11} />
      {item.label}
    </span>
  );
}
