import { WORLD_STAGES } from '../../data/worldProgression';
import type { GameState } from '../../types/game';
import { roundUsd } from '../finance/accountingService';
import {
  DEFAULT_BANK_DEFINITIONS,
  computeMonthlyInstallment,
  evaluateLoanUnderwriting,
  type LoanUnderwritingDecision,
} from './bankingEngine';
import type {
  BankInstitutionState,
  BankTierId,
  LoanContract,
  LoanProductType,
  PublishedNewsEvent,
} from './types';

export interface BankInstitutionalProfile {
  id: BankTierId;
  tierLabelEn: string;
  tierLabelVi: string;
  taglineEn: string;
  taglineVi: string;
  focusEn: string;
  focusVi: string;
  foundedYear: number;
  headquartersEn: string;
  headquartersVi: string;
  accentColor: string;
  architecturalTier: 1 | 2 | 3 | 4 | 5;
}

export const BANK_INSTITUTIONAL_PROFILES: Record<BankTierId, BankInstitutionalProfile> = {
  town_bank: {
    id: 'town_bank',
    tierLabelEn: 'Tier 1 · Town Bank',
    tierLabelVi: 'Hạng 1 · Ngân hàng Thị trấn',
    taglineEn: 'Fast working capital for emerging solo studios and small teams.',
    taglineVi: 'Nguồn vốn lưu động nhanh cho studio độc lập và nhóm nhỏ.',
    focusEn: 'Micro-credit & starter liquidity',
    focusVi: 'Tín dụng vi mô & thanh khoản khởi nghiệp',
    foundedYear: 1998,
    headquartersEn: 'Riverbend Market Square',
    headquartersVi: 'Quảng trường Chợ Riverbend',
    accentColor: '#10b981',
    architecturalTier: 1,
  },
  district_bank: {
    id: 'district_bank',
    tierLabelEn: 'Tier 2 · District Bank',
    tierLabelVi: 'Hạng 2 · Ngân hàng Quận',
    taglineEn: 'Commercial partner for growing software shops and local agencies.',
    taglineVi: 'Đối tác thương mại cho công ty phần mềm đang tăng trưởng.',
    focusEn: 'Commercial expansion & product-backed lines',
    focusVi: 'Mở rộng thương mại & hạn mức theo sản phẩm',
    foundedYear: 1986,
    headquartersEn: 'Metro Civic Avenue',
    headquartersVi: 'Đại lộ Dân sự Metro',
    accentColor: '#06b6d4',
    architecturalTier: 2,
  },
  city_bank: {
    id: 'city_bank',
    tierLabelEn: 'Tier 3 · City Bank',
    tierLabelVi: 'Hạng 3 · Ngân hàng Thành phố',
    taglineEn: 'Institutional credit desks for scaling multi-product enterprises.',
    taglineVi: 'Tín dụng doanh nghiệp cho công ty đa sản phẩm đang mở rộng.',
    focusEn: 'Mid-market term loans & treasury facilities',
    focusVi: 'Vay trung hạn & quản trị nguồn vốn doanh nghiệp',
    foundedYear: 1974,
    headquartersEn: 'Apex Financial Corridor',
    headquartersVi: 'Hành lang Tài chính Apex',
    accentColor: '#3b82f6',
    architecturalTier: 3,
  },
  provincial_bank: {
    id: 'provincial_bank',
    tierLabelEn: 'Tier 4 · Provincial Bank',
    tierLabelVi: 'Hạng 4 · Ngân hàng Tỉnh',
    taglineEn: 'Regional development lender backing high-capacity R&D initiatives.',
    taglineVi: 'Ngân hàng phát triển vùng tài trợ dự án R&D quy mô lớn.',
    focusEn: 'Regional expansion & structured collateral debt',
    focusVi: 'Mở rộng vùng & tín dụng cấu trúc có tài sản đảm bảo',
    foundedYear: 1962,
    headquartersEn: 'Horizon Central Plaza',
    headquartersVi: 'Quảng trường Trung tâm Horizon',
    accentColor: '#8b5cf6',
    architecturalTier: 4,
  },
  national_bank: {
    id: 'national_bank',
    tierLabelEn: 'Tier 5 · National Bank',
    tierLabelVi: 'Hạng 5 · Ngân hàng Quốc gia',
    taglineEn: 'Premier sovereign reserve institution offering deepest liquidity and tightest spreads.',
    taglineVi: 'Định chế dự trữ hàng đầu với thanh khoản sâu nhất và biên lãi thấp nhất.',
    focusEn: 'Flagship enterprise facilities & reserve lending',
    focusVi: 'Tài trợ doanh nghiệp đầu ngành & vốn dự trữ lớn',
    foundedYear: 1949,
    headquartersEn: 'Sovereign Capitol Boulevard',
    headquartersVi: 'Đại lộ Quốc gia Sovereign',
    accentColor: '#f59e0b',
    architecturalTier: 5,
  },
};

