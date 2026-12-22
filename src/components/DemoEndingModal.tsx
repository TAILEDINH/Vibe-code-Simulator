import { useState } from 'react';
import {
  Award,
  Building2,
  CheckCircle2,
  Cpu,
  ExternalLink,
  GraduationCap,
  Home,
  Layers,
  Network,
  Rocket,
  Sparkles,
  Star,
} from 'lucide-react';
import { DEMO_STEAM_STORE_URL } from '../core/demo';
import { getUi, interpolate } from '../i18n';
import { formatCurrency, formatNumber } from '../i18n/format';
import { openExternalUrl } from '../platform';
import { GameState } from '../types/game';

interface DemoEndingModalProps {
  state: GameState;
  onReviewProducts: () => void;
  onReturnToMainMenu: () => void;
}

export function DemoEndingModal({
  state,
  onReviewProducts,
  onReturnToMainMenu,
}: DemoEndingModalProps) {
  const ui = getUi(state.locale);
  const de = ui.demoEnding;
  const [urlNotice, setUrlNotice] = useState(false);

  const products = state.productRegistry ?? [];
  const totalUsers = products.reduce((s, p) => s + (p.activeUsers ?? 0), 0);
  const totalRevenue = products.reduce(
    (s, p) => s + (p.businessMetrics?.lifetimeRevenue ?? 0),
    0
  );

  const handleWishlistClick = () => {
    if (DEMO_STEAM_STORE_URL) {
      void openExternalUrl(DEMO_STEAM_STORE_URL);
      return;
    }
    setUrlNotice(true);
  };

  return (
    <div
      data-testid="demo-ending-modal"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 120,
        background: 'rgba(8, 13, 24, 0.82)',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
        overflowY: 'auto',
      }}
    >
      <div
        className="card"
        style={{
          width: '100%',
          maxWidth: 780,
          padding: 24,
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
          background: 'var(--surface-panel)',
          border: '2px solid var(--teal-dark)',
          boxShadow: '0 24px 60px rgba(0,0,0,0.45)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span className="pill pill-teal mono" style={{ width: 'fit-content', fontSize: 11, fontWeight: 800 }}>
              <Rocket size={13} /> {de.badge}
            </span>
            <h2 style={{ margin: 0, fontSize: 22, fontWeight: 900, lineHeight: 1.2 }}>
              {de.headline}
            </h2>
            <p style={{ margin: 0, fontSize: 13, color: 'var(--ink-secondary)' }}>
              {de.story}
            </p>
          </div>
          <div className="pill pill-amber mono" style={{ fontSize: 12, fontWeight: 800 }}>
            <Award size={14} /> {formatCurrency(state.money, state.locale)} • {formatNumber(totalUsers, state.locale)} {ui.common.users}
          </div>
        </div>

        {/* Launched Portfolio Recap */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: 10,
          }}
        >
          {products.slice(0, 2).map((prod, idx) => (
            <div
              key={prod.productId}
              className="inset-panel"
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
                border: '1px solid var(--border-subtle)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <span className="pill pill-teal mono" style={{ fontSize: 10.5 }}>
                  #{idx + 1} • {prod.productType}
                </span>
                <span className="mono" style={{ fontSize: 11, fontWeight: 700, color: 'var(--amber-dark)', display: 'flex', alignItems: 'center', gap: 4 }}>
                  <Star size={12} /> {prod.publicUserRating != null ? prod.publicUserRating.toFixed(1) : '—'}/5
                </span>
              </div>
              <div style={{ fontWeight: 800, fontSize: 14 }}>{prod.title}</div>
              <div style={{ fontSize: 11.5, color: 'var(--ink-secondary)', display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                <span>{ui.common.quality}: <strong>{Math.round(prod.qualityScore)}/100</strong></span>
                <span>{ui.common.users}: <strong>{formatNumber(prod.activeUsers, state.locale)}</strong></span>
                <span>{ui.common.revenue}: <strong>{formatCurrency(prod.businessMetrics?.lifetimeRevenue ?? 0, state.locale)}</strong></span>
              </div>
            </div>
          ))}
        </div>

        {/* Full Game Preview */}
        <div
          className="inset-panel"
          style={{
            background: 'var(--surface-secondary)',
            border: '1px solid var(--border-subtle)',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
          }}
        >
          <div style={{ fontWeight: 800, fontSize: 13.5, display: 'flex', alignItems: 'center', gap: 7 }}>
            <Sparkles size={15} color="var(--teal-dark)" />
            {de.fullGameTitle}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 8, fontSize: 12 }}>
            <div style={{ display: 'flex', gap: 7, alignItems: 'flex-start' }}>
              <Layers size={15} color="var(--teal-dark)" style={{ flexShrink: 0, marginTop: 2 }} />
              <span>
                <strong>{de.featCategoriesTitle}</strong> {de.featCategoriesBody}
              </span>
            </div>
            <div style={{ display: 'flex', gap: 7, alignItems: 'flex-start' }}>
              <Cpu size={15} color="var(--teal-dark)" style={{ flexShrink: 0, marginTop: 2 }} />
              <span>
                <strong>{de.featProvidersTitle}</strong> {de.featProvidersBody}
              </span>
            </div>
            <div style={{ display: 'flex', gap: 7, alignItems: 'flex-start' }}>
              <Network size={15} color="var(--teal-dark)" style={{ flexShrink: 0, marginTop: 2 }} />
              <span>
                <strong>{de.featRouterTitle}</strong> {de.featRouterBody}
              </span>
            </div>
            <div style={{ display: 'flex', gap: 7, alignItems: 'flex-start' }}>
              <GraduationCap size={15} color="var(--teal-dark)" style={{ flexShrink: 0, marginTop: 2 }} />
              <span>
                <strong>{de.featAcademyTitle}</strong> {de.featAcademyBody}
              </span>
            </div>
            <div style={{ display: 'flex', gap: 7, alignItems: 'flex-start' }}>
              <Building2 size={15} color="var(--teal-dark)" style={{ flexShrink: 0, marginTop: 2 }} />
              <span>
                <strong>{de.featStudioTitle}</strong> {de.featStudioBody}
              </span>
            </div>
          </div>
        </div>

        {urlNotice && (
          <div
            className="inset-panel"
            style={{
              background: 'var(--amber-soft)',
              borderColor: 'var(--amber-dark)',
              fontSize: 12,
              color: 'var(--ink-primary)',
            }}
          >
            {de.steamUrlNotice}
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', paddingTop: 4 }}>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-outline"
              onClick={onReviewProducts}
            >
              <CheckCircle2 size={15} />
              {de.reviewProductsBtn}
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={onReturnToMainMenu}
            >
              <Home size={15} />
              {de.returnMainMenuBtn}
            </button>
          </div>

          <button
            type="button"
            data-testid="demo-wishlist-steam-btn"
            className="btn btn-primary"
            style={{ fontWeight: 800, padding: '10px 18px', fontSize: 14 }}
            onClick={handleWishlistClick}
          >
            <ExternalLink size={16} />
            {de.wishlistBtn}
          </button>
        </div>

        <div style={{ fontSize: 11, color: 'var(--ink-secondary)', textAlign: 'right' }}>
          {interpolate(de.footerSummary, {
            revenue: formatCurrency(totalRevenue, state.locale),
          })}
        </div>
      </div>
    </div>
  );
}
