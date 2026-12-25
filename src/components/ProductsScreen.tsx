import { isVietnameseLocale } from '../i18n/locales';
import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bot,
  Cpu,
  History,
  Megaphone,
  MessageSquare,
  Package,
  RefreshCw,
  RotateCcw,
  Star,
  Target,
  Trash2,
  TrendingUp,
  Users,
} from 'lucide-react';
import { AI_AGENTS } from '../data/agents';
import { MARKETING_CAMPAIGNS } from '../data/marketing';
import { DEMO_UNAVAILABLE_LABEL, isDemoEdition } from '../core/demo';
import {
  buildPostReleaseProductCoaching,
  evaluateMarketingCampaignCompetency,
} from '../core/academy';
import { getDict } from '../i18n';
import { getCompetencyUiCopy } from '../i18n/competencyCopy';
import {
  formatCompactNumber,
  formatCompactTokens,
  formatCurrency,
  formatExactCurrency,
  formatHoursShort,
  formatSignedCurrency,
  formatUsdCost,
} from '../i18n/format';
import { GameState } from '../types/game';
import {
  type ProductBusinessStrategyPatch,
  type ProductMonetizationModel,
  type ProductRecord,
  type UpgradeImprovementCategory,
  buildProductRevenueTrace,
  buildVersionReleaseComparison,
  computeConversionBreakdown,
  diagnoseProductIteration,
  getActiveMonetizationModels,
  mapComplaintToAcademyLesson,
  summarizeProductReviews,
  validateMonetizationCombination,
} from '../core/products';
import type {
  ActivateOperationsTeamConfig,
  OperationalAgentRole,
  ProductOperationsTeam,
} from '../core/operations';
import {
  type ProductUpgradeLaunchOptions,
  getMarketingCapacitySummary,
} from '../engine/simulation';
import {
  type ActiveProductRoute,
  type ProductNavigationDestination,
  resolveBackFromBusinessReport,
  resolveBackFromProductOverview,
} from '../core/navigation/productDeepLink';
import { BusinessReportModal } from './BusinessReportModal';
import { buildProductMarketShareSnapshot } from '../core/economy/marketShareEngine';
import { PortfolioMarketSharePanel } from './PortfolioMarketSharePanel';
import { ProductMarketPositionPanel } from './ProductMarketPositionPanel';
import { ProductOperationsPanel } from './ProductOperationsPanel';
import { QualityReportView } from './QualityReportView';
import { UpgradeProductModal } from './UpgradeProductModal';
import { GameIcon } from './visuals';

interface ProductsScreenProps {
  state: GameState;
  selectedProductId: string | null;
  onSelectProduct: (productId: string | null) => void;
  dailyRevenueTotal: number;
  dailyExpensesTotal: number;
  onRunMarketing: (productId: string, campaignId: string) => void;
  onLaunchStudioMarketing?: (
    productId: string,
    campaignId: string,
    aiAssisted?: boolean,
    customOptions?: { budgetUsd?: number; durationSimMinutes?: number }
  ) => void;
  onUpdateMonetization?: (
    productId: string,
    model: ProductMonetizationModel,
    pricingUsd?: number,
    monetizationModels?: ProductMonetizationModel[]
  ) => void;
  onShipUpdate: (
    productId: string,
    updateType: 'v1_1_fix' | 'v1_2_feature' | 'v2_0_redesign',
    useAi: boolean
  ) => void;
  onRetireProduct: (productId: string) => void;
  onGoToDevelopment: () => void;
  onGoToAcademy?: () => void;
  onOpenAcademyConcept?: (conceptId: string, productId?: string) => void;
  onStartProductVersion?: (
    productId: string,
    options?: ProductUpgradeLaunchOptions
  ) => boolean | void;
  onRollbackProductVersion?: (productId: string, targetVersionId: string) => void;
  onArchiveStudioProduct?: (productId: string) => void;
  onApplyBusinessStrategy?: (
    productId: string,
    patch: ProductBusinessStrategyPatch
  ) => void;
  onActivateOperations?: (config: ActivateOperationsTeamConfig) => void;
  onUpdateOperationsConfig?: (
    teamId: string,
    patch: Partial<
      Pick<
        ProductOperationsTeam,
        | 'status'
        | 'autonomyMode'
        | 'operatingObjectives'
        | 'dailyBudget'
        | 'monthlyBudget'
        | 'spendingLimits'
      >
    >
  ) => void;
  onToggleOperationalAgent?: (
    teamId: string,
    role: OperationalAgentRole,
    enabled: boolean
  ) => void;
  onTriggerOperationsCycle?: (teamId: string) => void;
  onApproveOperationalTask?: (taskId: string) => void;
  onRejectOperationalTask?: (taskId: string) => void;
  onGoToAiAgents?: () => void;
  productRoute?: ActiveProductRoute | null;
  onReturnToGroupChat?: (productId: string) => void;
  onTransitionProductRoute?: (
    destination: ProductNavigationDestination,
    productId: string
  ) => void;
  onClearProductRoute?: () => void;
}

type DetailTab = 'marketing' | 'updates' | 'feedback';
type StudioTab = 'marketing' | 'market' | 'operations' | 'reviews' | 'versions';