export function getWorldStageIndex(worldStage: GameState['worldStage']): number {
  const idx = WORLD_STAGES.findIndex((s) => s.id === worldStage);
  return Math.max(0, idx);
}

export interface BankComparisonRow {
  bank: BankInstitutionState;
  profile: BankInstitutionalProfile;
  committedCapitalUsd: number;
  utilizationPct: number;
  fixedDecision: LoanUnderwritingDecision;
  floatingDecision: LoanUnderwritingDecision;
  fixedMonthlyInstallmentUsd: number | null;
  floatingMonthlyInstallmentUsd: number | null;
  fixedTotalInterestUsd: number | null;
  floatingTotalInterestUsd: number | null;
  fixedTotalRepaymentUsd: number | null;
  floatingTotalRepaymentUsd: number | null;
  eligibleForRequest: boolean;
  blockingReasonEn: string | null;
  blockingReasonVi: string | null;
}

export function getCompanyMonthlyRevenueUsd(state: GameState): number {
  return roundUsd(
    (state.productRegistry ?? []).reduce(
      (sum, p) =>
        sum + (p.businessMetrics?.mrrUsd ?? (p.businessMetrics?.dailyRevenue ?? 0) * 30),
      0
    )
  );
}

export function getBorrowerCreditTierLabel(score: number): {
  labelEn: string;
  labelVi: string;
  tone: 'emerald' | 'cyan' | 'amber' | 'coral';
} {
  if (score >= 760) return { labelEn: 'Prime', labelVi: 'Xuất sắc', tone: 'emerald' };
  if (score >= 680) return { labelEn: 'Strong', labelVi: 'Tốt', tone: 'cyan' };
  if (score >= 580) return { labelEn: 'Fair', labelVi: 'Trung bình', tone: 'amber' };
  return { labelEn: 'High Risk', labelVi: 'Rủi ro cao', tone: 'coral' };
}

/**
 * Evaluates all 5 bank tiers side-by-side for identical loan parameters.
 * Never fabricates `$0` cost for blocked offers — always exposes explicit blocking reasons.
 */
