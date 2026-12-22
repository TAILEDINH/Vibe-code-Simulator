import { isVietnameseLocale } from '../i18n/locales';
import type { Locale } from '../i18n/types';
import React, { useMemo, useState } from 'react';
import {
  AiFactoryHierarchyState,
  AiFactoryViewLevel,
  FLAGSHIP_STARTER_STUDIO_ID,
  computeFactoryPortfolioSummary,
  suggestStudioUpgradesForProduct,
} from '../core/office/factoryHierarchy';
import type { VirtualOfficeState } from '../core/office/officeTypes';
import type { ProductOperationsState } from '../core/operations/productOperations';
import type { ProductRecord } from '../core/products/productRegistry';
import type { StudioProject } from '../core/projects/projectOrchestrator';

export interface AiFactoryHierarchyViewProps {
  hierarchy: AiFactoryHierarchyState;
  productRegistry: ProductRecord[];
  studioProjects: StudioProject[];
  productOperations?: ProductOperationsState;
  activeStudioOffice: VirtualOfficeState;
  locale: Locale;
  ownedAccountsCount: number;
  dailyNetEst: number;
  money: number;
  onSetView: (view: AiFactoryViewLevel) => void;
  onOpenIndustry: (industryId: string) => void;
  onOpenProductStudio: (params: {
    productId: string;
    sourceType: 'product' | 'project';
    industryId?: string;
    category?: string;
  }) => void;
  onCreateIndustry: (nameEn: string) => void;
  onRenameIndustry: (industryId: string, name: string) => void;
  onAssignProductIndustry: (productId: string, industryId: string) => void;
  chatOpen?: boolean;
  chatUnreadCount?: number;
  buildMode?: boolean;
  onToggleCompanyChat?: () => void;
  productStudioCanvas: React.ReactNode;
}

