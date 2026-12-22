import { isVietnameseLocale } from '../../i18n/locales';
import { formatCompactTokens } from '../../i18n/format';
import { Locale } from '../../i18n/types';
import { GameIcon } from './GameIcon';

interface QuotaReservoirProps {
  locale: Locale;
  label: string;
  usedTokens: number;
  reservedTokens?: number;
  remainingTokens: number;
  totalTokens: number;
  resetLabel?: string;
  windowKind: 'five_hour' | 'weekly';
  compact?: boolean;
}

/**
 * Visualizes AI Token Quota as a bounded resource reservoir distinct from
 * currency or project completion bars, showing progressive unconsumed decline
 * cleanly separated from in-flight reserved headroom.
 */
export function QuotaReservoir({
  locale,
  label,
  usedTokens,
  reservedTokens = 0,
  remainingTokens,
  totalTokens,
  resetLabel,
  windowKind,
  compact = false,
}: QuotaReservoirProps) {
  const safeTotal = Math.max(1, totalTokens);
  // Display progressive unconsumed balance (limit - usedTokens) so active AI streaming visibly counts down smoothly
  const displayUnconsumed = Math.max(0, Math.min(safeTotal, safeTotal - Math.max(0, usedTokens)));
  const pct = Math.max(0, Math.min(100, Math.round((displayUnconsumed / safeTotal) * 100)));
  const resPct = Math.max(0, Math.min(pct, Math.round((Math.max(0, reservedTokens) / safeTotal) * 100)));

  const stateTag =
    remainingTokens <= 0
      ? {
          text: isVietnameseLocale(locale) ? 'Hết hạn mức' : 'Depleted',
          color: 'var(--danger)',
          bg: 'var(--danger-soft)',
          bar: 'var(--danger)',
        }
      : pct <= 22
      ? {
          text: isVietnameseLocale(locale) ? 'Sắp cạn' : 'Low',
          color: 'var(--amber-dark)',
          bg: 'var(--amber-soft)',
          bar: 'var(--amber)',
        }
      : {
          text: isVietnameseLocale(locale) ? 'Sẵn sàng' : 'Healthy',
          color: 'var(--teal-dark)',
          bg: 'var(--teal-soft)',
          bar: windowKind === 'five_hour' ? 'var(--teal)' : 'var(--sage-dark)',
        };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: compact ? 3 : 4,
        padding: compact ? '6px 8px' : '8px 10px',
        borderRadius: 10,
        background: 'var(--bg-tint)',
        border: '1px solid var(--border-soft)',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 6,
          fontSize: compact ? 11 : 11.5,
        }}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontWeight: 700 }}>
          <GameIcon
            name={windowKind === 'five_hour' ? 'time' : 'quota'}
            size={12}
            color={stateTag.color}
          />
          <span>{label}</span>
        </span>
        <span
          className="mono"
          style={{
            fontWeight: 800,
            color: stateTag.color,
            fontSize: compact ? 11 : 11.5,
          }}
        >
          {formatCompactTokens(displayUnconsumed, locale)} /{' '}
          {formatCompactTokens(totalTokens, locale)}
        </span>
      </div>

      {/* Segmented tank bar with separate in-flight reserved segment */}
      <div
        style={{
          position: 'relative',
          height: compact ? 7 : 9,
          borderRadius: 999,
          background: 'rgba(51, 61, 75, 0.1)',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            width: `${pct}%`,
            height: '100%',
            borderRadius: 999,
            background: stateTag.bar,
            transition: 'width 220ms ease',
          }}
        />
        {resPct > 0 && (
          <div
            style={{
              position: 'absolute',
              left: `${Math.max(0, pct - resPct)}%`,
              top: 0,
              width: `${resPct}%`,
              height: '100%',
              background: 'repeating-linear-gradient(45deg, rgba(217,119,6,0.55), rgba(217,119,6,0.55) 3px, rgba(255,255,255,0.25) 3px, rgba(255,255,255,0.25) 6px)',
              pointerEvents: 'none',
            }}
          />
        )}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundImage:
              'repeating-linear-gradient(90deg, transparent, transparent 19%, rgba(252,250,245,0.45) 19%, rgba(252,250,245,0.45) 20%)',
            pointerEvents: 'none',
          }}
        />
      </div>

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 6,
          fontSize: 10.5,
          color: 'var(--ink-muted)',
        }}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
          <span
            style={{
              padding: '1px 6px',
              borderRadius: 999,
              background: stateTag.bg,
              color: stateTag.color,
              fontWeight: 700,
            }}
          >
            {stateTag.text} ({pct}%)
          </span>
          {reservedTokens > 0 && (
            <span className="mono" style={{ fontSize: 10, color: 'var(--amber-dark)' }}>
              {isVietnameseLocale(locale) ? 'Giữ:' : 'Res:'} {formatCompactTokens(reservedTokens, locale)}
            </span>
          )}
        </span>
        {resetLabel && <span className="mono">{resetLabel}</span>}
      </div>
    </div>
  );
}
