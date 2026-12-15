import { MODEL_DEVELOPERS } from '../../core/ai/modelCatalog';
import { PROVIDER_REGISTRY } from '../../core/ai/providers';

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
  openai: { bg: '#dff5ef', stroke: '#0f766e', accent: '#2dd4bf', short: 'AEM' },
  anthropic: { bg: '#fef3e8', stroke: '#9a3412', accent: '#f97316', short: 'VRD' },
  google: { bg: '#eef2ff', stroke: '#3730a3', accent: '#6366f1', short: 'SOL' },
  deepseek: { bg: '#e0f2fe', stroke: '#0369a1', accent: '#38bdf8', short: 'KST' },
  xai: { bg: '#f1f5f9', stroke: '#1e293b', accent: '#64748b', short: 'VLK' },
  mistral: { bg: '#ecfeff', stroke: '#0e7490', accent: '#22d3ee', short: 'BRL' },
  alibaba_qwen: { bg: '#fff1f2', stroke: '#be123c', accent: '#fb7185', short: 'CND' },
  moonshot_kimi: { bg: '#f5f3ff', stroke: '#5b21b6', accent: '#a78bfa', short: 'NCT' },
  zhipu_glm: { bg: '#ecfdf5', stroke: '#047857', accent: '#34d399', short: 'JDM' },
  minimax: { bg: '#fdf2f8', stroke: '#9d174d', accent: '#f472b6', short: 'PLR' },
  meta_llama: { bg: '#fef9c3', stroke: '#854d0e', accent: '#eab308', short: 'OHC' },
  cohere: { bg: '#f0fdfa', stroke: '#115e59', accent: '#14b8a6', short: 'TSR' },
  openrouter: { bg: '#f3e8ff', stroke: '#6b21a8', accent: '#c084fc', short: 'SWB' },
  microsoft_phi: { bg: '#f0f9ff', stroke: '#075985', accent: '#0ea5e9', short: 'QZF' },
  amazon_nova: { bg: '#fff7ed', stroke: '#9a3412', accent: '#fb923c', short: 'STR' },
};

