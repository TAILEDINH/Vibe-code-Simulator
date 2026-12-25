import { useMemo, useState } from 'react';
import { Award, Layers, TrendingDown, TrendingUp } from 'lucide-react';
import {
  buildPortfolioMarketShareSummary,
  type MarketSharePeriod,
} from '../core/economy/marketShareEngine';
import { formatCurrency } from '../i18n/format';
import { isVietnameseLocale } from '../i18n/locales';
import type { GameState } from '../types/game';

interface PortfolioMarketSharePanelProps {
  state: GameState;
  onSelectStudioProduct: (productId: string) => void;
}

export function PortfolioMarketSharePanel({
  state,
  onSelectStudioProduct,
}: PortfolioMarketSharePanelProps) {
  const isVi = isVietnameseLocale(state.locale);
  const [period, setPeriod] = useState<MarketSharePeriod>('monthly');

  const summary = useMemo(
    () => buildPortfolioMarketShareSummary({ state, period }),
    [state, period]
  );

  if (summary.groups.length === 0) return null;

  return (
    <section
      className="card"
      data-testid="portfolio-market-share-panel"
      style={{ display: 'flex', flexDirection: 'column', gap: 10 }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Layers size={15} color="#06b6d4" />
          <h3 style={{ margin: 0, fontSize: 14, fontWeight: 800 }}>
            {isVi ? 'Thị phần Danh mục theo Thị trường Tương thích' : 'Portfolio Market Share by Compatible Scope'}
          </h3>
        </div>
        <div style={{ display: 'flex', gap: 4 }}>
          {(['monthly', 'quarterly', 'annual'] as MarketSharePeriod[]).map((p) => (
            <button
              key={p}
              type="button"
              className={`btn btn-xs ${period === p ? 'btn-dev-primary' : 'btn-outline'}`}
              onClick={() => setPeriod(p)}
            >
              {p === 'monthly'
                ? isVi ? 'Tháng' : 'Monthly'
                : p === 'quarterly'
                ? isVi ? 'Quý' : 'Quarterly'
                : isVi ? 'Năm' : 'Annual'}
            </button>
          ))}
        </div>
      </div>

      {/* Quick Portfolio Highlights */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', fontSize: 11 }}>
        {summary.strongestProduct && (
          <span className="pill" style={{ background: 'rgba(16,185,129,0.14)', color: '#10b981' }}>
            <Award size={11} style={{ marginRight: 4 }} />
            {isVi ? 'Dẫn đầu:' : 'Strongest:'} {summary.strongestProduct.productTitle} ({summary.strongestProduct.revenueSharePct.toFixed(2)}%)
          </span>
        )}
        {summary.gainingProducts.length > 0 && (
          <span className="pill" style={{ background: 'rgba(16,185,129,0.12)', color: '#10b981' }}>
            <TrendingUp size={11} style={{ marginRight: 4 }} />
            {summary.gainingProducts.length} {isVi ? 'SP đang tăng thị phần' : 'gaining share'}
          </span>
        )}
        {summary.losingProducts.length > 0 && (
          <span className="pill" style={{ background: 'rgba(239,68,68,0.12)', color: '#ef4444' }}>
            <TrendingDown size={11} style={{ marginRight: 4 }} />
            {summary.losingProducts.length} {isVi ? 'SP đang giảm thị phần' : 'losing share'}
          </span>
        )}
      </div>

      {/* Compatible Market Groups — NEVER merges incompatible markets */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 10 }}>
        {summary.groups.map((grp) => (
          <div key={grp.marketId} className="inset-panel" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
              <span style={{ fontSize: 11.5, fontWeight: 800, color: 'var(--text-primary)' }}>
                {isVi ? grp.marketScopeLabelVi : grp.marketScopeLabelEn}
              </span>
              <span className="mono" style={{ fontSize: 13, fontWeight: 900, color: '#10b981', whiteSpace: 'nowrap' }}>
                {grp.combinedPortfolioSharePct.toFixed(2)}%
              </span>
            </div>
            <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
              {isVi ? 'Doanh thu nhóm:' : 'Group Rev:'} <strong className="mono">{formatCurrency(grp.combinedPlayerRevenueUsd, state.locale)}</strong>
              {' / '}
              <span className="mono">{formatCurrency(grp.totalRelevantMarketSpendingUsd, state.locale)}</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: 2 }}>
              {grp.products.map((p) => (
                <button
                  key={p.productId}
                  type="button"
                  onClick={() => onSelectStudioProduct(p.productId)}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    fontSize: 11,
                    padding: '4px 7px',
                    borderRadius: 6,
                    border: '1px solid var(--border-subtle)',
                    background: 'transparent',
                    color: 'var(--text-primary)',
                    cursor: 'pointer',
                  }}
                >
                  <span style={{ fontWeight: 700 }}>{p.productTitle}</span>
                  <span className="mono" style={{ color: '#10b981', fontWeight: 800 }}>
                    {p.revenueSharePct.toFixed(2)}%
                    {p.shareChangePercentagePoints !== null && (
                      <span style={{ marginLeft: 6, fontSize: 10, color: p.shareChangePercentagePoints >= 0 ? '#10b981' : '#ef4444' }}>
                        {p.shareChangePercentagePoints >= 0 ? '+' : ''}
                        {p.shareChangePercentagePoints.toFixed(2)}pp
                      </span>
                    )}
                  </span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
