import type { BankTierId } from '../core/economy/types';

interface BankEmblemProps {
  bankId: BankTierId;
  size?: number;
}

export function BankEmblemIcon({ bankId, size = 28 }: BankEmblemProps) {
  switch (bankId) {
    case 'town_bank':
      return (
        <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden="true">
          <rect x="2" y="2" width="32" height="32" rx="9" fill="#10b981" fillOpacity="0.16" stroke="#10b981" strokeWidth="1.5" />
          <path d="M8 22C11 19 14 25 18 22C22 19 25 25 28 22" stroke="#10b981" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M10 15L18 9L26 15" stroke="#10b981" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="18" cy="15.5" r="2" fill="#10b981" />
        </svg>
      );
    case 'district_bank':
      return (
        <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden="true">
          <rect x="2" y="2" width="32" height="32" rx="9" fill="#06b6d4" fillOpacity="0.16" stroke="#06b6d4" strokeWidth="1.5" />
          <rect x="9" y="12" width="5" height="14" rx="1.5" fill="#06b6d4" fillOpacity="0.55" />
          <rect x="15.5" y="9" width="5" height="17" rx="1.5" fill="#06b6d4" />
          <rect x="22" y="14" width="5" height="12" rx="1.5" fill="#06b6d4" fillOpacity="0.7" />
          <path d="M8 27H28" stroke="#06b6d4" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'city_bank':
      return (
        <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden="true">
          <rect x="2" y="2" width="32" height="32" rx="9" fill="#3b82f6" fillOpacity="0.16" stroke="#3b82f6" strokeWidth="1.5" />
          <polygon points="18,7 27,25 22.5,25 18,15.5 13.5,25 9,25" fill="#3b82f6" />
          <circle cx="18" cy="24.5" r="2.2" fill="#60a5fa" />
        </svg>
      );
    case 'provincial_bank':
      return (
        <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden="true">
          <rect x="2" y="2" width="32" height="32" rx="9" fill="#8b5cf6" fillOpacity="0.16" stroke="#8b5cf6" strokeWidth="1.5" />
          <path d="M8 22A10 10 0 0 1 28 22" stroke="#8b5cf6" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M7 22H29" stroke="#8b5cf6" strokeWidth="2" strokeLinecap="round" />
          <path d="M12 26H24" stroke="#a78bfa" strokeWidth="2" strokeLinecap="round" />
          <circle cx="18" cy="14" r="2.4" fill="#8b5cf6" />
        </svg>
      );
    case 'national_bank':
      return (
        <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden="true">
          <rect x="2" y="2" width="32" height="32" rx="9" fill="#f59e0b" fillOpacity="0.16" stroke="#f59e0b" strokeWidth="1.5" />
          <polygon points="18,6 28,13 24,27 12,27 8,13" fill="#f59e0b" fillOpacity="0.22" stroke="#f59e0b" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M18 11L21 17L18 23L15 17L18 11Z" fill="#f59e0b" />
        </svg>
      );
  }
}

interface BankBuildingIllustrationProps {
  bankId: BankTierId;
  height?: number;
}

/**
 * Original fictional architectural illustrations scaling from a cozy Town Bank
 * branch up to a grand National Reserve citadel. Theme-compatible in Light & Dark modes.
 */
export function BankBuildingIllustration({ bankId, height = 104 }: BankBuildingIllustrationProps) {
  const accent =
    bankId === 'town_bank'
      ? '#10b981'
      : bankId === 'district_bank'
      ? '#06b6d4'
      : bankId === 'city_bank'
      ? '#3b82f6'
      : bankId === 'provincial_bank'
      ? '#8b5cf6'
      : '#f59e0b';

  const gradId = `bank_sky_${bankId}`;
  const glassId = `bank_glass_${bankId}`;

  return (
    <svg
      viewBox="0 0 260 120"
      width="100%"
      height={height}
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label={`${bankId} building`}
      style={{ display: 'block', borderRadius: 10, overflow: 'hidden' }}
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={accent} stopOpacity="0.18" />
          <stop offset="100%" stopColor={accent} stopOpacity="0.03" />
        </linearGradient>
        <linearGradient id={glassId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={accent} stopOpacity="0.52" />
          <stop offset="100%" stopColor={accent} stopOpacity="0.18" />
        </linearGradient>
      </defs>

      <rect x="0" y="0" width="260" height="120" fill={`url(#${gradId})`} />
      {/* Subtle ground plane */}
      <rect x="0" y="102" width="260" height="18" fill={accent} fillOpacity="0.1" />
      <line x1="12" y1="102" x2="248" y2="102" stroke={accent} strokeOpacity="0.45" strokeWidth="1.5" />

      {bankId === 'town_bank' && (
        <g>
          {/* Side neighborhood trees */}
          <circle cx="52" cy="84" r="11" fill="#10b981" fillOpacity="0.32" />
          <rect x="50" y="92" width="4" height="10" fill="#10b981" fillOpacity="0.55" />
          <circle cx="208" cy="86" r="9" fill="#10b981" fillOpacity="0.28" />
          <rect x="206" y="93" width="4" height="9" fill="#10b981" fillOpacity="0.55" />
          {/* Cozy gabled local bank */}
          <rect x="78" y="60" width="104" height="42" rx="2" fill="var(--surface-panel)" stroke={accent} strokeWidth="1.6" />
          <polygon points="70,62 130,32 190,62" fill={accent} fillOpacity="0.26" stroke={accent} strokeWidth="1.6" strokeLinejoin="round" />
          {/* Clock medallion */}
          <circle cx="130" cy="49" r="6" fill="var(--surface-panel)" stroke={accent} strokeWidth="1.5" />
          <path d="M130 46V49L132.5 50.5" stroke={accent} strokeWidth="1.3" strokeLinecap="round" />
          {/* Awning & arched entrance */}
          <path d="M118 102V81A12 12 0 0 1 142 81V102Z" fill={accent} fillOpacity="0.3" stroke={accent} strokeWidth="1.4" />
          <rect x="88" y="72" width="19" height="16" rx="2" fill={`url(#${glassId})`} stroke={accent} strokeWidth="1" />
          <rect x="153" y="72" width="19" height="16" rx="2" fill={`url(#${glassId})`} stroke={accent} strokeWidth="1" />
          <rect x="114" y="66" width="32" height="5" rx="2" fill={accent} fillOpacity="0.5" />
        </g>
      )}

      {bankId === 'district_bank' && (
        <g>
          {/* Mid-rise commercial branch */}
          <rect x="46" y="70" width="36" height="32" fill="var(--surface-panel)" stroke={accent} strokeOpacity="0.7" strokeWidth="1.4" />
          <rect x="178" y="70" width="36" height="32" fill="var(--surface-panel)" stroke={accent} strokeOpacity="0.7" strokeWidth="1.4" />
          <rect x="80" y="34" width="100" height="68" rx="2" fill="var(--surface-panel)" stroke={accent} strokeWidth="1.7" />
          {/* Stepped cornice */}
          <rect x="74" y="29" width="112" height="6" rx="2" fill={accent} fillOpacity="0.45" />
          {/* Pilasters & windows */}
          {[90, 114, 138, 162].map((x) => (
            <g key={x}>
              <rect x={x} y="42" width="14" height="12" rx="1.5" fill={`url(#${glassId})`} />
              <rect x={x} y="60" width="14" height="12" rx="1.5" fill={`url(#${glassId})`} />
            </g>
          ))}
          {[54, 67].map((x) => (
            <rect key={x} x={x} y="78" width="9" height="10" rx="1" fill={`url(#${glassId})`} />
          ))}
          {[184, 197].map((x) => (
            <rect key={x} x={x} y="78" width="9" height="10" rx="1" fill={`url(#${glassId})`} />
          ))}
          {/* Main lobby */}
          <rect x="112" y="80" width="36" height="22" fill={accent} fillOpacity="0.3" stroke={accent} strokeWidth="1.4" />
          <line x1="130" y1="80" x2="130" y2="102" stroke={accent} strokeWidth="1.3" />
        </g>
      )}

      {bankId === 'city_bank' && (
        <g>
          {/* Twin flanking glass podiums */}
          <rect x="50" y="54" width="44" height="48" fill="var(--surface-panel)" stroke={accent} strokeOpacity="0.7" strokeWidth="1.4" />
          <rect x="166" y="58" width="44" height="44" fill="var(--surface-panel)" stroke={accent} strokeOpacity="0.7" strokeWidth="1.4" />
          {/* Central corporate tower */}
          <rect x="92" y="18" width="76" height="84" rx="2" fill="var(--surface-panel)" stroke={accent} strokeWidth="1.8" />
          {/* Illuminated geometric crown */}
          <polygon points="92,18 130,8 168,18" fill={accent} fillOpacity="0.45" stroke={accent} strokeWidth="1.4" />
          {/* Glass curtain wall stripes */}
          {[100, 114, 128, 142, 154].map((x) => (
            <rect key={x} x={x} y="25" width="7" height="54" rx="1" fill={`url(#${glassId})`} />
          ))}
          {[58, 70, 81].map((x) => (
            <rect key={x} x={x} y="62" width="6" height="28" rx="1" fill={`url(#${glassId})`} />
          ))}
          {[174, 186, 198].map((x) => (
            <rect key={x} x={x} y="66" width="6" height="24" rx="1" fill={`url(#${glassId})`} />
          ))}
          {/* Twin podium entrance */}
          <rect x="108" y="84" width="44" height="18" fill={accent} fillOpacity="0.28" stroke={accent} strokeWidth="1.5" />
          <line x1="122" y1="84" x2="122" y2="102" stroke={accent} strokeWidth="1.8" />
          <line x1="138" y1="84" x2="138" y2="102" stroke={accent} strokeWidth="1.8" />
        </g>
      )}

      {bankId === 'provincial_bank' && (
        <g>
          {/* Broad regional development wings */}
          <rect x="28" y="56" width="204" height="46" rx="2" fill="var(--surface-panel)" stroke={accent} strokeWidth="1.5" />
          <rect x="64" y="40" width="132" height="62" fill="var(--surface-panel)" stroke={accent} strokeWidth="1.7" />
          {/* Monumental atrium dome */}
          <path d="M98 40 A32 24 0 0 1 162 40 Z" fill={accent} fillOpacity="0.34" stroke={accent} strokeWidth="1.6" />
          <rect x="128" y="12" width="4" height="6" fill={accent} />
          {/* Colonnade columns */}
          {[74, 88, 102, 116, 130, 144, 158, 172, 186].map((x) => (
            <line key={x} x1={x} y1="44" x2={x} y2="102" stroke={accent} strokeOpacity="0.48" strokeWidth="2" />
          ))}
          {/* Terraced wing windows */}
          {[36, 48].map((x) => (
            <g key={x}>
              <rect x={x} y="64" width="7" height="10" rx="1" fill={`url(#${glassId})`} />
              <rect x={x} y="80" width="7" height="10" rx="1" fill={`url(#${glassId})`} />
            </g>
          ))}
          {[206, 218].map((x) => (
            <g key={x}>
              <rect x={x} y="64" width="7" height="10" rx="1" fill={`url(#${glassId})`} />
              <rect x={x} y="80" width="7" height="10" rx="1" fill={`url(#${glassId})`} />
            </g>
          ))}
          {/* Grand arch entrance */}
          <path d="M114 102V84A16 14 0 0 1 146 84V102Z" fill={accent} fillOpacity="0.32" stroke={accent} strokeWidth="1.5" />
        </g>
      )}

      {bankId === 'national_bank' && (
        <g>
          {/* Skyline flanking towers */}
          <rect x="26" y="46" width="40" height="56" fill="var(--surface-panel)" stroke={accent} strokeOpacity="0.65" strokeWidth="1.4" />
          <rect x="194" y="46" width="40" height="56" fill="var(--surface-panel)" stroke={accent} strokeOpacity="0.65" strokeWidth="1.4" />
          {/* Grand plinth complex */}
          <rect x="54" y="64" width="152" height="38" fill="var(--surface-panel)" stroke={accent} strokeWidth="1.6" />
          {/* Sovereign central tower & spire */}
          <rect x="92" y="20" width="76" height="82" fill="var(--surface-panel)" stroke={accent} strokeWidth="1.9" />
          <polygon points="104,20 130,6 156,20" fill={accent} fillOpacity="0.52" stroke={accent} strokeWidth="1.5" />
          <line x1="130" y1="2" x2="130" y2="9" stroke={accent} strokeWidth="2.2" strokeLinecap="round" />
          {/* Illuminated vertical fins */}
          {[100, 112, 124, 136, 148, 160].map((x) => (
            <rect key={x} x={x} y="27" width="4" height="36" rx="1" fill={`url(#${glassId})`} />
          ))}
          {/* Classic sovereign colonnade */}
          {[66, 78, 90, 102, 158, 170, 182, 194].map((x) => (
            <line key={x} x1={x} y1="68" x2={x} y2="102" stroke={accent} strokeOpacity="0.58" strokeWidth="2.2" />
          ))}
          {/* Beacon entrance arch */}
          <path d="M112 102V78A18 16 0 0 1 148 78V102Z" fill={accent} fillOpacity="0.38" stroke={accent} strokeWidth="1.7" />
          <circle cx="130" cy="48" r="7" fill="var(--surface-panel)" stroke={accent} strokeWidth="1.6" />
          <polygon points="130,43 133.5,48 130,53 126.5,48" fill={accent} />
        </g>
      )}
    </svg>
  );
}