export function compareBanksForRequest(params: {
  state: GameState;
  productType: LoanProductType;
  principalUsd: number;
  termMonths: number;
  collateralAssetIds?: string[];
}): BankComparisonRow[] {
  const { state, productType, principalUsd, termMonths, collateralAssetIds = [] } = params;
  const banking = state.economy?.banking;
  if (!banking) return [];

  const stageIdx = getWorldStageIndex(state.worldStage);
  const monthlyRevenueUsd = getCompanyMonthlyRevenueUsd(state);
  const safePrincipal = Math.max(0, roundUsd(principalUsd));
  const safeTerm = Math.max(3, Math.round(termMonths));

  return DEFAULT_BANK_DEFINITIONS.map((def) => {
    const bank = banking.banks[def.id] ?? def;
    const profile = BANK_INSTITUTIONAL_PROFILES[def.id];
    const committedCapitalUsd = roundUsd(Math.max(0, bank.lendingCapitalUsd - bank.availablePoolUsd));
    const utilizationPct =
      bank.lendingCapitalUsd > 0
        ? Math.round((committedCapitalUsd / bank.lendingCapitalUsd) * 1000) / 10
        : 0;

    const baseInput = {
      banking,
      bankId: def.id,
      productType,
      requestedPrincipalUsd: safePrincipal,
      difficulty: state.difficulty ?? 'normal',
      worldStageIndex: stageIdx,
      reputation: state.reputation,
      moneyUsd: state.money,
      monthlyRevenueUsd,
      taxArrearsUsd: state.economy?.tax.outstandingTaxPayableUsd ?? 0,
      collateralAssetIds: productType === 'asset_backed' ? collateralAssetIds : [],
      products: state.productRegistry,
      currentDay: state.calendar.totalDaysElapsed,
    };

    const fixedDecision = evaluateLoanUnderwriting({ ...baseInput, rateType: 'fixed' });
    const floatingDecision = evaluateLoanUnderwriting({ ...baseInput, rateType: 'floating' });

    const fixedMonthly =
      safePrincipal > 0
        ? computeMonthlyInstallment(safePrincipal, fixedDecision.offeredAnnualRate, safeTerm)
        : null;
    const floatingMonthly =
      safePrincipal > 0
        ? computeMonthlyInstallment(safePrincipal, floatingDecision.offeredAnnualRate, safeTerm)
        : null;

    const fixedTotalRepayment = fixedMonthly !== null ? roundUsd(fixedMonthly * safeTerm) : null;
    const floatingTotalRepayment =
      floatingMonthly !== null ? roundUsd(floatingMonthly * safeTerm) : null;

    const eligibleForRequest = fixedDecision.approved || floatingDecision.approved;
    const blockingDecision = !fixedDecision.approved ? fixedDecision : !floatingDecision.approved ? floatingDecision : null;

    return {
      bank,
      profile,
      committedCapitalUsd,
      utilizationPct,
      fixedDecision,
      floatingDecision,
      fixedMonthlyInstallmentUsd: fixedDecision.approved ? fixedMonthly : null,
      floatingMonthlyInstallmentUsd: floatingDecision.approved ? floatingMonthly : null,
      fixedTotalInterestUsd:
        fixedDecision.approved && fixedTotalRepayment !== null
          ? roundUsd(Math.max(0, fixedTotalRepayment - safePrincipal))
          : null,
      floatingTotalInterestUsd:
        floatingDecision.approved && floatingTotalRepayment !== null
          ? roundUsd(Math.max(0, floatingTotalRepayment - safePrincipal))
          : null,
      fixedTotalRepaymentUsd: fixedDecision.approved ? fixedTotalRepayment : null,
      floatingTotalRepaymentUsd: floatingDecision.approved ? floatingTotalRepayment : null,
      eligibleForRequest,
      blockingReasonEn: !eligibleForRequest ? (blockingDecision?.reasonEn ?? 'Not eligible') : null,
      blockingReasonVi: !eligibleForRequest ? (blockingDecision?.reasonVi ?? 'Chưa đủ điều kiện') : null,
    };
  });
}

export interface LoanScheduleRow {
  installmentNumber: number;
  dueDay: number;
  status: 'paid' | 'missed' | 'defaulted' | 'scheduled';
  principalUsd: number;
  interestUsd: number;
  lateFeeUsd: number;
  totalPaymentUsd: number;
  endingBalanceUsd: number;
  isHistorical: boolean;
}

export interface LoanAmortizationSchedule {
  loanId: string;
  rows: LoanScheduleRow[];
  totalPaidPrincipalUsd: number;
  totalPaidInterestUsd: number;
  totalLateFeesUsd: number;
  projectedRemainingInterestUsd: number;
  totalBorrowingCostUsd: number;
  totalRepaymentProjectedUsd: number;
  payoffTodayUsd: number;
  principalReconciliationDeltaUsd: number;
}

/**
 * Generates a full amortization schedule combining actual recorded payments
 * with projected remaining monthly installments using the loan's current rate.
 */
