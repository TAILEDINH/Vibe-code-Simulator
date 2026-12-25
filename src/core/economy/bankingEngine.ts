import banksData from '../../../game-data/banking/banks.json';
import { recordCanonicalFinancialEvent, roundUsd } from '../finance/accountingService';
import type { FinancialLedgerState } from '../../types/game';
import type { ProductRecord } from '../products/productRegistry';
import { getDifficultyProfile } from './difficulty';
import type {
  BankInstitutionState,
  BankingSystemState,
  BankTierId,
  CollateralAssetRecord,
  CreditHistoryRecord,
  DifficultyId,
  InterestRateType,
  LoanContract,
  LoanProductType,
} from './types';

export const DEFAULT_BANK_DEFINITIONS: readonly BankInstitutionState[] =
  banksData.banks as BankInstitutionState[];

export function createInitialBankingSystemState(): BankingSystemState {
  const banks = {} as Record<BankTierId, BankInstitutionState>;
  for (const b of DEFAULT_BANK_DEFINITIONS) {
    banks[b.id] = { ...b, standardPackagesUsd: [...b.standardPackagesUsd] };
  }
  return {
    marketBaseRateAnnual: banksData.marketBaseRateAnnual,
    banks,
    loans: [],
    collateralRegistry: {},
    creditScore: 650,
    creditHistory: [],
    lastProcessedLoanDay: 0,
    nextLoanSeq: 1,
  };
}

/**
 * Conservative intangible software product valuation.
 * Evaluates recurring MRR, net profit, paying customers, retention, churn, quality, and age —
 * NOT raw historical revenue.
 */
export function appraiseProductCollateral(params: {
  product: ProductRecord;
  currentDay: number;
}): { assetId: string; appraisedValueUsd: number; monthlyMrrUsd: number } {
  const bm = params.product.businessMetrics;
  const assetId = `product:${params.product.productId}`;
  if (!bm) {
    return { assetId, appraisedValueUsd: 0, monthlyMrrUsd: 0 };
  }

  const mrr = bm.mrrUsd ?? Math.max(0, (bm.dailyRevenue ?? 0) * 30);
  const monthlyNet = (bm.dailyNetProfit ?? 0) * 30;
  const retention = Math.max(0, Math.min(1, bm.retentionRate ?? 0.5));
  const quality = Math.max(0, Math.min(100, params.product.qualityScore ?? 50));
  const daysLive = Math.max(0, bm.daysLive ?? 0);

  if (mrr <= 0 && monthlyNet <= 0) {
    return { assetId, appraisedValueUsd: 0, monthlyMrrUsd: 0 };
  }

  // Annualize conservative earnings base
  const annualBase = Math.max(0, mrr * 12 * 0.65 + Math.max(0, monthlyNet * 12) * 0.35);
  const retentionMult = retention >= 0.85 ? 1.25 : retention >= 0.7 ? 1.0 : 0.55;
  const qualityMult = quality >= 80 ? 1.15 : quality >= 65 ? 0.95 : 0.6;
  const maturityMult = Math.min(1.15, 0.55 + daysLive / 120);

  const appraisedValueUsd = roundUsd(annualBase * retentionMult * qualityMult * maturityMult);
  return {
    assetId,
    appraisedValueUsd,
    monthlyMrrUsd: roundUsd(mrr),
  };
}

export function computeMonthlyInstallment(
  principalUsd: number,
  annualRate: number,
  termMonths: number
): number {
  const P = Math.max(0, principalUsd);
  const n = Math.max(1, Math.round(termMonths));
  const r = Math.max(0, annualRate) / 12;
  if (r === 0) return roundUsd(P / n);
  const factor = Math.pow(1 + r, n);
  return roundUsd((P * r * factor) / (factor - 1));
}

