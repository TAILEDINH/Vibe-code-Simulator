import { Eye, Wrench } from 'lucide-react';
import { MODEL_DEVELOPERS } from '../../core/ai/modelCatalog';
import { CoreModelSpec } from '../../core/ai/types';
import { formatCompactTokens } from '../../i18n/format';
import { Locale } from '../../i18n/types';
import { ProviderEmblem } from './ProviderEmblem';

interface ModelSpecCardProps {
  model: CoreModelSpec;
  locale: Locale;
  selected?: boolean;
  onSelect?: () => void;
  compact?: boolean;
}

function getCoreAccent(family: string): string {
  const f = family.toLowerCase();
  if (f.includes('quill')) return '#9a3412';
  if (f.includes('prism') || f.includes('pebble')) return '#3730a3';
  if (f.includes('kestrel')) return '#0369a1';
  if (f.includes('bolt')) return '#1e293b';
  if (f.includes('ember') || f.includes('spark') || f.includes('lumen')) return '#5b21b6';
  return '#0f766e';
}

/**
 * Distinct computational-core emblem + capability meters representing an LLM model
 * (never generic robot icons), backed directly by real catalog metrics.
 */
export function ModelSpecCard({
  model,
  locale,
  selected = false,
  onSelect,
  compact = false,
}: ModelSpecCardProps) {
  const accent = getCoreAccent(model.family);
  const devProvider = model.developerId ?? model.originId;
  const stats = [
    { key: 'Code', val: model.capabilities?.coding ?? 75, color: 'var(--teal)' },
    { key: 'Reason', val: model.capabilities?.reasoning ?? 75, color: 'var(--sage-dark)' },
    { key: 'Speed', val: model.capabilities?.speed ?? 75, color: 'var(--amber-dark)' },
  ];

  return (
    <div
      onClick={onSelect}
      role={onSelect ? 'button' : undefined}
      tabIndex={onSelect ? 0 : undefined}
      onKeyDown={(e) => {
        if (onSelect && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onSelect();
        }
      }}
      style={{
        background: selected ? 'var(--teal-soft)' : 'var(--paper)',
        border: `1.5px solid ${selected ? 'var(--teal)' : 'var(--border-soft)'}`,
        borderRadius: 12,
        padding: compact ? 9 : 11,
        display: 'flex',
        flexDirection: 'column',
        gap: 7,
        cursor: onSelect ? 'pointer' : undefined,
        transition: 'border-color 150ms ease, background 150ms ease',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
          {/* Computational Core SVG Mark */}
          <span
            style={{
              width: 28,
              height: 28,
              borderRadius: 8,
              background: `${accent}16`,
              border: `1px solid ${accent}45`,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <polygon
                points="12,3 20,7.5 20,16.5 12,21 4,16.5 4,7.5"
                stroke={accent}
                strokeWidth="1.8"
                fill={`${accent}24`}
              />
              <circle cx="12" cy="12" r="3" fill={accent} />
            </svg>
          </span>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: 800, fontSize: 13, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {model.officialName}
            </div>
            <div className="mono" style={{ fontSize: 10.5, color: 'var(--ink-muted)' }}>
              {model.displaySlug ?? model.family}
            </div>
          </div>
        </div>
        <ProviderEmblem providerId={devProvider} size={24} title={MODEL_DEVELOPERS[devProvider]?.name} />
      </div>

      {/* Stat Bars */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
        {stats.map((s) => (
          <div key={s.key} style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10.5, color: 'var(--ink-secondary)' }}>
              <span>{s.key}</span>
              <strong className="mono">{s.val}</strong>
            </div>
            <div className="progress-track" style={{ height: 5 }}>
              <div className="progress-fill" style={{ width: `${s.val}%`, background: s.color }} />
            </div>
          </div>
        ))}
      </div>

      {/* Footer capabilities */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, flexWrap: 'wrap', fontSize: 10.5 }}>
        <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
          <span className="pill mono" style={{ padding: '1px 6px', fontSize: 10 }}>
            Ctx {formatCompactTokens(model.contextWindow, locale)}
          </span>
          {model.capabilities?.vision && (
            <span className="pill pill-teal" style={{ padding: '1px 6px', fontSize: 10 }} title="Vision">
              <Eye size={10} /> Vis
            </span>
          )}
          {model.capabilities?.toolCalling && (
            <span className="pill" style={{ padding: '1px 6px', fontSize: 10 }} title="Tool Calling">
              <Wrench size={10} /> Tools
            </span>
          )}
        </div>
        <span className="mono" style={{ color: 'var(--ink-muted)' }}>
          {model.pricing.standardInputPerMillion !== null
            ? `$${model.pricing.standardInputPerMillion}/$${model.pricing.outputPerMillion} M`
            : 'N/A'}
        </span>
      </div>
    </div>
  );
}
