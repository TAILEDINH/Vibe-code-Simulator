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
import { formatCurrency } from '../i18n/format';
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
  const isVi = state.locale === 'vi';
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
              <Rocket size={13} /> {isVi ? 'HOÀN THÀNH BẢN DEMO • 2/2 SẢN PHẨM' : 'DEMO COMPLETED • 2/2 PRODUCTS LAUNCHED'}
            </span>
            <h2 style={{ margin: 0, fontSize: 22, fontWeight: 900, lineHeight: 1.2 }}>
              {isVi
                ? 'Bạn đã xây dựng 2 sản phẩm đầu tiên. Đây mới chỉ là khởi đầu.'
                : 'You have built your first two products. This is only the beginning.'}
            </h2>
            <p style={{ margin: 0, fontSize: 13, color: 'var(--ink-secondary)' }}>
              {isVi
                ? 'Từ căn phòng trọ nhỏ với số vốn ít ỏi, bạn đã làm chủ quy trình AI, phát hành 2 phần mềm thực thụ và đặt nền móng cho studio của riêng mình.'
                : 'From a modest rented room with limited capital, you mastered AI-assisted development, shipped two real software products, and built the foundation of your studio.'}
            </p>
          </div>
          <div className="pill pill-amber mono" style={{ fontSize: 12, fontWeight: 800 }}>
            <Award size={14} /> {formatCurrency(state.money, state.locale)} • {totalUsers.toLocaleString()} {isVi ? 'users' : 'users'}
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
                <span>{isVi ? 'Chất lượng:' : 'Quality:'} <strong>{Math.round(prod.qualityScore)}/100</strong></span>
                <span>{isVi ? 'Người dùng:' : 'Users:'} <strong>{prod.activeUsers.toLocaleString()}</strong></span>
                <span>{isVi ? 'Doanh thu:' : 'Revenue:'} <strong>{formatCurrency(prod.businessMetrics?.lifetimeRevenue ?? 0, state.locale)}</strong></span>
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
            {isVi ? 'Điều gì đang chờ bạn trong Bản Đầy Đủ (Full Game)?' : 'What Awaits in the Full Game'}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 8, fontSize: 12 }}>
            <div style={{ display: 'flex', gap: 7, alignItems: 'flex-start' }}>
              <Layers size={15} color="var(--teal-dark)" style={{ flexShrink: 0, marginTop: 2 }} />
              <span>
                <strong>{isVi ? '10 Danh mục Sản phẩm:' : '10 Product Categories:'}</strong>{' '}
                {isVi ? 'Mở khóa Phần mềm Desktop, Game, Tự động hóa, Data Analytics & Digital Products.' : 'Unlock Desktop Software, Games, Automation Tools, Analytics & Digital Products.'}
              </span>
            </div>
            <div style={{ display: 'flex', gap: 7, alignItems: 'flex-start' }}>
              <Cpu size={15} color="var(--teal-dark)" style={{ flexShrink: 0, marginTop: 2 }} />
              <span>
                <strong>{isVi ? '13 Nhà cung cấp AI:' : '13 AI Providers & 74 Models:'}</strong>{' '}
                {isVi ? 'Đầy đủ các gói Pro, Pay-as-you-go API và mô hình chuyên sâu.' : 'Full Pro plans, Pay-as-you-go API billing, and specialized reasoning/coding models.'}
              </span>
            </div>
            <div style={{ display: 'flex', gap: 7, alignItems: 'flex-start' }}>
              <Network size={15} color="var(--teal-dark)" style={{ flexShrink: 0, marginTop: 2 }} />
              <span>
                <strong>{isVi ? 'Tự động hóa AI Router:' : 'AI Router Automation:'}</strong>{' '}
                {isVi ? 'Tự động fallback, cân bằng hạn mức và phục hồi dự án 24/7.' : 'Automatic provider fallback, quota balancing, and multi-account orchestration.'}
              </span>
            </div>
            <div style={{ display: 'flex', gap: 7, alignItems: 'flex-start' }}>
              <GraduationCap size={15} color="var(--teal-dark)" style={{ flexShrink: 0, marginTop: 2 }} />
              <span>
                <strong>{isVi ? '42 Bài học Học viện:' : '42 Academy Lessons:'}</strong>{' '}
                {isVi ? 'Trọn bộ 5 Học viện & cây AI 8 cấp độ kèm video minh họa.' : 'Complete 5 Skill Academies, 8-level AI mastery tree, interactive labs & videos.'}
              </span>
            </div>
            <div style={{ display: 'flex', gap: 7, alignItems: 'flex-start' }}>
              <Building2 size={15} color="var(--teal-dark)" style={{ flexShrink: 0, marginTop: 2 }} />
              <span>
                <strong>{isVi ? 'Mở rộng Đế chế Studio:' : 'Studio & HQ Progression:'}</strong>{' '}
                {isVi ? 'Giai đoạn 2–7, nhiều phòng ban 2.5D và Trung tâm Vận hành Tự động.' : 'Stages 2–7, multi-department 2.5D offices & Autonomous Product Operations.'}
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
            {isVi
              ? 'URL Steam Store chưa được cấu hình trong bản dựng Demo này (biến môi trường VITE_STEAM_STORE_URL đang trống). Hãy cung cấp URL Steam chính thức khi phát hành trên Steam.'
              : 'Steam Store URL is not yet configured in this Demo build (VITE_STEAM_STORE_URL is unset). Supply the official Steam Store URL when publishing on Steam.'}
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
              {isVi ? 'Xem Sản phẩm & Báo cáo' : 'Review Products & Reports'}
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={onReturnToMainMenu}
            >
              <Home size={15} />
              {isVi ? 'Về Menu Chính' : 'Return to Main Menu'}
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
            WISHLIST ON STEAM
          </button>
        </div>

        <div style={{ fontSize: 11, color: 'var(--ink-secondary)', textAlign: 'right' }}>
          {isVi
            ? `Tổng doanh thu Demo: ${formatCurrency(totalRevenue, state.locale)} • Việc tạo mới & nâng cấp đã khóa sau khi hoàn thành Demo.`
            : `Total Demo revenue: ${formatCurrency(totalRevenue, state.locale)} • New product creation & upgrades are locked after Demo completion.`}
        </div>
      </div>
    </div>
  );
}