export interface LoanUnderwritingDecision {
  approved: boolean;
  maxEligibleAmountUsd: number;
  offeredAnnualRate: number;
  bankSpreadBps: number;
  borrowerRiskPremiumBps: number;
  collateralEligibleUsd: number;
  reasonEn: string;
  reasonVi: string;
  blockingCode?:
    | 'bank_locked'
    | 'insufficient_bank_pool'
    | 'credit_score_too_low'
    | 'exceeds_bank_cap'
    | 'collateral_already_pledged'
    | 'insufficient_collateral'
    | 'invalid_amount';
}

export function evaluateLoanUnderwriting(params: {
  banking: BankingSystemState;
  bankId: BankTierId;
  productType: LoanProductType;
  requestedPrincipalUsd: number;
  rateType: InterestRateType;
  difficulty: DifficultyId;
  worldStageIndex: number;
  reputation: number;
  moneyUsd: number;
  monthlyRevenueUsd: number;
  taxArrearsUsd: number;
  collateralAssetIds?: string[];
  products?: ProductRecord[];
  currentDay: number;
}): LoanUnderwritingDecision {
  const bank = params.banking.banks[params.bankId];
  const diff = getDifficultyProfile(params.difficulty);
  const requested = roundUsd(params.requestedPrincipalUsd);

  const bankSpreadBps = bank.baseSpreadBps;
  const effectiveScore = params.banking.creditScore + diff.loanEligibilityBonus;
  const baseRiskBps =
    effectiveScore >= 720
      ? 50
      : effectiveScore >= 650
      ? 150
      : effectiveScore >= 580
      ? 280
      : 450;
  const arrearsRiskBps = params.taxArrearsUsd > 0 ? 250 : 0;
  const fixedPremiumBps = params.rateType === 'fixed' ? 75 : 0;
  const borrowerRiskPremiumBps = Math.max(
    0,
    baseRiskBps + arrearsRiskBps + fixedPremiumBps + diff.interestRiskSpreadBps
  );
  const offeredAnnualRate =
    Math.round(
      (params.banking.marketBaseRateAnnual + (bankSpreadBps + borrowerRiskPremiumBps) / 10000) *
        10000
    ) / 10000;

  if (requested <= 0 || !Number.isFinite(requested)) {
    return {
      approved: false,
      maxEligibleAmountUsd: 0,
      offeredAnnualRate,
      bankSpreadBps,
      borrowerRiskPremiumBps,
      collateralEligibleUsd: 0,
      blockingCode: 'invalid_amount',
      reasonEn: 'Requested loan amount must be greater than zero.',
      reasonVi: 'Số tiền vay phải lớn hơn 0.',
    };
  }

  if (
    params.worldStageIndex < bank.requiredWorldStageIndex ||
    params.reputation < bank.requiredReputation
  ) {
    return {
      approved: false,
      maxEligibleAmountUsd: 0,
      offeredAnnualRate,
      bankSpreadBps,
      borrowerRiskPremiumBps,
      collateralEligibleUsd: 0,
      blockingCode: 'bank_locked',
      reasonEn: `${bank.nameEn} requires higher company scale or reputation.`,
      reasonVi: `${bank.nameVi} yêu cầu quy mô xưởng hoặc danh tiếng cao hơn.`,
    };
  }

  if (effectiveScore < bank.minCreditScore) {
    return {
      approved: false,
      maxEligibleAmountUsd: 0,
      offeredAnnualRate,
      bankSpreadBps,
      borrowerRiskPremiumBps,
      collateralEligibleUsd: 0,
      blockingCode: 'credit_score_too_low',
      reasonEn: `Credit score too low for ${bank.nameEn}.`,
      reasonVi: `Điểm tín dụng chưa đạt yêu cầu của ${bank.nameVi}.`,
    };
  }

  const bankMax =
    params.productType === 'standard_business'
      ? bank.maxStandardLoanUsd
      : bank.maxAssetBackedLoanUsd;

  let collateralEligibleUsd = 0;
  if (params.productType === 'asset_backed') {
    const assetIds = params.collateralAssetIds ?? [];
    for (const assetId of assetIds) {
      const existing = params.banking.collateralRegistry[assetId];
      if (existing && existing.status === 'pledged') {
        return {
          approved: false,
          maxEligibleAmountUsd: 0,
          offeredAnnualRate,
          bankSpreadBps,
          borrowerRiskPremiumBps,
          collateralEligibleUsd: 0,
          blockingCode: 'collateral_already_pledged',
          reasonEn: `Collateral "${existing.productTitle}" is already pledged to another loan.`,
          reasonVi: `Tài sản "${existing.productTitle}" đã được thế chấp cho khoản vay khác.`,
        };
      }
      const productId = assetId.startsWith('product:') ? assetId.slice(8) : assetId;
      const product = params.products?.find((p) => p.productId === productId);
      if (product) {
        const appraisal = appraiseProductCollateral({ product, currentDay: params.currentDay });
        collateralEligibleUsd = roundUsd(
          collateralEligibleUsd + appraisal.appraisedValueUsd * bank.maxLtvRatio
        );
      }
    }
    if (collateralEligibleUsd <= 0 || requested > collateralEligibleUsd) {
      return {
        approved: false,
        maxEligibleAmountUsd: Math.min(bankMax, bank.availablePoolUsd, collateralEligibleUsd),
        offeredAnnualRate,
        bankSpreadBps,
        borrowerRiskPremiumBps,
        collateralEligibleUsd,
        blockingCode: 'insufficient_collateral',
        reasonEn: `Appraised eligible collateral ($${collateralEligibleUsd.toLocaleString()}) does not cover requested loan.`,
        reasonVi: `Giá trị thế chấp đủ điều kiện chưa đủ bảo đảm khoản vay.`,
      };
    }
  }

  const existingDebt = params.banking.loans
    .filter((l) => l.status === 'active')
    .reduce((s, l) => s + l.remainingPrincipalUsd, 0);
  const creditLimit =
    params.productType === 'standard_business'
      ? Math.max(0, roundUsd(bankMax + params.monthlyRevenueUsd * 3 - existingDebt))
      : bankMax;

  const maxEligibleAmountUsd = roundUsd(
    Math.min(
      bankMax,
      bank.availablePoolUsd,
      creditLimit,
      params.productType === 'asset_backed' ? collateralEligibleUsd : Number.POSITIVE_INFINITY
    )
  );

  if (requested > bank.availablePoolUsd) {
    return {
      approved: false,
      maxEligibleAmountUsd,
      offeredAnnualRate,
      bankSpreadBps,
      borrowerRiskPremiumBps,
      collateralEligibleUsd,
      blockingCode: 'insufficient_bank_pool',
      reasonEn: `${bank.nameEn} lacks sufficient available lending capital.`,
      reasonVi: `${bank.nameVi} không đủ nguồn vốn cho vay khả dụng.`,
    };
  }

  if (requested > maxEligibleAmountUsd) {
    return {
      approved: false,
      maxEligibleAmountUsd,
      offeredAnnualRate,
      bankSpreadBps,
      borrowerRiskPremiumBps,
      collateralEligibleUsd,
      blockingCode: 'exceeds_bank_cap',
      reasonEn: `Requested amount exceeds eligible limit ($${maxEligibleAmountUsd.toLocaleString()}).`,
      reasonVi: `Số tiền vay vượt hạn mức được duyệt.`,
    };
  }

  return {
    approved: true,
    maxEligibleAmountUsd,
    offeredAnnualRate,
    bankSpreadBps,
    borrowerRiskPremiumBps,
    collateralEligibleUsd,
    reasonEn: 'Approved under credit & liquidity checks.',
    reasonVi: 'Được phê duyệt theo hạn mức tín dụng và thanh khoản.',
  };
}

