import { isVietnameseLocale } from '../../i18n/locales';
import { getProviderDisplayName } from '../../core/ai';
import { StudioProject } from '../../core/projects';
import { formatCompactTokens, formatCurrency, formatUsdCost } from '../../i18n/format';
import { Locale } from '../../i18n/types';
import { GameIcon } from './GameIcon';
import { ProviderEmblem } from './ProviderEmblem';

interface ProjectResultsVisualProps {
  project: StudioProject;
  locale: Locale;
}

/**
 * Visual results summary for completed studio projects featuring an SVG Radial
 * Quality Score Gauge and structured outcome cards.
 */
export function ProjectResultsVisual({
  project,
  locale,
}: ProjectResultsVisualProps) {
  const isVi = isVietnameseLocale(locale);
  const score = Math.max(0, Math.min(100, Math.round(project.qualityScore)));
  const r = 34;
  const circ = 2 * Math.PI * r;
  const dashOffset = circ - (score / 100) * circ;
  const ringColor =
    score >= 80 ? '#347d83' : score >= 60 ? '#a66926' : '#c44536';

  return (
    <div
      style={{
        background: 'var(--sage-soft)',
        border: '1.5px solid var(--teal)',
        borderRadius: 14,
        padding: 13,
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
        {/* Radial SVG Score Gauge */}
        <svg width="86" height="86" viewBox="0 0 86 86" style={{ flexShrink: 0 }}>
          <circle cx="43" cy="43" r={r} fill="#1E2C39" stroke="#3B5166" strokeWidth="7" />
          <circle
            cx="43"
            cy="43"
            r={r}
            fill="none"
            stroke={ringColor}
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray={circ}
            strokeDashoffset={dashOffset}
            transform="rotate(-90 43 43)"
          />
          <text x="43" y="42" textAnchor="middle" fontSize="18" fontWeight="800" fill="#F8FAFC">
            {score}
          </text>
          <text x="43" y="56" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#94A3B8">
            / 100
          </text>
        </svg>

        <div style={{ flex: 1, minWidth: 200 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
            <ProviderEmblem providerId={project.providerId} size={24} title={getProviderDisplayName(project.providerId)} />
            <strong style={{ fontSize: 15 }}>{project.title}</strong>
            <span className="pill pill-teal" style={{ fontSize: 10.5 }}>
              <GameIcon name="milestone" size={11} /> {isVi ? 'Bàn giao Thành công' : 'Delivered'}
            </span>
          </div>
          {project.deliverableSummary && (
            <p style={{ margin: '5px 0 0', fontSize: 12, color: 'var(--ink-secondary)' }}>
              {project.deliverableSummary}
            </p>
          )}
        </div>
      </div>

      {/* Visual Metric Tiles */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: 8 }}>
        <div className="inset-panel">
          <div style={{ fontSize: 11, color: 'var(--ink-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
            <GameIcon name="money" size={12} color="var(--teal-dark)" />
            {isVi ? 'Doanh thu' : 'Revenue'}
          </div>
          <strong className="mono positive" style={{ fontSize: 14 }}>
            +{formatCurrency(project.revenueEarned, locale)}
          </strong>
        </div>
        <div className="inset-panel">
          <div style={{ fontSize: 11, color: 'var(--ink-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
            <GameIcon name="tokens" size={12} color="var(--amber-dark)" />
            Tokens / USD
          </div>
          <strong className="mono" style={{ fontSize: 13 }}>
            {formatCompactTokens(project.totalTokensUsed, locale)} • {formatUsdCost(project.totalCostUsd, locale)}
          </strong>
        </div>
        <div className="inset-panel">
          <div style={{ fontSize: 11, color: 'var(--ink-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
            <GameIcon name="debugging" size={12} color={project.openDefects > 0 ? 'var(--danger)' : 'var(--teal-dark)'} />
            {isVi ? 'Lỗi tồn đọng' : 'Open Defects'}
          </div>
          <strong className="mono" style={{ fontSize: 14, color: project.openDefects > 0 ? 'var(--danger)' : 'var(--teal-dark)' }}>
            {project.openDefects} bugs
          </strong>
        </div>
        <div className="inset-panel">
          <div style={{ fontSize: 11, color: 'var(--ink-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
            <GameIcon name="workflow" size={12} color="var(--sage-dark)" />
            {isVi ? 'Số lượt sửa' : 'Revisions'}
          </div>
          <strong className="mono" style={{ fontSize: 14 }}>
            {project.revisionCount}x
          </strong>
        </div>
      </div>
    </div>
  );
}
