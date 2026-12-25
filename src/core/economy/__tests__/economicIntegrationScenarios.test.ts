import { describe, expect, it } from 'vitest';
import {
  advanceGameTime,
  applyForBankLoanAction,
  createInitialState,
  setAutoTaxReserveAction,
  startMarketResearchAction,
} from '../../../engine/simulation';
import { getCurrentObjective } from '../../../engine/objectives';
import {
  assertMarketCellInvariants,
  computeCompanyValuation,
  evaluateHardModeGate,
  makeMarketId,
} from '../index';

describe('Connected Economic Simulation Integration Scenarios (A–G)', () => {
  it('runs a full connected economy cycle across News → Market → Research → Tax Reserve → Bank Loan', () => {
    // Scenario A: Start company, run research, clear Objective 3/11
    let state = createInitialState(1000, 'en-US', 'normal');
    state = { ...state, money: 5000, aiPlanId: 'starter' };

    expect(getCurrentObjective(state).stepIndex).toBe(3);
    const startRes = startMarketResearchAction(
      state,
      {
        industryId: 'property_management',
        regionId: 'town',
        segmentId: 'small_landlords',
        depth: 'standard',
      },
      1000
    );
    expect(startRes.ok).toBe(true);
    state = advanceGameTime(startRes.state, 180, 2000).state;
    expect(getCurrentObjective(state).stepIndex).not.toBe(3);

    // Scenario D: Advance through Day 14 (new AI model) and Day 22 (property regulation -> stale report)
    state = advanceGameTime(state, 24 * 60 * 24, 3000).state;
    expect(state.aiCore.models['aethermind_forge_5']).toBeDefined();
    const pmId = makeMarketId('property_management', 'town', 'small_landlords');
    const pmReport = state.economy!.researchReports.find((r) => r.marketId === pmId && r.status === 'completed');
    expect(pmReport?.stale).toBe(true);
    expect(assertMarketCellInvariants(state.economy!.markets[pmId]).valid).toBe(true);

    // Scenario E: Toggle Automatic Tax Reserve OFF and confirm persistence in state
    state = setAutoTaxReserveAction(state, false);
    expect(state.economy!.tax.autoReserveEnabled).toBe(false);

    // Scenario F: Standard loan origination increases cash & debt without creating taxable revenue
    const cashBefore = state.money;
    const poolBefore = state.economy!.banking.banks.town_bank.availablePoolUsd;
    const loanRes = applyForBankLoanAction(state, {
      bankId: 'town_bank',
      productType: 'standard_business',
      principalUsd: 2000,
      rateType: 'fixed',
      termMonths: 12,
    });
    expect(loanRes.ok).toBe(true);
    expect(loanRes.state.money).toBe(cashBefore + 2000);
    expect(loanRes.state.economy!.banking.banks.town_bank.availablePoolUsd).toBe(poolBefore - 2000);

    // Valuation cleanly separates enterprise assets vs debt
    const val = computeCompanyValuation({
      moneyUsd: loanRes.state.money,
      products: loanRes.state.productRegistry,
      economy: loanRes.state.economy!,
      currentDay: loanRes.state.calendar.totalDaysElapsed,
    });
    expect(val.totalDebtUsd).toBeGreaterThanOrEqual(2000);

    // Scenario G: Hard Mode Academy gate active on fresh Hard run
    const hard = createInitialState(1000, 'en-US', 'hard');
    expect(evaluateHardModeGate('hard', hard.academy, 'advanced_implementation').allowed).toBe(false);
  });
});