/**
 * Originates a loan:
 * - Locks collateral in `collateralRegistry` (no double pledging).
 * - Deducts finite bank `availablePoolUsd`.
 * - Credits cash via `recordCanonicalFinancialEvent(category: 'loan_disbursement')` (liability, NOT revenue).
 */
export function originateLoan(params: {
  banking: BankingSystemState;
  moneyUsd: number;
  ledger: FinancialLedgerState | undefined;
  bankId: BankTierId;
  productType: LoanProductType;
  principalUsd: number;
  rateType: InterestRateType;
  termMonths: number;
  annualInterestRate: number;
  bankSpreadBps: number;
  borrowerRiskPremiumBps: number;
  collateralAssetIds?: string[];
  products?: ProductRecord[];
  currentDay: number;
  simEpochMs: number;
  dayKey: string;
}): {
  ok: boolean;
  nextBanking: BankingSystemState;
  nextMoneyUsd: number;
  nextLedger: FinancialLedgerState | undefined;
  loan: LoanContract | null;
  error?: string;
} {
  const bank = params.banking.banks[params.bankId];
  const principal = roundUsd(params.principalUsd);
  if (!bank || principal <= 0 || principal > bank.availablePoolUsd) {
    return {
      ok: false,
      nextBanking: params.banking,
      nextMoneyUsd: params.moneyUsd,
      nextLedger: params.ledger,
      loan: null,
      error: 'insufficient_bank_pool',
    };
  }

  const nextRegistry: Record<string, CollateralAssetRecord> = {
    ...params.banking.collateralRegistry,
  };
  const assetIds = params.productType === 'asset_backed' ? params.collateralAssetIds ?? [] : [];

  // Strict double-pledge protection inside mutation
  for (const assetId of assetIds) {
    if (nextRegistry[assetId]?.status === 'pledged') {
      return {
        ok: false,
        nextBanking: params.banking,
        nextMoneyUsd: params.moneyUsd,
        nextLedger: params.ledger,
        loan: null,
        error: 'collateral_already_pledged',
      };
    }
  }

  const loanId = `loan_${params.banking.nextLoanSeq}_${params.bankId}`;
  for (const assetId of assetIds) {
    const productId = assetId.startsWith('product:') ? assetId.slice(8) : assetId;
    const prod = params.products?.find((p) => p.productId === productId);
    const appraisal = prod
      ? appraiseProductCollateral({ product: prod, currentDay: params.currentDay })
      : { assetId, appraisedValueUsd: principal, monthlyMrrUsd: 0 };
    nextRegistry[assetId] = {
      assetId,
      assetType: 'software_product',
      productId,
      productTitle: prod?.title ?? productId,
      appraisedValueUsd: appraisal.appraisedValueUsd,
      status: 'pledged',
      pledgedToLoanId: loanId,
      pledgedToBankId: params.bankId,
      lastAppraisedDay: params.currentDay,
    };
  }

  const loan: LoanContract = {
    id: loanId,
    bankId: params.bankId,
    productType: params.productType,
    rateType: params.rateType,
    principalUsd: principal,
    remainingPrincipalUsd: principal,
    annualInterestRate: params.annualInterestRate,
    bankSpreadBps: params.bankSpreadBps,
    borrowerRiskPremiumBps: params.borrowerRiskPremiumBps,
    termMonths: Math.max(3, Math.round(params.termMonths)),
    monthlyInstallmentUsd: computeMonthlyInstallment(
      principal,
      params.annualInterestRate,
      params.termMonths
    ),
    startDay: params.currentDay,
    nextDueDay: params.currentDay + 30,
    nextRateResetDay: params.rateType === 'floating' ? params.currentDay + 30 : null,
    lastInterestAccruedDay: params.currentDay,
    accruedInterestUsd: 0,
    lateFeesUsd: 0,
    missedPaymentsCount: 0,
    consecutiveMissedPayments: 0,
    graceDays: 5,
    defaultAfterMissedPayments: 3,
    collateralAssetIds: [...assetIds],
    status: 'active',
    earlyRepaymentPenaltyRate: params.rateType === 'fixed' ? 0.015 : 0,
    payments: [],
  };

  const disburseRes = recordCanonicalFinancialEvent({
    moneyUsd: params.moneyUsd,
    ledger: params.ledger,
    timestampSimMs: params.simEpochMs,
    dayKey: params.dayKey,
    type: 'income',
    category: 'loan_disbursement',
    amountUsd: principal,
    eventKey: `loan_disburse_${loanId}`,
    descriptionEn: `${bank.nameEn} loan disbursement (${params.rateType})`,
    descriptionVi: `Giải ngân khoản vay ${bank.nameVi} (${params.rateType})`,
    source: 'system_billing',
    accountingClass: 'actual',
  });

  const hist: CreditHistoryRecord = {
    id: `ch_${params.currentDay}_${loanId}`,
    day: params.currentDay,
    eventType: 'loan_originated',
    deltaScore: 0,
    loanId,
    noteEn: `Originated $${principal.toLocaleString()} loan at ${bank.nameEn}.`,
    noteVi: `Ký khoản vay $${principal.toLocaleString()} tại ${bank.nameVi}.`,
  };

  return {
    ok: true,
    loan,
    nextMoneyUsd: disburseRes.nextMoneyUsd,
    nextLedger: disburseRes.nextLedger,
    nextBanking: {
      ...params.banking,
      banks: {
        ...params.banking.banks,
        [params.bankId]: {
          ...bank,
          availablePoolUsd: roundUsd(bank.availablePoolUsd - principal),
        },
      },
      loans: [loan, ...params.banking.loans],
      collateralRegistry: nextRegistry,
      creditHistory: [hist, ...params.banking.creditHistory].slice(0, 80),
      nextLoanSeq: params.banking.nextLoanSeq + 1,
    },
  };
}