export function ProductsScreen({
  state,
  selectedProductId,
  onSelectProduct,
  dailyRevenueTotal,
  dailyExpensesTotal,
  onRunMarketing,
  onLaunchStudioMarketing,
  onUpdateMonetization,
  onShipUpdate,
  onRetireProduct,
  onGoToDevelopment,
  onGoToAcademy,
  onOpenAcademyConcept,
  onStartProductVersion,
  onRollbackProductVersion,
  onArchiveStudioProduct,
  onApplyBusinessStrategy,
  onActivateOperations,
  onUpdateOperationsConfig,
  onToggleOperationalAgent,
  onTriggerOperationsCycle,
  onApproveOperationalTask,
  onRejectOperationalTask,
  onGoToAiAgents,
  productRoute = null,
  onReturnToGroupChat,
  onTransitionProductRoute,
  onClearProductRoute,
}: ProductsScreenProps) {
  const [detailTab, setDetailTab] = useState<DetailTab>('marketing');
  const [studioTab, setStudioTab] = useState<StudioTab>('marketing');
  const [confirmRetire, setConfirmRetire] = useState(false);
  const [secondaryMenuOpen, setSecondaryMenuOpen] = useState(false);
  const [confirmArchiveStudio, setConfirmArchiveStudio] = useState(false);
  const [selectedStudioProdId, setSelectedStudioProdId] = useState<string | null>(() =>
    productRoute?.productKind === 'studio_registry' ? productRoute.productId : null
  );
  const [aiAssistedMkt, setAiAssistedMkt] = useState(true);
  const [businessReportOpen, setBusinessReportOpen] = useState<boolean>(() =>
    Boolean(
      productRoute &&
        productRoute.productKind === 'studio_registry' &&
        productRoute.destination === 'business_report'
    )
  );
  const [mktSubTab, setMktSubTab] = useState<'campaigns' | 'triggers'>('campaigns');
  const [customCampaignId, setCustomCampaignId] = useState<string>(MARKETING_CAMPAIGNS[0]?.id ?? 'mkt_social_buzz');
  const [customBudgetUsd, setCustomBudgetUsd] = useState<number>(140);
  const [customDurationHours, setCustomDurationHours] = useState<number>(2);
  const [monetizationError, setMonetizationError] = useState<string | null>(null);
  const [upgradeModalState, setUpgradeModalState] = useState<{
    product: ProductRecord;
    initialCategories?: UpgradeImprovementCategory[];
    initialDescription?: string;
  } | null>(null);
  const d = getDict(state.locale);
  const isVi = isVietnameseLocale(state.locale);
  const studioProducts = state.productRegistry ?? [];
  const mktCapacity = getMarketingCapacitySummary(state);
  const selectedStudioProduct = selectedStudioProdId
    ? studioProducts.find((p) => p.productId === selectedStudioProdId) ?? null
    : null;

  const selectedProduct = selectedProductId
    ? state.publishedProducts.find((p) => p.id === selectedProductId) ?? null
    : null;

  // Synchronize deep-link route updates (supports switching products even if ProductsScreen is already open)
  useEffect(() => {
    if (!productRoute) {
      return;
    }
    if (productRoute.productKind === 'studio_registry') {
      setSelectedStudioProdId(productRoute.productId);
      setBusinessReportOpen(productRoute.destination === 'business_report');
    } else {
      setSelectedStudioProdId(null);
      setBusinessReportOpen(false);
    }
  }, [
    productRoute?.productId,
    productRoute?.productKind,
    productRoute?.destination,
    productRoute?.nonce,
  ]);

  useEffect(() => {
    setConfirmRetire(false);
    setDetailTab('marketing');
  }, [selectedProductId]);

  useEffect(() => {
    setStudioTab('marketing');
  }, [selectedStudioProdId]);

  const dailyNet = dailyRevenueTotal - dailyExpensesTotal;
  const totalActiveUsers =
    state.publishedProducts.reduce((sum, p) => sum + p.activeUsers, 0) +
    studioProducts.reduce(
      (sum, p) => sum + (p.businessMetrics?.activeUsers ?? 0),
      0
    );

  const openUpgradeModal = (
    product: ProductRecord,
    initialCategories?: UpgradeImprovementCategory[],
    initialDescription?: string
  ) => {
    setUpgradeModalState({ product, initialCategories, initialDescription });
  };

  const renderUpgradeModal = upgradeModalState && onStartProductVersion ? (
    <UpgradeProductModal
      state={state}
      product={upgradeModalState.product}
      initialCategories={upgradeModalState.initialCategories}
      initialDescription={upgradeModalState.initialDescription}
      onClose={() => setUpgradeModalState(null)}
      onLaunchUpgrade={(pid, opts) => onStartProductVersion(pid, opts)}
      onGoToAiAgents={onGoToAiAgents}
      onGoToAcademy={onGoToAcademy}
      onOpenAcademyConcept={
        onOpenAcademyConcept
          ? (conceptId) => onOpenAcademyConcept(conceptId, upgradeModalState.product.productId)
          : undefined
      }
      onGoToDevelopment={onGoToDevelopment}
    />
  ) : null;

  if (selectedStudioProduct) {
    const revSummary = summarizeProductReviews(
      selectedStudioProduct.reviews,
      selectedStudioProduct.experienceDimensions
    );
    const aiQuality =
      selectedStudioProduct.technicalQualityScore ?? selectedStudioProduct.qualityScore;
    const prodCampaigns = (state.marketingCampaigns ?? []).filter(
      (c) => c.productId === selectedStudioProduct.productId
    );
    const runningForProd = prodCampaigns.filter((c) => c.status === 'running');
    const completedForProd = prodCampaigns.filter((c) => c.status === 'completed');

    const opsTeamForProd = (state.productOperations?.teams ?? []).find(
      (t) => t.productId === selectedStudioProduct.productId
    );
    const opsPendingCount = opsTeamForProd
      ? (state.productOperations?.tasks ?? []).filter(
          (t) =>
            t.operationsTeamId === opsTeamForProd.operationsTeamId &&
            t.status === 'waiting_approval'
        ).length
      : 0;

    const routeForCurrentProduct =
      productRoute && productRoute.productId === selectedStudioProduct.productId
        ? productRoute
        : null;
    const isFromGroupChat = routeForCurrentProduct?.origin.source === 'group_chat';
    const isDirectReportFromChat =
      isFromGroupChat && routeForCurrentProduct?.destination === 'business_report';

    const handleCloseBusinessReport = () => {
      const outcome = resolveBackFromBusinessReport(routeForCurrentProduct);
      if (outcome.action === 'return_to_group_chat' && onReturnToGroupChat) {
        setBusinessReportOpen(false);
        onReturnToGroupChat(outcome.productId);
        return;
      }
      setBusinessReportOpen(false);
    };

    const handleBackFromOverview = () => {
      const outcome = resolveBackFromProductOverview(routeForCurrentProduct);
      if (outcome.action === 'return_to_group_chat' && onReturnToGroupChat) {
        setBusinessReportOpen(false);
        onReturnToGroupChat(outcome.productId);
        return;
      }
      setBusinessReportOpen(false);
      onClearProductRoute?.();
      setSelectedStudioProdId(null);
    };

    return (
      <div
        data-testid="product-overview-screen"
        data-product-id={selectedStudioProduct.productId}
        style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
      >
        {renderUpgradeModal}
        <BusinessReportModal
          open={businessReportOpen}
          product={selectedStudioProduct}
          skills={state.skills}
          reputation={state.reputation}
          locale={state.locale}
          currentDay={state.calendar.totalDaysElapsed}
          simEpochMs={state.gameClock.simEpochMs}
          onClose={handleCloseBusinessReport}
          onApplyStrategy={(pid, patch) => onApplyBusinessStrategy?.(pid, patch)}
          backLabel={
            isDirectReportFromChat
              ? isVi
                ? 'Quay lại Nhóm Chat'
                : 'Back to Group Chat'
              : undefined
          }
          onBack={isDirectReportFromChat ? handleCloseBusinessReport : undefined}
          secondaryNavLabel={
            isDirectReportFromChat
              ? isVi
                ? 'Tổng quan Sản phẩm'
                : 'Product Overview'
              : undefined
          }
          onSecondaryNav={
            isDirectReportFromChat
              ? () => {
                  setBusinessReportOpen(false);
                  onTransitionProductRoute?.(
                    'product_overview',
                    selectedStudioProduct.productId
                  );
                }
              : undefined
          }
        />
        <div className="screen-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              data-testid={
                isFromGroupChat
                  ? 'product-overview-back-to-chat-btn'
                  : 'product-overview-back-btn'
              }
              onClick={handleBackFromOverview}
            >
              <ArrowLeft size={14} />
              {isFromGroupChat
                ? isVi
                  ? 'Quay lại Nhóm Chat'
                  : 'Back to Group Chat'
                : isVi
                ? 'Quay lại'
                : 'Back'}
            </button>
            {isFromGroupChat && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                data-testid="product-overview-all-products-btn"
                onClick={() => {
                  setBusinessReportOpen(false);
                  onClearProductRoute?.();
                  setSelectedStudioProdId(null);
                }}
              >
                {isVi ? 'Tất cả Sản phẩm' : 'All Products'}
              </button>
            )}
            <div>
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>
                {selectedStudioProduct.title}{' '}
                <span className="pill pill-teal mono">{selectedStudioProduct.version}</span>
              </h2>
              <div style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>
                {selectedStudioProduct.productType} • {selectedStudioProduct.currentStatus.toUpperCase()}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center', position: 'relative' }}>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              data-testid="open-business-report-btn"
              onClick={() => setBusinessReportOpen(true)}
            >
              <TrendingUp size={13} />
              {isVi ? 'Báo cáo Kinh doanh' : 'Business Report'}
            </button>
            {selectedStudioProduct.currentStatus !== 'archived' && onStartProductVersion && (() => {
              const upgradeLockedByDemo =
                isDemoEdition() && Boolean(state.demoState?.demoCompleted);
              return (
                <button
                  type="button"
                  data-testid="product-upgrade-version-btn"
                  className="btn btn-secondary btn-sm"
                  disabled={upgradeLockedByDemo}
                  title={upgradeLockedByDemo ? DEMO_UNAVAILABLE_LABEL : undefined}
                  onClick={() => {
                    if (upgradeLockedByDemo) return;
                    openUpgradeModal(selectedStudioProduct);
                  }}
                >
                  <RefreshCw size={13} />
                  {upgradeLockedByDemo
                    ? DEMO_UNAVAILABLE_LABEL
                    : isVi
                    ? 'Nâng cấp Phiên bản'
                    : 'Upgrade Version'}
                </button>
              );
            })()}
            {selectedStudioProduct.currentStatus !== 'archived' && onArchiveStudioProduct && (
              <div style={{ position: 'relative' }}>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  data-testid="product-secondary-actions-btn"
                  aria-expanded={secondaryMenuOpen}
                  aria-label={isVi ? 'Hành động khác' : 'More actions'}
                  onClick={() => {
                    setSecondaryMenuOpen((v) => !v);
                    setConfirmArchiveStudio(false);
                  }}
                >
                  ⋯
                </button>
                {secondaryMenuOpen && (
                  <div
                    className="inset-panel"
                    data-testid="product-secondary-actions-menu"
                    style={{
                      position: 'absolute',
                      right: 0,
                      top: 'calc(100% + 4px)',
                      minWidth: 185,
                      zIndex: 40,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 6,
                      padding: 8,
                      boxShadow: '0 8px 24px rgba(0,0,0,0.28)',
                    }}
                  >
                    {!confirmArchiveStudio ? (
                      <button
                        type="button"
                        data-testid="product-archive-menu-item"
                        className="btn btn-outline btn-xs"
                        style={{ color: 'var(--status-danger-text)', borderColor: 'var(--status-danger-border)' }}
                        onClick={() => setConfirmArchiveStudio(true)}
                      >
                        <Trash2 size={12} />
                        <span>{isVi ? 'Lưu trữ sản phẩm' : 'Archive Product'}</span>
                      </button>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                        <div style={{ fontSize: 10.5, color: 'var(--status-danger-text)', fontWeight: 700 }}>
                          {isVi ? 'Xác nhận lưu trữ sản phẩm?' : 'Confirm archiving this product?'}
                        </div>
                        <div style={{ display: 'flex', gap: 4 }}>
                          <button
                            type="button"
                            data-testid="product-archive-confirm-btn"
                            className="btn btn-xs"
                            style={{ background: '#b91c1c', color: '#fff', borderColor: '#b91c1c' }}
                            onClick={() => {
                              setConfirmArchiveStudio(false);
                              setSecondaryMenuOpen(false);
                              onArchiveStudioProduct(selectedStudioProduct.productId);
                            }}
                          >
                            {isVi ? 'Lưu trữ' : 'Confirm'}
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline btn-xs"
                            onClick={() => {
                              setConfirmArchiveStudio(false);
                              setSecondaryMenuOpen(false);
                            }}
                          >
                            {isVi ? 'Hủy' : 'Cancel'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Compact 4-Card Executive Overview Strip */}
        {(() => {
          const bmExec = selectedStudioProduct.businessMetrics;
          const mktSnap = buildProductMarketShareSnapshot({
            state,
            product: selectedStudioProduct,
            period: 'monthly',
          });
          const cashToday = bmExec?.cashCollectedTodayUsd ?? bmExec?.dailyRevenue ?? 0;
          const mrrNow = bmExec?.mrrUsd ?? 0;
          return (
            <div className="grid-4" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(165px, 1fr))', gap: 10 }}>
              <div className="card" style={{ minWidth: 0 }}>
                <div className="stat-chip-label">
                  {isVi ? 'Tiền thu hôm nay & MRR' : 'Daily Cash & MRR'}
                </div>
                <div className="mono" style={{ fontSize: 18, fontWeight: 800, color: 'var(--status-success-text)' }}>
                  +{formatCurrency(cashToday, state.locale)}/d
                </div>
                <div style={{ fontSize: 10.5, color: 'var(--ink-muted)' }}>
                  {isVi ? 'MRR' : 'MRR'}: {formatCurrency(mrrNow, state.locale)}
                  {bmExec ? ` • Net ${formatSignedCurrency(bmExec.dailyNetProfit, state.locale)}` : ''}
                </div>
              </div>

              <div className="card" style={{ minWidth: 0 }}>
                <div className="stat-chip-label">{isVi ? 'Người dùng & Khách trả phí' : 'Active & Paying Users'}</div>
                <div
                  className="mono"
                  style={{ fontSize: 18, fontWeight: 800 }}
                  title={(bmExec?.activeUsers ?? 0).toLocaleString()}
                >
                  {formatCompactNumber(bmExec?.activeUsers ?? 0, state.locale)}
                </div>
                <div
                  style={{ fontSize: 10.5, color: 'var(--ink-muted)' }}
                  title={(bmExec?.payingCustomers ?? 0).toLocaleString()}
                >
                  {formatCompactNumber(bmExec?.payingCustomers ?? 0, state.locale)}{' '}
                  {isVi ? 'khách trả phí' : 'paying'}
                </div>
              </div>

              <button
                type="button"
                className="card"
                onClick={() => setStudioTab('market')}
                style={{
                  minWidth: 0,
                  textAlign: 'left',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 2,
                }}
              >
                <div className="stat-chip-label">
                  {isVi ? 'Thị phần & Thứ hạng' : 'Market Share & Rank'}
                </div>
                <div className="mono" style={{ fontSize: 18, fontWeight: 800, color: 'var(--status-info-text)' }}>
                  {mktSnap.status === 'ready' ? `${mktSnap.revenueSharePct.toFixed(2)}%` : '—'}
                </div>
                <div style={{ fontSize: 10.5, color: 'var(--ink-muted)' }}>
                  {mktSnap.status === 'ready'
                    ? isVi
                      ? `Hạng #${mktSnap.playerRank}/${mktSnap.totalRankedParticipants} • Xem chi tiết →`
                      : `Rank #${mktSnap.playerRank}/${mktSnap.totalRankedParticipants} • View →`
                    : isVi
                    ? 'Xem thị trường →'
                    : 'View market →'}
                </div>
              </button>

              <div className="card" style={{ minWidth: 0 }}>
                <div className="stat-chip-label">
                  {isVi ? 'Sức khỏe & Đánh giá' : 'Product Health'}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  {revSummary.rawAverageRating !== null ? (
                    <span className="mono" style={{ fontSize: 18, fontWeight: 800, color: 'var(--amber-dark)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <Star size={14} fill="var(--amber-dark)" />
                      {revSummary.rawAverageRating.toFixed(1)}
                    </span>
                  ) : (
                    <span style={{ fontSize: 13, fontWeight: 800, color: 'var(--ink-secondary)' }}>
                      {isVi ? 'Chưa có ĐG' : 'No reviews'}
                    </span>
                  )}
                  <span className="pill pill-teal mono" style={{ fontSize: 10 }}>
                    QA {aiQuality}/100
                  </span>
                </div>
                <div style={{ fontSize: 10.5, color: selectedStudioProduct.knownIssues.length > 0 ? 'var(--amber-dark)' : 'var(--ink-muted)' }}>
                  {revSummary.totalReviewCount} {isVi ? 'đánh giá' : 'reviews'}
                  {selectedStudioProduct.knownIssues.length > 0
                    ? ` • ${selectedStudioProduct.knownIssues.length} ${isVi ? 'lỗi' : 'bugs'}`
                    : ''}
                </div>
              </div>
            </div>
          );
        })()}

        {opsPendingCount > 0 && (
          <div
            className="inset-panel"
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 8,
              padding: '7px 12px',
              borderLeft: '3px solid var(--status-warning)',
              fontSize: 11.5,
            }}
          >
            <span>
              <strong>{opsPendingCount}</strong>{' '}
              {isVi
                ? 'đề xuất Vận hành AI đang chờ duyệt.'
                : 'AI Operations task(s) waiting for approval.'}
            </span>
            <button
              type="button"
              className="btn btn-xs btn-secondary"
              onClick={() => setStudioTab('operations')}
            >
              {isVi ? 'Mở Vận hành AI →' : 'Open AI Ops →'}
            </button>
          </div>
        )}

        {/* Sub-Navigation Tabs inside Product Detail (immediately visible above the fold) */}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            data-testid="product-tab-marketing"
            className={`btn btn-sm ${studioTab === 'marketing' ? 'btn-secondary' : 'btn-outline'}`}
            onClick={() => setStudioTab('marketing')}
          >
            <Megaphone size={13} />
            {isVi ? `Kinh doanh & Marketing (${runningForProd.length})` : `Business & Marketing (${runningForProd.length})`}
          </button>
          <button
            type="button"
            data-testid="product-tab-market"
            className={`btn btn-sm ${studioTab === 'market' ? 'btn-secondary' : 'btn-outline'}`}
            onClick={() => setStudioTab('market')}
          >
            <Target size={13} />
            {isVi ? 'Thị trường & Cạnh tranh' : 'Market & Competition'}
          </button>
          <button
            type="button"
            data-testid="product-tab-operations"
            className={`btn btn-sm ${studioTab === 'operations' ? 'btn-secondary' : 'btn-outline'}`}
            onClick={() => setStudioTab('operations')}
          >
            <Bot size={13} />
            {opsTeamForProd
              ? isVi
                ? `Vận hành AI (${opsTeamForProd.status === 'active' ? 'HĐ' : 'Tạm dừng'})`
                : `AI Operations (${opsTeamForProd.status})`
              : isVi
              ? 'Vận hành AI (Thiết lập)'
              : 'AI Operations (Setup)'}
            {opsPendingCount > 0 && (
              <span className="pill pill-amber mono" style={{ padding: '0 5px', fontSize: 10 }}>
                {opsPendingCount}
              </span>
            )}
          </button>
          <button
            type="button"
            data-testid="product-tab-reviews"
            className={`btn btn-sm ${studioTab === 'reviews' ? 'btn-secondary' : 'btn-outline'}`}
            onClick={() => setStudioTab('reviews')}
          >
            <MessageSquare size={13} />
            {isVi
              ? `Đánh giá & Chất lượng (${revSummary.totalReviewCount})`
              : `Reviews & Quality (${revSummary.totalReviewCount})`}
          </button>
          <button
            type="button"
            data-testid="product-tab-versions"
            className={`btn btn-sm ${studioTab === 'versions' ? 'btn-secondary' : 'btn-outline'}`}
            onClick={() => setStudioTab('versions')}
          >
            <History size={13} />
            {isVi
              ? `Phiên bản & Kỹ thuật (${selectedStudioProduct.versions.length})`
              : `Versions & Specs (${selectedStudioProduct.versions.length})`}
          </button>
        </div>

        {studioTab === 'market' && (
          <ProductMarketPositionPanel state={state} product={selectedStudioProduct} />
        )}

        {studioTab === 'marketing' && (() => {
          const bm = selectedStudioProduct.businessMetrics;
          if (!bm) return null;
          const opCost = bm.dailyHostingCost + bm.dailyInfraCost + bm.dailyMaintenanceCost;
          const activeModels = getActiveMonetizationModels(bm);
          const modelValidation = validateMonetizationCombination(activeModels);
          const conv =
            bm.conversionBreakdown ??
            computeConversionBreakdown({
              dailyVisitors: bm.dailyVisitors,
              dailySignups: bm.dailySignups ?? 0,
              activeUsers: bm.activeUsers,
              payingCustomers: bm.payingCustomers,
              newPaidToday: 0,
            });
          const toggleModel = (m: ProductMonetizationModel) => {
            if (!onUpdateMonetization) return;
            const next = activeModels.includes(m)
              ? activeModels.filter((x) => x !== m)
              : [...activeModels.filter((x) => (m === 'none' ? false : x !== 'none')), m];
            const finalModels: ProductMonetizationModel[] = next.length > 0 ? next : ['none'];
            const check = validateMonetizationCombination(finalModels);
            if (!check.valid) {
              setMonetizationError(isVi ? check.conflictsVi[0] : check.conflictsEn[0]);
              return;
            }
            setMonetizationError(null);
            onUpdateMonetization(
              selectedStudioProduct.productId,
              finalModels[0],
              bm.pricingUsd,
              finalModels
            );
          };

          const selectedCustomDef =
            MARKETING_CAMPAIGNS.find((c) => c.id === customCampaignId) ?? MARKETING_CAMPAIGNS[0];
          const customBudgetRatio = Math.max(0.25, customBudgetUsd / Math.max(10, selectedCustomDef.moneyCost));
          const customScale = customBudgetRatio <= 1 ? customBudgetRatio : Math.pow(customBudgetRatio, 0.82);
          const estReachMin = Math.round(selectedCustomDef.baseReachMin * customScale);
          const estReachMax = Math.round(selectedCustomDef.baseReachMax * customScale);

          return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="grid-2" style={{ gap: 12 }}>
                <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <h3 style={{ margin: 0, fontSize: 14.5, fontWeight: 800 }}>
                      {isVi ? 'Kinh doanh, Đa mô hình & Dòng tiền' : 'Monetization Stack & Cash Flow'}
                    </h3>
                    <span className="pill pill-teal mono" style={{ fontSize: 11 }}>
                      {bm.daysLive} {d.products.daysLiveUnit}
                    </span>
                  </div>

                  {/* Phase 9: Multi-Monetization Stack Picker */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-secondary)' }}>
                      {isVi ? 'Chọn 1 hoặc nhiều mô hình doanh thu song song:' : 'Select one or multiple simultaneous monetization models:'}
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                      {(
                        [
                          ['freemium', 'Freemium'],
                          ['subscription', isVi ? 'Thuê bao' : 'Subscription'],
                          ['saas', 'SaaS'],
                          ['one_time', isVi ? 'Mua 1 lần' : 'One-Time'],
                          ['advertising', isVi ? 'Quảng cáo' : 'Ads'],
                          ['b2b_service', 'B2B'],
                          ['none', isVi ? 'Miễn phí' : 'None'],
                        ] as const
                      ).map(([mKey, label]) => {
                        const checked = activeModels.includes(mKey);
                        return (
                          <button
                            key={mKey}
                            type="button"
                            onClick={() => toggleModel(mKey)}
                            className={checked ? 'btn-primary btn-xs' : 'btn-secondary btn-xs'}
                          >
                            {checked ? '✓ ' : '+ '}
                            {label}
                          </button>
                        );
                      })}
                    </div>
                    {monetizationError && (
                      <div style={{ fontSize: 11, color: 'var(--status-danger-text)', fontWeight: 700 }}>
                        ⚠ {monetizationError}
                      </div>
                    )}
                    {(isVi ? modelValidation.warningsVi : modelValidation.warningsEn).map((w, i) => (
                      <div key={i} style={{ fontSize: 11, color: 'var(--status-warning-text)' }}>
                        ℹ {w}
                      </div>
                    ))}
                  </div>

                  <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 11.5 }}>
                    <strong>
                      {isVi
                        ? `Đơn giá gói cơ sở (${formatCurrency(bm.pricingUsd, state.locale)}) — Nhập USD gốc:`
                        : `Base Price (${formatCurrency(bm.pricingUsd, state.locale)}):`}
                    </strong>
                    <input
                      type="number"
                      min={0}
                      step={1}
                      value={bm.pricingUsd}
                      disabled={!onUpdateMonetization || (activeModels.length === 1 && (activeModels[0] === 'none' || activeModels[0] === 'advertising'))}
                      onChange={(e) =>
                        onUpdateMonetization?.(
                          selectedStudioProduct.productId,
                          activeModels[0],
                          Number(e.target.value) || 0,
                          activeModels
                        )
                      }
                      style={{ padding: '6px 8px', borderRadius: 8 }}
                    />
                  </label>

                  {(() => {
                    const revTrace = buildProductRevenueTrace(bm);
                    return (
                      <div className="inset-panel" style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span>{isVi ? 'Khách trả phí / Gói HĐ:' : 'Paying / Active Subs:'}</span>
                          <strong className="mono" style={{ color: 'var(--status-success-fg)' }}>
                            {revTrace.uniquePayingCustomers}
                            {revTrace.hasRecurring
                              ? ` (${revTrace.activePaidSubscriptions} ${isVi ? 'gói' : 'subs'}${
                                  revTrace.pastDueSubscriptions > 0
                                    ? `, ${revTrace.pastDueSubscriptions} ${isVi ? 'quá hạn' : 'past due'}`
                                    : ''
                                })`
                              : ''}{' '}
                            • {(conv.activeToPaidRate * 100).toFixed(1)}%
                          </strong>
                        </div>
                        {revTrace.hasRecurring && (
                          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span>{isVi ? 'MRR (Định kỳ tháng):' : 'MRR (Monthly Recurring):'}</span>
                            <strong className="mono" style={{ color: 'var(--status-info-fg)' }}>
                              {formatCurrency(revTrace.mrrUsd, state.locale)}
                            </strong>
                          </div>
                        )}
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span>{isVi ? 'Tiền mặt thực thu hôm nay:' : 'Cash Collected Today:'}</span>
                          <strong className="mono positive">
                            +{formatCurrency(revTrace.cashCollectedTodayUsd, state.locale)}
                          </strong>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--border-subtle)', paddingTop: 5, fontWeight: 800 }}>
                          <span>{isVi ? 'Lãi/Lỗ tiền mặt hôm nay:' : 'Daily Net Cash Flow:'}</span>
                          <span className={`mono ${bm.dailyNetProfit >= 0 ? 'positive' : 'negative'}`}>
                            {formatSignedCurrency(bm.dailyNetProfit, state.locale)}
                          </span>
                        </div>
                        <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
                          {isVi
                            ? `Chi phí vận hành: -${formatCurrency(opCost, state.locale)}/ngày • Xem truy vết & biểu đồ đầy đủ tại Báo cáo Kinh doanh.`
                            : `Operating cost: -${formatCurrency(opCost, state.locale)}/day • Full formula trace & charts in Business Report.`}
                        </div>
                      </div>
                    );
                  })()}
                </div>

                {/* Phase 10: Split Marketing — Workflow Triggers vs Campaign Management */}
                <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <div>
                      <h3 style={{ margin: 0, fontSize: 14.5, fontWeight: 800 }}>
                        <Megaphone size={14} style={{ marginRight: 5 }} />
                        {isVi ? 'Trung tâm Marketing (11 Agent Chuyên trách)' : 'Marketing Hub (11 Specialist Agents)'}
                      </h3>
                      <div style={{ fontSize: 11, color: 'var(--ink-secondary)' }}>
                        {isVi
                          ? `Đang chạy: ${mktCapacity.runningCount}/${mktCapacity.maxConcurrent} luồng • Không tự chi tiền khi chưa duyệt`
                          : `Running: ${mktCapacity.runningCount}/${mktCapacity.maxConcurrent} slots • Never spends without approval`}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 4 }}>
                      <button
                        type="button"
                        className={mktSubTab === 'campaigns' ? 'btn-primary btn-xs' : 'btn-secondary btn-xs'}
                        onClick={() => setMktSubTab('campaigns')}
                      >
                        {isVi ? 'Quản lý Chiến dịch' : 'Campaigns'}
                      </button>
                      <button
                        type="button"
                        className={mktSubTab === 'triggers' ? 'btn-primary btn-xs' : 'btn-secondary btn-xs'}
                        onClick={() => setMktSubTab('triggers')}
                      >
                        {isVi ? 'Workflow Triggers' : 'Workflow Triggers'}
                      </button>
                    </div>
                  </div>

                  {mktSubTab === 'triggers' ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 7, fontSize: 12 }}>
                      <div className="inset-panel" style={{ borderLeft: '3px solid var(--status-info)' }}>
                        <strong>1. {isVi ? 'Kích hoạt Kế hoạch sau Release (Plan Only)' : 'Post-Release Marketing Brief Trigger'}</strong>
                        <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 2 }}>
                          {isVi
                            ? `Tự động lập bản nháp chiến dịch & dự toán reach khi phát hành phiên bản mới. Chi phí: ${formatCurrency(0, state.locale)} (chỉ chạy thật khi Founder bấm duyệt).`
                            : `Auto-drafts a launch brief & reach forecast on version releases. Cost: ${formatCurrency(0, state.locale)} (never spends until Founder authorizes).`}
                        </div>
                      </div>
                      <div className="inset-panel" style={{ borderLeft: '3px solid var(--primary-accent)' }}>
                        <strong>2. {isVi ? 'Cảnh báo Sụt giảm Nhận diện (Awareness Watch)' : 'Awareness Decay Watch Trigger'}</strong>
                        <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 2 }}>
                          {isVi
                            ? 'Đội Marketing gửi đề xuất vào Group Chat khi nhận diện xuống dưới 15%. Không tự ý khấu trừ tiền mặt.'
                            : 'Alerts Founder in Company Chat when awareness drops under 15%. Zero autonomous budget spending.'}
                        </div>
                      </div>
                      <div className="inset-panel" style={{ borderLeft: '3px solid var(--accent-amber)' }}>
                        <strong>3. {isVi ? 'Tổng hợp Dự báo vs Thực tế (Post-Mortem)' : 'Post-Campaign Forecast vs Actual Audit'}</strong>
                        <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 2 }}>
                          {isVi
                            ? 'Đối chiếu CAC, lượt truy cập và ROI ngay khi chiến dịch hoàn tất.'
                            : 'Compares predicted reach/CAC against actual delivered visitors upon completion.'}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <>
                      {/* Custom Budget & Duration Launcher */}
                      <div className="inset-panel" style={{ display: 'flex', flexDirection: 'column', gap: 7, border: '1px solid var(--border-default)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11.5 }}>
                          <strong style={{ color: 'var(--primary)' }}>
                            {isVi ? 'Tùy chỉnh Ngân sách & Thời lượng' : 'Custom Budget & Duration Campaign'}
                          </strong>
                          <label style={{ fontSize: 11, display: 'flex', alignItems: 'center', gap: 4 }}>
                            <input
                              type="checkbox"
                              checked={aiAssistedMkt}
                              onChange={(e) => setAiAssistedMkt(e.target.checked)}
                            />
                            AI Agent (+20%)
                          </label>
                        </div>
                        <div
                          style={{
                            display: 'grid',
                            gridTemplateColumns: 'minmax(0, 1.5fr) minmax(0, 1fr) minmax(0, 0.8fr)',
                            gap: 6,
                            width: '100%',
                          }}
                        >
                          <select
                            value={customCampaignId}
                            onChange={(e) => {
                              const cid = e.target.value;
                              setCustomCampaignId(cid);
                              const found = MARKETING_CAMPAIGNS.find((x) => x.id === cid);
                              if (found) {
                                setCustomBudgetUsd(found.moneyCost);
                                setCustomDurationHours(found.hoursCost);
                              }
                            }}
                            style={{
                              width: '100%',
                              minWidth: 0,
                              boxSizing: 'border-box',
                              padding: '5px 7px',
                              borderRadius: 7,
                              fontSize: 11.5,
                            }}
                          >
                            {MARKETING_CAMPAIGNS.map((c) => {
                              const loc = d.catalogs.marketing[c.id as keyof typeof d.catalogs.marketing];
                              return (
                                <option key={c.id} value={c.id}>
                                  {loc?.title ?? c.title}
                                </option>
                              );
                            })}
                          </select>
                          <input
                            type="number"
                            min={10}
                            step={50}
                            value={customBudgetUsd}
                            onChange={(e) => setCustomBudgetUsd(Math.max(10, Number(e.target.value) || 10))}
                            title={isVi ? 'Ngân sách (USD gốc)' : 'Custom Budget (USD)'}
                            style={{
                              width: '100%',
                              minWidth: 0,
                              boxSizing: 'border-box',
                              padding: '5px 7px',
                              borderRadius: 7,
                              fontSize: 11.5,
                            }}
                          />
                          <input
                            type="number"
                            min={0.5}
                            max={72}
                            step={0.5}
                            value={customDurationHours}
                            onChange={(e) => setCustomDurationHours(Math.max(0.5, Number(e.target.value) || 1))}
                            title={isVi ? 'Thời lượng (giờ)' : 'Duration (hours)'}
                            style={{
                              width: '100%',
                              minWidth: 0,
                              boxSizing: 'border-box',
                              padding: '5px 7px',
                              borderRadius: 7,
                              fontSize: 11.5,
                            }}
                          />
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11, color: 'var(--text-secondary)', gap: 8, flexWrap: 'wrap' }}>
                          <span className="mono">
                            {isVi ? 'Dự báo:' : 'Forecast:'} {formatCurrency(customBudgetUsd, state.locale)} • {customDurationHours}h • +{estReachMin}–{estReachMax} reach
                          </span>
                          <button
                            type="button"
                            className="btn-primary btn-xs"
                            disabled={
                              !onLaunchStudioMarketing ||
                              state.money < customBudgetUsd ||
                              mktCapacity.availableSlots <= 0
                            }
                            onClick={() =>
                              onLaunchStudioMarketing?.(
                                selectedStudioProduct.productId,
                                selectedCustomDef.id,
                                aiAssistedMkt,
                                {
                                  budgetUsd: customBudgetUsd,
                                  durationSimMinutes: Math.round(customDurationHours * 60),
                                }
                              )
                            }
                          >
                            {isVi ? 'Phê duyệt & Chạy' : 'Authorize & Launch'}
                          </button>
                        </div>
                      </div>

                      {/* Running Parallel Campaigns */}
                      {runningForProd.length > 0 && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                          <div style={{ fontSize: 10.5, fontWeight: 800, color: 'var(--primary)', textTransform: 'uppercase' }}>
                            {isVi ? `Đang chạy (${runningForProd.length})` : `Running (${runningForProd.length})`}
                          </div>
                          {runningForProd.map((camp) => (
                            <div key={camp.campaignId} className="inset-panel" style={{ fontSize: 11.5 }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                                <strong>{camp.title}</strong>
                                <span className="pill pill-teal mono" style={{ fontSize: 10 }}>
                                  {camp.assignedAgentLabel} • {Math.round(camp.progress * 100)}%
                                </span>
                              </div>
                              <div style={{ height: 5, borderRadius: 99, background: 'var(--surface-recessed)', overflow: 'hidden', marginTop: 4 }}>
                                <div style={{ width: `${Math.max(4, camp.progress * 100)}%`, height: '100%', background: 'var(--primary-accent)' }} />
                              </div>
                              <div className="mono" style={{ fontSize: 10, color: 'var(--text-secondary)', marginTop: 3 }}>
                                {formatCurrency(camp.budget, state.locale)} • Reach ~{camp.metrics.reach} • Clicks {camp.metrics.clicks}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Preset 11 Campaign Agents Quick List */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 5, maxHeight: 240, overflowY: 'auto' }}>
                        {MARKETING_CAMPAIGNS.map((camp) => {
                          const locCamp =
                            d.catalogs.marketing[camp.id as keyof typeof d.catalogs.marketing];
                          const alreadyRunning = runningForProd.some((r) => r.defId === camp.id);
                          const noSlots = mktCapacity.availableSlots <= 0;
                          const noMoney = state.money < camp.moneyCost;
                          const noRep = state.reputation < camp.minReputation;
                          const mktComp = isDemoEdition()
                            ? evaluateMarketingCampaignCompetency(camp.id, state.academy, state.skills)
                            : null;
                          const compLocked = Boolean(mktComp && !mktComp.unlocked && mktComp.missing.length > 0);
                          const firstMiss = mktComp?.missing[0];
                          const compCopy = getCompetencyUiCopy(state.locale);
                          const canRun = !alreadyRunning && !noSlots && !noMoney && !noRep && !compLocked;
                          const blockerText = compLocked
                            ? `🔒 ${compCopy.requiresLesson}`
                            : alreadyRunning
                            ? isVi ? 'Đang chạy' : 'Running'
                            : noSlots
                            ? isVi ? 'Hết luồng' : 'At Capacity'
                            : noMoney
                            ? isVi ? 'Thiếu tiền' : 'Low Funds'
                            : noRep
                            ? `Rep ${camp.minReputation}+`
                            : null;

                          return (
                            <div
                              key={camp.id}
                              className="inset-panel"
                              style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}
                            >
                              <div style={{ fontSize: 11.5, flex: 1, minWidth: 165 }}>
                                <strong>{locCamp?.title ?? camp.title}</strong>
                                <div style={{ color: 'var(--text-secondary)' }}>
                                  {formatCurrency(camp.moneyCost, state.locale)} •{' '}
                                  {formatHoursShort(camp.hoursCost, state.locale)} • +{camp.baseReachMin}..{camp.baseReachMax} reach
                                </div>
                                {compLocked && firstMiss && (
                                  <div style={{ fontSize: 10.5, color: 'var(--status-warning-text)', marginTop: 2 }}>
                                    🔒 {isVi ? firstMiss.lessonTitleVi : firstMiss.lessonTitleEn}
                                  </div>
                                )}
                              </div>
                              {compLocked && firstMiss && onOpenAcademyConcept ? (
                                <button
                                  type="button"
                                  className="btn-secondary btn-xs"
                                  onClick={() =>
                                    onOpenAcademyConcept(firstMiss.conceptId, selectedStudioProduct.productId)
                                  }
                                >
                                  {compCopy.learnInAcademy}
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  className="btn-primary btn-xs"
                                  disabled={!canRun || !onLaunchStudioMarketing}
                                  onClick={() =>
                                    onLaunchStudioMarketing?.(
                                      selectedStudioProduct.productId,
                                      camp.id,
                                      aiAssistedMkt
                                    )
                                  }
                                >
                                  {blockerText ?? (isVi ? 'Chạy' : 'Launch')}
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      {/* Completed Campaigns (Forecast vs Actual) */}
                      {completedForProd.length > 0 && (
                        <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 6, fontSize: 11 }}>
                          <strong style={{ color: 'var(--status-info-text)' }}>
                            {isVi ? `Đã hoàn tất (${completedForProd.length}) — Thực tế vs Chi phí:` : `Completed (${completedForProd.length}) — Actual Delivery:`}
                          </strong>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: 4 }}>
                            {completedForProd.slice(0, 5).map((c) => (
                              <div key={c.campaignId} style={{ display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                                <span>{c.title} ({formatCurrency(c.budget, state.locale)})</span>
                                <span className="mono" style={{ color: 'var(--status-success-text)' }}>
                                  +{c.metrics.visitors} vis • {c.metrics.leads} leads • ROI {c.metrics.roiPct}%
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>
          );
        })()}

        {studioTab === 'operations' && (
          <ProductOperationsPanel
            state={state}
            product={selectedStudioProduct}
            onActivateOperations={(cfg) => onActivateOperations?.(cfg)}
            onUpdateOperationsConfig={(tid, patch) => onUpdateOperationsConfig?.(tid, patch)}
            onToggleOperationalAgent={(tid, role, enabled) => onToggleOperationalAgent?.(tid, role, enabled)}
            onTriggerOperationsCycle={(tid) => onTriggerOperationsCycle?.(tid)}
            onApproveOperationalTask={(taskId) => onApproveOperationalTask?.(taskId)}
            onRejectOperationalTask={(taskId) => onRejectOperationalTask?.(taskId)}
            onCreateUpgradeFromOps={(cats, desc) => openUpgradeModal(selectedStudioProduct, cats, desc)}
            onGoToAiAgents={onGoToAiAgents}
          />
        )}

        {studioTab === 'reviews' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="grid-2" style={{ gap: 12 }}>
              {/* Rating Summary & Confidence */}
              <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <h3 style={{ margin: 0, fontSize: 14.5, fontWeight: 800 }}>
                  {isVi ? 'Tổng quan Trải nghiệm Khách hàng' : 'Customer Review Breakdown'}
                </h3>
                {revSummary.totalReviewCount === 0 ? (
                  <div className="inset-panel" style={{ fontSize: 12.5, color: 'var(--ink-secondary)' }}>
                    {isVi
                      ? 'Chưa có đánh giá nào từ người dùng. Hãy triển khai Marketing để thu hút người dùng trải nghiệm phiên bản hiện tại.'
                      : 'Not enough reviews yet. Launch marketing campaigns to acquire users who can evaluate this release.'}
                  </div>
                ) : (
                  <>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
                      <span className="mono" style={{ fontSize: 26, fontWeight: 900, color: 'var(--amber-dark)' }}>
                        ★ {revSummary.rawAverageRating!.toFixed(1)}/5.0
                      </span>
                      <span style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>
                        ({revSummary.totalReviewCount} {isVi ? 'đánh giá thực tế' : 'verified reviews'})
                      </span>
                      {revSummary.isLowSample && (
                        <span className="pill pill-amber" style={{ fontSize: 10.5 }}>
                          {isVi ? 'Mẫu nhỏ — Chưa kết luận' : 'Small sample — Early signal'}
                        </span>
                      )}
                    </div>

                    {/* 5 -> 1 Star Distribution */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                      {([5, 4, 3, 2, 1] as const).map((stars) => {
                        const cnt = revSummary.distribution[stars];
                        const pct = Math.round((cnt / Math.max(1, revSummary.totalReviewCount)) * 100);
                        return (
                          <div key={stars} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 11 }}>
                            <span className="mono" style={{ width: 28 }}>{stars}★</span>
                            <div style={{ flex: 1, height: 6, borderRadius: 99, background: 'var(--border-soft)', overflow: 'hidden' }}>
                              <div style={{ width: `${pct}%`, height: '100%', background: stars >= 4 ? 'var(--teal)' : stars === 3 ? 'var(--amber)' : '#c2410c' }} />
                            </div>
                            <span className="mono" style={{ width: 32, textAlign: 'right' }}>{cnt}</span>
                          </div>
                        );
                      })}
                    </div>

                    {revSummary.byVersion.length > 0 && (
                      <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginTop: 4 }}>
                        {revSummary.byVersion.map((bv) => (
                          <span key={bv.versionNumber} className="pill mono" style={{ fontSize: 10.5 }}>
                            {bv.versionNumber}: ★ {bv.averageRating.toFixed(1)} ({bv.reviewCount})
                          </span>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Actionable Recurring Complaints -> Direct Create Upgrade CTA */}
              <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <h3 style={{ margin: 0, fontSize: 14.5, fontWeight: 800 }}>
                  {isVi ? 'Phàn nàn Phổ biến & Hành động Nâng cấp' : 'Actionable Customer Complaints'}
                </h3>
                {revSummary.recurringComplaints.length === 0 ? (
                  <div style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>
                    {isVi
                      ? 'Chưa ghi nhận điểm nghẽn nổi bật nào từ người dùng.'
                      : 'No recurring customer complaints flagged yet.'}
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {revSummary.recurringComplaints.map((comp) => {
                      const compCopy = getCompetencyUiCopy(state.locale);
                      const academyLink = mapComplaintToAcademyLesson(
                        comp.topic,
                        state.academy,
                        state.skills
                      );
                      const upgradeLockedByDemo =
                        isDemoEdition() && Boolean(state.demoState?.demoCompleted);
                      return (
                        <div
                          key={comp.topic}
                          className="inset-panel"
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 8,
                            flexWrap: 'wrap',
                            background: 'var(--surface-secondary)',
                            borderColor: 'var(--border-soft)',
                            borderLeft: '3px solid var(--status-warning)',
                          }}
                        >
                          <div style={{ fontSize: 12, color: 'var(--text-primary)', flex: 1, minWidth: 190 }}>
                            <div>
                              <strong>{isVi ? comp.titleVi : comp.titleEn}</strong>{' '}
                              <span className="pill pill-amber mono" style={{ fontSize: 10 }}>
                                {comp.count}x
                              </span>
                            </div>
                            <div style={{ fontSize: 10.6, color: 'var(--text-secondary)', marginTop: 2 }}>
                              {compCopy.recommendedLesson}:{' '}
                              <strong>
                                {isVi ? academyLink.lessonTitleVi : academyLink.lessonTitleEn}
                              </strong>
                              {academyLink.acquired ? ` (${compCopy.unlockedReady})` : ''}
                            </div>
                          </div>
                          <div style={{ display: 'flex', gap: 5, alignItems: 'center', flexWrap: 'wrap' }}>
                            {!academyLink.acquired && (onOpenAcademyConcept || onGoToAcademy) && (
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() => {
                                  if (onOpenAcademyConcept) {
                                    onOpenAcademyConcept(
                                      academyLink.conceptId,
                                      selectedStudioProduct.productId
                                    );
                                  } else {
                                    onGoToAcademy?.();
                                  }
                                }}
                              >
                                {compCopy.learnInAcademy}
                              </button>
                            )}
                            {onStartProductVersion && selectedStudioProduct.currentStatus !== 'archived' && (
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                disabled={upgradeLockedByDemo}
                                title={upgradeLockedByDemo ? DEMO_UNAVAILABLE_LABEL : undefined}
                                onClick={() => {
                                  if (upgradeLockedByDemo) return;
                                  openUpgradeModal(
                                    selectedStudioProduct,
                                    [comp.suggestedCategory],
                                    isVi ? comp.suggestedDescriptionVi : comp.suggestedDescriptionEn
                                  );
                                }}
                              >
                                <RefreshCw size={11} />
                                {upgradeLockedByDemo
                                  ? DEMO_UNAVAILABLE_LABEL
                                  : isVi
                                  ? 'Tạo Nâng cấp'
                                  : 'Create Upgrade'}
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Dimension Averages */}
                <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginTop: 4 }}>
                  {(Object.entries(revSummary.dimensionAverages) as Array<[string, number]>).map(
                    ([k, val]) => (
                      <span key={k} className="pill mono" style={{ fontSize: 10 }}>
                        {k}: {val.toFixed(1)}/5
                      </span>
                    )
                  )}
                </div>
              </div>
            </div>

            {/* Individual Version-Tagged Customer Reviews */}
            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <h3 style={{ margin: 0, fontSize: 14.5, fontWeight: 800 }}>
                {isVi ? 'Nhật ký Đánh giá Người dùng theo Phiên bản' : 'Written User Reviews'} ({selectedStudioProduct.reviews?.length ?? 0})
              </h3>
              {(selectedStudioProduct.reviews ?? []).length === 0 ? (
                <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>
                  {isVi ? 'Chưa có đánh giá viết nào.' : 'No written reviews submitted yet.'}
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 8 }}>
                  {[...(selectedStudioProduct.reviews ?? [])].reverse().slice(0, 12).map((rev) => (
                    <div key={rev.reviewId} className="inset-panel" style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11.5 }}>
                        <strong>{rev.reviewerName}</strong>
                        <span className="pill pill-amber mono" style={{ fontSize: 10.5 }}>
                          {'★'.repeat(rev.rating)} {rev.rating}/5
                        </span>
                      </div>
                      <div style={{ fontSize: 12, fontWeight: 700 }}>{rev.reviewTitle}</div>
                      <div style={{ fontSize: 11.5, color: 'var(--ink-secondary)' }}>{rev.reviewText}</div>
                      <div className="mono" style={{ fontSize: 10, color: 'var(--ink-muted)' }}>
                        {rev.versionNumber} • {rev.acquisitionSource} • {rev.reviewerSegment}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Quality Assessment & Upgrade Roadmap (moved out of always-expanded header area) */}
            {(() => {
              const compCopy = getCompetencyUiCopy(state.locale);
              const coaching = buildPostReleaseProductCoaching({
                productId: selectedStudioProduct.productId,
                qualityScore: aiQuality,
                knownIssuesCount: selectedStudioProduct.knownIssues.length,
                publicUserRating: revSummary.rawAverageRating,
                monetizationModel: selectedStudioProduct.businessMetrics?.monetizationModel,
                qualityBreakdown: selectedStudioProduct.qualityBreakdown,
                academy: state.academy,
                skills: state.skills,
                locale: state.locale,
              });
              const diagnosis = diagnoseProductIteration({
                product: selectedStudioProduct,
                academy: state.academy,
                skills: state.skills,
              });
              const qb = selectedStudioProduct.qualityBreakdown;
              const upgradeLockedByDemo =
                isDemoEdition() && Boolean(state.demoState?.demoCompleted);
              return (
                <div
                  className="card"
                  data-testid="product-coaching-card"
                  style={{
                    padding: '12px 14px',
                    background: 'var(--bg-tint)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <strong style={{ fontSize: 12.5 }}>{compCopy.coachingTitle}</strong>
                    <span className="pill pill-amber mono" style={{ fontSize: 11 }}>
                      {compCopy.qualityPotential}: {coaching.estimatedStarBand}
                    </span>
                  </div>
                  {qb && (
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      <span className="pill mono" style={{ fontSize: 10.5 }}>
                        {compCopy.dimProduct}: {qb.productClarity}
                      </span>
                      <span className="pill mono" style={{ fontSize: 10.5 }}>
                        {compCopy.dimDesign}: {qb.designUx}
                      </span>
                      <span className="pill mono" style={{ fontSize: 10.5 }}>
                        {compCopy.dimTechnical}: {qb.technicalStability}
                      </span>
                      <span className="pill mono" style={{ fontSize: 10.5 }}>
                        {compCopy.dimQa}: {qb.testingReliability}
                      </span>
                      <span className="pill mono" style={{ fontSize: 10.5 }}>
                        {compCopy.dimAi}: {qb.aiExecution}
                      </span>
                    </div>
                  )}
                  {diagnosis.priorities.length > 0 && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-primary)' }}>
                        {compCopy.improvementPriorities}
                      </div>
                      {diagnosis.priorities.slice(0, 4).map((opt) => (
                        <div
                          key={opt.category}
                          className="inset-panel"
                          data-testid={`improvement-priority-${opt.category}`}
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 10,
                            flexWrap: 'wrap',
                            padding: '8px 11px',
                          }}
                        >
                          <div style={{ fontSize: 11.5, flex: 1, minWidth: 200, display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
                            <strong>{isVi ? opt.titleVi : opt.titleEn}</strong>
                            <span
                              className={`pill mono ${
                                opt.status === 'critical'
                                  ? 'pill-amber'
                                  : opt.status === 'good'
                                  ? 'pill-teal'
                                  : ''
                              }`}
                              style={{ fontSize: 10 }}
                            >
                              {opt.currentScoreLabel}
                            </span>
                            <span
                              className={`pill ${opt.unlocked ? 'pill-teal' : 'pill-amber'}`}
                              style={{ fontSize: 9.8 }}
                            >
                              {opt.unlocked ? compCopy.unlockedReady : compCopy.lockedLesson}
                            </span>
                          </div>
                          <div style={{ display: 'flex', gap: 5, alignItems: 'center', flexWrap: 'wrap' }}>
                            {!opt.unlocked && opt.requiredConceptId && (onOpenAcademyConcept || onGoToAcademy) && (
                              <button
                                type="button"
                                className="btn btn-xs btn-secondary"
                                onClick={() => {
                                  if (onOpenAcademyConcept && opt.requiredConceptId) {
                                    onOpenAcademyConcept(
                                      opt.requiredConceptId,
                                      selectedStudioProduct.productId
                                    );
                                  } else {
                                    onGoToAcademy?.();
                                  }
                                }}
                              >
                                {compCopy.learnInAcademy}
                              </button>
                            )}
                            {opt.unlocked &&
                              onStartProductVersion &&
                              selectedStudioProduct.currentStatus !== 'archived' && (
                                <button
                                  type="button"
                                  className="btn btn-xs btn-primary"
                                  disabled={upgradeLockedByDemo}
                                  title={upgradeLockedByDemo ? DEMO_UNAVAILABLE_LABEL : undefined}
                                  onClick={() => {
                                    if (upgradeLockedByDemo) return;
                                    openUpgradeModal(
                                      selectedStudioProduct,
                                      [opt.category],
                                      isVi ? opt.suggestedDescriptionVi : opt.suggestedDescriptionEn
                                    );
                                  }}
                                >
                                  <RefreshCw size={10} />
                                  {upgradeLockedByDemo ? DEMO_UNAVAILABLE_LABEL : compCopy.improveNow}
                                </button>
                              )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  {coaching.recommendations.length === 0 && (
                    <div style={{ fontSize: 11.2, color: 'var(--teal-dark)', fontWeight: 700 }}>
                      {compCopy.allCompetenciesMastered}
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        )}

        {studioTab === 'versions' && (() => {
          const compCopy = getCompetencyUiCopy(state.locale);
          const ratingByVer = new Map(
            revSummary.byVersion.map((bv) => [bv.versionNumber, bv])
          );
          const chronological = selectedStudioProduct.versions;
          const versionComparison =
            chronological.length >= 2
              ? buildVersionReleaseComparison(
                  selectedStudioProduct,
                  state.academy,
                  state.skills
                )
              : null;
          const formatSignedNum = (v: number, decimals = 0, suffix = '') => {
            const fixed = decimals > 0 ? v.toFixed(decimals) : String(Math.round(v));
            return `${v > 0 ? '+' : ''}${fixed}${suffix}`;
          };
          return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {versionComparison && (
              <div
                className="card"
                data-testid="version-comparison-card"
                style={{
                  padding: '10px 13px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 7,
                  borderLeft: '3px solid var(--teal)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <strong style={{ fontSize: 12.2 }}>
                    {compCopy.beforeAfterTitle}:{' '}
                    <span className="mono">
                      {versionComparison.previousVersion} → {versionComparison.currentVersion}
                    </span>
                  </strong>
                  <span className="pill mono" style={{ fontSize: 10.5 }}>
                    {compCopy.devCostLabel}: {formatUsdCost(versionComparison.developmentCostUsd, state.locale)} •{' '}
                    {formatCompactTokens(versionComparison.tokensUsed, state.locale)} tok
                  </span>
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <span className={`pill mono ${versionComparison.overallQuality.delta > 0 ? 'pill-teal' : ''}`} style={{ fontSize: 10.5 }}>
                    {compCopy.qualityLabel}: {versionComparison.overallQuality.before}→{versionComparison.overallQuality.after} ({formatSignedNum(versionComparison.overallQuality.delta)})
                  </span>
                  {versionComparison.customerRating.after !== null && (
                    <span className={`pill mono ${(versionComparison.customerRating.delta ?? 0) > 0 ? 'pill-teal' : 'pill-amber'}`} style={{ fontSize: 10.5 }}>
                      {compCopy.ratingLabel}:{' '}
                      {versionComparison.customerRating.before !== null
                        ? `${versionComparison.customerRating.before.toFixed(1)}→`
                        : ''}
                      {versionComparison.customerRating.after.toFixed(1)}★
                      {versionComparison.customerRating.delta !== null
                        ? ` (${formatSignedNum(versionComparison.customerRating.delta, 1)})`
                        : ''}
                    </span>
                  )}
                  <span className={`pill mono ${versionComparison.retentionPct.delta > 0 ? 'pill-teal' : ''}`} style={{ fontSize: 10.5 }}>
                    {compCopy.retentionLabel}: {versionComparison.retentionPct.before}%→{versionComparison.retentionPct.after}% ({formatSignedNum(versionComparison.retentionPct.delta, 0, '%')})
                  </span>
                  <span className="pill mono" style={{ fontSize: 10.5 }}>
                    {compCopy.activeUsersLabel}: {versionComparison.activeUsers.before}→{versionComparison.activeUsers.after}
                  </span>
                  <span className="pill mono" style={{ fontSize: 10.5 }}>
                    {compCopy.dailyRevLabel}: {formatCurrency(versionComparison.dailyRevenueUsd.before, state.locale)}→{formatCurrency(versionComparison.dailyRevenueUsd.after, state.locale)}
                  </span>
                </div>
              </div>
            )}

          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 14.5, fontWeight: 800 }}>
                  {isVi ? 'Lịch sử Phiên bản & Khôi phục' : 'Product Version History & Rollback'} ({chronological.length})
                </h3>
                <div style={{ fontSize: 11.2, color: 'var(--text-secondary)', marginTop: 2 }}>
                  {compCopy.versionHistorySubtitle}
                </div>
              </div>
            </div>
            {[...chronological].reverse().map((ver) => {
              const chronoIdx = chronological.findIndex((c) => c.versionId === ver.versionId && c.sourceProjectId === ver.sourceProjectId);
              const prevVer = chronoIdx > 0 ? chronological[chronoIdx - 1] : undefined;
              const qualityDelta = prevVer ? ver.qualityScore - prevVer.qualityScore : null;
              const verRating = ratingByVer.get(ver.version);
              const isCurrent =
                (ver.versionId ?? `${selectedStudioProduct.productId}_${ver.version}`) ===
                selectedStudioProduct.currentVersionId ||
                ver.version === selectedStudioProduct.version;
              return (
                <div
                  key={`${ver.version}_${ver.sourceProjectId}`}
                  className="inset-panel"
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 10,
                    flexWrap: 'wrap',
                    fontSize: 12,
                    border: isCurrent ? '1.5px solid var(--teal)' : '1px solid var(--border-soft)',
                  }}
                >
                  <div style={{ flex: 1, minWidth: 220 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      <strong className="mono">{ver.version}</strong>
                      {isCurrent && (
                        <span className="pill pill-teal" style={{ fontSize: 10 }}>
                          {isVi ? 'Đang chạy' : 'Active'}
                        </span>
                      )}
                      <span className="pill mono" style={{ fontSize: 10.5 }}>
                        {compCopy.qualityLabel} {ver.qualityScore}/100
                        {qualityDelta !== null
                          ? ` (${qualityDelta > 0 ? '+' : ''}${qualityDelta})`
                          : ''}
                      </span>
                      {verRating && (
                        <span className="pill pill-amber mono" style={{ fontSize: 10.5 }}>
                          ★ {verRating.averageRating.toFixed(1)} ({verRating.reviewCount})
                        </span>
                      )}
                      <span className="mono" style={{ fontSize: 10.8, color: 'var(--ink-secondary)' }}>
                        {formatUsdCost(ver.totalEstimatedCost, state.locale)} • {formatCompactTokens(ver.totalTokenUsage, state.locale)} tok
                      </span>
                    </div>
                    <div style={{ marginTop: 3 }}>{ver.deliveryNotes}</div>
                    {ver.improvementCategories && ver.improvementCategories.length > 0 && (
                      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginTop: 4 }}>
                        {ver.improvementCategories.map((cat) => (
                          <span key={cat} className="pill" style={{ fontSize: 9.8 }}>
                            {cat.replace(/_/g, ' ')}
                          </span>
                        ))}
                      </div>
                    )}
                    {ver.bugFixes && ver.bugFixes.length > 0 && (
                      <div style={{ fontSize: 11, color: 'var(--teal-dark)', marginTop: 2 }}>
                        {isVi ? 'Đã sửa:' : 'Fixed:'} {ver.bugFixes.join(', ')}
                      </div>
                    )}
                  </div>
                  {!isCurrent && onRollbackProductVersion && ver.versionId && (
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() =>
                        onRollbackProductVersion(selectedStudioProduct.productId, ver.versionId)
                      }
                    >
                      <RotateCcw size={12} />
                      {isVi ? 'Khôi phục bản này' : 'Rollback'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>

            {/* Combined Technical Specs, QA Summary & Token Usage */}
            <div className="grid-2">
              <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <h3 style={{ margin: 0, fontSize: 14.5, fontWeight: 800 }}>
                  {isVi ? 'Tính năng & Kiến trúc Công nghệ' : 'Implemented Features & Tech Stack'}
                </h3>
                <div style={{ fontSize: 11.5, color: 'var(--ink-secondary)' }}>
                  {selectedStudioProduct.visualDirection} • {formatCompactTokens(selectedStudioProduct.totalTokenUsage, state.locale)} tok • {formatUsdCost(selectedStudioProduct.totalEstimatedCost, state.locale)}
                </div>
                <p style={{ margin: 0, fontSize: 12.5, color: 'var(--ink-secondary)' }}>
                  {selectedStudioProduct.description}
                </p>
                <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                  {selectedStudioProduct.featureSummary.map((feat) => (
                    <span key={feat} className="pill pill-teal" style={{ fontSize: 11 }}>
                      ✓ {feat}
                    </span>
                  ))}
                </div>
                <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginTop: 4 }}>
                  {selectedStudioProduct.technologyStack.map((tech) => (
                    <span key={tech} className="pill mono" style={{ fontSize: 10.5 }}>
                      {tech}
                    </span>
                  ))}
                </div>
              </div>

              <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <h3 style={{ margin: 0, fontSize: 14.5, fontWeight: 800 }}>
                  {isVi ? 'Tổng kết QA & Vấn đề Đã ghi nhận' : 'QA Summary & Known Issues'}
                </h3>
                <div style={{ fontSize: 12.5 }}>{selectedStudioProduct.qaSummary}</div>
                <div style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>
                  {selectedStudioProduct.deliveryNotes}
                </div>
              </div>
            </div>

            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <h3 style={{ margin: 0, fontSize: 14.5, fontWeight: 800 }}>
                <Cpu size={14} style={{ marginRight: 5 }} />
                {isVi ? 'Phân tích Token theo Giai đoạn & Model' : 'Stage & Model Usage Breakdown'}
              </h3>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {Object.entries(selectedStudioProduct.usageBreakdown.byStage).map(([st, data]) => (
                  <span key={st} className="pill mono" style={{ fontSize: 11 }}>
                    {st}: {formatCompactTokens(data.tokens, state.locale)} ({data.requests}x)
                  </span>
                ))}
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {Object.entries(selectedStudioProduct.usageBreakdown.byModel).map(([mId, data]) => (
                  <span key={mId} className="pill pill-teal mono" style={{ fontSize: 11 }}>
                    {mId}: {formatCompactTokens(data.tokens, state.locale)} • {formatUsdCost(data.costUsd, state.locale)}
                  </span>
                ))}
              </div>
            </div>
          </div>
          );
        })()}
      </div>
    );
  }

  if (selectedProduct) {
    const chName = d.catalogs.channels[selectedProduct.channelId].name;
    const netDay =
      selectedProduct.dailyRevenue -
      (selectedProduct.dailyServerCost + selectedProduct.dailyMaintenanceCost);
    const feedbackMsg =
      selectedProduct.rating >= 4.0
        ? d.products.feedbackGood
        : selectedProduct.rating >= 3.0
        ? d.products.feedbackWarn
        : d.products.feedbackLow;

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {/* Consistent Back Header */}
        <div className="screen-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => onSelectProduct(null)}
            >
              <ArrowLeft size={14} />
              {d.products.backToAll}
            </button>
            <strong style={{ fontSize: 17 }}>{selectedProduct.name}</strong>
            <span className="pill pill-teal">{selectedProduct.version}</span>
            <span className="pill">{chName}</span>
            <span className="pill pill-amber mono">
              <Star size={11} /> {selectedProduct.rating.toFixed(1)}
            </span>
            <span className="pill mono">
              {selectedProduct.daysLive} {d.products.daysLiveUnit}
            </span>
          </div>
        </div>

        <div className="two-col-screen">
          {/* Left Main Tabs */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className={`btn btn-sm ${
                  detailTab === 'marketing' ? 'btn-secondary' : 'btn-outline'
                }`}
                onClick={() => setDetailTab('marketing')}
              >
                <Megaphone size={13} />
                {d.products.tabMarketing}
              </button>
              <button
                type="button"
                className={`btn btn-sm ${
                  detailTab === 'updates' ? 'btn-secondary' : 'btn-outline'
                }`}
                onClick={() => setDetailTab('updates')}
              >
                <RefreshCw size={13} />
                {d.products.tabUpdates}
              </button>
              <button
                type="button"
                className={`btn btn-sm ${
                  detailTab === 'feedback' ? 'btn-secondary' : 'btn-outline'
                }`}
                onClick={() => setDetailTab('feedback')}
              >
                <MessageSquare size={13} />
                {d.products.tabFeedback}
              </button>
            </div>

            {detailTab === 'marketing' && (
              <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {selectedProduct.activeUsers === 0 && (
                  <div
                    className="inset-panel"
                    style={{
                      background: 'var(--amber-soft)',
                      border: '1px solid #e7c99f',
                      fontSize: 12.5,
                    }}
                  >
                    {d.products.zeroUsersBanner}
                  </div>
                )}

                <div style={{ fontSize: 14, fontWeight: 800 }}>
                  {d.products.campaignsTitle}
                </div>

                <div className="grid-2" style={{ gap: 10 }}>
                  {MARKETING_CAMPAIGNS.map((camp, idx) => {
                    const locCamp =
                      d.catalogs.marketing[camp.id as keyof typeof d.catalogs.marketing];
                    const canRun =
                      state.reputation >= camp.minReputation &&
                      state.calendar.hoursRemaining >= camp.hoursCost &&
                      state.calendar.energy >= camp.energyCost &&
                      state.money >= camp.moneyCost;

                    const isPrimaryZeroUsers =
                      selectedProduct.activeUsers === 0 && idx === 0;

                    return (
                      <div
                        key={camp.id}
                        className="inset-panel"
                        style={{
                          border: '1px solid var(--border-soft)',
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'space-between',
                          gap: 8,
                        }}
                      >
                        <div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5, fontWeight: 700, gap: 8 }}>
                            <span>{locCamp?.title ?? camp.title}</span>
                            <span className="mono" style={{ whiteSpace: 'nowrap', flexShrink: 0 }}>
                              {camp.moneyCost > 0
                                ? formatCurrency(camp.moneyCost, state.locale)
                                : d.ai.freeLabel}
                            </span>
                          </div>
                          <div style={{ fontSize: 12, color: 'var(--ink-secondary)', marginTop: 4 }}>
                            {locCamp?.desc ?? camp.description}
                          </div>
                        </div>
                        <button
                          type="button"
                          className={`btn btn-sm ${
                            isPrimaryZeroUsers ? 'btn-primary' : 'btn-outline'
                          }`}
                          disabled={!canRun}
                          onClick={() => onRunMarketing(selectedProduct.id, camp.id)}
                        >
                          {state.reputation < camp.minReputation
                            ? `${d.life.requiresRep} ${camp.minReputation}`
                            : `${d.products.runCampaignBtn} (${formatHoursShort(camp.hoursCost, state.locale)}, ${d.products.estReach}${camp.baseReachMin}–${camp.baseReachMax})`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {detailTab === 'updates' && (
              <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div className="grid-2" style={{ gap: 10 }}>
                  <div className="inset-panel" style={{ border: '1px solid var(--border-soft)', display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <strong style={{ fontSize: 14 }}>{d.products.updateFixBtn}</strong>
                    <div style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>
                      {d.products.knownBugsLabel}{' '}
                      <strong className="mono">{selectedProduct.knownBugs}</strong>
                    </div>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={
                        state.calendar.hoursRemaining < 3 ||
                        state.calendar.energy < 18 ||
                        state.money < 25
                      }
                      onClick={() => onShipUpdate(selectedProduct.id, 'v1_1_fix', false)}
                    >
                      <RefreshCw size={13} />
                      {d.products.updateFixBtn} ({formatCurrency(25, state.locale)})
                    </button>
                  </div>

                  <div className="inset-panel" style={{ border: '1px solid var(--border-soft)', display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <strong style={{ fontSize: 14 }}>{d.products.updateFeatBtn}</strong>
                    <div style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>
                      {d.products.demandLabel}{' '}
                      <strong className="mono">
                        {Math.round(selectedProduct.demandMultiplier * 100)}%
                      </strong>
                    </div>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      disabled={
                        state.calendar.hoursRemaining < 4 ||
                        state.calendar.energy < 24 ||
                        state.money < 55
                      }
                      onClick={() => onShipUpdate(selectedProduct.id, 'v1_2_feature', false)}
                    >
                      <TrendingUp size={13} />
                      {d.products.updateFeatBtn} ({formatCurrency(55, state.locale)})
                    </button>
                  </div>
                </div>

                <div className="section-divider" style={{ marginTop: 0 }}>
                  <div className="stat-chip-label" style={{ marginBottom: 6 }}>
                    {d.products.updateHistoryTitle}
                  </div>
                  {selectedProduct.updateHistory.length === 0 ? (
                    <div style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>
                      {d.products.noUpdatesYet}
                    </div>
                  ) : (
                    <div className="build-log">
                      {selectedProduct.updateHistory.map((u, i) => (
                        <div key={i}>
                          • <strong>{u.version}</strong>: {u.summary}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="section-divider" style={{ marginTop: 0, display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                  {confirmRetire ? (
                    <>
                      <button
                        type="button"
                        className="btn btn-danger-outline btn-sm"
                        onClick={() => {
                          onRetireProduct(selectedProduct.id);
                          onSelectProduct(null);
                        }}
                      >
                        {d.products.confirmRetire}
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => setConfirmRetire(false)}
                      >
                        {d.products.cancel}
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => setConfirmRetire(true)}
                    >
                      <Trash2 size={13} />
                      {d.products.retireBtn}
                    </button>
                  )}
                </div>
              </div>
            )}

            {detailTab === 'feedback' && (
              <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div className="inset-panel">
                  <div style={{ fontSize: 13.5, fontWeight: 800, marginBottom: 4 }}>
                    {d.products.customerFeedbackTitle} (★ {selectedProduct.rating.toFixed(1)})
                  </div>
                  <p style={{ margin: 0, fontSize: 12.5, color: 'var(--ink-secondary)' }}>
                    {feedbackMsg}
                  </p>
                </div>
                <QualityReportView
                  locale={state.locale}
                  report={selectedProduct.report}
                />
              </div>
            )}
          </div>

          {/* Right Performance Sidebar */}
          <aside className="card" style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
            <div className="stat-chip-label">{d.products.perfSidebarTitle}</div>

            <div className="inset-panel" style={{ display: 'flex', flexDirection: 'column', gap: 7, fontSize: 12.5 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>{d.products.liveAndUsers}</span>
                <strong className="mono">
                  {selectedProduct.activeUsers} / {selectedProduct.totalUsers}
                </strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>{d.products.newUsersLabel}</span>
                <strong className="mono positive">+{selectedProduct.newUsersLastDay}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>{d.products.retentionLabel}</span>
                <strong className="mono">
                  {Math.round(selectedProduct.retentionRate * 100)}%
                </strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>{d.products.churnLabel}</span>
                <strong className="mono">
                  {Math.round(selectedProduct.churnRate * 100)}%
                </strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>{d.products.demandLabel}</span>
                <strong className="mono">
                  {d.products.trends[selectedProduct.demandTrend]} (
                  {Math.round(selectedProduct.demandMultiplier * 100)}%)
                </strong>
              </div>
            </div>

            <div className="inset-panel" style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12.5 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>{d.products.revShort}</span>
                <strong className="mono positive">
                  +{formatCurrency(selectedProduct.dailyRevenue, state.locale)}
                  {d.hud.perDay}
                </strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>{d.products.maintShort}</span>
                <strong className="mono negative">
                  -{formatCurrency(
                    selectedProduct.dailyServerCost + selectedProduct.dailyMaintenanceCost,
                    state.locale
                  )}
                  {d.hud.perDay}
                </strong>
              </div>
              <div
                style={{
                  borderTop: '1px solid var(--border-soft)',
                  paddingTop: 6,
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontWeight: 800,
                }}
              >
                <span>{d.products.estDailyNet}</span>
                <span className={`mono ${netDay >= 0 ? 'positive' : 'negative'}`}>
                  {formatSignedCurrency(netDay, state.locale)}
                  {d.hud.perDay}
                </span>
              </div>
            </div>

            <div style={{ fontSize: 12, color: 'var(--ink-muted)', display: 'flex', justifyContent: 'space-between' }}>
              <span>
                {d.products.lifeStats}:{' '}
                <strong className="mono">
                  {formatCurrency(selectedProduct.lifetimeRevenue, state.locale)}
                </strong>
              </span>
              <span>
                {d.products.costStats}:{' '}
                <strong className="mono">
                  {formatCurrency(selectedProduct.lifetimeExpenses, state.locale)}
                </strong>
              </span>
            </div>
          </aside>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {renderUpgradeModal}
      {/* Concise KPI Strip */}
      <div className="grid-3">
        <div className="card">
          <div className="stat-chip-label">{d.nav.products}</div>
          <div className="mono" style={{ fontSize: 18, fontWeight: 800, marginTop: 4 }}>
            {state.publishedProducts.length} {d.products.liveUnit}
          </div>
        </div>
        <div className="card" style={{ minWidth: 0 }}>
          <div className="stat-chip-label">{d.products.usersUnit}</div>
          <div
            className="mono"
            style={{ fontSize: 18, fontWeight: 800, marginTop: 4 }}
            title={totalActiveUsers.toLocaleString()}
          >
            {formatCompactNumber(totalActiveUsers, state.locale)} {d.products.activeLabel}
          </div>
        </div>
        <div className="card" style={{ minWidth: 0 }}>
          <div className="stat-chip-label">{d.products.estDailyNet}</div>
          <div
            className={`mono ${dailyNet >= 0 ? 'positive' : 'negative'}`}
            style={{ fontSize: 18, fontWeight: 800, marginTop: 4 }}
            title={`${dailyNet > 0 ? '+' : ''}${formatExactCurrency(dailyNet, state.locale)}${d.hud.perDay}`}
          >
            {formatSignedCurrency(dailyNet, state.locale)}
            {d.hud.perDay}
          </div>
        </div>
      </div>

      {/* Portfolio Market Share by Compatible Scope */}
      {studioProducts.length > 0 && (
        <PortfolioMarketSharePanel
          state={state}
          onSelectStudioProduct={(pid) => {
            onClearProductRoute?.();
            setSelectedStudioProdId(pid);
          }}
        />
      )}

      {/* Canonical Delivered Studio Products Registry */}
      {studioProducts.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ margin: 0, fontSize: 15.5, fontWeight: 800 }}>
              {isVi ? 'Sản phẩm Studio đã Nghiệm thu' : 'Delivered Studio Products'} ({studioProducts.length})
            </h3>
          </div>
          <div className="grid-2">
            {studioProducts.map((sp) => (
              <article
                key={sp.productId}
                className="card card-interactive"
                onClick={() => {
                  onClearProductRoute?.();
                  setSelectedStudioProdId(sp.productId);
                }}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 10,
                  cursor: 'pointer',
                  opacity: sp.currentStatus === 'archived' ? 0.72 : 1,
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <span
                      className={`pill ${
                        sp.currentStatus === 'delivered'
                          ? 'pill-teal'
                          : sp.currentStatus === 'updating'
                          ? 'pill-amber'
                          : ''
                      }`}
                    >
                      {sp.currentStatus === 'delivered'
                        ? isVi ? 'Đã bàn giao' : 'Delivered'
                        : sp.currentStatus === 'updating'
                        ? isVi ? 'Đang cập nhật' : 'Updating'
                        : isVi ? 'Đã lưu trữ' : 'Archived'}
                    </span>
                    <span className="pill pill-teal mono">
                      {sp.version} • AI {sp.technicalQualityScore ?? sp.qualityScore}/100
                    </span>
                    <span className="pill pill-amber mono">
                      {sp.publicUserRating !== null && sp.publicUserRating !== undefined
                        ? `★ ${sp.publicUserRating.toFixed(1)}/5 (${sp.totalReviewCount ?? sp.reviews?.length ?? 0})`
                        : isVi ? 'Chưa đủ đánh giá' : 'No reviews yet'}
                    </span>
                  </div>
                  <h3 style={{ margin: '8px 0 4px', fontSize: 16, fontWeight: 800 }}>
                    {sp.title}
                  </h3>
                  <div style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>
                    {sp.productType} • {sp.versions.length} {isVi ? 'phiên bản' : 'ver'} •{' '}
                    <span className="mono">
                      {formatCompactTokens(sp.totalTokenUsage, state.locale)} tok
                    </span>
                  </div>
                  {sp.businessMetrics && (() => {
                    const cardTrace = buildProductRevenueTrace(sp.businessMetrics);
                    return (
                      <div style={{ fontSize: 11.5, marginTop: 6, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <span className="pill mono" style={{ fontSize: 10.5 }}>
                          {sp.businessMetrics.monetizationModel}
                        </span>
                        <span
                          className="pill pill-teal mono"
                          style={{ fontSize: 10.5 }}
                          title={`${sp.businessMetrics.activeUsers.toLocaleString()} users • ${cardTrace.uniquePayingCustomers.toLocaleString()} paying`}
                        >
                          {formatCompactNumber(sp.businessMetrics.activeUsers, state.locale)} {isVi ? 'users' : 'users'} • {formatCompactNumber(cardTrace.uniquePayingCustomers, state.locale)} {isVi ? 'trả phí' : 'paying'}
                        </span>
                        {cardTrace.hasRecurring ? (
                          <>
                            <span className="pill pill-info mono" style={{ fontSize: 10.5 }}>
                              MRR {formatCurrency(cardTrace.mrrUsd, state.locale)} ({formatCurrency(cardTrace.dailyRecognizedRevenueUsd, state.locale)}/{isVi ? 'ngày' : 'd'})
                            </span>
                            <span
                              className={`pill mono ${sp.businessMetrics.dailyNetProfit >= 0 ? 'pill-teal' : 'pill-amber'}`}
                              style={{ fontSize: 10.5 }}
                            >
                              {isVi ? 'Thu hôm nay' : 'Cash today'}: {formatCurrency(cardTrace.cashCollectedTodayUsd, state.locale)}
                            </span>
                          </>
                        ) : (
                          <span
                            className={`pill mono ${sp.businessMetrics.dailyNetProfit >= 0 ? 'pill-teal' : 'pill-amber'}`}
                            style={{ fontSize: 10.5 }}
                          >
                            {isVi ? 'Thu hôm nay' : 'Cash today'}: {formatCurrency(cardTrace.cashCollectedTodayUsd, state.locale)} ({formatSignedCurrency(sp.businessMetrics.dailyNetProfit, state.locale)} net)
                          </span>
                        )}
                      </div>
                    );
                  })()}
                </div>

                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => setSelectedStudioProdId(sp.productId)}
                  >
                    <span>{isVi ? 'Chi tiết & Đánh giá' : 'Inspect & Reviews'}</span>
                    <ArrowRight size={13} />
                  </button>
                  {sp.currentStatus !== 'archived' && onStartProductVersion && (() => {
                    const upgradeLockedByDemo =
                      isDemoEdition() && Boolean(state.demoState?.demoCompleted);
                    return (
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      disabled={upgradeLockedByDemo}
                      title={upgradeLockedByDemo ? DEMO_UNAVAILABLE_LABEL : undefined}
                      onClick={() => {
                        if (upgradeLockedByDemo) return;
                        openUpgradeModal(sp);
                      }}
                    >
                      <RefreshCw size={12} />
                      {upgradeLockedByDemo
                        ? DEMO_UNAVAILABLE_LABEL
                        : isVi
                        ? 'Nâng cấp'
                        : 'Upgrade'}
                    </button>
                    );
                  })()}
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {state.publishedProducts.length === 0 && studioProducts.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '36px 22px' }}>
          <Package size={32} color="var(--sage)" style={{ marginBottom: 10 }} />
          <h3 style={{ margin: '0 0 6px', fontSize: 17 }}>{d.products.emptyTitle}</h3>
          <p style={{ margin: '0 0 18px', fontSize: 13, color: 'var(--ink-secondary)', maxWidth: 460, marginInline: 'auto' }}>
            {d.products.emptyBody}
          </p>
          <button type="button" className="btn btn-primary" onClick={onGoToDevelopment}>
            {d.products.goToDevBtn}
          </button>
        </div>
      ) : (
        <div className="grid-2">
          {state.publishedProducts.map((product) => {
            const chName = d.catalogs.channels[product.channelId].name;
            const netDay =
              product.dailyRevenue -
              (product.dailyServerCost + product.dailyMaintenanceCost);
            const needsMkt = product.activeUsers === 0;

            return (
              <article
                key={product.id}
                className="card card-interactive"
                onClick={() => onSelectProduct(product.id)}
                style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12, cursor: 'pointer' }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <span className={`pill ${needsMkt ? 'pill-amber' : 'pill-teal'}`}>
                      <GameIcon name={needsMkt ? 'marketing' : 'milestone'} size={11} />
                      {needsMkt ? d.products.statusNeedsMarketing : d.products.statusHealthy}
                    </span>
                    <span className="pill pill-amber mono">
                      <Star size={11} /> {product.rating.toFixed(1)}
                    </span>
                  </div>
                  <h3 style={{ margin: '8px 0 4px', fontSize: 16.5, fontWeight: 800 }}>
                    {product.name} <span className="pill mono">{product.version}</span>
                  </h3>
                  <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>{chName}</div>
                </div>

                <div className="inset-panel" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, fontSize: 12.5 }}>
                  <span>
                    <Users size={13} style={{ verticalAlign: '-2px', marginRight: 4 }} />
                    <strong className="mono" title={product.activeUsers.toLocaleString()}>
                      {formatCompactNumber(product.activeUsers, state.locale)}
                    </strong> {d.products.activeLabel} •{' '}
                    <strong className="mono">{Math.round(product.retentionRate * 100)}%</strong>
                  </span>
                  <strong className={`mono ${netDay >= 0 ? 'positive' : 'negative'}`}>
                    {formatSignedCurrency(netDay, state.locale)}
                    {d.hud.perDay}
                  </strong>
                </div>

                <button
                  type="button"
                  className={`btn btn-sm ${needsMkt ? 'btn-primary' : 'btn-outline'}`}
                  onClick={() => onSelectProduct(product.id)}
                >
                  <span>{d.products.viewDetailsBtn}</span>
                  <ArrowRight size={14} />
                </button>
              </article>
            );
          })}
        </div>
      )}

      {state.completedProjects.length > 0 && (
        <details className="card disclosure-details">
          <summary>
            {d.products.historyTitle} ({state.completedProjects.length})
          </summary>
          <div className="table-wrap" style={{ marginTop: 10 }}>
            <table className="history-table">
              <thead>
                <tr>
                  <th>{d.products.colProduct}</th>
                  <th>{d.products.colModel}</th>
                  <th>{d.products.colScore}</th>
                  <th>{d.products.colVisual}</th>
                  <th>{d.products.colUx}</th>
                  <th>{d.products.colStab}</th>
                  <th>{d.products.colFit}</th>
                  <th>{d.products.colWork}</th>
                </tr>
              </thead>
              <tbody>
                {state.completedProjects.map((rec) => (
                  <tr key={rec.id}>
                    <td>
                      <strong>{rec.title}</strong>
                      <div style={{ fontSize: 11, color: 'var(--ink-muted)' }}>
                        {rec.categoryLabel}
                      </div>
                    </td>
                    <td>
                      {state.aiCore.models[rec.agentId]?.officialName ??
                        AI_AGENTS[rec.agentId]?.name ??
                        rec.agentId}
                    </td>
                    <td className="mono">
                      <strong>
                        {rec.report.overallScore} ({rec.report.grade})
                      </strong>
                    </td>
                    <td className="mono">{rec.report.metrics.visualDesign}</td>
                    <td className="mono">{rec.report.metrics.userExperience}</td>
                    <td className="mono">{rec.report.metrics.stability}</td>
                    <td className="mono">{rec.report.metrics.marketFit}</td>
                    <td className="mono">
                      {formatHoursShort(rec.totalHoursSpent, state.locale)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
    </div>
  );
}
