import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  FileSpreadsheet,
  Landmark,
  Lock,
  Newspaper,
  Scale,
  ShieldCheck,
  Wallet,
  XCircle,
} from 'lucide-react';
import {
  BANK_INSTITUTIONAL_PROFILES,
  DEFAULT_BANK_DEFINITIONS,
  appraiseProductCollateral,
  buildLoanAmortizationSchedule,
  compareBanksForRequest,
  evaluateLoanUnderwriting,
  getBorrowerCreditTierLabel,
  getCompanyMonthlyRevenueUsd,
  getRelevantBankNews,
  getWorldStageIndex,
} from '../core/economy';
import type { BankTierId, InterestRateType, LoanProductType } from '../core/economy/types';
import { formatCurrency, formatExactCurrency } from '../i18n/format';
import { isVietnameseLocale } from '../i18n/locales';
import type { GameState } from '../types/game';
import {
  BankBorrowingCostChart,
  BankCapacityComparisonChart,
  BankRateComparisonChart,
  LoanPrincipalTrendChart,
  LoanRepaymentBreakdownChart,
} from './BankingCharts';
import { BankBuildingIllustration, BankEmblemIcon } from './BankVisuals';

type BankSubTab = 'directory' | 'compare' | 'offers' | 'loans' | 'collateral';

interface BankingPanelProps {
  state: GameState;
  onApplyLoan: (params: {
    bankId: BankTierId;
    productType: LoanProductType;
    principalUsd: number;
    rateType: InterestRateType;
    termMonths: number;
    collateralAssetIds?: string[];
  }) => void;
  onRepayLoan: (loanId: string, amountUsd: number) => void;
}