function releaseCollateralForLoan(
  registry: Record<string, CollateralAssetRecord>,
  loan: LoanContract,
  foreclose: boolean
): Record<string, CollateralAssetRecord> {
  const next = { ...registry };
  for (const assetId of loan.collateralAssetIds) {
    const rec = next[assetId];
    if (!rec || rec.pledgedToLoanId !== loan.id) continue;
    next[assetId] = {
      ...rec,
      status: foreclose ? 'foreclosed' : 'available',
      pledgedToLoanId: foreclose ? loan.id : null,
      pledgedToBankId: foreclose ? loan.bankId : null,
    };
  }
  return next;
}

/**
 * Early or manual full/partial repayment.
 * Releases collateral immediately when `remainingPrincipalUsd <= 0`.
 */
export function repayLoanPrincipal(params: {
  banking: BankingSystemState;
  moneyUsd: number;
  ledger: FinancialLedgerState | undefined;
  loanId: string;
  paymentAmountUsd: number;
  currentDay: number;
  simEpochMs: number;
  dayKey: string;
}): {
  ok: boolean;
  nextBanking: BankingSystemState;
  nextMoneyUsd: number;
  nextLedger: FinancialLedgerState | undefined;
  error?: string;
} {
  const idx = params.banking.loans.findIndex((l) => l.id === params.loanId);
  if (idx === -1) {
    return {
      ok: false,
      nextBanking: params.banking,
      nextMoneyUsd: params.moneyUsd,
      nextLedger: params.ledger,
      error: 'loan_not_found',
    };
  }
  const loan = params.banking.loans[idx];
  if (loan.status !== 'active') {
    return {
      ok: false,
      nextBanking: params.banking,
      nextMoneyUsd: params.moneyUsd,
      nextLedger: params.ledger,
      error: 'loan_not_active',
    };
  }

  const dueInterest = roundUsd(loan.accruedInterestUsd);
  const totalPayoff = roundUsd(loan.remainingPrincipalUsd + dueInterest + loan.lateFeesUsd);
  const payAmount = roundUsd(Math.min(Math.max(0, params.paymentAmountUsd), totalPayoff));
  if (payAmount <= 0 || params.moneyUsd < payAmount) {
    return {
      ok: false,
      nextBanking: params.banking,
      nextMoneyUsd: params.moneyUsd,
      nextLedger: params.ledger,
      error: 'insufficient_funds',
    };
  }

  let money = params.moneyUsd;
  let ledger = params.ledger;
  let remaining = payAmount;

  const interestPaid = roundUsd(Math.min(remaining, dueInterest));
  remaining = roundUsd(remaining - interestPaid);
  const latePaid = roundUsd(Math.min(remaining, loan.lateFeesUsd));
  remaining = roundUsd(remaining - latePaid);
  const principalPaid = roundUsd(Math.min(remaining, loan.remainingPrincipalUsd));

  if (interestPaid > 0) {
    const r = recordCanonicalFinancialEvent({
      moneyUsd: money,
      ledger,
      timestampSimMs: params.simEpochMs,
      dayKey: params.dayKey,
      type: 'expense',
      category: 'loan_interest',
      amountUsd: interestPaid,
      descriptionEn: `Interest payment (${loan.id})`,
      descriptionVi: `Trả lãi vay (${loan.id})`,
      source: 'manual',
      accountingClass: 'actual',
    });
    money = r.nextMoneyUsd;
    ledger = r.nextLedger;
  }
  if (latePaid > 0) {
    const r = recordCanonicalFinancialEvent({
      moneyUsd: money,
      ledger,
      timestampSimMs: params.simEpochMs,
      dayKey: params.dayKey,
      type: 'expense',
      category: 'loan_late_fee',
      amountUsd: latePaid,
      descriptionEn: `Late fee payment (${loan.id})`,
      descriptionVi: `Trả phí phạt trễ hạn (${loan.id})`,
      source: 'manual',
      accountingClass: 'actual',
    });
    money = r.nextMoneyUsd;
    ledger = r.nextLedger;
  }
  if (principalPaid > 0) {
    const r = recordCanonicalFinancialEvent({
      moneyUsd: money,
      ledger,
      timestampSimMs: params.simEpochMs,
      dayKey: params.dayKey,
      type: 'expense',
      category: 'loan_principal_repayment',
      amountUsd: principalPaid,
      descriptionEn: `Principal repayment (${loan.id})`,
      descriptionVi: `Trả gốc khoản vay (${loan.id})`,
      source: 'manual',
      accountingClass: 'actual',
    });
    money = r.nextMoneyUsd;
    ledger = r.nextLedger;
  }

  const nextRemainingPrincipal = roundUsd(Math.max(0, loan.remainingPrincipalUsd - principalPaid));
  const fullyPaid = nextRemainingPrincipal <= 0.01 && roundUsd(dueInterest - interestPaid) <= 0.01;
  const updatedLoan: LoanContract = {
    ...loan,
    remainingPrincipalUsd: fullyPaid ? 0 : nextRemainingPrincipal,
    accruedInterestUsd: fullyPaid ? 0 : roundUsd(dueInterest - interestPaid),
    lateFeesUsd: roundUsd(loan.lateFeesUsd - latePaid),
    status: fullyPaid ? 'repaid' : 'active',
  };

  const nextLoans = [...params.banking.loans];
  nextLoans[idx] = updatedLoan;
  const bank = params.banking.banks[loan.bankId];
  const nextRegistry = fullyPaid
    ? releaseCollateralForLoan(params.banking.collateralRegistry, updatedLoan, false)
    : params.banking.collateralRegistry;

  const nextHistory = [...params.banking.creditHistory];
  let nextScore = params.banking.creditScore;
  if (fullyPaid) {
    nextScore = Math.min(850, nextScore + 18);
    nextHistory.unshift({
      id: `ch_repaid_${params.currentDay}_${loan.id}`,
      day: params.currentDay,
      eventType: 'loan_repaid',
      deltaScore: 18,
      loanId: loan.id,
      noteEn: `Loan ${loan.id} fully repaid; collateral released.`,
      noteVi: `Đã tất toán khoản vay ${loan.id}; giải chấp tài sản.`,
    });
  }

  return {
    ok: true,
    nextMoneyUsd: money,
    nextLedger: ledger,
    nextBanking: {
      ...params.banking,
      banks: {
        ...params.banking.banks,
        [loan.bankId]: {
          ...bank,
          availablePoolUsd: Math.min(
            bank.lendingCapitalUsd,
            roundUsd(bank.availablePoolUsd + principalPaid)
          ),
        },
      },
      loans: nextLoans,
      collateralRegistry: nextRegistry,
      creditScore: nextScore,
      creditHistory: nextHistory.slice(0, 80),
    },
  };
}

