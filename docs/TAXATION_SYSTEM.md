# Corporate Taxation System

Implemented in `src/core/economy/taxEngine.ts` and `game-data/taxation/jurisdictions.json`.

## Marginal Progressive Brackets
`calculateProgressiveCorporateTax` evaluates each profit band independently using cent-precision math (`roundUsd`). It never applies the highest marginal rate to total profit.

Example (`jurisdiction_normal`, quarterly):
- First `$10,000`: `0%`
- `$10,000–$50,000`: `10%`
- `$50,000–$100,000`: `20%`
- Above `$100,000`: `30%`

## Taxable Profit Rules
- Includes taxable revenue (`product_revenue`, `subscription_cash`, `work_income`) minus eligible deductible expenses and loss carryforwards.
- Excludes `loan_disbursement`, `loan_principal_repayment`, `tax_reserve_transfer`, `corporate_tax`, and `ai_prepaid_credit`.
- Actual AI credit consumption deducts once via `memo_prepaid_usage` (`ai_api_usage`).

## Automatic Tax Reserve & Settlement
- **ON**: allocates available operating cash to `taxReserveUsd` via internal `tax_reserve_transfer` (not an expense) and refunds excess reserve on settlement.
- **OFF**: keeps working capital in operating cash while continuing to accrue full tax liability.
- At quarterly settlement, `taxReserveUsd` is applied first and any remaining balance is debited via `corporate_tax` (`allowOverdraft: true`), integrating with the existing financial-distress flow without forgiving or double-charging tax.
