import { Eye, Wrench } from 'lucide-react';
import { MODEL_DEVELOPERS } from '../../core/ai/modelCatalog';
import { CoreModelSpec, ModelCatalogLifecycleState } from '../../core/ai/types';
import { formatCompactTokens } from '../../i18n/format';
import { Locale } from '../../i18n/types';
import { DEMO_UNAVAILABLE_LABEL } from '../../core/demo';
import { ProviderEmblem } from './ProviderEmblem';

interface ModelSpecCardProps {
  model: CoreModelSpec;
  locale: Locale;
  selected?: boolean;
  onSelect?: () => void;
  compact?: boolean;
  demoLocked?: boolean;
  lifecycleState?: ModelCatalogLifecycleState;
  successorName?: string | null;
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
  demoLocked = false,
  lifecycleState,
  successorName,
}: ModelSpecCardProps) {
  const effectiveLifecycle: ModelCatalogLifecycleState =
    lifecycleState ?? model.catalogLifecycle ?? (model.lifecycleStatus === 'deprecated' ? 'deprecated' : 'active');
  const accent = getCoreAccent(model.family);
  const devProvider = model.developerId ?? model.originId;
  const interactive = Boolean(onSelect) && !demoLocked;
  const stats = [
    { key: 'Code', val: model.capabilities?.coding ?? 75, color: 'var(--teal)' },
    { key: 'Reason', val: model.capabilities?.reasoning ?? 75, color: 'var(--sage-dark)' },
    { key: 'Speed', val: model.capabilities?.speed ?? 75, color: 'var(--amber-dark)' },
  ];

  return (
    <div
      onClick={interactive ? onSelect : undefined}
      role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : undefined}
      aria-disabled={demoLocked ? true : undefined}
      title={demoLocked ? DEMO_UNAVAILABLE_LABEL : undefined}
      onKeyDown={(e) => {
        if (interactive && onSelect && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onSelect();
        }
      }}
      className={`vcs-pkg-card${selected ? ' is-selected' : ''}`}
      style={{
        padding: compact ? 9 : 11,
        display: 'flex',
        flexDirection: 'column',
        gap: 7,
        cursor: demoLocked ? 'not-allowed' : onSelect ? 'pointer' : undefined,
        opacity: demoLocked ? 0.62 : 1,
        filter: demoLocked ? 'grayscale(0.45)' : undefined,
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
            <div className="vcs-pkg-card-title" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {model.officialName}
            </div>
            <div className="mono" style={{ fontSize: 10.5, color: 'var(--text-secondary)' }}>
              {model.displaySlug ?? model.family}
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
          {effectiveLifecycle === 'deprecated' && (
            <span
              className="pill mono"
              data-testid={`model-lifecycle-badge-${model.id}`}
              style={{
                fontSize: 9,
                fontWeight: 800,
                padding: '1px 5px',
                background: 'rgba(245,158,11,0.14)',
                borderColor: 'rgba(245,158,11,0.38)',
                color: '#f59e0b',
              }}
            >
              Legacy
            </span>
          )}
          {effectiveLifecycle === 'archived' && (
            <span
              className="pill mono"
              data-testid={`model-lifecycle-badge-${model.id}`}
              style={{
                fontSize: 9,
                fontWeight: 800,
                padding: '1px 5px',
                background: 'rgba(148,163,184,0.16)',
                borderColor: 'rgba(148,163,184,0.35)',
                color: 'var(--text-muted)',
              }}
            >
              Archived
            </span>
          )}
          {demoLocked && (
            <span className="pill pill-amber mono" style={{ fontSize: 9, fontWeight: 800, padding: '1px 5px' }}>
              {DEMO_UNAVAILABLE_LABEL}
            </span>
          )}
          <ProviderEmblem providerId={devProvider} size={24} title={MODEL_DEVELOPERS[devProvider]?.name} />
        </div>
      </div>
      {successorName && effectiveLifecycle !== 'active' && (
        <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>
          → Successor: <strong style={{ color: 'var(--text-secondary)' }}>{successorName}</strong>
        </div>
      )}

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

      {/* Footer capabilities + single compact highlighted pricing line */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
        <div style={{ display: 'flex', gap: 4, alignItems: 'center', flexWrap: 'wrap', fontSize: 10.5 }}>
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
        {(() => {
          const parts: string[] = [];
          if (model.pricing.standardInputPerMillion !== null) {
            parts.push(`In: $${model.pricing.standardInputPerMillion} / 1M`);
          }
          if (model.pricing.cachedInputPerMillion !== null && model.pricing.cachedInputPerMillion !== undefined) {
            parts.push(`Cache: $${model.pricing.cachedInputPerMillion} / 1M`);
          }
          if (model.pricing.outputPerMillion !== null) {
            parts.push(`Out: $${model.pricing.outputPerMillion} / 1M`);
          }
          if (parts.length === 0) return null;
          return (
            <div className="vcs-model-price-line mono" data-testid={`model-price-line-${model.id}`}>
              {parts.join(' · ')}
            </div>
          );
        })()}
      </div>
    </div>
  );
}