function renderGeometricMark(providerId: string, stroke: string, accent: string) {
  switch (providerId) {
    case 'openai':
      // AetherMind Labs: twin orbital arcs + central nucleus
      return (
        <>
          <ellipse cx={16} cy={16} rx={10} ry={4.5} transform="rotate(-35 16 16)" stroke={stroke} strokeWidth={1.8} />
          <ellipse cx={16} cy={16} rx={10} ry={4.5} transform="rotate(35 16 16)" stroke={accent} strokeWidth={1.8} />
          <circle cx={16} cy={16} r={2.8} fill={stroke} />
        </>
      );
    case 'anthropic':
      // Veridian Research: stylized fountain nib
      return (
        <>
          <path d="M16 5L23 15L18.5 26H13.5L9 15L16 5Z" fill={accent} fillOpacity={0.22} stroke={stroke} strokeWidth={1.8} strokeLinejoin="round" />
          <path d="M16 5V16" stroke={stroke} strokeWidth={1.7} strokeLinecap="round" />
          <circle cx={16} cy={17.5} r={2} fill={stroke} />
        </>
      );
    case 'google':
      // Solstice AI: solar horizon & rays
      return (
        <>
          <circle cx={16} cy={17} r={5.5} fill={accent} fillOpacity={0.35} stroke={stroke} strokeWidth={1.8} />
          <path d="M6 21H26" stroke={stroke} strokeWidth={2} strokeLinecap="round" />
          <path d="M16 6V9M9 9.5L11 11.5M23 9.5L21 11.5" stroke={stroke} strokeWidth={1.8} strokeLinecap="round" />
        </>
      );
    case 'deepseek':
      // Kestrel Compute: swept chevron wing
      return (
        <>
          <path d="M6 19L16 8L26 19L16 15.5L6 19Z" fill={accent} fillOpacity={0.3} stroke={stroke} strokeWidth={1.8} strokeLinejoin="round" />
          <path d="M12 22.5L16 19L20 22.5" stroke={stroke} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
        </>
      );
    case 'xai':
      // Valkyrie Systems: winged shield V
      return (
        <>
          <path d="M7 9L16 25L25 9" stroke={stroke} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
          <path d="M11 9L16 17.5L21 9" stroke={accent} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
        </>
      );
    case 'mistral':
      // Boreal Labs: layered wind ribbons
      return (
        <>
          <path d="M7 10H22C24 10 25 12 23.5 13.5" stroke={stroke} strokeWidth={2} strokeLinecap="round" />
          <path d="M6 16H25" stroke={accent} strokeWidth={2.2} strokeLinecap="round" />
          <path d="M10 22H24C25.5 22 26 20 24.5 18.8" stroke={stroke} strokeWidth={2} strokeLinecap="round" />
        </>
      );
    case 'alibaba_qwen':
      // Cinder Cloud: geometric flame diamond
      return (
        <>
          <path d="M16 5C19 10 24 12.5 24 18.5C24 23 20.5 26 16 26C11.5 26 8 23 8 18.5C8 14 11 11 13.5 9C13.5 12 15 13 16 5Z" fill={accent} fillOpacity={0.3} stroke={stroke} strokeWidth={1.8} strokeLinejoin="round" />
          <circle cx={16} cy={19.5} r={2.3} fill={stroke} />
        </>
      );
    case 'moonshot_kimi':
      // Nocturne AI: northern star inside ring
      return (
        <>
          <circle cx={16} cy={16} r={9.5} stroke={stroke} strokeWidth={1.6} strokeDasharray="4 2.5" />
          <polygon points="16,8.5 18.2,13.8 23.5,16 18.2,18.2 16,23.5 13.8,18.2 8.5,16 13.8,13.8" fill={accent} stroke={stroke} strokeWidth={1.4} strokeLinejoin="round" />
        </>
      );
    case 'zhipu_glm':
      // JadeMatrix: isometric cube lattice
      return (
        <>
          <polygon points="16,6 25,11 25,21 16,26 7,21 7,11" fill={accent} fillOpacity={0.22} stroke={stroke} strokeWidth={1.8} strokeLinejoin="round" />
          <path d="M7 11L16 16L25 11M16 16V26" stroke={stroke} strokeWidth={1.7} strokeLinejoin="round" />
        </>
      );
    case 'minimax':
      // Polyrhythm AI: equalizer wave bars
      return (
        <>
          <line x1={8} y1={13} x2={8} y2={19} stroke={stroke} strokeWidth={2.4} strokeLinecap="round" />
          <line x1={12} y1={9} x2={12} y2={23} stroke={accent} strokeWidth={2.4} strokeLinecap="round" />
          <line x1={16} y1={7} x2={16} y2={25} stroke={stroke} strokeWidth={2.4} strokeLinecap="round" />
          <line x1={20} y1={10} x2={20} y2={22} stroke={accent} strokeWidth={2.4} strokeLinecap="round" />
          <line x1={24} y1={14} x2={24} y2={18} stroke={stroke} strokeWidth={2.4} strokeLinecap="round" />
        </>
      );
    case 'meta_llama':
      // OpenHerd Compute: stacked cairn stones
      return (
        <>
          <rect x={8} y={20} width={16} height={5} rx={2.2} fill={accent} fillOpacity={0.35} stroke={stroke} strokeWidth={1.7} />
          <rect x={10.5} y={13.5} width={11} height={4.8} rx={2} fill={accent} fillOpacity={0.55} stroke={stroke} strokeWidth={1.7} />
          <rect x={13} y={7.5} width={6} height={4.4} rx={2} fill={stroke} />
        </>
      );
    case 'cohere':
      // Tessera Logic: mosaic quartet tiles
      return (
        <>
          <rect x={7} y={7} width={8} height={8} rx={2} fill={stroke} />
          <rect x={17} y={7} width={8} height={8} rx={2} fill={accent} />
          <rect x={7} y={17} width={8} height={8} rx={2} fill={accent} fillOpacity={0.45} stroke={stroke} strokeWidth={1.5} />
          <rect x={17} y={17} width={8} height={8} rx={2} fill={stroke} fillOpacity={0.75} />
        </>
      );
    case 'microsoft_phi':
      // Quartz Foundry: faceted crystal prism
      return (
        <>
          <polygon points="16,5 24,13 16,27 8,13" fill={accent} fillOpacity={0.3} stroke={stroke} strokeWidth={1.8} strokeLinejoin="round" />
          <path d="M8 13H24M16 5V27" stroke={stroke} strokeWidth={1.4} />
        </>
      );
    case 'amazon_nova':
      // Stratos Cloud: ascending orbital rings
      return (
        <>
          <path d="M7 21C9.5 16 13.5 13 25 11" stroke={stroke} strokeWidth={2} strokeLinecap="round" />
          <path d="M9 24C12 19.5 16.5 17 24 16" stroke={accent} strokeWidth={2} strokeLinecap="round" />
          <circle cx={23.5} cy={11} r={2.3} fill={stroke} />
        </>
      );
    case 'openrouter':
    default:
      // Switchboard Mesh: tri-node routing hub
      return (
        <>
          <circle cx={9} cy={16} r={3} fill={stroke} />
          <circle cx={23} cy={10} r={3} fill={accent} />
          <circle cx={23} cy={22} r={3} fill={stroke} />
          <path d="M12 16L20 10.8M12 16L20 21.2M23 13V19" stroke={stroke} strokeWidth={1.9} strokeLinecap="round" />
        </>
      );
  }
}

/**
 * Distinct geometric vector emblem for each fictional AI Provider so provider identity
 * uses unique original shapes paired with cohesive colors — never imitating real logos.
 */
export function ProviderEmblem({ providerId, size = 30, title }: ProviderEmblemProps) {
  const st = PROVIDER_STYLE_MAP[providerId] ?? {
    bg: '#ebe4d7',
    stroke: '#333d4b',
    accent: '#55aeb5',
    short: 'AI',
  };
  const resolvedTitle =
    title ??
    PROVIDER_REGISTRY[providerId]?.name ??
    MODEL_DEVELOPERS[providerId]?.name ??
    'AI Provider';

  return (
    <span
      title={resolvedTitle}
      aria-label={resolvedTitle}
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