export function buildLoanAmortizationSchedule(loan: LoanContract): LoanAmortizationSchedule {
  const rows: LoanScheduleRow[] = [];
  let runningBalance = roundUsd(loan.principalUsd);
  let totalPaidPrincipalUsd = 0;
  let totalPaidInterestUsd = 0;
  let totalLateFeesUsd = 0;

  for (const pay of loan.payments) {
    if (pay.status === 'paid') {
      runningBalance = roundUsd(Math.max(0, runningBalance - pay.principalUsd));
      totalPaidPrincipalUsd += pay.principalUsd;
      totalPaidInterestUsd += pay.interestUsd;
    }
    totalLateFeesUsd += pay.lateFeeUsd;
    rows.push({
      installmentNumber: pay.installmentNumber,
      dueDay: pay.dueDay,
      status: pay.status,
      principalUsd: roundUsd(pay.principalUsd),
      interestUsd: roundUsd(pay.interestUsd),
      lateFeeUsd: roundUsd(pay.lateFeeUsd),
      totalPaymentUsd: roundUsd(pay.principalUsd + pay.interestUsd + pay.lateFeeUsd),
      endingBalanceUsd: runningBalance,
      isHistorical: true,
    });
  }

  let projectedRemainingInterestUsd = 0;
  let projectedPrincipalSum = 0;

  if (loan.status === 'active' && loan.remainingPrincipalUsd > 0.01) {
    let projBalance = roundUsd(loan.remainingPrincipalUsd);
    const monthlyRate = Math.max(0, loan.annualInterestRate) / 12;
    const basePayment = Math.max(
      loan.monthlyInstallmentUsd,
      computeMonthlyInstallment(projBalance, loan.annualInterestRate, Math.max(1, loan.termMonths - loan.payments.length))
    );
    let installmentNo = loan.payments.length + 1;
    let dueDay = loan.nextDueDay;
    const maxSafetyMonths = Math.max(loan.termMonths + 12, 120);

    while (projBalance > 0.01 && installmentNo <= maxSafetyMonths) {
      const interestUsd = roundUsd(projBalance * monthlyRate);
      let principalUsd = roundUsd(Math.max(0, basePayment - interestUsd));
      if (principalUsd >= projBalance || installmentNo === maxSafetyMonths) {
        principalUsd = projBalance;
      }
      if (principalUsd <= 0) {
        principalUsd = roundUsd(Math.min(projBalance, projBalance / Math.max(1, maxSafetyMonths - installmentNo + 1)));
      }
      projBalance = roundUsd(Math.max(0, projBalance - principalUsd));
      projectedRemainingInterestUsd += interestUsd;
      projectedPrincipalSum += principalUsd;

      rows.push({
        installmentNumber: installmentNo,
        dueDay,
        status: 'scheduled',
        principalUsd,
        interestUsd,
        lateFeeUsd: 0,
        totalPaymentUsd: roundUsd(principalUsd + interestUsd),
        endingBalanceUsd: projBalance,
        isHistorical: false,
      });

      installmentNo += 1;
      dueDay += 30;
    }
  }

  const paidPrinRounded = roundUsd(totalPaidPrincipalUsd);
  const paidIntRounded = roundUsd(totalPaidInterestUsd);
  const lateRounded = roundUsd(totalLateFeesUsd);
  const projIntRounded = roundUsd(projectedRemainingInterestUsd);
  const totalBorrowingCostUsd = roundUsd(paidIntRounded + projIntRounded + lateRounded + loan.accruedInterestUsd + loan.lateFeesUsd);
  const totalRepaymentProjectedUsd = roundUsd(loan.principalUsd + totalBorrowingCostUsd);
  const payoffTodayUsd = roundUsd(loan.remainingPrincipalUsd + loan.accruedInterestUsd + loan.lateFeesUsd);
  const principalReconciliationDeltaUsd = roundUsd(
    loan.principalUsd - (paidPrinRounded + projectedPrincipalSum)
  );

  return {
    loanId: loan.id,
    rows,
    totalPaidPrincipalUsd: paidPrinRounded,
    totalPaidInterestUsd: paidIntRounded,
    totalLateFeesUsd: lateRounded,
    projectedRemainingInterestUsd: projIntRounded,
    totalBorrowingCostUsd,
    totalRepaymentProjectedUsd,
    payoffTodayUsd,
    principalReconciliationDeltaUsd,
  };
}

/**
 * Returns published news events relevant to banking, interest rates, or a specific bank.
 */
export function getRelevantBankNews(
  state: GameState,
  bankId?: BankTierId
): PublishedNewsEvent[] {
  const events = state.economy?.news?.publishedEvents ?? [];
  return events.filter((ev) => {
    const isBankingCategory = ev.category === 'banking' || ev.category === 'economy';
    const hasBankEffect = (ev.effects ?? []).some(
      (ef) =>
        ef.targetType === 'bank_base_rate_bps' ||
        ef.targetType === 'bank_liquidity_mult'
    );
    if (!isBankingCategory && !hasBankEffect) return false;
    if (!bankId) return true;
    const targetsBank = (ev.effects ?? []).some(
      (ef) => !ef.targetIds?.length || ef.targetIds.includes(bankId)
    );
    return targetsBank || isBankingCategory;
  });
}
