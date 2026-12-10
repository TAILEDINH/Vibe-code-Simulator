import { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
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
  buildDefaultBusinessSimInput,
  getEligibleMonetizationModelsForCategory,
  simInputToStrategyPatch,
} from '../core/products';
import { SkillId, SkillState } from '../types/game';

interface BusinessStrategySimulatorPanelProps {
  product: ProductRecord;
  skills: Record<SkillId, SkillState>;
  reputation: number;
  locale: 'vi' | 'en';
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

export function BusinessStrategySimulatorPanel({
  product,
  skills,
  reputation,
  locale,
  onApplyStrategy,
}: BusinessStrategySimulatorPanelProps) {
  const isVi = locale === 'vi';
  const [expanded, setExpanded] = useState(false);
  const defaultInput = useMemo(
    () => buildDefaultBusinessSimInput(product, skills, reputation),
    [product, skills, reputation]
  );
  const [simInput, setSimInput] = useState<BusinessSimulationInput>(defaultInput);
  const [uncertainty, setUncertainty] = useState<SimulationUncertaintyBand>('expected');
  const [selectedScenarioId, setSelectedScenarioId] = useState<string>('scenario_balanced');
  const [confirmApplyOpen, setConfirmApplyOpen] = useState(false);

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
    const clamped = Math.max(30, Math.min(97, nextRetPct));
    setSimInput((prev) => ({
      ...prev,
      expectedRetentionRatePct: clamped,
      expectedChurnRatePct: Math.round((100 - clamped) * 10) / 10,
    }));
  };

