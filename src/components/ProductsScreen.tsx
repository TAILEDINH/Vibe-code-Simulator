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
  Trash2,
  TrendingUp,
  Users,
} from 'lucide-react';
import { AI_AGENTS } from '../data/agents';
import { MARKETING_CAMPAIGNS } from '../data/marketing';
import { getDict } from '../i18n';
import {
  formatCompactTokens,
  formatCurrency,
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
  summarizeProductReviews,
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
import { BusinessStrategySimulatorPanel } from './BusinessStrategySimulatorPanel';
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
    aiAssisted?: boolean
  ) => void;
  onUpdateMonetization?: (
    productId: string,
    model: ProductMonetizationModel,
    pricingUsd?: number
  ) => void;
  onShipUpdate: (
    productId: string,
    updateType: 'v1_1_fix' | 'v1_2_feature' | 'v2_0_redesign',
    useAi: boolean
  ) => void;
  onRetireProduct: (productId: string) => void;
  onGoToDevelopment: () => void;
  onStartProductVersion?: (
    productId: string,
    options?: ProductUpgradeLaunchOptions
  ) => void;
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
}

type DetailTab = 'marketing' | 'updates' | 'feedback';
type StudioTab = 'marketing' | 'operations' | 'reviews' | 'versions' | 'specs';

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
}: ProductsScreenProps) {
  const [detailTab, setDetailTab] = useState<DetailTab>('marketing');
  const [studioTab, setStudioTab] = useState<StudioTab>('marketing');
  const [confirmRetire, setConfirmRetire] = useState(false);
  const [selectedStudioProdId, setSelectedStudioProdId] = useState<string | null>(null);
  const [aiAssistedMkt, setAiAssistedMkt] = useState(true);
  const [upgradeModalState, setUpgradeModalState] = useState<{
    product: ProductRecord;
    initialCategories?: UpgradeImprovementCategory[];
    initialDescription?: string;
  } | null>(null);
  const d = getDict(state.locale);
  const isVi = state.locale === 'vi';
  const studioProducts = state.productRegistry ?? [];
  const mktCapacity = getMarketingCapacitySummary(state);
  const selectedStudioProduct = selectedStudioProdId
    ? studioProducts.find((p) => p.productId === selectedStudioProdId) ?? null
    : null;

  const selectedProduct = selectedProductId
    ? state.publishedProducts.find((p) => p.id === selectedProductId) ?? null
    : null;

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
      onLaunchUpgrade={(pid, opts) => {
        onStartProductVersion(pid, opts);
      }}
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

    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {renderUpgradeModal}
        <div className="screen-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => setSelectedStudioProdId(null)}
            >
              <ArrowLeft size={14} />
              {isVi ? 'Quay lại' : 'Back'}
            </button>
            <div>
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>
                {selectedStudioProduct.title}{' '}
                <span className="pill pill-teal mono">{selectedStudioProduct.version}</span>
              </h2>
              <div style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>
                {selectedStudioProduct.productType} • {selectedStudioProduct.visualDirection} •{' '}
                {selectedStudioProduct.currentStatus.toUpperCase()}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {selectedStudioProduct.currentStatus !== 'archived' && (
              <button
                type="button"
                className={`btn btn-sm ${opsTeamForProd ? 'btn-secondary' : 'btn-primary'}`}
                onClick={() => setStudioTab('operations')}
              >
                <Bot size={13} />
                {opsTeamForProd
                  ? isVi
                    ? `Trung tâm Vận hành (${opsTeamForProd.status === 'active' ? 'HĐ' : 'Tạm dừng'})`
                    : `AI Operations (${opsTeamForProd.status})`
                  : isVi
                  ? 'Thiết lập Vận hành AI'
                  : 'Set Up AI Operations'}
              </button>
            )}
            {selectedStudioProduct.currentStatus !== 'archived' && onStartProductVersion && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => openUpgradeModal(selectedStudioProduct)}
              >
                <RefreshCw size={13} />
                {isVi ? 'Nâng cấp Phiên bản' : 'Upgrade Version'}
              </button>
            )}
            {selectedStudioProduct.currentStatus !== 'archived' && onArchiveStudioProduct && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => onArchiveStudioProduct(selectedStudioProduct.productId)}
              >
                <Trash2 size={13} />
                {isVi ? 'Lưu trữ' : 'Archive'}
              </button>
            )}
          </div>
        </div>

        {/* Strictly Separate Internal AI Quality Assessment vs Public User Rating */}
        <div className="grid-4" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(165px, 1fr))', gap: 10 }}>
          <div className="card">
            <div className="stat-chip-label">
              {isVi ? 'Đánh giá Kỹ thuật AI' : 'AI Quality Assessment'}
            </div>
            <div className="mono" style={{ fontSize: 20, fontWeight: 800, color: 'var(--teal-dark)' }}>
              {aiQuality}/100
            </div>
            <div style={{ fontSize: 10.5, color: 'var(--ink-muted)' }}>
              {isVi ? 'Kiểm định nội bộ & mã nguồn' : 'Internal technical/QA score'}
            </div>
          </div>

          <div className="card">
            <div className="stat-chip-label">
              {isVi ? 'Đánh giá Người dùng' : 'Public User Rating'}
            </div>
            {revSummary.rawAverageRating !== null ? (
              <>
                <div className="mono" style={{ fontSize: 20, fontWeight: 800, color: 'var(--amber-dark)', display: 'flex', alignItems: 'center', gap: 5 }}>
                  <Star size={16} fill="var(--amber-dark)" />
                  {revSummary.rawAverageRating.toFixed(1)}/5.0
                </div>
                <div style={{ fontSize: 10.5, color: 'var(--ink-muted)' }}>
                  {revSummary.totalReviewCount} {isVi ? 'đánh giá' : 'reviews'}
                  {revSummary.isLowSample
                    ? isVi ? ' • Mẫu nhỏ' : ' • Small sample'
                    : ''}
                </div>
              </>
            ) : (
              <>
                <div style={{ fontSize: 13.5, fontWeight: 800, color: 'var(--ink-secondary)', marginTop: 4 }}>
                  {isVi ? 'Chưa đủ đánh giá' : 'Not enough reviews yet'}
                </div>
                <div style={{ fontSize: 10.5, color: 'var(--ink-muted)' }}>
                  {isVi ? 'Cần người dùng trải nghiệm qua Marketing' : 'Acquire users to gather feedback'}
                </div>
              </>
            )}
          </div>

          <div className="card">
            <div className="stat-chip-label">{isVi ? 'Người dùng Hoạt động' : 'Active Users'}</div>
            <div className="mono" style={{ fontSize: 20, fontWeight: 800 }}>
              {selectedStudioProduct.businessMetrics?.activeUsers ?? 0}
            </div>
            <div style={{ fontSize: 10.5, color: 'var(--ink-muted)' }}>
              {selectedStudioProduct.businessMetrics?.payingCustomers ?? 0}{' '}
              {isVi ? 'khách trả phí' : 'paying'}
            </div>
          </div>

          <div className="card">
            <div className="stat-chip-label">{isVi ? 'Tổng Token & Chi phí' : 'Tokens & Est. Cost'}</div>
            <div className="mono" style={{ fontSize: 17, fontWeight: 800 }}>
              {formatCompactTokens(selectedStudioProduct.totalTokenUsage, state.locale)}
            </div>
            <div style={{ fontSize: 10.5, color: 'var(--ink-muted)' }}>
              {formatUsdCost(selectedStudioProduct.totalEstimatedCost, state.locale)}
            </div>
          </div>
        </div>

        {/* Sub-Navigation Tabs inside Product Detail */}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`btn btn-sm ${studioTab === 'marketing' ? 'btn-secondary' : 'btn-outline'}`}
            onClick={() => setStudioTab('marketing')}
          >
            <Megaphone size={13} />
            {isVi ? `Marketing & Kinh doanh (${runningForProd.length})` : `Business & Marketing (${runningForProd.length})`}
          </button>
          <button
            type="button"
            className={`btn btn-sm ${studioTab === 'operations' ? 'btn-secondary' : 'btn-outline'}`}
            onClick={() => setStudioTab('operations')}
          >
            <Bot size={13} />
            {isVi ? 'Vận hành AI' : 'AI Operations'}
            {opsPendingCount > 0 && (
              <span className="pill pill-amber mono" style={{ padding: '0 5px', fontSize: 10 }}>
                {opsPendingCount}
              </span>
            )}
          </button>
          <button
            type="button"
            className={`btn btn-sm ${studioTab === 'reviews' ? 'btn-secondary' : 'btn-outline'}`}
            onClick={() => setStudioTab('reviews')}
          >
            <MessageSquare size={13} />
            {isVi
              ? `Đánh giá Khách hàng (${revSummary.totalReviewCount})`
              : `User Reviews (${revSummary.totalReviewCount})`}
          </button>
          <button
            type="button"
            className={`btn btn-sm ${studioTab === 'versions' ? 'btn-secondary' : 'btn-outline'}`}
            onClick={() => setStudioTab('versions')}
          >
            <History size={13} />
            {isVi
              ? `Phiên bản & Khôi phục (${selectedStudioProduct.versions.length})`
              : `Versions & Rollback (${selectedStudioProduct.versions.length})`}
          </button>
          <button
            type="button"
            className={`btn btn-sm ${studioTab === 'specs' ? 'btn-secondary' : 'btn-outline'}`}
            onClick={() => setStudioTab('specs')}
          >
            <Cpu size={13} />
            {isVi ? 'Kỹ thuật & Token' : 'Specs & Usage'}
          </button>
        </div>

        {studioTab === 'marketing' && (() => {
          const bm = selectedStudioProduct.businessMetrics;
          if (!bm) return null;
          const opCost = bm.dailyHostingCost + bm.dailyInfraCost + bm.dailyMaintenanceCost;
          return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="grid-2" style={{ gap: 12 }}>
              <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <h3 style={{ margin: 0, fontSize: 14.5, fontWeight: 800 }}>
                    {isVi ? 'Kinh doanh, Phễu & Hòa vốn' : 'Business Funnel & Break-Even'}
                  </h3>
                  <span className="pill pill-teal mono" style={{ fontSize: 11 }}>
                    {bm.daysLive} {d.products.daysLiveUnit}
                  </span>
                </div>

                <div className="grid-2" style={{ gap: 8 }}>
                  <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 11.5 }}>
                    <strong>{isVi ? 'Mô hình Doanh thu' : 'Monetization Model'}</strong>
                    <select
                      value={bm.monetizationModel}
                      disabled={!onUpdateMonetization}
                      onChange={(e) =>
                        onUpdateMonetization?.(
                          selectedStudioProduct.productId,
                          e.target.value as ProductMonetizationModel
                        )
                      }
                      style={{ padding: '6px 8px', borderRadius: 8, border: '1px solid var(--border-soft)' }}
                    >
                      <option value="none">{isVi ? 'Miễn phí (Demo)' : 'None (Free)'}</option>
                      <option value="advertising">{isVi ? 'Quảng cáo' : 'Advertising'}</option>
                      <option value="freemium">Freemium</option>
                      <option value="subscription">{isVi ? 'Thuê bao' : 'Subscription'}</option>
                      <option value="one_time">{isVi ? 'Mua 1 lần' : 'One-Time'}</option>
                      <option value="saas">SaaS Recurring</option>
                      <option value="b2b_service">{isVi ? 'Dịch vụ B2B' : 'B2B Service'}</option>
                    </select>
                  </label>
                  <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 11.5 }}>
                    <strong>{isVi ? 'Mức giá ($ USD)' : 'Price ($ USD)'}</strong>
                    <input
                      type="number"
                      min={0}
                      step={1}
                      value={bm.pricingUsd}
                      disabled={!onUpdateMonetization || bm.monetizationModel === 'none' || bm.monetizationModel === 'advertising'}
                      onChange={(e) =>
                        onUpdateMonetization?.(
                          selectedStudioProduct.productId,
                          bm.monetizationModel,
                          Number(e.target.value) || 0
                        )
                      }
                      style={{ padding: '6px 8px', borderRadius: 8, border: '1px solid var(--border-soft)' }}
                    />
                  </label>
                </div>

                <div className="inset-panel" style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>{isVi ? 'Nhận diện / Truy cập / Hoạt động:' : 'Awareness / Visitors / Active:'}</span>
                    <strong className="mono">
                      {bm.awarenessScore.toFixed(1)}% • {bm.dailyVisitors} • {bm.activeUsers}
                    </strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>{isVi ? 'Khách trả phí & Chuyển đổi:' : 'Paying & Conversion:'}</span>
                    <strong className="mono">
                      {bm.payingCustomers} ({Math.round(bm.conversionRate * 100)}%)
                    </strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>{isVi ? 'Giữ chân / Rời bỏ:' : 'Retention / Churn:'}</span>
                    <strong className="mono">
                      {Math.round(bm.retentionRate * 100)}% / {Math.round(bm.churnRate * 100)}%
                    </strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>{isVi ? 'Doanh thu / Ngày:' : 'Daily Revenue:'}</span>
                    <strong className="mono positive">
                      +{formatCurrency(bm.dailyRevenue, state.locale)}
                    </strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>{isVi ? 'Hosting + Infra/DB + Bảo trì:' : 'Hosting + Infra + Maint:'}</span>
                    <strong className="mono negative">
                      -{formatCurrency(opCost, state.locale)}
                    </strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--border-soft)', paddingTop: 4, fontWeight: 800 }}>
                    <span>{isVi ? 'Lãi/Lỗ ròng/Ngày:' : 'Daily Net Profit:'}</span>
                    <span className={`mono ${bm.dailyNetProfit >= 0 ? 'positive' : 'negative'}`}>
                      {formatSignedCurrency(bm.dailyNetProfit, state.locale)}
                    </span>
                  </div>
                </div>

                <div style={{ fontSize: 11.5 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span>{isVi ? 'Tiến độ Hòa vốn:' : 'Break-Even Progress:'}</span>
                    <strong className="mono">{Math.round(bm.breakEvenPct)}%</strong>
                  </div>
                  <div style={{ height: 7, borderRadius: 999, background: 'var(--border-soft)', overflow: 'hidden' }}>
                    <div
                      style={{
                        width: `${Math.min(100, Math.max(2, bm.breakEvenPct))}%`,
                        height: '100%',
                        background: bm.breakEvenPct >= 100 ? 'var(--teal)' : 'var(--amber)',
                      }}
                    />
                  </div>
                </div>
              </div>

              <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <div>
                    <h3 style={{ margin: 0, fontSize: 14.5, fontWeight: 800 }}>
                      <Megaphone size={14} style={{ marginRight: 5 }} />
                      {isVi ? 'Chiến dịch Marketing Song song' : 'Parallel Marketing Campaigns'}
                    </h3>
                    <div style={{ fontSize: 11, color: 'var(--ink-secondary)' }}>
                      {isVi
                        ? `Đang chạy: ${mktCapacity.runningCount}/${mktCapacity.maxConcurrent} luồng song song`
                        : `Active capacity: ${mktCapacity.runningCount}/${mktCapacity.maxConcurrent} parallel slots`}
                    </div>
                  </div>
                  <label style={{ fontSize: 11, display: 'flex', alignItems: 'center', gap: 4 }}>
                    <input
                      type="checkbox"
                      checked={aiAssistedMkt}
                      onChange={(e) => setAiAssistedMkt(e.target.checked)}
                    />
                    AI Agent Assist (+20%)
                  </label>
                </div>

                {/* Running Parallel Campaigns */}
                {runningForProd.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {runningForProd.map((camp) => (
                      <div key={camp.campaignId} className="inset-panel" style={{ background: '#f2fbfb', fontSize: 11.5 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                          <strong>{camp.title}</strong>
                          <span className="pill pill-teal mono" style={{ fontSize: 10 }}>
                            {camp.assignedAgentLabel} • {Math.round(camp.progress * 100)}%
                          </span>
                        </div>
                        <div style={{ height: 5, borderRadius: 99, background: 'var(--border-soft)', overflow: 'hidden', marginTop: 4 }}>
                          <div style={{ width: `${Math.max(4, camp.progress * 100)}%`, height: '100%', background: 'var(--teal)' }} />
                        </div>
                        <div className="mono" style={{ fontSize: 10, color: 'var(--ink-secondary)', marginTop: 3 }}>
                          Reach ~{camp.metrics.reach} • Impr {camp.metrics.impressions} • Clicks {camp.metrics.clicks}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Launchable Campaign Types */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 310, overflowY: 'auto' }}>
                  {MARKETING_CAMPAIGNS.map((camp) => {
                    const locCamp =
                      d.catalogs.marketing[camp.id as keyof typeof d.catalogs.marketing];
                    const alreadyRunning = runningForProd.some((r) => r.defId === camp.id);
                    const noSlots = mktCapacity.availableSlots <= 0;
                    const noMoney = state.money < camp.moneyCost;
                    const noRep = state.reputation < camp.minReputation;
                    const canRun = !alreadyRunning && !noSlots && !noMoney && !noRep;
                    const blockerText = alreadyRunning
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
                        style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}
                      >
                        <div style={{ fontSize: 11.5 }}>
                          <strong>{locCamp?.title ?? camp.title}</strong>
                          <div style={{ color: 'var(--ink-secondary)' }}>
                            {formatCurrency(camp.moneyCost, state.locale)} •{' '}
                            {formatHoursShort(camp.hoursCost, state.locale)} • +{camp.baseReachMin}..{camp.baseReachMax} reach
                          </div>
                        </div>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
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
                      </div>
                    );
                  })}
                </div>

                {/* Recent Completed Campaign Outcomes */}
                {completedForProd.length > 0 && (
                  <div style={{ borderTop: '1px solid var(--border-soft)', paddingTop: 6, fontSize: 11 }}>
                    <strong>{isVi ? 'Kết quả chiến dịch gần đây:' : 'Completed Campaign Metrics:'}</strong>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: 4 }}>
                      {completedForProd.slice(0, 4).map((c) => (
                        <div key={c.campaignId} style={{ display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                          <span>{c.title}</span>
                          <span className="mono" style={{ color: 'var(--ink-secondary)' }}>
                            +{c.metrics.visitors} vis • {c.metrics.leads} leads • ROI {c.metrics.roiPct}%
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
            <BusinessStrategySimulatorPanel
              product={selectedStudioProduct}
              skills={state.skills}
              reputation={state.reputation}
              locale={state.locale}
              onApplyStrategy={(pid, patch) => {
                onApplyBusinessStrategy?.(pid, patch);
              }}
            />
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
                    {revSummary.recurringComplaints.map((comp) => (
                      <div
                        key={comp.topic}
                        className="inset-panel"
                        style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, background: '#fffaf0' }}
                      >
                        <div style={{ fontSize: 12 }}>
                          <strong>{isVi ? comp.titleVi : comp.titleEn}</strong>{' '}
                          <span className="pill pill-amber mono" style={{ fontSize: 10 }}>
                            {comp.count}x
                          </span>
                        </div>
                        {onStartProductVersion && selectedStudioProduct.currentStatus !== 'archived' && (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() =>
                              openUpgradeModal(
                                selectedStudioProduct,
                                [comp.suggestedCategory],
                                isVi ? comp.suggestedDescriptionVi : comp.suggestedDescriptionEn
                              )
                            }
                          >
                            <RefreshCw size={11} />
                            {isVi ? 'Tạo Nâng cấp' : 'Create Upgrade'}
                          </button>
                        )}
                      </div>
                    ))}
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
          </div>
        )}

        {studioTab === 'versions' && (
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: 14.5, fontWeight: 800 }}>
                {isVi ? 'Lịch sử Phiên bản & Khôi phục' : 'Product Version History & Rollback'} ({selectedStudioProduct.versions.length})
              </h3>
            </div>
            {[...selectedStudioProduct.versions].reverse().map((ver) => {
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
                      <span className="mono" style={{ fontSize: 11, color: 'var(--ink-secondary)' }}>
                        AI Quality {ver.qualityScore}/100 • {formatCompactTokens(ver.totalTokenUsage, state.locale)} tok
                      </span>
                    </div>
                    <div style={{ marginTop: 3 }}>{ver.deliveryNotes}</div>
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
        )}

        {studioTab === 'specs' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="grid-2">
              <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <h3 style={{ margin: 0, fontSize: 14.5, fontWeight: 800 }}>
                  {isVi ? 'Tính năng & Kiến trúc Công nghệ' : 'Implemented Features & Tech Stack'}
                </h3>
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
        )}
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
        <div className="card">
          <div className="stat-chip-label">{d.products.usersUnit}</div>
          <div className="mono" style={{ fontSize: 18, fontWeight: 800, marginTop: 4 }}>
            {totalActiveUsers} {d.products.activeLabel}
          </div>
        </div>
        <div className="card">
          <div className="stat-chip-label">{d.products.estDailyNet}</div>
          <div
            className={`mono ${dailyNet >= 0 ? 'positive' : 'negative'}`}
            style={{ fontSize: 18, fontWeight: 800, marginTop: 4 }}
          >
            {formatSignedCurrency(dailyNet, state.locale)}
            {d.hud.perDay}
          </div>
        </div>
      </div>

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
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 10,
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
                  {sp.businessMetrics && (
                    <div style={{ fontSize: 11.5, marginTop: 6, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      <span className="pill mono" style={{ fontSize: 10.5 }}>
                        {sp.businessMetrics.monetizationModel}
                      </span>
                      <span className="pill pill-teal mono" style={{ fontSize: 10.5 }}>
                        {sp.businessMetrics.activeUsers} users • {sp.businessMetrics.payingCustomers} paying
                      </span>
                      <span className={`pill mono ${sp.businessMetrics.dailyNetProfit >= 0 ? 'pill-teal' : 'pill-amber'}`} style={{ fontSize: 10.5 }}>
                        {formatCurrency(sp.businessMetrics.dailyRevenue, state.locale)}/d ({formatSignedCurrency(sp.businessMetrics.dailyNetProfit, state.locale)} net)
                      </span>
                    </div>
                  )}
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
                  {sp.currentStatus !== 'archived' && onStartProductVersion && (
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => openUpgradeModal(sp)}
                    >
                      <RefreshCw size={12} />
                      {isVi ? 'Nâng cấp' : 'Upgrade'}
                    </button>
                  )}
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
                style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12 }}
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
                    <strong className="mono">{product.activeUsers}</strong> {d.products.activeLabel} •{' '}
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
