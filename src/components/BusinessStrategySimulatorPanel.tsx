import { isVietnameseLocale } from '../i18n/locales';
import type { Locale } from '../i18n/types';
import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Database,
  Sliders,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import {
  type BusinessSimulationInput,
  type ProductBusinessStrategyPatch,
  type ProductMonetizationModel,
  type ProductRecord,
  type SimulationHorizonDays,
  type SimulationUncertaintyBand,
  buildComparativeBusinessScenarios,
  buildCurrentLiveProductSimInput,
  buildDefaultBusinessSimInput,
  getEligibleMonetizationModelsForCategory,
  simInputToStrategyPatch,
} from '../core/products';
import { SkillId, SkillState } from '../types/game';
import { formatCurrency } from '../i18n/format';

interface BusinessStrategySimulatorPanelProps {
  product: ProductRecord;
  skills: Record<SkillId, SkillState>;
  reputation: number;
  locale: Locale;
  onApplyStrategy: (productId: string, patch: ProductBusinessStrategyPatch) => void;
}

const MODEL_LABELS: Record<ProductMonetizationModel, { en: string; vi: string }> = {
  none: { en: 'Free / No Monetization', vi: 'Miễn phí (Chưa thu phí)' },
  advertising: { en: 'Advertising (Impressions & eCPM)', vi: 'Quảng cáo (eCPM & Hiển thị)' },
  subscription: { en: 'Monthly Subscription', vi: 'Thuê bao Hàng tháng' },
  freemium: { en: 'Freemium (Free + Paid Upgrade)', vi: 'Freemium (Miễn phí + Nâng cấp)' },
  one_time: { en: 'One-Time Purchase', vi: 'Mua đứt 1 lần' },
  saas: { en: 'SaaS Recurring', vi: 'SaaS Định kỳ' },
  b2b_service: { en: 'B2B / Enterprise Contract', vi: 'Hợp đồng B2B' },
};

function formatSignedCurrency(amountUsd: number, locale: Locale): string {
  if (!Number.isFinite(amountUsd)) return formatCurrency(0, locale);
  if (amountUsd > 0) return `+${formatCurrency(amountUsd, locale)}`;
  return formatCurrency(amountUsd, locale);
}

function formatCurrencyRange(minUsd: number, maxUsd: number, locale: Locale): string {
  const lo = Math.min(minUsd, maxUsd);
  const hi = Math.max(minUsd, maxUsd);
  return `${formatSignedCurrency(lo, locale)} → ${formatSignedCurrency(hi, locale)}`;
}

const INPUT_STYLE: React.CSSProperties = {
  padding: '6px 9px',
  borderRadius: 7,
  border: '1px solid var(--border-default)',
  background: 'var(--surface-input)',
  color: 'var(--text-primary)',
  fontSize: 12,
  width: '100%',
  boxSizing: 'border-box',
};