/**
 * Deterministic daily Banking tick:
 * - Accrues interest from elapsed simulated days (never per frame).
 * - Applies floating-rate resets only on documented reset dates (fixed rates stay locked).
 * - Processes monthly installments; applies late fees & credit penalties on misses;
 *   forecloses collateral only after `defaultAfterMissedPayments` consecutive misses.
 */
export function processDailyBankingTick(params: {
  banking: BankingSystemState;
  moneyUsd: number;
  ledger: FinancialLedgerState | undefined;
  currentDay: number;
  simEpochMs: number;
  dayKey: string;
}): {
  nextBanking: BankingSystemState;
  nextMoneyUsd: number;
  nextLedger: FinancialLedgerState | undefined;
} {
  if (params.currentDay <= params.banking.lastProcessedLoanDay) {
    return {
      nextBanking: params.banking,
      nextMoneyUsd: params.moneyUsd,
      nextLedger: params.ledger,
    };
  }

  let money = params.moneyUsd;
  let ledger = params.ledger;
  let creditScore = params.banking.creditScore;
  const nextBanks = { ...params.banking.banks };
  let nextRegistry = { ...params.banking.collateralRegistry };
  const nextHistory = [...params.banking.creditHistory];
  const nextLoans: LoanContract[] = [];

  for (const rawLoan of params.banking.loans) {
    if (rawLoan.status !== 'active') {
      nextLoans.push(rawLoan);
      continue;
    }

    let loan: LoanContract = { ...rawLoan, payments: [...rawLoan.payments] };

    // 1. Daily interest accrual
    const daysElapsed = Math.max(0, params.currentDay - loan.lastInterestAccruedDay);
    if (daysElapsed > 0) {
      const dailyInterest = (loan.remainingPrincipalUsd * loan.annualInterestRate * daysElapsed) / 360;
      loan.accruedInterestUsd = roundUsd(loan.accruedInterestUsd + dailyInterest);
      loan.lastInterestAccruedDay = params.currentDay;
    }

    // 2. Floating rate reset (NEVER modifies fixed-rate loans or retroactive interest)
    if (
      loan.rateType === 'floating' &&
      loan.nextRateResetDay !== null &&
      params.currentDay >= loan.nextRateResetDay
    ) {
      const newRate =
        Math.round(
          (params.banking.marketBaseRateAnnual +
            (loan.bankSpreadBps + loan.borrowerRiskPremiumBps) / 10000) *
            10000
        ) / 10000;
      loan.annualInterestRate = Math.max(0.01, newRate);
      loan.nextRateResetDay = loan.nextRateResetDay + 30;
    }

    // 3. Monthly due payment
    if (params.currentDay >= loan.nextDueDay) {
      const interestDue = roundUsd(loan.accruedInterestUsd);
      const principalDue = roundUsd(
        Math.min(loan.remainingPrincipalUsd, Math.max(0, loan.monthlyInstallmentUsd - interestDue))
      );
      const totalDue = roundUsd(interestDue + principalDue);
      const installmentNumber = loan.payments.length + 1;

      if (money >= totalDue) {
        if (interestDue > 0) {
          const ri = recordCanonicalFinancialEvent({
            moneyUsd: money,
            ledger,
            timestampSimMs: params.simEpochMs,
            dayKey: params.dayKey,
            type: 'expense',
            category: 'loan_interest',
            amountUsd: interestDue,
            eventKey: `loan_int_${loan.id}_i${installmentNumber}`,
            descriptionEn: `Loan interest #${installmentNumber} (${loan.id})`,
            descriptionVi: `Lãi vay kỳ #${installmentNumber} (${loan.id})`,
            source: 'system_billing',
            accountingClass: 'actual',
          });
          money = ri.nextMoneyUsd;
          ledger = ri.nextLedger;
        }
        if (principalDue > 0) {
          const rp = recordCanonicalFinancialEvent({
            moneyUsd: money,
            ledger,
            timestampSimMs: params.simEpochMs,
            dayKey: params.dayKey,
            type: 'expense',
            category: 'loan_principal_repayment',
            amountUsd: principalDue,
            eventKey: `loan_prin_${loan.id}_i${installmentNumber}`,
            descriptionEn: `Loan principal #${installmentNumber} (${loan.id})`,
            descriptionVi: `Trả gốc vay kỳ #${installmentNumber} (${loan.id})`,
            source: 'system_billing',
            accountingClass: 'actual',
          });
          money = rp.nextMoneyUsd;
          ledger = rp.nextLedger;
        }

        loan.remainingPrincipalUsd = roundUsd(Math.max(0, loan.remainingPrincipalUsd - principalDue));
        loan.accruedInterestUsd = 0;
        loan.consecutiveMissedPayments = 0;
        loan.nextDueDay += 30;
        loan.payments.push({
          installmentNumber,
          dueDay: params.currentDay,
          paidDay: params.currentDay,
          principalUsd: principalDue,
          interestUsd: interestDue,
          lateFeeUsd: 0,
          status: 'paid',
        });

        const bank = nextBanks[loan.bankId];
        nextBanks[loan.bankId] = {
          ...bank,
          availablePoolUsd: Math.min(
            bank.lendingCapitalUsd,
            roundUsd(bank.availablePoolUsd + principalDue)
          ),
        };

        creditScore = Math.min(850, creditScore + 4);
        if (loan.remainingPrincipalUsd <= 0.01) {
          loan.remainingPrincipalUsd = 0;
          loan.status = 'repaid';
          nextRegistry = releaseCollateralForLoan(nextRegistry, loan, false);
          nextHistory.unshift({
            id: `ch_paid_${params.currentDay}_${loan.id}`,
            day: params.currentDay,
            eventType: 'loan_repaid',
            deltaScore: 12,
            loanId: loan.id,
            noteEn: `Loan ${loan.id} completed; collateral released.`,
            noteVi: `Hoàn tất khoản vay ${loan.id}; đã giải chấp tài sản.`,
          });
        }
      } else {
        // Missed payment: grace/late fee & credit risk escalation
        const lateFee = roundUsd(Math.max(25, totalDue * 0.05));
        loan.missedPaymentsCount += 1;
        loan.consecutiveMissedPayments += 1;
        loan.lateFeesUsd = roundUsd(loan.lateFeesUsd + lateFee);
        loan.nextDueDay += 30;
        creditScore = Math.max(300, creditScore - 35);

        const isDefault = loan.consecutiveMissedPayments >= loan.defaultAfterMissedPayments;
        loan.payments.push({
          installmentNumber,
          dueDay: params.currentDay,
          paidDay: null,
          principalUsd: principalDue,
          interestUsd: interestDue,
          lateFeeUsd: lateFee,
          status: isDefault ? 'defaulted' : 'missed',
        });

        nextHistory.unshift({
          id: `ch_miss_${params.currentDay}_${loan.id}_${installmentNumber}`,
          day: params.currentDay,
          eventType: isDefault ? 'loan_defaulted' : 'payment_missed',
          deltaScore: -35,
          loanId: loan.id,
          noteEn: isDefault
            ? `Loan ${loan.id} defaulted; collateral foreclosed.`
            : `Missed installment #${installmentNumber} on ${loan.id}.`,
          noteVi: isDefault
            ? `Khoản vay ${loan.id} vỡ nợ; tài sản thế chấp bị xử lý.`
            : `Trễ hạn kỳ #${installmentNumber} của khoản vay ${loan.id}.`,
        });

        if (isDefault) {
          loan.status = 'defaulted';
          nextRegistry = releaseCollateralForLoan(nextRegistry, loan, true);
        }
      }
    }

    nextLoans.push(loan);
  }

  return {
    nextMoneyUsd: money,
    nextLedger: ledger,
    nextBanking: {
      ...params.banking,
      banks: nextBanks,
      loans: nextLoans,
      collateralRegistry: nextRegistry,
      creditScore,
      creditHistory: nextHistory.slice(0, 80),
      lastProcessedLoanDay: params.currentDay,
    },
  };
}