export function BankingPanel({ state, onApplyLoan, onRepayLoan }: BankingPanelProps) {
  const isVi = isVietnameseLocale(state.locale);
  const banking = state.economy?.banking;

  const [subTab, setSubTab] = useState<BankSubTab>('directory');
  const [profileBankId, setProfileBankId] = useState<BankTierId | null>(null);
  const [bankId, setBankId] = useState<BankTierId>('town_bank');
  const [productType, setProductType] = useState<LoanProductType>('standard_business');
  const [rateType, setRateType] = useState<InterestRateType>('fixed');
  const [principalUsd, setPrincipalUsd] = useState<number>(2000);
  const [termMonths, setTermMonths] = useState<number>(12);
  const [selectedCollateralId, setSelectedCollateralId] = useState<string>('');
  const [selectedLoanId, setSelectedLoanId] = useState<string | null>(null);

  const stageIndex = getWorldStageIndex(state.worldStage);
  const monthlyRevenueUsd = useMemo(() => getCompanyMonthlyRevenueUsd(state), [state]);

  const comparisonRows = useMemo(
    () =>
      compareBanksForRequest({
        state,
        productType,
        principalUsd,
        termMonths,
        collateralAssetIds:
          productType === 'asset_backed' && selectedCollateralId ? [selectedCollateralId] : [],
      }),
    [state, productType, principalUsd, termMonths, selectedCollateralId]
  );

  const relevantNews = useMemo(() => getRelevantBankNews(state), [state]);

  const selectedProfileNews = useMemo(
    () => (profileBankId ? getRelevantBankNews(state, profileBankId) : []),
    [state, profileBankId]
  );

  const activeLoanList = banking?.loans.filter((l) => l.status === 'active') ?? [];
  const allLoans = banking?.loans ?? [];
  const inspectedLoan =
    allLoans.find((l) => l.id === selectedLoanId) ?? activeLoanList[0] ?? allLoans[0] ?? null;

  const inspectedSchedule = useMemo(
    () => (inspectedLoan ? buildLoanAmortizationSchedule(inspectedLoan) : null),
    [inspectedLoan]
  );

  if (!banking) return null;

  const creditTier = getBorrowerCreditTierLabel(banking.creditScore);
  const totalDebtUsd = activeLoanList.reduce(
    (s, l) => s + l.remainingPrincipalUsd + l.accruedInterestUsd + l.lateFeesUsd,
    0
  );
  const totalAvailableCollateralUsd = (state.productRegistry ?? []).reduce((sum, p) => {
    const assetId = `product:${p.productId}`;
    const reg = banking.collateralRegistry[assetId];
    if (reg?.status === 'pledged' || reg?.status === 'foreclosed') return sum;
    return sum + appraiseProductCollateral({ product: p, currentDay: state.calendar.totalDaysElapsed }).appraisedValueUsd;
  }, 0);

  const bank = banking.banks[bankId];
  const decision = evaluateLoanUnderwriting({
    banking,
    bankId,
    productType,
    requestedPrincipalUsd: principalUsd,
    rateType,
    difficulty: state.difficulty ?? 'normal',
    worldStageIndex: stageIndex,
    reputation: state.reputation,
    moneyUsd: state.money,
    monthlyRevenueUsd,
    taxArrearsUsd: state.economy?.tax.outstandingTaxPayableUsd ?? 0,
    collateralAssetIds:
      productType === 'asset_backed' && selectedCollateralId ? [selectedCollateralId] : [],
    products: state.productRegistry,
    currentDay: state.calendar.totalDaysElapsed,
  });

  const subTabs: Array<{ id: BankSubTab; label: string; icon: typeof Landmark }> = [
    { id: 'directory', label: isVi ? 'Danh bạ Ngân hàng' : 'Bank Directory', icon: Landmark },
    { id: 'compare', label: isVi ? 'So sánh Ngân hàng' : 'Compare Banks', icon: Scale },
    { id: 'offers', label: isVi ? 'Đăng ký Gói vay' : 'Loan Offers', icon: Building2 },
    { id: 'loans', label: `${isVi ? 'Khoản vay' : 'Active Loans'} (${activeLoanList.length})`, icon: FileSpreadsheet },
    { id: 'collateral', label: isVi ? 'Tài sản Thế chấp' : 'Collateral', icon: Lock },
  ];

  const openLoanOfferForBank = (id: BankTierId) => {
    setBankId(id);
    setSubTab('offers');
  };

  const profileBank = profileBankId ? banking.banks[profileBankId] : null;
  const profileMeta = profileBankId ? BANK_INSTITUTIONAL_PROFILES[profileBankId] : null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }} data-testid="banking-panel">
      {/* Summary Strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 8 }}>
        <div className="inset-panel" style={{ borderLeft: '3px solid #06b6d4' }}>
          <div style={{ fontSize: 10.5, color: 'var(--ink-muted)' }}>{isVi ? 'Lãi suất cơ bản' : 'Market Base Rate'}</div>
          <div className="mono" style={{ fontSize: 16, fontWeight: 900, color: '#06b6d4' }}>
            {(banking.marketBaseRateAnnual * 100).toFixed(2)}%
          </div>
          <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>
            {relevantNews.length > 0
              ? `${relevantNews.length} ${isVi ? 'tin tài chính' : 'banking news'}`
              : isVi ? 'Ổn định' : 'Stable'}
          </div>
        </div>
        <div className="inset-panel" style={{ borderLeft: '3px solid #10b981' }}>
          <div style={{ fontSize: 10.5, color: 'var(--ink-muted)' }}>{isVi ? 'Điểm tín dụng' : 'Credit Score'}</div>
          <div className="mono" style={{ fontSize: 16, fontWeight: 900 }}>
            {banking.creditScore}{' '}
            <span style={{ fontSize: 10.5, color: creditTier.tone === 'emerald' ? '#10b981' : creditTier.tone === 'cyan' ? '#06b6d4' : creditTier.tone === 'amber' ? '#f59e0b' : '#ef4444' }}>
              {isVi ? creditTier.labelVi : creditTier.labelEn}
            </span>
          </div>
          <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>
            {isVi ? `Cấp thế giới: ${stageIndex} · Uy tín: ${state.reputation}` : `World Stage: ${stageIndex} · Rep: ${state.reputation}`}
          </div>
        </div>
        <div className="inset-panel" style={{ borderLeft: '3px solid #f59e0b' }}>
          <div style={{ fontSize: 10.5, color: 'var(--ink-muted)' }}>{isVi ? 'Tổng dư nợ hiện tại' : 'Active Debt Total'}</div>
          <div className="mono" style={{ fontSize: 16, fontWeight: 900, color: totalDebtUsd > 0 ? '#f59e0b' : 'var(--text-primary)' }} title={formatExactCurrency(totalDebtUsd, state.locale)}>
            {formatCurrency(totalDebtUsd, state.locale)}
          </div>
          <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>
            {activeLoanList.length} {isVi ? 'khoản vay đang mở' : 'active contracts'}
          </div>
        </div>
        <div className="inset-panel" style={{ borderLeft: '3px solid #8b5cf6' }}>
          <div style={{ fontSize: 10.5, color: 'var(--ink-muted)' }}>{isVi ? 'Tài sản thế chấp khả dụng' : 'Available Collateral'}</div>
          <div className="mono" style={{ fontSize: 16, fontWeight: 900, color: '#8b5cf6' }} title={formatExactCurrency(totalAvailableCollateralUsd, state.locale)}>
            {formatCurrency(totalAvailableCollateralUsd, state.locale)}
          </div>
          <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>
            {isVi ? 'Định giá từ MRR sản phẩm' : 'Appraised from product MRR'}
          </div>
        </div>
      </div>

      {/* Sub-tab Navigation */}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {subTabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            data-testid={`bank-subtab-${id}`}
            className={`btn btn-xs ${subTab === id ? 'btn-dev-primary' : 'btn-outline'}`}
            onClick={() => {
              setSubTab(id);
              if (id !== 'directory') setProfileBankId(null);
            }}
          >
            <Icon size={12} />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* BANK DIRECTORY / FULL BANK PROFILE */}
      {subTab === 'directory' && (
        profileBank && profileMeta ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <button type="button" className="btn btn-outline btn-xs" onClick={() => setProfileBankId(null)}>
                <ArrowLeft size={12} /> {isVi ? 'Quay lại danh bạ' : 'Back to Directory'}
              </button>
              <button type="button" className="btn btn-primary btn-xs" onClick={() => openLoanOfferForBank(profileBank.id)}>
                {isVi ? 'Cấu hình khoản vay tại đây' : 'Configure Loan Here'}
              </button>
            </div>

            <div className="inset-panel" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 14, alignItems: 'center' }}>
              <BankBuildingIllustration bankId={profileBank.id} height={150} />
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <BankEmblemIcon bankId={profileBank.id} size={36} />
                  <div>
                    <div style={{ fontSize: 16, fontWeight: 900, color: 'var(--text-primary)' }}>
                      {isVi ? profileBank.nameVi : profileBank.nameEn}
                    </div>
                    <div style={{ fontSize: 11, color: profileMeta.accentColor, fontWeight: 700 }}>
                      {isVi ? profileMeta.tierLabelVi : profileMeta.tierLabelEn} · {isVi ? `Thành lập ${profileMeta.foundedYear}` : `Est. ${profileMeta.foundedYear}`}
                    </div>
                  </div>
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                  {isVi ? profileMeta.taglineVi : profileMeta.taglineEn}
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                  {isVi ? `Trụ sở: ${profileMeta.headquartersVi}` : `HQ: ${profileMeta.headquartersEn}`} · {isVi ? `Trọng tâm: ${profileMeta.focusVi}` : `Focus: ${profileMeta.focusEn}`}
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', fontSize: 11 }}>
                  <span className="pill">LTV max: {Math.round(profileBank.maxLtvRatio * 100)}%</span>
                  <span className="pill">Spread: +{(profileBank.baseSpreadBps / 100).toFixed(2)}%</span>
                  <span className="pill" style={{ color: profileBank.financialCondition === 'strong' ? '#10b981' : profileBank.financialCondition === 'stable' ? '#06b6d4' : '#f59e0b' }}>
                    {profileBank.financialCondition.toUpperCase()}
                  </span>
                </div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 10 }}>
              <div className="inset-panel" style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 11.5 }}>
                <strong>{isVi ? 'Năng lực Cho vay & Công thức Lãi suất' : 'Lending Capacity & Rate Formula'}</strong>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-muted)' }}>{isVi ? 'Tổng vốn cho vay' : 'Total Lending Capital'}</span>
                  <span className="mono" style={{ fontWeight: 700 }}>{formatCurrency(profileBank.lendingCapitalUsd, state.locale)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-muted)' }}>{isVi ? 'Vốn khả dụng' : 'Available Pool'}</span>
                  <span className="mono" style={{ fontWeight: 700, color: '#10b981' }}>{formatCurrency(profileBank.availablePoolUsd, state.locale)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-muted)' }}>{isVi ? 'Hạn mức vay thường' : 'Max Standard Loan'}</span>
                  <span className="mono">{formatCurrency(profileBank.maxStandardLoanUsd, state.locale)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-muted)' }}>{isVi ? 'Hạn mức vay thế chấp' : 'Max Asset-Backed Loan'}</span>
                  <span className="mono">{formatCurrency(profileBank.maxAssetBackedLoanUsd, state.locale)}</span>
                </div>
                <div style={{ marginTop: 4, padding: '6px 8px', borderRadius: 6, background: 'rgba(6,182,212,0.08)', fontSize: 10.5 }}>
                  <strong>{isVi ? 'Công thức lãi suất:' : 'Rate Formula:'}</strong>{' '}
                  {isVi ? 'Lãi cơ bản + Biên ngân hàng + Phụ phí rủi ro tín dụng (+0.75% nếu Cố định)' : 'Base Rate + Bank Spread + Credit Risk Premium (+0.75% Fixed)'}
                </div>
              </div>

              <div className="inset-panel" style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 11.5 }}>
                <strong>{isVi ? 'Điều kiện Phê duyệt Tín dụng' : 'Eligibility Checklist'}</strong>
                {[
                  {
                    ok: stageIndex >= profileBank.requiredWorldStageIndex,
                    label: isVi ? `Cấp thế giới ≥ ${profileBank.requiredWorldStageIndex}` : `World Stage ≥ ${profileBank.requiredWorldStageIndex}`,
                    val: `${stageIndex}`,
                  },
                  {
                    ok: state.reputation >= profileBank.requiredReputation,
                    label: isVi ? `Uy tín ≥ ${profileBank.requiredReputation}` : `Reputation ≥ ${profileBank.requiredReputation}`,
                    val: `${state.reputation}`,
                  },
                  {
                    ok: banking.creditScore >= profileBank.minCreditScore,
                    label: isVi ? `Điểm tín dụng ≥ ${profileBank.minCreditScore}` : `Credit Score ≥ ${profileBank.minCreditScore}`,
                    val: `${banking.creditScore}`,
                  },
                ].map((item, i) => (
                  <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      {item.ok ? <CheckCircle2 size={13} color="#10b981" /> : <XCircle size={13} color="#ef4444" />}
                      {item.label}
                    </span>
                    <span className="mono" style={{ color: item.ok ? '#10b981' : '#ef4444' }}>{item.val}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="inset-panel" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 800 }}>
                <Newspaper size={14} color="#06b6d4" />
                {isVi ? 'Tin tức Tài chính ảnh hưởng Ngân hàng' : 'Relevant Financial & Rate News'}
              </div>
              {selectedProfileNews.length === 0 ? (
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                  {isVi ? 'Chưa có tin tức tài chính nổi bật nào ảnh hưởng trực tiếp.' : 'No active banking or interest-rate news events yet.'}
                </div>
              ) : (
                selectedProfileNews.slice(0, 4).map((ev) => (
                  <div key={ev.id} style={{ fontSize: 11, padding: '6px 8px', borderRadius: 6, background: 'rgba(148,163,184,0.08)' }}>
                    <strong>{isVi ? ev.headlineVi : ev.headlineEn}</strong>
                    <div style={{ color: 'var(--text-muted)', marginTop: 2 }}>{isVi ? `Ngày ${ev.publishedDay}` : `Day ${ev.publishedDay}`} · {ev.sourceName}</div>
                  </div>
                ))
              )}
            </div>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
            {comparisonRows.map((row) => {
              const b = row.bank;
              const p = row.profile;
              const availPct = b.lendingCapitalUsd > 0 ? Math.round((b.availablePoolUsd / b.lendingCapitalUsd) * 100) : 0;
              return (
                <div
                  key={b.id}
                  data-testid={`bank-card-${b.id}`}
                  className="inset-panel"
                  style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: 10 }}
                >
                  <BankBuildingIllustration bankId={b.id} height={92} />
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <BankEmblemIcon bankId={b.id} size={26} />
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 12.5, fontWeight: 800, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {isVi ? b.nameVi : b.nameEn}
                      </div>
                      <div style={{ fontSize: 10, color: p.accentColor, fontWeight: 700 }}>
                        {isVi ? p.tierLabelVi : p.tierLabelEn}
                      </div>
                    </div>
                  </div>

                  <div style={{ fontSize: 10.5, color: 'var(--text-secondary)', minHeight: 28 }}>
                    {isVi ? p.focusVi : p.focusEn}
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 10.5 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-muted)' }}>{isVi ? 'Khả dụng' : 'Pool'}</span>
                      <span className="mono" style={{ fontWeight: 700 }}>{formatCurrency(b.availablePoolUsd, state.locale)}</span>
                    </div>
                    <div style={{ height: 5, borderRadius: 99, background: 'rgba(148,163,184,0.18)', overflow: 'hidden' }}>
                      <div style={{ width: `${availPct}%`, height: '100%', background: p.accentColor }} />
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 2 }}>
                      <span style={{ color: 'var(--text-muted)' }}>{isVi ? 'Lãi tham khảo' : 'Indicative'}</span>
                      <span className="mono" style={{ fontWeight: 700 }}>
                        {(row.floatingDecision.offeredAnnualRate * 100).toFixed(2)}%–{(row.fixedDecision.offeredAnnualRate * 100).toFixed(2)}%
                      </span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-muted)' }}>{isVi ? 'Yêu cầu' : 'Req.'}</span>
                      <span className="mono" style={{ color: row.eligibleForRequest ? '#10b981' : '#f59e0b' }}>
                        S{b.requiredWorldStageIndex} · R{b.requiredReputation} · C{b.minCreditScore}
                      </span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 6, marginTop: 'auto' }}>
                    <button
                      type="button"
                      className="btn btn-outline btn-xs"
                      style={{ flex: 1 }}
                      onClick={() => setProfileBankId(b.id)}
                    >
                      {isVi ? 'Hồ sơ' : 'Profile'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-dev-primary btn-xs"
                      style={{ flex: 1 }}
                      onClick={() => openLoanOfferForBank(b.id)}
                    >
                      {isVi ? 'Vay' : 'Loan'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )
      )}

      {/* COMPARE BANKS TAB */}
      {subTab === 'compare' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="inset-panel" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <span style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-secondary)' }}>
              {isVi ? 'Điều kiện so sánh tương đương:' : 'Equivalent Comparison Terms:'}
            </span>
            <select
              value={productType}
              onChange={(e) => setProductType(e.target.value as LoanProductType)}
              className="menu-text-input"
              style={{ fontSize: 11, padding: '4px 8px' }}
            >
              <option value="standard_business">{isVi ? 'Vay Doanh nghiệp' : 'Standard Business'}</option>
              <option value="asset_backed">{isVi ? 'Vay Thế chấp' : 'Asset-Backed'}</option>
            </select>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <input
                type="number"
                min={500}
                step={500}
                value={principalUsd}
                onChange={(e) => setPrincipalUsd(Math.max(500, Number(e.target.value) || 500))}
                className="menu-text-input mono"
                style={{ width: 110, fontSize: 11, padding: '4px 8px' }}
              />
              <span style={{ fontSize: 10.5, color: 'var(--text-muted)', fontWeight: 700 }}>USD</span>
            </div>
            <select
              value={termMonths}
              onChange={(e) => setTermMonths(Number(e.target.value))}
              className="menu-text-input"
              style={{ fontSize: 11, padding: '4px 8px' }}
            >
              {[6, 12, 24, 36].map((m) => (
                <option key={m} value={m}>{m} {isVi ? 'tháng' : 'mo'}</option>
              ))}
            </select>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 10 }}>
            <BankRateComparisonChart
              rows={comparisonRows}
              title={isVi ? 'So sánh Lãi suất (Cố định vs Thả nổi)' : 'Interest Rate Comparison (Fixed vs Floating)'}
              isVi={isVi}
            />
            <BankCapacityComparisonChart
              rows={comparisonRows}
              title={isVi ? 'So sánh Năng lực Cho vay' : 'Lending Capacity Comparison'}
              locale={state.locale}
              isVi={isVi}
            />
          </div>

          <BankBorrowingCostChart
            rows={comparisonRows}
            principalUsd={principalUsd}
            title={isVi ? `Tổng Chi phí Vay cho ${formatCurrency(principalUsd, state.locale)} / ${termMonths} tháng` : `Total Borrowing Cost for ${formatCurrency(principalUsd, state.locale)} / ${termMonths} mo`}
            locale={state.locale}
            isVi={isVi}
          />

          <div className="inset-panel" style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11.5 }}>
              <thead>
                <tr style={{ textAlign: 'left', color: 'var(--text-muted)', borderBottom: '1px solid var(--border-subtle)' }}>
                  <th style={{ padding: '6px 8px' }}>{isVi ? 'Ngân hàng' : 'Bank'}</th>
                  <th style={{ padding: '6px 8px', textAlign: 'right' }}>{isVi ? 'Lãi Cố định' : 'Fixed Rate'}</th>
                  <th style={{ padding: '6px 8px', textAlign: 'right' }}>{isVi ? 'Lãi Thả nổi' : 'Floating Rate'}</th>
                  <th style={{ padding: '6px 8px', textAlign: 'right' }}>{isVi ? 'Trả/tháng (CĐ)' : 'Monthly (Fix)'}</th>
                  <th style={{ padding: '6px 8px', textAlign: 'right' }}>{isVi ? 'Hạn mức tối đa' : 'Max Eligible'}</th>
                  <th style={{ padding: '6px 8px' }}>{isVi ? 'Trạng thái' : 'Eligibility'}</th>
                </tr>
              </thead>
              <tbody>
                {comparisonRows.map((r) => (
                  <tr key={r.bank.id} style={{ borderBottom: '1px solid rgba(148,163,184,0.12)' }}>
                    <td style={{ padding: '6px 8px', fontWeight: 700 }}>
                      {isVi ? r.bank.nameVi : r.bank.nameEn}
                    </td>
                    <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>
                      {(r.fixedDecision.offeredAnnualRate * 100).toFixed(2)}%
                    </td>
                    <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>
                      {(r.floatingDecision.offeredAnnualRate * 100).toFixed(2)}%
                    </td>
                    <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>
                      {r.fixedMonthlyInstallmentUsd !== null ? formatCurrency(r.fixedMonthlyInstallmentUsd, state.locale) : '—'}
                    </td>
                    <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>
                      {formatCurrency(r.fixedDecision.maxEligibleAmountUsd, state.locale)}
                    </td>
                    <td style={{ padding: '6px 8px', color: r.eligibleForRequest ? '#10b981' : '#ef4444', fontSize: 10.5 }}>
                      {r.eligibleForRequest
                        ? (isVi ? 'Đủ điều kiện' : 'Eligible')
                        : (isVi ? r.blockingReasonVi : r.blockingReasonEn)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* LOAN OFFERS TAB */}
      {subTab === 'offers' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {DEFAULT_BANK_DEFINITIONS.map((b) => {
              const inst = banking.banks[b.id];
              return (
                <button
                  key={b.id}
                  type="button"
                  className={`btn btn-xs ${bankId === b.id ? 'btn-dev-primary' : 'btn-outline'}`}
                  onClick={() => setBankId(b.id)}
                >
                  <BankEmblemIcon bankId={b.id} size={16} />
                  <span>{isVi ? inst.nameVi : inst.nameEn}</span>
                </button>
              );
            })}
          </div>

          <div className="inset-panel" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className={`btn btn-xs ${productType === 'standard_business' ? 'btn-dev-primary' : 'btn-outline'}`}
                  onClick={() => setProductType('standard_business')}
                >
                  <Building2 size={12} /> {isVi ? 'Vay Doanh nghiệp' : 'Standard Business Loan'}
                </button>
                <button
                  type="button"
                  className={`btn btn-xs ${productType === 'asset_backed' ? 'btn-dev-primary' : 'btn-outline'}`}
                  onClick={() => setProductType('asset_backed')}
                >
                  <ShieldCheck size={12} /> {isVi ? 'Vay Thế chấp Tài sản' : 'Asset-Backed Loan'}
                </button>
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  type="button"
                  className={`btn btn-xs ${rateType === 'fixed' ? 'btn-dev-primary' : 'btn-outline'}`}
                  onClick={() => setRateType('fixed')}
                >
                  {isVi ? 'Lãi Cố định' : 'Fixed Rate'}
                </button>
                <button
                  type="button"
                  className={`btn btn-xs ${rateType === 'floating' ? 'btn-dev-primary' : 'btn-outline'}`}
                  onClick={() => setRateType('floating')}
                >
                  {isVi ? 'Lãi Thả nổi' : 'Floating Rate'}
                </button>
              </div>
            </div>

            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
              {rateType === 'fixed'
                ? (isVi ? 'Lãi suất Cố định được khóa suốt kỳ hạn vay — tin tức biến động lãi suất thị trường sẽ KHÔNG làm đổi lãi khoản vay này.' : 'Fixed Rate locks your annual rate for the entire term — future base-rate news will NOT alter this loan.')
                : (isVi ? 'Lãi suất Thả nổi điều chỉnh định kỳ mỗi 30 ngày theo lãi suất cơ bản thị trường mới nhất.' : 'Floating Rate resets every 30 simulated days to reflect the latest market base rate.')}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <input
                  type="number"
                  min={500}
                  step={500}
                  value={principalUsd}
                  onChange={(e) => setPrincipalUsd(Math.max(0, Number(e.target.value) || 0))}
                  className="menu-text-input mono"
                  style={{ flex: 1, padding: '6px 8px', fontSize: 12 }}
                />
                <span style={{ fontSize: 10.5, color: 'var(--text-muted)', fontWeight: 700 }}>USD</span>
              </div>
              <select
                value={termMonths}
                onChange={(e) => setTermMonths(Number(e.target.value))}
                className="menu-text-input"
                style={{ padding: '6px 8px', fontSize: 12 }}
              >
                {[6, 12, 24, 36].map((m) => (
                  <option key={m} value={m}>{m} {isVi ? 'tháng' : 'months'}</option>
                ))}
              </select>
              {productType === 'asset_backed' && (
                <select
                  value={selectedCollateralId}
                  onChange={(e) => setSelectedCollateralId(e.target.value)}
                  className="menu-text-input"
                  style={{ padding: '6px 8px', fontSize: 12 }}
                >
                  <option value="">{isVi ? 'Chọn tài sản thế chấp...' : 'Select product collateral...'}</option>
                  {(state.productRegistry ?? []).map((p) => {
                    const assetId = `product:${p.productId}`;
                    const reg = banking.collateralRegistry[assetId];
                    const app = appraiseProductCollateral({ product: p, currentDay: state.calendar.totalDaysElapsed });
                    const isPledged = reg?.status === 'pledged';
                    return (
                      <option key={assetId} value={assetId} disabled={isPledged}>
                        {p.title} ({formatCurrency(app.appraisedValueUsd, state.locale)}){isPledged ? ' [Pledged]' : ''}
                      </option>
                    );
                  })}
                </select>
              )}
            </div>

            {bank.standardPackagesUsd.length > 0 && (
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                <span style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>{isVi ? 'Gói chuẩn:' : 'Standard packages:'}</span>
                {bank.standardPackagesUsd.map((pkg) => (
                  <button
                    key={pkg}
                    type="button"
                    className="btn btn-outline btn-xs mono"
                    onClick={() => setPrincipalUsd(pkg)}
                  >
                    {formatCurrency(pkg, state.locale)}
                  </button>
                ))}
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 8, fontSize: 11.5 }}>
              <div className="inset-panel">
                <div style={{ fontSize: 10, color: 'var(--ink-muted)' }}>{isVi ? 'Lãi suất đề xuất' : 'Offered Rate'}</div>
                <div className="mono" style={{ fontWeight: 800, color: '#06b6d4' }}>
                  {(decision.offeredAnnualRate * 100).toFixed(2)}% / yr
                </div>
              </div>
              <div className="inset-panel">
                <div style={{ fontSize: 10, color: 'var(--ink-muted)' }}>{isVi ? 'Hạn mức tối đa duyệt' : 'Max Approved Limit'}</div>
                <div className="mono" style={{ fontWeight: 800 }}>
                  {formatCurrency(decision.maxEligibleAmountUsd, state.locale)}
                </div>
              </div>
              <div className="inset-panel">
                <div style={{ fontSize: 10, color: 'var(--ink-muted)' }}>{isVi ? 'Vốn khả dụng ngân hàng' : 'Bank Available Pool'}</div>
                <div className="mono" style={{ fontWeight: 800 }}>
                  {formatCurrency(bank.availablePoolUsd, state.locale)}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 11.5, color: decision.approved ? '#10b981' : '#f59e0b', fontWeight: 600 }}>
                {isVi ? decision.reasonVi : decision.reasonEn}
              </span>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={!decision.approved}
                onClick={() =>
                  onApplyLoan({
                    bankId,
                    productType,
                    principalUsd,
                    rateType,
                    termMonths,
                    collateralAssetIds:
                      productType === 'asset_backed' && selectedCollateralId ? [selectedCollateralId] : [],
                  })
                }
              >
                <Wallet size={13} /> {isVi ? 'Giải ngân khoản vay' : 'Originate Loan'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ACTIVE LOANS & AMORTIZATION ANALYTICS TAB */}
      {subTab === 'loans' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {allLoans.length === 0 ? (
            <div className="inset-panel" style={{ textAlign: 'center', padding: '24px 16px', color: 'var(--text-muted)', fontSize: 12 }}>
              {isVi ? 'Bạn chưa có khoản vay nào.' : 'You have no loan contracts yet.'}
            </div>
          ) : (
            <>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {allLoans.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    className={`btn btn-xs ${inspectedLoan?.id === l.id ? 'btn-dev-primary' : 'btn-outline'}`}
                    onClick={() => setSelectedLoanId(l.id)}
                  >
                    <span className="mono">{l.id}</span>
                    <span>({l.status})</span>
                  </button>
                ))}
              </div>

              {inspectedLoan && inspectedSchedule && (
                <>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))', gap: 8 }}>
                    <div className="inset-panel">
                      <div style={{ fontSize: 10, color: 'var(--ink-muted)' }}>{isVi ? 'Dư nợ gốc còn lại' : 'Remaining Principal'}</div>
                      <div className="mono" style={{ fontWeight: 900, fontSize: 15 }}>
                        {formatCurrency(inspectedLoan.remainingPrincipalUsd, state.locale)}
                      </div>
                    </div>
                    <div className="inset-panel">
                      <div style={{ fontSize: 10, color: 'var(--ink-muted)' }}>{isVi ? 'Trả hàng tháng' : 'Monthly Installment'}</div>
                      <div className="mono" style={{ fontWeight: 900, fontSize: 15, color: '#06b6d4' }}>
                        {formatCurrency(inspectedLoan.monthlyInstallmentUsd, state.locale)}
                      </div>
                    </div>
                    <div className="inset-panel">
                      <div style={{ fontSize: 10, color: 'var(--ink-muted)' }}>{isVi ? 'Lãi suất hiện hành' : 'Current Rate'}</div>
                      <div className="mono" style={{ fontWeight: 900, fontSize: 15, color: '#f59e0b' }}>
                        {(inspectedLoan.annualInterestRate * 100).toFixed(2)}% ({inspectedLoan.rateType})
                      </div>
                    </div>
                    <div className="inset-panel">
                      <div style={{ fontSize: 10, color: 'var(--ink-muted)' }}>{isVi ? 'Tổng chi phí lãi dự kiến' : 'Total Borrowing Cost'}</div>
                      <div className="mono" style={{ fontWeight: 900, fontSize: 15, color: '#ef4444' }}>
                        {formatCurrency(inspectedSchedule.totalBorrowingCostUsd, state.locale)}
                      </div>
                    </div>
                  </div>

                  {inspectedLoan.status === 'active' && (
                    <div className="inset-panel" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                      <div style={{ fontSize: 11.5 }}>
                        {isVi ? 'Tất toán hôm nay:' : 'Payoff Today:'}{' '}
                        <strong className="mono">{formatExactCurrency(inspectedSchedule.payoffTodayUsd, state.locale)}</strong>
                        {monthlyRevenueUsd > 0 && (
                          <span style={{ color: 'var(--text-muted)', marginLeft: 10 }}>
                            {isVi ? `Tác động dòng tiền: ${Math.round((inspectedLoan.monthlyInstallmentUsd / monthlyRevenueUsd) * 100)}% MRR` : `Cash flow impact: ${Math.round((inspectedLoan.monthlyInstallmentUsd / monthlyRevenueUsd) * 100)}% of MRR`}
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        className="btn btn-primary btn-xs"
                        disabled={state.money < inspectedSchedule.payoffTodayUsd}
                        onClick={() => onRepayLoan(inspectedLoan.id, inspectedSchedule.payoffTodayUsd)}
                      >
                        {isVi ? 'Tất toán toàn bộ' : 'Repay Full Loan'}
                      </button>
                    </div>
                  )}

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 10 }}>
                    <LoanPrincipalTrendChart
                      rows={inspectedSchedule.rows}
                      initialPrincipalUsd={inspectedLoan.principalUsd}
                      title={isVi ? 'Dư nợ gốc theo thời gian' : 'Outstanding Principal Over Time'}
                      locale={state.locale}
                      isVi={isVi}
                    />
                    <LoanRepaymentBreakdownChart
                      rows={inspectedSchedule.rows}
                      title={isVi ? 'Cơ cấu Trả nợ (Gốc vs Lãi)' : 'Repayment Breakdown (Principal vs Interest)'}
                      locale={state.locale}
                      isVi={isVi}
                    />
                  </div>

                  <div className="inset-panel" style={{ maxHeight: 240, overflowY: 'auto' }}>
                    <div style={{ fontSize: 12, fontWeight: 800, marginBottom: 6 }}>
                      {isVi ? 'Lịch trả nợ chi tiết' : 'Full Repayment Schedule'}
                    </div>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11 }}>
                      <thead>
                        <tr style={{ textAlign: 'left', color: 'var(--text-muted)', borderBottom: '1px solid var(--border-subtle)' }}>
                          <th style={{ padding: '4px 6px' }}>#</th>
                          <th style={{ padding: '4px 6px' }}>{isVi ? 'Hạn' : 'Due'}</th>
                          <th style={{ padding: '4px 6px' }}>{isVi ? 'Trạng thái' : 'Status'}</th>
                          <th style={{ padding: '4px 6px', textAlign: 'right' }}>{isVi ? 'Gốc' : 'Principal'}</th>
                          <th style={{ padding: '4px 6px', textAlign: 'right' }}>{isVi ? 'Lãi' : 'Interest'}</th>
                          <th style={{ padding: '4px 6px', textAlign: 'right' }}>{isVi ? 'Dư cuối kỳ' : 'Ending Bal'}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {inspectedSchedule.rows.map((r) => (
                          <tr key={r.installmentNumber} style={{ borderBottom: '1px solid rgba(148,163,184,0.1)' }}>
                            <td className="mono" style={{ padding: '4px 6px' }}>{r.installmentNumber}</td>
                            <td className="mono" style={{ padding: '4px 6px' }}>{isVi ? `Ngày ${r.dueDay}` : `Day ${r.dueDay}`}</td>
                            <td style={{ padding: '4px 6px', color: r.status === 'paid' ? '#10b981' : r.status === 'missed' || r.status === 'defaulted' ? '#ef4444' : 'var(--text-muted)' }}>
                              {r.status}
                            </td>
                            <td className="mono" style={{ padding: '4px 6px', textAlign: 'right' }}>{formatCurrency(r.principalUsd, state.locale)}</td>
                            <td className="mono" style={{ padding: '4px 6px', textAlign: 'right', color: '#f59e0b' }}>{formatCurrency(r.interestUsd, state.locale)}</td>
                            <td className="mono" style={{ padding: '4px 6px', textAlign: 'right' }}>{formatCurrency(r.endingBalanceUsd, state.locale)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </>
          )}
        </div>
      )}

      {/* COLLATERAL REGISTRY TAB */}
      {subTab === 'collateral' && (
        <div className="inset-panel" style={{ overflowX: 'auto' }}>
          <div style={{ fontSize: 12.5, fontWeight: 800, marginBottom: 6 }}>
            {isVi ? 'Sổ đăng ký Tài sản Thế chấp (Chống thế chấp kép)' : 'Collateral Registry (Double-Pledge Protected)'}
          </div>
          {(state.productRegistry ?? []).length === 0 ? (
            <div style={{ fontSize: 11.5, color: 'var(--text-muted)', padding: '16px 0', textAlign: 'center' }}>
              {isVi ? 'Chưa có sản phẩm nào được bàn giao để định giá thế chấp.' : 'No delivered products available for collateral appraisal yet.'}
            </div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 11.5 }}>
              <thead>
                <tr style={{ textAlign: 'left', color: 'var(--text-muted)', borderBottom: '1px solid var(--border-subtle)' }}>
                  <th style={{ padding: '6px 8px' }}>{isVi ? 'Sản phẩm' : 'Product'}</th>
                  <th style={{ padding: '6px 8px', textAlign: 'right' }}>{isVi ? 'Định giá' : 'Appraised Value'}</th>
                  <th style={{ padding: '6px 8px', textAlign: 'right' }}>MRR</th>
                  <th style={{ padding: '6px 8px' }}>{isVi ? 'Trạng thái' : 'Status'}</th>
                  <th style={{ padding: '6px 8px' }}>{isVi ? 'Khoản vay liên kết' : 'Linked Loan'}</th>
                </tr>
              </thead>
              <tbody>
                {(state.productRegistry ?? []).map((p) => {
                  const assetId = `product:${p.productId}`;
                  const reg = banking.collateralRegistry[assetId];
                  const app = appraiseProductCollateral({ product: p, currentDay: state.calendar.totalDaysElapsed });
                  const status = reg?.status ?? 'available';
                  return (
                    <tr key={assetId} style={{ borderBottom: '1px solid rgba(148,163,184,0.12)' }}>
                      <td style={{ padding: '6px 8px', fontWeight: 700 }}>{p.title}</td>
                      <td className="mono" style={{ padding: '6px 8px', textAlign: 'right', color: '#8b5cf6', fontWeight: 700 }}>
                        {formatCurrency(app.appraisedValueUsd, state.locale)}
                      </td>
                      <td className="mono" style={{ padding: '6px 8px', textAlign: 'right' }}>
                        {formatCurrency(app.monthlyMrrUsd, state.locale)}
                      </td>
                      <td style={{ padding: '6px 8px' }}>
                        <span className="pill" style={{ fontSize: 10, color: status === 'available' ? '#10b981' : status === 'pledged' ? '#f59e0b' : '#ef4444' }}>
                          {status === 'pledged' ? <Lock size={10} /> : null} {status.toUpperCase()}
                        </span>
                      </td>
                      <td className="mono" style={{ padding: '6px 8px', color: 'var(--text-secondary)' }}>
                        {reg?.pledgedToLoanId ?? '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}