export function BusinessStrategySimulatorPanel({
  product,
  skills,
  reputation,
  locale,
  onApplyStrategy,
}: BusinessStrategySimulatorPanelProps) {
  const isVi = isVietnameseLocale(locale);
  const [expanded, setExpanded] = useState(true);
  const defaultInput = useMemo(
    () => buildDefaultBusinessSimInput(product, skills, reputation),
    [product, skills, reputation]
  );
  const [simInput, setSimInput] = useState<BusinessSimulationInput>(defaultInput);
  const [uncertainty, setUncertainty] = useState<SimulationUncertaintyBand>('expected');
  const [selectedScenarioId, setSelectedScenarioId] = useState<string>('scenario_balanced');
  const [confirmApplyOpen, setConfirmApplyOpen] = useState(false);
  const [liveFillNotice, setLiveFillNotice] = useState(false);

  // Sync simulation assumptions cleanly whenever the user switches to a different product
  useEffect(() => {
    setSimInput(defaultInput);
    setSelectedScenarioId('scenario_balanced');
    setConfirmApplyOpen(false);
    setLiveFillNotice(false);
  }, [product.productId]);

  const handleLoadLiveProductState = () => {
    const liveInput = buildCurrentLiveProductSimInput(
      product,
      skills,
      reputation,
      simInput.horizonDays
    );
    setSimInput(liveInput);
    setSelectedScenarioId('scenario_balanced');
    setLiveFillNotice(true);
  };

  const eligibleModels = useMemo(
    () => getEligibleMonetizationModelsForCategory(product.category),
    [product.category]
  );

  const comparison = useMemo(
    () =>
      buildComparativeBusinessScenarios({
        product,
        customInput: simInput,
        skills,
        reputation,
        uncertainty,
      }),
    [product, simInput, skills, reputation, uncertainty]
  );

  const activeScenario =
    comparison.scenarios.find((s) => s.id === selectedScenarioId) ?? comparison.scenarios[1];
  const recommendedScenario =
    comparison.scenarios.find((s) => s.id === comparison.recommendation.recommendedScenarioId) ??
    comparison.scenarios[0];

  const handleRetentionChange = (nextRetPct: number) => {
    const safe = Number.isFinite(nextRetPct) ? nextRetPct : 75;
    const clamped = Math.max(30, Math.min(97, safe));
    setSimInput((prev) => ({
      ...prev,
      expectedRetentionRatePct: clamped,
      expectedChurnRatePct: Math.round((100 - clamped) * 10) / 10,
    }));
  };

  const recProfitPositive = recommendedScenario.estimatedMonthlyProfit >= 0;

  return (
    <div
      className="card"
      style={{
        padding: 0,
        flexShrink: 0,
        overflow: 'visible',
        border: '1px solid var(--border-default)',
      }}
    >
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        style={{
          width: '100%',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 10,
          padding: '10px 14px',
          background: 'var(--surface-secondary)',
          border: 'none',
          borderTopLeftRadius: 11,
          borderTopRightRadius: 11,
          borderBottomLeftRadius: expanded ? 0 : 11,
          borderBottomRightRadius: expanded ? 0 : 11,
          cursor: 'pointer',
          textAlign: 'left',
          color: 'var(--text-primary)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          {expanded ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
          <Sliders size={14} color="var(--accent-teal)" />
          <strong style={{ fontSize: 13.5, color: 'var(--text-primary)' }}>
            {isVi ? 'Bộ Mô phỏng Chiến lược Kinh doanh' : 'Business Strategy Simulator'}
          </strong>
          <span
            className="mono"
            style={{
              fontSize: 10.5,
              fontWeight: 700,
              padding: '2px 8px',
              borderRadius: 6,
              background: 'var(--status-success-bg)',
              border: '1px solid var(--status-success-border)',
              color: 'var(--accent-teal)',
            }}
          >
            {isVi ? 'Mô phỏng dự phóng' : 'What-If Projection'}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 11.5, color: 'var(--text-secondary)' }}>
          <span className="mono" style={{ whiteSpace: 'nowrap' }}>
            {isVi ? 'Đề xuất:' : 'Rec:'}{' '}
            <strong style={{ color: recProfitPositive ? 'var(--status-success-text)' : 'var(--status-danger-text)' }}>
              {formatCurrencyRange(
                recommendedScenario.ranges.monthlyProfitMin,
                recommendedScenario.ranges.monthlyProfitMax,
                locale
              )}
              /{isVi ? 'tháng' : 'mo'}
            </strong>
          </span>
        </div>
      </button>

      {expanded && (
        <>
        <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
          {/* Honest separation: Historical Actuals vs Simulated Projections */}
          <div className="grid-2" style={{ gap: 10 }}>
            <div className="inset-panel" style={{ background: 'var(--surface-secondary)', border: '1px solid var(--border-subtle)' }}>
              <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--status-success-text)', marginBottom: 5 }}>
                {isVi ? 'KẾT QUẢ THỰC TẾ ĐÃ GHI NHẬN (SỔ CÁI)' : 'OBSERVED HISTORICAL ACTUALS (LIVE LEDGER)'}
              </div>
              <div className="mono" style={{ fontSize: 11.5, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 5, color: 'var(--text-primary)' }}>
                <span>{isVi ? 'Mô hình hiện tại:' : 'Current Model:'} <strong>{MODEL_LABELS[comparison.historicalActuals.currentMonetizationModel]?.[isVi ? 'vi' : 'en'] ?? comparison.historicalActuals.currentMonetizationModel}</strong></span>
                <span>{isVi ? 'Giá hiện tại:' : 'Live Price:'} <strong>{formatCurrency(comparison.historicalActuals.currentPricingUsd, locale)}</strong></span>
                <span>{isVi ? 'Thực thu/ngày:' : 'Live Daily Cash:'} <strong>{formatCurrency(comparison.historicalActuals.currentDailyRevenue, locale)}</strong></span>
                <span>{isVi ? 'Doanh thu lũy kế:' : 'Lifetime Rev:'} <strong>{formatCurrency(comparison.historicalActuals.lifetimeRevenue, locale)}</strong></span>
                <span>{isVi ? 'Người dùng HĐ:' : 'Active Users:'} <strong>{comparison.historicalActuals.currentActiveUsers}</strong></span>
                <span>{isVi ? 'Khách trả phí:' : 'Paying Users:'} <strong>{comparison.historicalActuals.currentPayingCustomers}</strong></span>
              </div>
            </div>

            <div className="inset-panel" style={{ background: 'var(--status-warning-bg)', border: '1px solid var(--status-warning-border)' }}>
              <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--status-warning-text)', marginBottom: 4 }}>
                {isVi ? 'DỰ PHÓNG MÔ PHỎNG (KHÔNG TỰ ĐỘNG THAY ĐỔI LIVE)' : 'SIMULATED FUTURE PROJECTION (DOES NOT AUTO-APPLY)'}
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginBottom: 8, lineHeight: 1.4 }}>
                {isVi
                  ? 'Ước tính mang tính hỗ trợ ra quyết định dựa trên chất lượng, đánh giá người dùng và giả định thị trường.'
                  : 'Decision-support estimates only. Projections vary with acquisition, churn, product quality, and reviews.'}
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {(['conservative', 'expected', 'optimistic'] as SimulationUncertaintyBand[]).map((band) => {
                  const active = uncertainty === band;
                  return (
                    <button
                      key={band}
                      type="button"
                      className={`btn btn-sm ${active ? 'btn-dev-primary' : 'btn-outline'}`}
                      onClick={() => setUncertainty(band)}
                    >
                      {band === 'conservative'
                        ? isVi ? 'Thận trọng' : 'Conservative'
                        : band === 'expected'
                        ? isVi ? 'Kỳ vọng' : 'Expected'
                        : isVi ? 'Lạc quan' : 'Optimistic'}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Interactive Parameter Controls */}
          <div className="inset-panel" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <strong style={{ fontSize: 12.5, color: 'var(--text-primary)' }}>
                  {isVi ? 'Thông số Chiến lược Thử nghiệm' : 'Simulation Assumptions & Parameters'}
                </strong>
                {liveFillNotice && (
                  <span style={{ fontSize: 11, color: 'var(--status-success-text)', fontWeight: 600 }}>
                    {isVi ? '✓ Đã điền từ trạng thái SP hiện tại' : '✓ Loaded current live product stats'}
                  </span>
                )}
              </div>
              <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', alignItems: 'center' }}>
                {([7, 30, 90, 180, 365] as SimulationHorizonDays[]).map((h) => {
                  const active = simInput.horizonDays === h;
                  return (
                    <button
                      key={h}
                      type="button"
                      className={`btn btn-sm ${active ? 'btn-dev-primary' : 'btn-outline'}`}
                      onClick={() => setSimInput((p) => ({ ...p, horizonDays: h }))}
                    >
                      {h}{isVi ? 'ng' : 'd'}
                    </button>
                  );
                })}
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  data-testid="sim-fill-live-btn"
                  title={
                    isVi
                      ? 'Tự động lấy mô hình, giá, chuyển đổi và chi phí hiện tại của sản phẩm điền nhanh vào bộ mô phỏng'
                      : 'Auto-fill simulator fields with the product’s current live model, pricing, conversion, and costs'
                  }
                  style={{
                    borderColor: 'var(--status-info-border)',
                    color: 'var(--status-info-text)',
                  }}
                  onClick={handleLoadLiveProductState}
                >
                  <Database size={12} />
                  {isVi ? 'Trạng thái hiện tại' : 'Current Product'}
                </button>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => {
                    setSimInput(defaultInput);
                    setLiveFillNotice(false);
                  }}
                >
                  {isVi ? 'Đặt lại' : 'Reset'}
                </button>
              </div>
            </div>

            <div className="grid-3" style={{ gap: 8 }}>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 11.5, color: 'var(--text-primary)' }}>
                <strong>{isVi ? 'Mô hình Kiếm tiền (theo thể loại)' : 'Monetization Model'}</strong>
                <select
                  value={simInput.monetizationModel}
                  onChange={(e) => {
                    const nextModel = e.target.value as ProductMonetizationModel;
                    const fallbackPrice =
                      nextModel === 'advertising' || nextModel === 'none'
                        ? 0
                        : nextModel === 'b2b_service'
                        ? 180
                        : nextModel === 'one_time'
                        ? 24
                        : nextModel === 'saas'
                        ? 19
                        : 9;
                    setSimInput((p) => ({
                      ...p,
                      monetizationModel: nextModel,
                      priceUsd:
                        nextModel === 'advertising' || nextModel === 'none'
                          ? 0
                          : p.priceUsd > 0 && p.monetizationModel !== 'advertising' && p.monetizationModel !== 'none'
                          ? p.priceUsd
                          : fallbackPrice,
                    }));
                  }}
                  style={INPUT_STYLE}
                >
                  {eligibleModels.map((m) => (
                    <option key={m} value={m}>
                      {MODEL_LABELS[m][isVi ? 'vi' : 'en']}
                    </option>
                  ))}
                </select>
              </label>

              <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 11.5, color: 'var(--text-primary)' }}>
                <strong>
                  {simInput.monetizationModel === 'advertising'
                    ? isVi ? 'eCPM Quảng cáo (USD gốc)' : 'Ad eCPM ($)'
                    : isVi ? 'Đơn giá / Giá gói (USD gốc)' : 'Price ($)'}
                </strong>
                <input
                  type="number"
                  min={0}
                  max={2500}
                  step={1}
                  value={simInput.monetizationModel === 'advertising' ? simInput.adEcpmUsd : simInput.priceUsd}
                  disabled={simInput.monetizationModel === 'none'}
                  onChange={(e) => {
                    const parsed = Number(e.target.value);
                    const val = Number.isFinite(parsed) ? Math.max(0, Math.min(2500, parsed)) : 0;
                    setSimInput((p) =>
                      p.monetizationModel === 'advertising'
                        ? { ...p, adEcpmUsd: val }
                        : { ...p, priceUsd: val }
                    );
                  }}
                  style={INPUT_STYLE}
                />
              </label>

              <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 11.5, color: 'var(--text-primary)' }}>
                <strong>{isVi ? 'Ngân sách Marketing / tháng (USD gốc)' : 'Monthly Marketing Budget ($)'}</strong>
                <input
                  type="number"
                  min={0}
                  max={5000}
                  step={10}
                  value={simInput.monthlyMarketingBudgetUsd}
                  onChange={(e) => {
                    const parsed = Number(e.target.value);
                    setSimInput((p) => ({
                      ...p,
                      monthlyMarketingBudgetUsd: Number.isFinite(parsed) ? Math.max(0, Math.min(5000, parsed)) : 0,
                    }));
                  }}
                  style={INPUT_STYLE}
                />
              </label>

              <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 11.5, color: 'var(--text-primary)' }}>
                <strong>{isVi ? 'Tỷ lệ Chuyển đổi kỳ vọng (%)' : 'Expected Conversion (%)'}</strong>
                <input
                  type="number"
                  min={0.2}
                  max={35}
                  step={0.2}
                  value={simInput.expectedConversionRatePct}
                  onChange={(e) => {
                    const parsed = Number(e.target.value);
                    setSimInput((p) => ({
                      ...p,
                      expectedConversionRatePct: Number.isFinite(parsed) ? Math.max(0.2, Math.min(35, parsed)) : 1,
                    }));
                  }}
                  style={INPUT_STYLE}
                />
              </label>

              <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 11.5, color: 'var(--text-primary)' }}>
                <strong>{isVi ? 'Tỷ lệ Giữ chân / tháng (%)' : 'Monthly Retention (%)'}</strong>
                <input
                  type="number"
                  min={30}
                  max={97}
                  step={1}
                  value={simInput.expectedRetentionRatePct}
                  onChange={(e) => handleRetentionChange(Number(e.target.value))}
                  style={INPUT_STYLE}
                />
              </label>

              <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 11.5, color: 'var(--text-primary)' }}>
                <strong>{isVi ? 'Chi phí CAC / Khách hàng (USD gốc)' : 'CAC / Acquired User ($)'}</strong>
                <input
                  type="number"
                  min={0.5}
                  max={250}
                  step={0.5}
                  value={simInput.customerAcquisitionCostUsd}
                  onChange={(e) => {
                    const parsed = Number(e.target.value);
                    setSimInput((p) => ({
                      ...p,
                      customerAcquisitionCostUsd: Number.isFinite(parsed) ? Math.max(0.5, Math.min(250, parsed)) : 1,
                    }));
                  }}
                  style={INPUT_STYLE}
                />
              </label>

              <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 11.5, color: 'var(--text-primary)' }}>
                <strong>{isVi ? 'Số bậc giá (1–3 Tiers)' : 'Pricing Tiers (1–3)'}</strong>
                <input
                  type="number"
                  min={1}
                  max={3}
                  value={simInput.pricingTiersCount}
                  onChange={(e) => {
                    const parsed = Number(e.target.value);
                    setSimInput((p) => ({
                      ...p,
                      pricingTiersCount: Number.isFinite(parsed) ? Math.max(1, Math.min(3, Math.round(parsed))) : 1,
                    }));
                  }}
                  style={INPUT_STYLE}
                />
              </label>

              <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 11.5, color: 'var(--text-primary)' }}>
                <strong>{isVi ? 'Tỷ lệ Tính năng Miễn phí (%)' : 'Free Tier Share (%)'}</strong>
                <input
                  type="number"
                  min={0}
                  max={80}
                  step={5}
                  value={Math.round(simInput.freeFeatureRatio * 100)}
                  onChange={(e) => {
                    const parsed = Number(e.target.value);
                    setSimInput((p) => ({
                      ...p,
                      freeFeatureRatio: Number.isFinite(parsed) ? Math.max(0, Math.min(0.8, parsed / 100)) : 0,
                    }));
                  }}
                  style={INPUT_STYLE}
                />
              </label>

              <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 11.5, color: 'var(--text-primary)' }}>
                <strong>{isVi ? 'Chi phí Hosting/Infra/Vận hành (USD/tháng)' : 'Hosting + Infra + OpEx ($/mo)'}</strong>
                <input
                  type="number"
                  min={0}
                  max={5000}
                  step={5}
                  value={Math.round(simInput.monthlyHostingCostUsd + simInput.monthlyInfraCostUsd + simInput.monthlyOtherOpexUsd)}
                  onChange={(e) => {
                    const parsed = Number(e.target.value);
                    const total = Number.isFinite(parsed) ? Math.max(0, Math.min(5000, parsed)) : 0;
                    const baseFixed = simInput.monthlyHostingCostUsd + simInput.monthlyInfraCostUsd;
                    setSimInput((p) => ({
                      ...p,
                      monthlyOtherOpexUsd: Math.max(0, Math.round(total - baseFixed)),
                    }));
                  }}
                  style={INPUT_STYLE}
                />
              </label>
            </div>
          </div>

          {/* Side-by-Side Scenario Comparison Table */}
          <div
            style={{
              overflowX: 'auto',
              borderRadius: 10,
              border: '1px solid var(--border-subtle)',
              background: 'var(--surface-panel)',
            }}
          >
            <table style={{ width: '100%', minWidth: 680, borderCollapse: 'collapse', fontSize: 11.5 }}>
              <thead>
                <tr style={{ background: 'var(--surface-recessed)', borderBottom: '1px solid var(--border-subtle)' }}>
                  <th style={{ textAlign: 'left', padding: '9px 10px', color: 'var(--text-secondary)', fontWeight: 700, whiteSpace: 'nowrap' }}>
                    {isVi ? 'Chỉ số Dự phóng' : 'Projected Metric'}
                  </th>
                  {comparison.scenarios.map((sc) => {
                    const isRec = sc.id === comparison.recommendation.recommendedScenarioId;
                    const isSel = sc.id === activeScenario.id;
                    return (
                      <th key={sc.id} style={{ textAlign: 'right', padding: '8px 8px', verticalAlign: 'middle' }}>
                        <button
                          type="button"
                          onClick={() => setSelectedScenarioId(sc.id)}
                          style={{
                            border: isSel
                              ? '1px solid var(--primary-accent)'
                              : isRec
                              ? '1px solid var(--status-success-border)'
                              : '1px solid transparent',
                            background: isSel
                              ? 'var(--status-success-bg)'
                              : isRec
                              ? 'var(--surface-panel)'
                              : 'transparent',
                            borderRadius: 7,
                            padding: '5px 8px',
                            cursor: 'pointer',
                            fontWeight: 800,
                            fontSize: 11.5,
                            lineHeight: 1.3,
                            textAlign: 'right',
                            color: isRec || isSel ? 'var(--status-success-text)' : 'var(--text-primary)',
                            transition: 'background 150ms ease, border-color 150ms ease',
                          }}
                        >
                          {isVi ? sc.labelVi : sc.labelEn} {isRec ? '★' : ''}
                        </button>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                  <td style={{ padding: '7px 10px', fontWeight: 700, color: 'var(--text-primary)', whiteSpace: 'nowrap' }}>
                    {isVi ? 'Mô hình / Giá' : 'Model / Price'}
                  </td>
                  {comparison.scenarios.map((sc) => (
                    <td key={sc.id} className="mono" style={{ textAlign: 'right', padding: '7px 10px', color: 'var(--text-primary)', whiteSpace: 'nowrap' }}>
                      {sc.input.monetizationModel} ({formatCurrency(sc.input.priceUsd, locale)})
                    </td>
                  ))}
                </tr>
                <tr style={{ background: 'var(--surface-secondary)', borderBottom: '1px solid var(--border-subtle)' }}>
                  <td style={{ padding: '7px 10px', color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
                    {isVi ? 'Khách trả phí dự kiến' : 'Est. Paying Users'}
                  </td>
                  {comparison.scenarios.map((sc) => (
                    <td key={sc.id} className="mono" style={{ textAlign: 'right', padding: '7px 10px', color: 'var(--text-primary)', whiteSpace: 'nowrap' }}>
                      <strong>{sc.projectedPayingUsers}</strong>{' '}
                      <span style={{ color: 'var(--text-muted)' }}>({sc.projectedActiveUsers} {isVi ? 'HĐ' : 'act'})</span>
                    </td>
                  ))}
                </tr>
                <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                  <td style={{ padding: '7px 10px', color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
                    {isVi ? 'Doanh thu Ngày / Tuần' : 'Daily / Weekly Rev'}
                  </td>
                  {comparison.scenarios.map((sc) => (
                    <td key={sc.id} className="mono" style={{ textAlign: 'right', padding: '7px 10px', whiteSpace: 'nowrap', lineHeight: 1.35 }}>
                      <div style={{ color: 'var(--text-primary)', fontWeight: 600 }}>
                        {formatCurrency(sc.dailyRevenue, locale)}/{isVi ? 'ng' : 'd'}
                      </div>
                      <div style={{ color: 'var(--text-muted)', fontSize: 10.5 }}>
                        {formatCurrency(sc.weeklyRevenue, locale)}/{isVi ? 'tuần' : 'wk'}
                      </div>
                    </td>
                  ))}
                </tr>
                <tr style={{ background: 'var(--surface-secondary)', borderBottom: '1px solid var(--border-subtle)' }}>
                  <td style={{ padding: '7px 10px', color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
                    {isVi ? 'Doanh thu / Chi phí Tháng' : 'Monthly Rev / Expenses'}
                  </td>
                  {comparison.scenarios.map((sc) => (
                    <td key={sc.id} className="mono" style={{ textAlign: 'right', padding: '7px 10px', whiteSpace: 'nowrap', lineHeight: 1.35 }}>
                      <div style={{ color: 'var(--status-info-text)', fontWeight: 600 }}>
                        {formatCurrency(sc.monthlyRevenue, locale)}
                      </div>
                      <div style={{ color: 'var(--text-muted)', fontSize: 10.5 }}>
                        -{formatCurrency(sc.monthlyExpenses, locale)}
                      </div>
                    </td>
                  ))}
                </tr>
                <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                  <td style={{ padding: '8px 10px', fontWeight: 700, color: 'var(--text-primary)', whiteSpace: 'nowrap' }}>
                    {isVi ? 'Biên Lãi Ròng Tháng' : 'Est. Monthly Profit Range'}
                  </td>
                  {comparison.scenarios.map((sc) => (
                    <td
                      key={sc.id}
                      className="mono"
                      style={{
                        textAlign: 'right',
                        padding: '8px 10px',
                        fontWeight: 700,
                        whiteSpace: 'nowrap',
                        color: sc.estimatedMonthlyProfit >= 0 ? 'var(--status-success-text)' : 'var(--status-danger-text)',
                      }}
                    >
                      <div>{formatSignedCurrency(sc.estimatedMonthlyProfit, locale)}</div>
                      <div style={{ fontSize: 10, fontWeight: 500, opacity: 0.9 }}>
                        {formatCurrencyRange(sc.ranges.monthlyProfitMin, sc.ranges.monthlyProfitMax, locale)}
                      </div>
                    </td>
                  ))}
                </tr>
                <tr style={{ background: 'var(--surface-secondary)', borderBottom: '1px solid var(--border-subtle)' }}>
                  <td style={{ padding: '7px 10px', color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
                    {isVi ? `Lãi Ròng Cả Kỳ (${simInput.horizonDays}ng)` : `Horizon Net Profit (${simInput.horizonDays}d)`}
                  </td>
                  {comparison.scenarios.map((sc) => (
                    <td
                      key={sc.id}
                      className="mono"
                      style={{
                        textAlign: 'right',
                        padding: '7px 10px',
                        fontWeight: 700,
                        whiteSpace: 'nowrap',
                        color: sc.netProfitOverHorizon >= 0 ? 'var(--status-success-text)' : 'var(--status-danger-text)',
                      }}
                    >
                      {formatSignedCurrency(sc.netProfitOverHorizon, locale)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td style={{ padding: '7px 10px', color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
                    {isVi ? 'Hòa vốn / Tiền mặt cuối kỳ' : 'Break-Even / Ending Cash'}
                  </td>
                  {comparison.scenarios.map((sc) => (
                    <td key={sc.id} className="mono" style={{ textAlign: 'right', padding: '7px 10px', color: 'var(--text-primary)', whiteSpace: 'nowrap' }}>
                      <span style={{ color: sc.breakEvenDays !== null ? 'var(--status-success-text)' : 'var(--status-warning-text)' }}>
                        {sc.breakEvenDays !== null ? `${sc.breakEvenDays}${isVi ? 'ng' : 'd'}` : `>${sc.input.horizonDays}${isVi ? 'ng' : 'd'}`}
                      </span>{' '}
                      • {formatSignedCurrency(sc.endingCashFlow, locale)}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>

          {/* Recommendation & Trade-off Explanation */}
          <div className="inset-panel" style={{ background: 'var(--surface-secondary)', border: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', gap: 7 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Sparkles size={14} color="var(--status-success-text)" />
              <strong style={{ fontSize: 12.5, color: 'var(--text-primary)' }}>
                {isVi ? comparison.recommendation.titleVi : comparison.recommendation.titleEn}
              </strong>
            </div>
            <div className="grid-2" style={{ gap: 10, fontSize: 11.5, color: 'var(--text-primary)' }}>
              <div>
                <div style={{ fontWeight: 700, color: 'var(--status-success-text)', marginBottom: 3 }}>
                  {isVi ? 'Vì sao phù hợp:' : 'Why this fits:'}
                </div>
                <ul style={{ margin: 0, paddingLeft: 16, lineHeight: 1.45 }}>
                  {(isVi ? comparison.recommendation.reasonsVi : comparison.recommendation.reasonsEn).map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </div>
              <div>
                <div style={{ fontWeight: 700, color: 'var(--status-warning-text)', marginBottom: 3 }}>
                  {isVi ? 'Rủi ro & Đánh đổi:' : 'Potential Downsides:'}
                </div>
                <ul style={{ margin: 0, paddingLeft: 16, lineHeight: 1.45 }}>
                  {(isVi ? comparison.recommendation.downsidesVi : comparison.recommendation.downsidesEn).map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </div>
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', lineHeight: 1.45 }}>
              <strong style={{ color: 'var(--text-secondary)' }}>{isVi ? 'Phương án thay thế:' : 'Alternative Strategies:'}</strong>{' '}
              {comparison.recommendation.alternatives
                .slice(0, 2)
                .map((a) => `${isVi ? a.labelVi : a.labelEn} (${isVi ? a.summaryVi : a.summaryEn})`)
                .join(' • ')}
            </div>
          </div>

        </div>

        {/* Explicit Confirmation Before Updating Live Product — Sticky Footer so Apply is always accessible */}
        <div
          style={{
            position: 'sticky',
            bottom: 0,
            zIndex: 4,
            padding: '11px 14px 13px',
            background: 'var(--surface-secondary)',
            borderTop: '1px solid var(--border-default)',
            boxShadow: '0 -6px 16px rgba(15, 23, 42, 0.08)',
            borderBottomLeftRadius: 11,
            borderBottomRightRadius: 11,
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
                <strong style={{ color: 'var(--status-success-text)' }}>
                  {isVi ? activeScenario.labelVi : activeScenario.labelEn}:
                </strong>{' '}
                {(isVi ? activeScenario.assumptionsVi : activeScenario.assumptionsEn)[0]}
              </div>
              {!confirmApplyOpen ? (
                <button
                  type="button"
                  data-testid="sim-apply-strategy-btn"
                  className="btn btn-dev-primary btn-sm"
                  onClick={() => setConfirmApplyOpen(true)}
                >
                  <TrendingUp size={13} />
                  {isVi ? 'Áp dụng Chiến lược Kinh doanh này' : 'Apply This Business Strategy'}
                </button>
              ) : null}
            </div>

            {confirmApplyOpen && (
              <div
                className="inset-panel"
                style={{
                  background: 'var(--status-warning-bg)',
                  border: '1px solid var(--status-warning-border)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                  fontSize: 11.5,
                  color: 'var(--text-primary)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 800, color: 'var(--status-warning-text)' }}>
                  <AlertCircle size={14} color="var(--status-warning-text)" />
                  <span>
                    {isVi
                      ? `Xác nhận cập nhật "${product.title}" theo ${activeScenario.labelVi}?`
                      : `Confirm applying ${activeScenario.labelEn} to "${product.title}"?`}
                  </span>
                </div>
                <div className="mono">
                  {isVi ? 'Hiện tại:' : 'Current:'} {comparison.historicalActuals.currentMonetizationModel} ({formatCurrency(comparison.historicalActuals.currentPricingUsd, locale)}) →{' '}
                  {isVi ? 'Đề xuất:' : 'Proposed:'} <strong>{activeScenario.input.monetizationModel} ({formatCurrency(activeScenario.input.priceUsd, locale)})</strong> •{' '}
                  {activeScenario.input.pricingTiersCount} {isVi ? 'bậc giá' : 'tiers'} • {isVi ? 'Mkt mục tiêu' : 'Target Mkt'} {formatCurrency(activeScenario.input.monthlyMarketingBudgetUsd, locale)}/{isVi ? 'th' : 'mo'}
                </div>
                <div style={{ color: 'var(--text-secondary)' }}>
                  {isVi
                    ? 'Hệ quả: Tỷ lệ chuyển đổi và doanh thu hàng ngày từ ngày mai sẽ tính theo mô hình mới; người dùng cũ có thể phản hồi qua đánh giá nếu giá quá cao.'
                    : 'Consequence: Future daily conversions and revenue calculations will adopt the new pricing and model; existing user sentiment reacts if pricing spikes.'}
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    type="button"
                    data-testid="sim-confirm-apply-btn"
                    className="btn btn-dev-primary btn-sm"
                    onClick={() => {
                      onApplyStrategy(product.productId, simInputToStrategyPatch(activeScenario.input));
                      setConfirmApplyOpen(false);
                    }}
                  >
                    <CheckCircle2 size={13} />
                    {isVi ? 'Xác nhận Áp dụng Live' : 'Confirm & Apply Live'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => setConfirmApplyOpen(false)}
                  >
                    {isVi ? 'Hủy' : 'Cancel'}
                  </button>
                </div>
              </div>
            )}
        </div>
        </>
      )}
    </div>
  );
}
