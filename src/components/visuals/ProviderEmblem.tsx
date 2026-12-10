interface ProviderEmblemProps {
  providerId: string;
  size?: number;
  title?: string;
}

interface ProviderStyle {
  bg: string;
  stroke: string;
  accent: string;
  short: string;
}

const PROVIDER_STYLE_MAP: Record<string, ProviderStyle> = {
  openai: { bg: '#e2f2f4', stroke: '#1d6f72', accent: '#55aeb5', short: 'OA' },
  anthropic: { bg: '#fbf0e1', stroke: '#9a5418', accent: '#e7a45b', short: 'AN' },
  google: { bg: '#e6effc', stroke: '#2457a6', accent: '#4c8bf5', short: 'GG' },
  deepseek: { bg: '#e5eefb', stroke: '#1e429f', accent: '#3b82f6', short: 'DS' },
  xai: { bg: '#eceef2', stroke: '#242c37', accent: '#546070', short: 'xA' },
  mistral: { bg: '#fef3e2', stroke: '#b45309', accent: '#f59e0b', short: 'MS' },
  alibaba_qwen: { bg: '#ede9fe', stroke: '#5b21b6', accent: '#8b5cf6', short: 'QW' },
  moonshot_kimi: { bg: '#e0f2fe', stroke: '#0369a1', accent: '#0ea5e9', short: 'KM' },
  zhipu_glm: { bg: '#e8f5ee', stroke: '#166534', accent: '#22c55e', short: 'GL' },
  minimax: { bg: '#fce7f3', stroke: '#9d174d', accent: '#ec4899', short: 'MM' },
  meta_llama: { bg: '#e8f0fe', stroke: '#1d4ed8', accent: '#60a5fa', short: 'LM' },
  cohere: { bg: '#e4ebe9', stroke: '#3f5f58', accent: '#5f877e', short: 'CH' },
  openrouter: { bg: '#f1eefb', stroke: '#4c1d95', accent: '#7c3aed', short: 'OR' },
};

function renderGeometricMark(providerId: string, stroke: string, accent: string) {
  switch (providerId) {
    case 'openai':
      return (
        <>
          <polygon points="16,5 25,10 25,22 16,27 7,22 7,10" fill={accent} fillOpacity={0.22} stroke={stroke} strokeWidth={1.8} />
          <circle cx={16} cy={16} r={3.5} fill={stroke} />
        </>
      );
    case 'anthropic':
      return (
        <>
          <path d="M10 23L16 8L22 23" stroke={stroke} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
          <path d="M12.5 18H19.5" stroke={accent} strokeWidth={2.2} strokeLinecap="round" />
        </>
      );
    case 'google':
      return (
        <>
          <polygon points="16,5 19.5,12.5 27,16 19.5,19.5 16,27 12.5,19.5 5,16 12.5,12.5" fill={accent} fillOpacity={0.28} stroke={stroke} strokeWidth={1.8} />
          <circle cx={16} cy={16} r={2.3} fill={stroke} />
        </>
      );
    case 'deepseek':
      return (
        <>
          <circle cx={16} cy={16} r={9} stroke={stroke} strokeWidth={1.8} fill={accent} fillOpacity={0.2} />
          <path d="M9 17C12 13 20 19 23 14" stroke={stroke} strokeWidth={2} strokeLinecap="round" />
        </>
      );
    case 'xai':
      return (
        <>
          <path d="M9 9L23 23M23 9L9 23" stroke={stroke} strokeWidth={2.2} strokeLinecap="round" />
          <rect x={13.5} y={13.5} width={5} height={5} rx={1.2} fill={accent} />
        </>
      );
    case 'mistral':
      return (
        <>
          <rect x={7} y={8} width={5} height={16} rx={1.5} fill={stroke} />
          <rect x={13.5} y={12} width={5} height={12} rx={1.5} fill={accent} />
          <rect x={20} y={8} width={5} height={16} rx={1.5} fill={stroke} />
        </>
      );
    case 'alibaba_qwen':
      return (
        <>
          <circle cx={15} cy={15} r={7.5} stroke={stroke} strokeWidth={2} fill={accent} fillOpacity={0.22} />
          <path d="M18 18L24 24" stroke={stroke} strokeWidth={2.3} strokeLinecap="round" />
        </>
      );
    case 'moonshot_kimi':
      return (
        <path
          d="M20.5 9A7.5 7.5 0 1 0 22.5 21.5A6 6 0 1 1 20.5 9Z"
          fill={accent}
          fillOpacity={0.35}
          stroke={stroke}
          strokeWidth={1.8}
        />
      );
    case 'zhipu_glm':
      return (
        <>
          <rect x={7} y={7} width={8} height={8} rx={2} fill={stroke} />
          <rect x={17} y={7} width={8} height={8} rx={2} fill={accent} />
          <rect x={7} y={17} width={18} height={8} rx={2} fill={accent} fillOpacity={0.35} stroke={stroke} strokeWidth={1.6} />
        </>
      );
    case 'minimax':
      return (
        <>
          <circle cx={11} cy={16} r={5} fill={accent} fillOpacity={0.35} stroke={stroke} strokeWidth={1.8} />
          <circle cx={21} cy={16} r={5} fill={accent} fillOpacity={0.35} stroke={stroke} strokeWidth={1.8} />
        </>
      );
    case 'meta_llama':
      return (
        <path
          d="M7.5 18.5C7.5 13.5 11.5 11.5 16 16C20.5 20.5 24.5 18.5 24.5 13.5C24.5 10.5 21 10.5 16 16C11 21.5 7.5 21.5 7.5 18.5Z"
          stroke={stroke}
          strokeWidth={2}
          fill={accent}
          fillOpacity={0.2}
        />
      );
    case 'cohere':
      return (
        <>
          <circle cx={12} cy={12} r={4} fill={stroke} />
          <circle cx={20} cy={12} r={4} fill={accent} />
          <rect x={9} y={18} width={14} height={6} rx={3} fill={stroke} fillOpacity={0.8} />
        </>
      );
    case 'openrouter':
    default:
      return (
        <>
          <circle cx={9} cy={16} r={3} fill={stroke} />
          <circle cx={23} cy={10} r={3} fill={accent} />
          <circle cx={23} cy={22} r={3} fill={stroke} />
          <path d="M12 16L20 10.8M12 16L20 21.2" stroke={stroke} strokeWidth={2} strokeLinecap="round" />
        </>
      );
  }
}

/**
 * Distinct geometric vector emblem for each AI Provider so provider identity
 * uses unique shapes paired with cohesive colors — never color alone.
 */
export function ProviderEmblem({ providerId, size = 30, title }: ProviderEmblemProps) {
  const st = PROVIDER_STYLE_MAP[providerId] ?? {
    bg: '#ebe4d7',
    stroke: '#333d4b',
    accent: '#55aeb5',
    short: 'AI',
  };

  return (
    <span
      title={title ?? providerId}
      aria-label={title ?? providerId}
      style={{
        width: size,
        height: size,
        borderRadius: Math.max(7, Math.round(size * 0.28)),
        background: st.bg,
        border: `1.5px solid ${st.stroke}40`,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}
    >
      <svg width={Math.round(size * 0.84)} height={Math.round(size * 0.84)} viewBox="0 0 32 32" fill="none">
        {renderGeometricMark(providerId, st.stroke, st.accent)}
      </svg>
    </span>
  );
}

export const SUPPORTED_PROVIDER_EMBLEMS = Object.keys(PROVIDER_STYLE_MAP);
