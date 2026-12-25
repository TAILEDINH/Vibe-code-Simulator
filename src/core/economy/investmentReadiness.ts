import { roundUsd } from '../finance/accountingService';
import type { ProductRecord } from '../products/productRegistry';
import { appraiseProductCollateral } from './bankingEngine';
import type {
  AcquirableAssetIdentity,
  CompanyValuationSnapshot,
  WorldEconomyState,
} from './types';

/**
 * Computes a clean company valuation snapshot keeping Debt and Equity strictly separate.
 * Prepared for future Equity Financing & M&A systems without exposing incomplete UI.
 */
export function computeCompanyValuation(params: {
  moneyUsd: number;
  products: ProductRecord[];
  economy: WorldEconomyState;
  currentDay: number;
}): CompanyValuationSnapshot {
  let productAssetsValueUsd = 0;
  let recurringRevenueMonthlyUsd = 0;

  for (const prod of params.products) {
    const app = appraiseProductCollateral({
      product: prod,
      currentDay: params.currentDay,
    });
    productAssetsValueUsd += app.appraisedValueUsd;
    recurringRevenueMonthlyUsd += app.monthlyMrrUsd;
  }

  const totalDebtUsd = params.economy.banking.loans
    .filter((l) => l.status === 'active')
    .reduce(
      (sum, l) => sum + l.remainingPrincipalUsd + l.accruedInterestUsd + l.lateFeesUsd,
      0
    );

  const taxLiabilitiesUsd =
    params.economy.tax.estimatedTaxLiabilityUsd +
    params.economy.tax.outstandingTaxPayableUsd +
    params.economy.tax.accruedPenaltiesUsd;

  const cashUsd = roundUsd(params.moneyUsd);
  const assets = roundUsd(productAssetsValueUsd);
  const debt = roundUsd(totalDebtUsd);
  const taxes = roundUsd(taxLiabilitiesUsd);
  const enterpriseValueUsd = roundUsd(Math.max(0, assets + Math.max(0, cashUsd)));
  const equityValueUsd = roundUsd(assets + cashUsd - debt - taxes);

  return {
    computedAtDay: params.currentDay,
    cashUsd,
    productAssetsValueUsd: assets,
    recurringRevenueAnnualUsd: roundUsd(recurringRevenueMonthlyUsd * 12),
    totalDebtUsd: debt,
    taxLiabilitiesUsd: taxes,
    enterpriseValueUsd,
    equityValueUsd,
  };
}

export function listAcquirablePlayerAssets(params: {
  ownerCompanyId: string;
  products: ProductRecord[];
  economy: WorldEconomyState;
  currentDay: number;
}): AcquirableAssetIdentity[] {
  return params.products.map((p) => {
    const assetId = `product:${p.productId}`;
    const reg = params.economy.banking.collateralRegistry[assetId];
    const app = appraiseProductCollateral({ product: p, currentDay: params.currentDay });
    return {
      assetId,
      ownerCompanyId: params.ownerCompanyId,
      assetType: 'software_product',
      estimatedValueUsd: app.appraisedValueUsd,
      pledged: reg?.status === 'pledged',
    };
  });
}
