# Economic Simulation Architecture

The Full Game economic simulation runs on one connected, deterministic, offline core under `src/core/economy/` driven by the authoritative `GameClock` (`src/core/clock/gameClock.ts`).

## Shared Tick Order (Midnight Rollover in `src/engine/simulation.ts`)
1. **News & Economic Events** (`processDailyNewsTick`): evaluates scheduled, chained, and deterministic random templates; releases fictional AI models into `aiCore.models`; shifts demand, bounded pool capacity, compliance floors, benchmark interest rates, and bank liquidity; marks affected research reports stale.
2. **Finite Markets & Competitors** (`simulateDailyMarketTick`): enforces strict pool conservation (`sum(playerCustomers) + sum(competitorCustomers) + unservedCustomers === totalPotentialCustomers`), updates competitor quality, calculates saturation-dampened acquisition and churn.
3. **Banking & Credit** (`processDailyBankingTick`): accrues daily interest from elapsed simulated days, resets floating-rate loans on reset dates (fixed rates stay locked), settles monthly installments, applies late fees/delinquency, and forecloses collateral only after sustained default.
4. **Corporate Taxation** (`processDailyTaxTick`): accrues taxable revenue and deductible expenses from canonical ledger entries, synchronizes Automatic Tax Reserve when enabled, and settles quarterly marginal brackets.

## Core Invariants
- All calculations use internal USD base units and `roundUsd()` cent precision.
- Loan principal, principal repayments, tax reserve transfers, and prepaid AI top-ups are strictly classified so nothing is double-counted.
- Demo edition restrictions are never applied to the Full Game.
