# Banking & Business Credit System

Implemented in `src/core/economy/bankingEngine.ts`, `game-data/banking/banks.json`, and `src/components/TaxAndBankingPanels.tsx`.

## Five Fictional Tiers
1. `town_bank` — Std cap `$10K`, Secured cap `$1M`, LTV `55%`
2. `district_bank` — Std cap `$35K`, Secured cap `$2.5M`, LTV `60%`
3. `city_bank` — Std cap `$100K`, Secured cap `$8M`, LTV `65%`
4. `provincial_bank` — Std cap `$300K`, Secured cap `$20M`, LTV `70%`
5. `national_bank` — Std cap `$1M`, Secured cap `$60M`, LTV `75%`

Each bank maintains finite `lendingCapitalUsd` and `availablePoolUsd`.

## Collateral Appraisal & Double-Pledge Protection
- `appraiseProductCollateral` conservatively values products from recurring MRR, net profit, retention, quality, and age (not raw historical sales).
- `collateralRegistry` tracks each `product:{productId}` asset (`available` | `pledged` | `foreclosed`).
- A pledged asset cannot be pledged to a second loan at any bank; repayment in full releases it back to `available`.

## Fixed vs Floating Rates
- `fixed`: rate locked at origination regardless of benchmark news.
- `floating`: reprices every 30 simulated days using `marketBaseRateAnnual + bankSpread + borrowerRiskPremium` without retroactively altering prior accrued interest.
