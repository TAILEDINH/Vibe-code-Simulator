import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  GraduationCap,
  TrendingUp,
} from 'lucide-react';
import { QUALITY_METRIC_ORDER } from '../data/skills';
import { getDict } from '../i18n';
import { Locale } from '../i18n/types';
import { QualityReport, SkillId } from '../types/game';

interface QualityReportViewProps {
  locale: Locale;
  report: QualityReport;
  previousReport?: QualityReport | null;
  onTrainSkill?: (skillId: SkillId) => void;
}

export function QualityReportView({
  locale,
  report,
  previousReport,
  onTrainSkill,
}: QualityReportViewProps) {
  const d = getDict(locale);
  const overallDelta = previousReport
    ? report.overallScore - previousReport.overallScore
    : null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          {(() => {
            const r = 28;
            const circ = 2 * Math.PI * r;
            const pct = Math.max(0, Math.min(100, Math.round(report.overallScore)));
            const stroke =
              pct >= 74 ? '#347d83' : pct >= 54 ? '#a66926' : '#c44536';
            return (
              <svg width="72" height="72" viewBox="0 0 72 72" style={{ flexShrink: 0 }}>
                <circle cx="36" cy="36" r={r} fill="#fcfaf5" stroke="#dad1c2" strokeWidth="6" />
                <circle
                  cx="36"
                  cy="36"
                  r={r}
                  fill="none"
                  stroke={stroke}
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={circ}
                  strokeDashoffset={circ - (pct / 100) * circ}
                  transform="rotate(-90 36 36)"
                />
                <text x="36" y="37" textAnchor="middle" fontSize="16" fontWeight="800" fill="#333d4b">
                  {report.grade}
                </text>
                <text x="36" y="50" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#768291">
                  {pct}/100
                </text>
              </svg>
            );
          })()}
          <div>
            <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>
              {d.report.title}
            </h3>
            <div style={{ fontSize: 13, color: 'var(--ink-secondary)', marginTop: 3 }}>
              {d.report.clarity}{' '}
              <strong className="mono">{report.requirementsClarity}/100</strong>
              {overallDelta !== null && (
                <span
                  className={`pill ${
                    overallDelta >= 0 ? 'pill-sage' : 'pill-amber'
                  }`}
                  style={{ marginLeft: 10 }}
                >
                  <TrendingUp size={12} />
                  {overallDelta >= 0 ? `+${overallDelta}` : overallDelta}{' '}
                  {d.report.vsPrevious}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="grid-2" style={{ gap: 12 }}>
        {QUALITY_METRIC_ORDER.map((metric) => {
          const score = report.metrics[metric];
          const prevScore = previousReport?.metrics[metric];
          const delta = prevScore !== undefined ? score - prevScore : null;
          const barColor =
            score >= 74
              ? 'var(--teal)'
              : score >= 54
              ? 'var(--amber)'
              : 'var(--danger)';

          return (
            <div
              key={metric}
              style={{
                background: 'var(--bg-tint)',
                border: '1px solid var(--border-soft)',
                borderRadius: 12,
                padding: '10px 12px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  fontSize: 13,
                  marginBottom: 6,
                }}
              >
                <span style={{ fontWeight: 700 }}>{d.metrics[metric]}</span>
                <span className="mono" style={{ fontWeight: 700 }}>
                  {score}
                  {delta !== null && delta !== 0 && (
                    <span
                      style={{
                        marginLeft: 6,
                        fontSize: 11.5,
                        color: delta > 0 ? 'var(--teal-dark)' : 'var(--danger)',
                      }}
                    >
                      ({delta > 0 ? `+${delta}` : delta})
                    </span>
                  )}
                </span>
              </div>
              <div className="progress-track" style={{ height: 8 }}>
                <div
                  className="progress-fill"
                  style={{ width: `${score}%`, background: barColor }}
                />
              </div>
            </div>
          );
        })}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div
          style={{
            fontSize: 12,
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '0.04em',
            color: 'var(--ink-muted)',
          }}
        >
          {d.report.takeawaysTitle}
        </div>
        {report.feedback.map((item, idx) => {
          const isStrength = item.severity === 'strength';
          return (
            <div
              key={`${item.metric}_${idx}`}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                padding: '11px 14px',
                borderRadius: 12,
                background: isStrength
                  ? 'var(--teal-soft)'
                  : item.severity === 'critical'
                  ? 'var(--danger-soft)'
                  : 'var(--amber-soft)',
                border: '1px solid rgba(35,31,29,0.08)',
                flexWrap: 'wrap',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, flex: 1 }}>
                {isStrength ? (
                  <CheckCircle2
                    size={18}
                    color="var(--teal-dark)"
                    style={{ marginTop: 2, flexShrink: 0 }}
                  />
                ) : (
                  <AlertTriangle
                    size={18}
                    color={item.severity === 'critical' ? 'var(--danger)' : '#8f5c14'}
                    style={{ marginTop: 2, flexShrink: 0 }}
                  />
                )}
                <div style={{ fontSize: 13.5, lineHeight: 1.45 }}>
                  <strong>{d.metrics[item.metric]}:</strong> {item.message}
                </div>
              </div>

              {onTrainSkill && !isStrength && (
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => onTrainSkill(item.recommendedSkill)}
                >
                  <GraduationCap size={14} />
                  {d.report.trainBtn} {d.skills[item.recommendedSkill].shortName}
                  <ArrowUpRight size={13} />
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