export const AiFactoryHierarchyView: React.FC<AiFactoryHierarchyViewProps> = ({
  hierarchy,
  productRegistry,
  studioProjects,
  productOperations,
  activeStudioOffice,
  locale,
  ownedAccountsCount,
  dailyNetEst,
  money,
  onSetView,
  onOpenIndustry,
  onOpenProductStudio,
  onCreateIndustry,
  onRenameIndustry,
  onAssignProductIndustry,
  chatOpen = false,
  chatUnreadCount = 0,
  buildMode = false,
  onToggleCompanyChat,
  productStudioCanvas,
}) => {
  const isVi = isVietnameseLocale(locale);
  const [newIndName, setNewIndName] = useState('');
  const [renameDraft, setRenameDraft] = useState('');
  const [renamingInd, setRenamingInd] = useState(false);

  const summary = useMemo(
    () =>
      computeFactoryPortfolioSummary({
        hierarchy,
        productRegistry,
        studioProjects,
        productOperations,
      }),
    [hierarchy, productRegistry, studioProjects, productOperations]
  );

  const activeIndustry = useMemo(
    () =>
      hierarchy.industries.find((i) => i.id === hierarchy.activeIndustryId) ??
      hierarchy.industries[0] ??
      null,
    [hierarchy.industries, hierarchy.activeIndustryId]
  );

  const activeProductRecord = useMemo(
    () =>
      hierarchy.activeProductId
        ? productRegistry.find((p) => p.productId === hierarchy.activeProductId) ?? null
        : null,
    [productRegistry, hierarchy.activeProductId]
  );

  const activeProjectRecord = useMemo(
    () =>
      hierarchy.activeProductId
        ? studioProjects.find(
            (p) =>
              p.id === hierarchy.activeProductId ||
              p.targetProductId === hierarchy.activeProductId
          ) ?? null
        : null,
    [studioProjects, hierarchy.activeProductId]
  );

  const activeStudioTitle =
    activeProductRecord?.title ??
    activeProjectRecord?.title ??
    (hierarchy.activeProductId === FLAGSHIP_STARTER_STUDIO_ID
      ? isVi
        ? 'Xưởng Sản Phẩm Khởi Nghiệp'
        : 'Flagship Starter Studio'
      : hierarchy.activeProductId ?? 'Product Studio');

  const suggestions = useMemo(
    () =>
      hierarchy.activeView === 'product_studio'
        ? suggestStudioUpgradesForProduct({
            product: activeProductRecord,
            project: activeProjectRecord,
            office: activeStudioOffice,
            locale,
          })
        : [],
    [
      hierarchy.activeView,
      activeProductRecord,
      activeProjectRecord,
      activeStudioOffice,
      locale,
    ]
  );

  const industryItems = useMemo(() => {
    if (!activeIndustry) return [];
    return summary.itemsByIndustry[activeIndustry.id] ?? [];
  }, [activeIndustry, summary.itemsByIndustry]);

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      {/* LEVEL 3: 2.5D PRODUCT STUDIO CANVAS (rendered ONLY when viewing product_studio) */}
      {hierarchy.activeView === 'product_studio' && productStudioCanvas}

      {/* PERMANENT ORGANIZATIONAL BREADCRUMB BAR */}
      <div
        data-testid="factory-hierarchy-breadcrumbs"
        className="factory-breadcrumbs hud-glass"
      >
        <button
          type="button"
          data-testid="hierarchy-breadcrumb-root"
          onClick={() => onSetView('root')}
          className={`factory-crumb-btn ${
            hierarchy.activeView === 'root' ? 'active' : ''
          }`}
        >
          🏢 {isVi ? 'Tổng quan Vibe Studio' : 'Vibe Studio Root'}
        </button>

        {activeIndustry &&
          (hierarchy.activeView === 'industry' ||
            hierarchy.activeView === 'product_studio') && (
            <>
              <span className="factory-crumb-sep">›</span>
              <button
                type="button"
                data-testid="hierarchy-breadcrumb-industry"
                onClick={() => onOpenIndustry(activeIndustry.id)}
                className={`factory-crumb-btn ${
                  hierarchy.activeView === 'industry' ? 'active' : ''
                }`}
              >
                {activeIndustry.icon}{' '}
                {isVi ? activeIndustry.nameVi : activeIndustry.nameEn}
              </button>
            </>
          )}

        {hierarchy.activeView === 'product_studio' && (
          <>
            <span className="factory-crumb-sep">›</span>
            <span
              data-testid="hierarchy-breadcrumb-studio"
              className="factory-crumb-btn active"
            >
              🚀 {activeStudioTitle}
            </span>
            {onToggleCompanyChat && (
              <button
                type="button"
                data-testid="open-company-chat-btn"
                aria-pressed={chatOpen}
                onClick={onToggleCompanyChat}
                className={`factory-crumb-btn ${chatOpen ? 'active' : ''}`}
                style={{
                  marginLeft: 4,
                  background: chatOpen ? '#0f766e' : '#f0fdfa',
                  color: chatOpen ? '#ffffff' : '#0f766e',
                  border: '1px solid #99f6e4',
                  fontWeight: 700,
                }}
              >
                💬 {isVi ? 'Nhóm Chat AI' : 'Company Chat'}
                {chatUnreadCount > 0 && (
                  <span
                    style={{
                      marginLeft: 5,
                      padding: '0px 5px',
                      borderRadius: 99,
                      background: '#dc2626',
                      color: '#ffffff',
                      fontSize: 10,
                    }}
                  >
                    {chatUnreadCount}
                  </span>
                )}
              </button>
            )}
          </>
        )}
      </div>

      {/* CONTEXTUAL PRODUCT-SPECIFIC UPGRADE SUGGESTIONS (non-blocking; hidden during Build Mode) */}
      {hierarchy.activeView === 'product_studio' && !buildMode && suggestions.length > 0 && (
        <div className="factory-suggestion-pill hud-glass">
          <span>💡 {suggestions[0]}</span>
        </div>
      )}

      {/* LEVEL 1: VIBE STUDIO ROOT OVERVIEW */}
      {hierarchy.activeView === 'root' && (
        <div
          data-testid="ai-factory-root-view"
          className="factory-overview-backdrop"
        >
          <div className="factory-overview-container">
            <div className="factory-overview-header">
              <div>
                <div className="factory-kicker">
                  {isVi
                    ? 'CẤP 1 • TỔNG QUAN TẬP ĐOÀN VIBE STUDIO'
                    : 'LEVEL 1 • VIBE STUDIO ORGANIZATION ROOT'}
                </div>
                <h2 className="factory-title">
                  {isVi
                    ? 'Hệ Sinh Thái Ngành Hàng & Các Product Studio'
                    : 'Company Portfolio, Industry Divisions & Product Studios'}
                </h2>
                <p className="factory-sub">
                  {isVi
                    ? 'Quản lý danh mục công ty theo từng Ngành. Mỗi Sản phẩm sở hữu một Product Studio 2.5D riêng biệt.'
                    : 'Organize products by Industry division. Each Product owns a dedicated expandable 2.5D Product Studio.'}
                </p>
              </div>
              <div className="factory-kpi-strip">
                <div className="factory-kpi-box">
                  <span>{isVi ? 'Sản phẩm' : 'Products'}</span>
                  <strong>{summary.totalProducts}</strong>
                </div>
                <div className="factory-kpi-box">
                  <span>{isVi ? 'Đang Build' : 'Active Dev'}</span>
                  <strong>{summary.totalActiveProjects}</strong>
                </div>
                <div className="factory-kpi-box">
                  <span>{isVi ? 'Studio đã mở' : 'Open Studios'}</span>
                  <strong>{summary.instantiatedStudiosCount}</strong>
                </div>
                <div className="factory-kpi-box">
                  <span>{isVi ? 'Thu nhập/ngày' : 'Daily Net'}</span>
                  <strong style={{ color: dailyNetEst >= 0 ? '#047857' : '#b91c1c' }}>
                    ${dailyNetEst.toFixed(0)}
                  </strong>
                </div>
                <div className="factory-kpi-box">
                  <span>{isVi ? 'Gói AI / Quỹ' : 'AI Accts / Cash'}</span>
                  <strong>
                    {ownedAccountsCount} • ${Math.round(money)}
                  </strong>
                </div>
              </div>
            </div>

            {/* Industry Divisions Grid */}
            <div className="factory-grid">
              {hierarchy.industries.map((ind) => {
                const list = summary.itemsByIndustry[ind.id] ?? [];
                const divRev = list.reduce((s, item) => s + item.dailyRevenue, 0);
                const divAgents = list.reduce(
                  (s, item) => s + item.activeAgentsCount,
                  0
                );
                return (
                  <div
                    key={ind.id}
                    data-testid={`industry-card-${ind.id}`}
                    className="factory-card"
                    style={{ borderTop: `4px solid ${ind.accentColor}` }}
                  >
                    <div className="factory-card-head">
                      <span style={{ fontSize: 22 }}>{ind.icon}</span>
                      <div style={{ flex: 1 }}>
                        <div className="factory-card-title">
                          {isVi ? ind.nameVi : ind.nameEn}
                        </div>
                        <div className="factory-card-desc">
                          {isVi ? ind.descriptionVi : ind.descriptionEn}
                        </div>
                      </div>
                    </div>
                    <div className="factory-card-stats">
                      <span>
                        {list.length} {isVi ? 'sản phẩm/dự án' : 'products/projects'}
                      </span>
                      <span>
                        🤖 {divAgents} • ${divRev.toFixed(0)}/d
                      </span>
                    </div>
                    <button
                      type="button"
                      data-testid={`open-industry-${ind.id}`}
                      onClick={() => onOpenIndustry(ind.id)}
                      className="office-action-btn office-action-btn-dark"
                      style={{ justifyContent: 'center', padding: '7px 10px' }}
                    >
                      {isVi ? 'Mở Ngành hàng →' : 'Open Industry Division →'}
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Footer Actions: Create Industry + Quick Flagship Studio Jump */}
            <div className="factory-footer-bar">
              <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                <input
                  type="text"
                  value={newIndName}
                  onChange={(e) => setNewIndName(e.target.value)}
                  placeholder={
                    isVi ? 'Tên Ngành hàng mới (VD: FinTech)...' : 'New Industry name (e.g. FinTech)...'
                  }
                  className="office-inspector-input"
                  style={{ width: 250 }}
                />
                <button
                  type="button"
                  disabled={!newIndName.trim()}
                  onClick={() => {
                    onCreateIndustry(newIndName.trim());
                    setNewIndName('');
                  }}
                  className="office-action-btn"
                >
                  + {isVi ? 'Tạo Ngành mới' : 'Create Industry'}
                </button>
              </div>

              <button
                type="button"
                data-testid="quick-open-flagship-studio-btn"
                onClick={() =>
                  onOpenProductStudio({
                    productId:
                      productRegistry[0]?.productId ??
                      studioProjects[0]?.id ??
                      FLAGSHIP_STARTER_STUDIO_ID,
                    sourceType: productRegistry[0] ? 'product' : 'project',
                  })
                }
                className="office-cat-btn active"
              >
                🏗️{' '}
                {isVi
                  ? 'Vào nhanh Product Studio 2.5D gần nhất →'
                  : 'Quick-Open Primary 2.5D Product Studio →'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* LEVEL 2: INDUSTRY DIVISION & PRODUCT PORTFOLIO */}
      {hierarchy.activeView === 'industry' && activeIndustry && (
        <div
          data-testid="ai-factory-industry-view"
          className="factory-overview-backdrop"
        >
          <div className="factory-overview-container">
            <div className="factory-overview-header">
              <div>
                <div className="factory-kicker">
                  {isVi
                    ? 'CẤP 2 • NGÀNH HÀNG & DANH MỤC SẢN PHẨM'
                    : 'LEVEL 2 • INDUSTRY DIVISION PORTFOLIO'}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ fontSize: 26 }}>{activeIndustry.icon}</span>
                  {renamingInd ? (
                    <div style={{ display: 'flex', gap: 6 }}>
                      <input
                        type="text"
                        value={renameDraft}
                        onChange={(e) => setRenameDraft(e.target.value)}
                        className="office-inspector-input"
                        style={{ width: 220 }}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          onRenameIndustry(activeIndustry.id, renameDraft);
                          setRenamingInd(false);
                        }}
                        className="office-action-btn office-action-btn-dark"
                      >
                        {isVi ? 'Lưu' : 'Save'}
                      </button>
                    </div>
                  ) : (
                    <>
                      <h2 className="factory-title" style={{ margin: 0 }}>
                        {isVi ? activeIndustry.nameVi : activeIndustry.nameEn}
                      </h2>
                      <button
                        type="button"
                        onClick={() => {
                          setRenameDraft(
                            isVi ? activeIndustry.nameVi : activeIndustry.nameEn
                          );
                          setRenamingInd(true);
                        }}
                        className="office-action-btn"
                      >
                        ✏️ {isVi ? 'Đổi tên' : 'Rename'}
                      </button>
                    </>
                  )}
                </div>
                <p className="factory-sub">
                  {isVi
                    ? activeIndustry.descriptionVi
                    : activeIndustry.descriptionEn}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onSetView('root')}
                className="office-action-btn"
              >
                ← {isVi ? 'Về Tổng quan Vibe Studio' : 'Back to Vibe Studio Root'}
              </button>
            </div>

            {industryItems.length === 0 ? (
              <div className="factory-empty-box">
                <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--text-primary)' }}>
                  {isVi
                    ? 'Chưa có sản phẩm nào trong ngành này.'
                    : 'No delivered products or active projects in this division yet.'}
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>
                  {isVi
                    ? 'Hãy khởi tạo dự án ở mục Phát triển, hoặc mở Studio Khởi Nghiệp để thiết kế mặt bằng 2.5D trước.'
                    : 'Launch a project from Development, or open the Flagship Starter Studio to practice designing your 2.5D layout.'}
                </div>
                {activeIndustry.id === 'software_saas' && (
                  <button
                    type="button"
                    data-testid="open-product-studio-btn"
                    onClick={() =>
                      onOpenProductStudio({
                        productId: FLAGSHIP_STARTER_STUDIO_ID,
                        sourceType: 'product',
                        industryId: 'software_saas',
                      })
                    }
                    className="office-cat-btn active"
                    style={{ marginTop: 10 }}
                  >
                    🚀{' '}
                    {isVi
                      ? 'Mở Xưởng Sản Phẩm Khởi Nghiệp (2.5D) →'
                      : 'Open Flagship Starter Studio (2.5D) →'}
                  </button>
                )}
              </div>
            ) : (
              <div className="factory-grid">
                {industryItems.map((item) => (
                  <div
                    key={item.id}
                    data-testid={`product-portfolio-card-${item.id}`}
                    className="factory-card"
                  >
                    <div className="factory-card-head">
                      <div>
                        <div className="factory-card-title">{item.title}</div>
                        <div className="factory-card-desc">
                          {item.sourceType === 'product'
                            ? `${item.versionLabel} • ${item.statusLabel}`
                            : `${isVi ? 'Đang build' : 'Active Project'} (${item.versionLabel})`}
                        </div>
                      </div>
                      <span className="office-pill">
                        {item.hasStudio
                          ? `${item.studioRoomCount}R • ${item.studioWorkstationCount}WS`
                          : isVi
                          ? 'Chưa mở Studio'
                          : 'Lazy Studio'}
                      </span>
                    </div>

                    <div className="factory-card-stats">
                      <span>
                        🤖 {item.activeAgentsCount}{' '}
                        {isVi ? 'Agent phụ trách' : 'Assigned Agents'}
                      </span>
                      <span>
                        {item.publicRating !== null
                          ? `⭐ ${item.publicRating.toFixed(1)} • `
                          : ''}
                        ${item.dailyRevenue.toFixed(0)}/d
                      </span>
                    </div>

                    <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                      <select
                        value={item.industryId}
                        onChange={(e) =>
                          onAssignProductIndustry(item.id, e.target.value)
                        }
                        className="office-inspector-select"
                        style={{ flex: 1 }}
                        aria-label="Move to Industry"
                      >
                        {hierarchy.industries.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.icon} {isVi ? opt.nameVi : opt.nameEn}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        data-testid={`open-studio-${item.id}`}
                        onClick={() =>
                          onOpenProductStudio({
                            productId: item.id,
                            sourceType: item.sourceType,
                            industryId: item.industryId,
                            category: item.category,
                          })
                        }
                        className="office-action-btn office-action-btn-dark"
                      >
                        {isVi ? 'Mở Studio 2.5D →' : 'Open Studio 2.5D →'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