  return (
    <div
      className="card"
      style={{
        padding: 0,
        overflow: 'hidden',
        border: '1px solid rgba(15, 118, 110, 0.25)',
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
          gap: 10,
          padding: '10px 14px',
          background: 'rgba(240, 250, 248, 0.72)',
          border: 'none',
          cursor: 'pointer',
          textAlign: 'left',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          {expanded ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
          <Sliders size={14} color="var(--teal-dark)" />
          <strong style={{ fontSize: 13.5 }}>
            {isVi ? 'Bộ Mô phỏng Chiến lược Kinh doanh' : 'Business Strategy Simulator'}
          </strong>
          <span className="pill pill-teal mono" style={{ fontSize: 10.5 }}>
            {isVi ? 'Mô phỏng dự phóng' : 'What-If Projection'}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 11.5, color: 'var(--ink-secondary)' }}>
          <span className="mono">
            {isVi ? 'Đề xuất:' : 'Rec:'}{' '}
            <strong style={{ color: 'var(--teal-dark)' }}>
              ${recommendedScenario.ranges.monthlyProfitMin}–${recommendedScenario.ranges.monthlyProfitMax}/{isVi ? 'tháng' : 'mo'}
            </strong>
          </span>
        </div>
      </button>

      {expanded && (
        <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
          {/* Honest separation: Historical Actuals vs Simulated Projections */}
          <div className="grid-2" style={{ gap: 10 }}>
            <div className="inset-panel" style={{ background: '#f7faf9' }}>
              <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--teal-dark)', marginBottom: 4 }}>
                {isVi ? 'KẾT QUẢ THỰC TẾ ĐÃ GHI NHẬN (SỔ CÁI)' : 'OBSERVED HISTORICAL ACTUALS (LIVE LEDGER)'}
              </div>
              <div className="mono" style={{ fontSize: 11.5, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4 }}>
                <span>{isVi ? 'Mô hình hiện tại:' : 'Current Model:'} <strong>{comparison.historicalActuals.currentMonetizationModel}</strong></span>
                <span>{isVi ? 'Giá hiện tại:' : 'Live Price:'} <strong>${comparison.historicalActuals.currentPricingUsd}</strong></span>
                <span>{isVi ? 'Doanh thu/ngày:' : 'Live Daily Rev:'} <strong>${comparison.historicalActuals.currentDailyRevenue}</strong></span>
                <span>{isVi ? 'Doanh thu lũy kế:' : 'Lifetime Rev:'} <strong>${comparison.historicalActuals.lifetimeRevenue}</strong></span>
                <span>{isVi ? 'Người dùng HĐ:' : 'Active Users:'} <strong>{comparison.historicalActuals.currentActiveUsers}</strong></span>
                <span>{isVi ? 'Khách trả phí:' : 'Paying Users:'} <strong>{comparison.historicalActuals.currentPayingCustomers}</strong></span>
              </div>
            </div>

            <div className="inset-panel" style={{ background: '#fffaf0', borderColor: 'rgba(180,83,9,0.22)' }}>
              <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--amber-dark)', marginBottom: 4 }}>
                {isVi ? 'DỰ PHÓNG MÔ PHỎNG (KHÔNG TỰ ĐỘNG THAY ĐỔI LIVE)' : 'SIMULATED FUTURE PROJECTION (DOES NOT AUTO-APPLY)'}
              </div>
              <div style={{ fontSize: 11, color: 'var(--ink-secondary)', marginBottom: 6 }}>
                {isVi
                  ? 'Ước tính mang tính hỗ trợ ra quyết định dựa trên chất lượng, đánh giá người dùng và giả định thị trường.'
                  : 'Decision-support estimates only. Projections vary with acquisition, churn, product quality, and reviews.'}
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {(['conservative', 'expected', 'optimistic'] as SimulationUncertaintyBand[]).map((band) => (
                  <button
                    key={band}
                    type="button"
                    className={`btn btn-sm ${uncertainty === band ? 'btn-secondary' : 'btn-outline'}`}
                    onClick={() => setUncertainty(band)}
                  >
                    {band === 'conservative'
                      ? isVi ? 'Thận trọng' : 'Conservative'
                      : band === 'expected'
                      ? isVi ? 'Kỳ vọng' : 'Expected'
                      : isVi ? 'Lạc quan' : 'Optimistic'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Interactive Parameter Controls */}
          <div className="inset-panel" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <strong style={{ fontSize: 12.5 }}>
                {isVi ? 'Thông số Chiến lược Thử nghiệm' : 'Simulation Assumptions & Parameters'}
              </strong>
              <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                {([7, 30, 90, 180, 365] as SimulationHorizonDays[]).map((h) => (
                  <button
                    key={h}
                    type="button"
                    className={`btn btn-sm ${simInput.horizonDays === h ? 'btn-primary' : 'btn-outline'}`}
                    onClick={() => setSimInput((p) => ({ ...p, horizonDays: h }))}
                  >
                    {h}{isVi ? 'ng' : 'd'}
                  </button>
                ))}
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setSimInput(defaultInput)}
                >
                  {isVi ? 'Đặt lại' : 'Reset'}
                </button>
              </div>
            </div>

            <div className="grid-3" style={{ gap: 8 }}>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 11.5 }}>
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
                      priceUsd: nextModel === 'advertising' || nextModel === 'none' ? 0 : fallbackPrice,
                    }));
                  }}
                  style={{ padding: '5px 8px', borderRadius: 7, border: '1px solid var(--border-soft)' }}
                >
                  {eligibleModels.map((m) => (
                    <option key={m} value={m}>
                      {MODEL_LABELS[m][isVi ? 'vi' : 'en']}
                    </option>
                  ))}
                </select>
              </label>

              <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 11.5 }}>
                <strong>
                  {simInput.monetizationModel === 'advertising'
                    ? isVi ? 'eCPM Quảng cáo ($)' : 'Ad eCPM ($)'
                    : isVi ? 'Đơn giá / Giá gói ($)' : 'Price ($)'}
                </strong>
                <input
                  type="number"
                  min={0}
                  max={2500}
                  step={1}
                  value={simInput.monetizationModel === 'advertising' ? simInput.adEcpmUsd : simInput.priceUsd}
                  disabled={simInput.monetizationModel === 'none'}
                  onChange={(e) => {
                    const val = Math.max(0, Number(e.target.value) || 0);
                    setSimInput((p) =>
                      p.monetizationModel === 'advertising'
                        ? { ...p, adEcpmUsd: val }
                        : { ...p, priceUsd: val }
                    );
                  }}
                  style={{ padding: '5px 8px', borderRadius: 7, border: '1px solid var(--border-soft)' }}
                />
              </label>

              <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 11.5 }}>
                <strong>{isVi ? 'Ngân sách Marketing / tháng ($)' : 'Monthly Marketing Budget ($)'}</strong>
                <input
                  type="number"
                  min={0}
                  max={5000}
                  step={10}
                  value={simInput.monthlyMarketingBudgetUsd}
                  onChange={(e) =>
                    setSimInput((p) => ({
                      ...p,
                      monthlyMarketingBudgetUsd: Math.max(0, Number(e.target.value) || 0),
                    }))
                  }
                  style={{ padding: '5px 8px', borderRadius: 7, border: '1px solid var(--border-soft)' }}
                />
              </label>

              <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 11.5 }}>
                <strong>{isVi ? 'Tỷ lệ Chuyển đổi kỳ vọng (%)' : 'Expected Conversion (%)'}</strong>
                <input
                  type="number"
                  min={0.2}
                  max={35}
                  step={0.2}
                  value={simInput.expectedConversionRatePct}
                  onChange={(e) =>
                    setSimInput((p) => ({
                      ...p,
                      expectedConversionRatePct: Math.max(0.2, Math.min(35, Number(e.target.value) || 1)),
                    }))
                  }
                  style={{ padding: '5px 8px', borderRadius: 7, border: '1px solid var(--border-soft)' }}
                />
              </label>

              <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 11.5 }}>
                <strong>{isVi ? 'Tỷ lệ Giữ chân / tháng (%)' : 'Monthly Retention (%)'}</strong>
                <input
                  type="number"
                  min={30}
                  max={97}
                  step={1}
                  value={simInput.expectedRetentionRatePct}
                  onChange={(e) => handleRetentionChange(Number(e.target.value) || 75)}
                  style={{ padding: '5px 8px', borderRadius: 7, border: '1px solid var(--border-soft)' }}
                />
              </label>

              <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 11.5 }}>
                <strong>{isVi ? 'Chi phí CAC / Khách hàng ($)' : 'CAC / Acquired User ($)'}</strong>
                <input
                  type="number"
                  min={0.5}
                  max={250}
                  step={0.5}
                  value={simInput.customerAcquisitionCostUsd}
                  onChange={(e) =>
                    setSimInput((p) => ({
                      ...p,
                      customerAcquisitionCostUsd: Math.max(0.5, Number(e.target.value) || 1),
                    }))
                  }
                  style={{ padding: '5px 8px', borderRadius: 7, border: '1px solid var(--border-soft)' }}
                />
              </label>

              <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 11.5 }}>
                <strong>{isVi ? 'Số bậc giá (1–3 Tiers)' : 'Pricing Tiers (1–3)'}</strong>
                <input
                  type="number"
                  min={1}
                  max={3}
                  value={simInput.pricingTiersCount}
                  onChange={(e) =>
                    setSimInput((p) => ({
                      ...p,
                      pricingTiersCount: Math.max(1, Math.min(3, Number(e.target.value) || 1)),
                    }))
                  }
                  style={{ padding: '5px 8px', borderRadius: 7, border: '1px solid var(--border-soft)' }}
                />
              </label>

              <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 11.5 }}>
                <strong>{isVi ? 'Tỷ lệ Tính năng Miễn phí (%)' : 'Free Tier Share (%)'}</strong>
                <input
                  type="number"
                  min={0}
                  max={80}
                  step={5}
                  value={Math.round(simInput.freeFeatureRatio * 100)}
                  onChange={(e) =>
                    setSimInput((p) => ({
                      ...p,
                      freeFeatureRatio: Math.max(0, Math.min(0.8, (Number(e.target.value) || 0) / 100)),
                    }))
                  }
                  style={{ padding: '5px 8px', borderRadius: 7, border: '1px solid var(--border-soft)' }}
                />
              </label>

              <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 11.5 }}>
                <strong>{isVi ? 'Chi phí Hosting/Infra/Vận hành ($/tháng)' : 'Hosting + Infra + OpEx ($/mo)'}</strong>
                <input
                  type="number"
                  min={0}
                  max={5000}
                  step={5}
                  value={Math.round(simInput.monthlyHostingCostUsd + simInput.monthlyInfraCostUsd + simInput.monthlyOtherOpexUsd)}
                  onChange={(e) => {
                    const total = Math.max(0, Number(e.target.value) || 0);
                    const baseFixed = simInput.monthlyHostingCostUsd + simInput.monthlyInfraCostUsd;
                    setSimInput((p) => ({
                      ...p,
                      monthlyOtherOpexUsd: Math.max(0, Math.round(total - baseFixed)),
                    }));
                  }}
                  style={{ padding: '5px 8px', borderRadius: 7, border: '1px solid var(--border-soft)' }}
                />
              </label>
            </div>
          </div>

          {/* Side-by-Side Scenario Comparison Table */}
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11.5 }}>
              <thead>
                <tr style={{ background: 'var(--bg-tint)', borderBottom: '1px solid var(--border-soft)' }}>
                  <th style={{ textAlign: 'left', padding: '7px 8px' }}>{isVi ? 'Chỉ số Dự phóng' : 'Projected Metric'}</th>
                  {comparison.scenarios.map((sc) => {
                    const isRec = sc.id === comparison.recommendation.recommendedScenarioId;
                    const isSel = sc.id === activeScenario.id;
                    return (
                      <th key={sc.id} style={{ textAlign: 'right', padding: '7px 8px' }}>
                        <button
                          type="button"
                          onClick={() => setSelectedScenarioId(sc.id)}
                          style={{
                            border: 'none',
                            background: isSel ? 'var(--teal-soft)' : 'transparent',
                            borderRadius: 6,
                            padding: '3px 6px',
                            cursor: 'pointer',
                            fontWeight: 800,
                            color: isRec ? 'var(--teal-dark)' : 'var(--ink-primary)',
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
                <tr>
                  <td style={{ padding: '6px 8px', fontWeight: 700 }}>{isVi ? 'Mô hình / Giá' : 'Model / Price'}</td>
                  {comparison.scenarios.map((sc) => (
                    <td key={sc.id} className="mono" style={{ textAlign: 'right', padding: '6px 8px' }}>
                      {sc.input.monetizationModel} (${sc.input.priceUsd})
                    </td>
                  ))}
                </tr>
                <tr style={{ background: 'rgba(0,0,0,0.015)' }}>
                  <td style={{ padding: '6px 8px' }}>{isVi ? 'Khách trả phí dự kiến' : 'Est. Paying Users'}</td>
                  {comparison.scenarios.map((sc) => (
                    <td key={sc.id} className="mono" style={{ textAlign: 'right', padding: '6px 8px' }}>
                      {sc.projectedPayingUsers} ({sc.projectedActiveUsers} {isVi ? 'HĐ' : 'act'})
                    </td>
                  ))}
                </tr>
                <tr>
                  <td style={{ padding: '6px 8px' }}>{isVi ? 'Doanh thu Ngày / Tuần' : 'Daily / Weekly Rev'}</td>
                  {comparison.scenarios.map((sc) => (
                    <td key={sc.id} className="mono" style={{ textAlign: 'right', padding: '6px 8px' }}>
                      ${sc.dailyRevenue} / ${sc.weeklyRevenue}
                    </td>
                  ))}
                </tr>
                <tr style={{ background: 'rgba(0,0,0,0.015)' }}>
                  <td style={{ padding: '6px 8px' }}>{isVi ? 'Chi phí / tháng (gồm Mkt)' : 'Monthly Expenses'}</td>
                  {comparison.scenarios.map((sc) => (
                    <td key={sc.id} className="mono" style={{ textAlign: 'right', padding: '6px 8px' }}>
                      ${sc.monthlyExpenses}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td style={{ padding: '6px 8px', fontWeight: 700 }}>{isVi ? 'Biên Lãi Ròng Tháng (Thận trọng–Lạc quan)' : 'Est. Monthly Profit Range'}</td>
                  {comparison.scenarios.map((sc) => (
                    <td
                      key={sc.id}
                      className="mono"
                      style={{
                        textAlign: 'right',
                        padding: '6px 8px',
                        fontWeight: 700,
                        color: sc.estimatedMonthlyProfit >= 0 ? 'var(--teal-dark)' : '#a52828',
                      }}
                    >
                      ${sc.ranges.monthlyProfitMin}–${sc.ranges.monthlyProfitMax}
                    </td>
                  ))}
                </tr>
                <tr style={{ background: 'rgba(0,0,0,0.015)' }}>
                  <td style={{ padding: '6px 8px' }}>{isVi ? 'Hòa vốn Ước tính / Tiền mặt cuối kỳ' : 'Break-Even / Ending Cash Flow'}</td>
                  {comparison.scenarios.map((sc) => (
                    <td key={sc.id} className="mono" style={{ textAlign: 'right', padding: '6px 8px' }}>
                      {sc.breakEvenDays !== null ? `${sc.breakEvenDays}d` : `>${sc.input.horizonDays}d`} • ${sc.endingCashFlow}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>

          {/* Recommendation & Trade-off Explanation */}
          <div className="inset-panel" style={{ background: '#f4fbf9', display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Sparkles size={14} color="var(--teal-dark)" />
              <strong style={{ fontSize: 12.5 }}>
                {isVi ? comparison.recommendation.titleVi : comparison.recommendation.titleEn}
              </strong>
            </div>
            <div className="grid-2" style={{ gap: 8, fontSize: 11.5 }}>
              <div>
                <div style={{ fontWeight: 700, color: 'var(--teal-dark)', marginBottom: 2 }}>
                  {isVi ? 'Vì sao phù hợp:' : 'Why this fits:'}
                </div>
                <ul style={{ margin: 0, paddingLeft: 16 }}>
                  {(isVi ? comparison.recommendation.reasonsVi : comparison.recommendation.reasonsEn).map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </div>
              <div>
                <div style={{ fontWeight: 700, color: 'var(--amber-dark)', marginBottom: 2 }}>
                  {isVi ? 'Rủi ro & Đánh đổi:' : 'Potential Downsides:'}
                </div>
                <ul style={{ margin: 0, paddingLeft: 16 }}>
                  {(isVi ? comparison.recommendation.downsidesVi : comparison.recommendation.downsidesEn).map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </div>
            </div>
            <div style={{ fontSize: 11, color: 'var(--ink-secondary)' }}>
              <strong>{isVi ? 'Phương án thay thế:' : 'Alternative Strategies:'}</strong>{' '}
              {comparison.recommendation.alternatives
                .slice(0, 2)
                .map((a) => `${isVi ? a.labelVi : a.labelEn} (${isVi ? a.summaryVi : a.summaryEn})`)
                .join(' • ')}
            </div>
          </div>

          {/* Explicit Confirmation Before Updating Live Product */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <div style={{ fontSize: 11, color: 'var(--ink-secondary)' }}>
              {(isVi ? activeScenario.assumptionsVi : activeScenario.assumptionsEn)[0]}
            </div>
            {!confirmApplyOpen ? (
              <button
                type="button"
                className="btn btn-primary btn-sm"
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
                background: '#fff9ec',
                border: '1px solid var(--amber-dark)',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
                fontSize: 11.5,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 800 }}>
                <AlertCircle size={14} color="#a55b00" />
                <span>
                  {isVi
                    ? `Xác nhận cập nhật "${product.title}" theo ${activeScenario.labelVi}?`
                    : `Confirm applying ${activeScenario.labelEn} to "${product.title}"?`}
                </span>
              </div>
              <div className="mono">
                {isVi ? 'Hiện tại:' : 'Current:'} {comparison.historicalActuals.currentMonetizationModel} (${comparison.historicalActuals.currentPricingUsd}) →{' '}
                {isVi ? 'Đề xuất:' : 'Proposed:'} <strong>{activeScenario.input.monetizationModel} (${activeScenario.input.priceUsd})</strong> •{' '}
                {activeScenario.input.pricingTiersCount} {isVi ? 'bậc giá' : 'tiers'} • {isVi ? 'Mkt mục tiêu' : 'Target Mkt'} ${activeScenario.input.monthlyMarketingBudgetUsd}/{isVi ? 'th' : 'mo'}
              </div>
              <div style={{ color: 'var(--ink-secondary)' }}>
                {isVi
                  ? 'Hệ quả: Tỷ lệ chuyển đổi và doanh thu hàng ngày từ ngày mai sẽ tính theo mô hình mới; người dùng cũ có thể phản hồi qua đánh giá nếu giá quá cao.'
                  : 'Consequence: Future daily conversions and revenue calculations will adopt the new pricing and model; existing user sentiment reacts if pricing spikes.'}
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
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
      )}
    </div>
  );
}
