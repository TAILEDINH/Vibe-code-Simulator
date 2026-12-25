import { describe, expect, it } from 'vitest';
import {
  SUBSCRIPTION_PLAN_REGISTRY,
  getAccountCanonicalStatus,
  splitCreditAndOverage,
} from '../index';
import {
  buyProviderSubscriptionAction,
  createInitialState,
  settleApiOperationWithOverageAction,
  topUpApiAccountCreditsAction,
  updateApiBillingSettingsAction,
} from '../../../engine/simulation';
import { parseAndApplyOffline } from '../../../engine/storage';
import { SUPPORTED_LOCALES } from '../../../i18n/locales';
import { getCreditOverageCopy } from '../../../i18n/creditOverageCopy';
import type { GameState } from '../../../types/game';

function findPaygPlanKey(): string {
  const found = Object.values(SUBSCRIPTION_PLAN_REGISTRY).find(
    (p) => p.billingModel === 'pay_as_you_go_api' && p.providerId === 'openai'
  );
  if (!found) {
    throw new Error('No OpenAI PAYG plan found');
  }
  return found.id;
}

function createPaygState(
  walletUsd: number,
  prepaidCreditUsd: number,
  overagesEnabled: boolean
): { state: GameState; accountId: string } {
  let state = createInitialState(1_760_000_000_000, 'vi-VN');
  state = {
    ...state,
    money: 1000,
    aiCore: {
      ...state.aiCore,
      accountSlots: { currentCapacity: 4, upgradeTier: 2 },
    },
  };
  const before = new Set(Object.keys(state.aiCore.accounts));
  const bought = buyProviderSubscriptionAction(state, findPaygPlanKey());
  expect(bought.error).toBeUndefined();
  state = bought.state;
  const accountId = Object.keys(state.aiCore.accounts).find((id) => !before.has(id))!;
  const acct = state.aiCore.accounts[accountId]!;
  state = {
    ...state,
    money: walletUsd,
    aiCore: {
      ...state.aiCore,
      accounts: {
        ...state.aiCore.accounts,
        [accountId]: {
          ...acct,
          billingTransactions: [],
          budget: {
            ...acct.budget,
            billingModel: 'pay_as_you_go_api',
            prepaidCreditBalanceUsd: prepaidCreditUsd,
            totalPrepaidDepositedUsd: prepaidCreditUsd,
            spentThisPeriodUsd: 0,
            totalApiSpendUsd: 0,
            totalOverageSpendUsd: 0,
            monthlyBudgetUsd: null,
            creditOveragesEnabled: overagesEnabled,
          },
        },
      },
    },
  };
  return { state, accountId };
}

describe('AI Credit Overages — Two-Source Sequential Billing (Tests A–H)', () => {
  it('Test A — purchasing AI credits deducts wallet once and credits AI balance', () => {
    const { state: base, accountId } = createPaygState(10_000_000, 0, false);
    // Use exact integer units (representing 10M wallet, 3M purchase)
    const topped = topUpApiAccountCreditsAction(base, accountId, 3_000_000);
    expect(topped.error).toBeUndefined();
    expect(topped.state.money).toBe(7_000_000);
    expect(topped.state.aiCore.accounts[accountId]!.budget.prepaidCreditBalanceUsd).toBeGreaterThan(0);
    expect(
      topped.state.aiCore.accounts[accountId]!.billingTransactions?.some(
        (tx) => tx.type === 'api_credit_topup'
      )
    ).toBe(true);
  });

  it('Test B — normal credit consumption deducts purchased credits ONLY and leaves wallet untouched', () => {
    const { state, accountId } = createPaygState(7_000_000, 3_000_000, true);
    const res = settleApiOperationWithOverageAction(state, accountId, 'op_normal_500k', 500_000);
    expect(res.error).toBeUndefined();
    expect(res.creditUsedUsd).toBe(500_000);
    expect(res.overageUsd).toBe(0);
    expect(res.state.money).toBe(7_000_000);
    expect(res.state.aiCore.accounts[accountId]!.budget.prepaidCreditBalanceUsd).toBe(2_500_000);

    const txs = res.state.aiCore.accounts[accountId]!.billingTransactions ?? [];
    expect(txs.some((t) => t.type === 'api_usage_charge' && t.amountUsd === 500_000)).toBe(true);
    expect(txs.some((t) => t.type === 'api_credit_overage')).toBe(false);
  });

  it('Test C — exhausted credits with overages OFF blocks usage and protects wallet', () => {
    const { state, accountId } = createPaygState(5_000_000, 0, false);
    const canonical = getAccountCanonicalStatus(
      state.aiCore,
      accountId,
      state.gameClock.simEpochMs,
      100,
      100,
      state.money
    );
    expect(canonical.eligible).toBe(false);
    expect(canonical.blockingReason).toBe('insufficient_prepaid_credits');

    const res = settleApiOperationWithOverageAction(state, accountId, 'op_blocked_off', 100);
    expect(res.error).toBe('insufficient_prepaid_credits');
    expect(res.state.money).toBe(5_000_000);
    expect(res.state.aiCore.accounts[accountId]!.budget.prepaidCreditBalanceUsd).toBe(0);
  });

  it('Test D — exhausted credits with overages ON charges wallet directly once', () => {
    const { state, accountId } = createPaygState(5_000_000, 0, true);
    const canonical = getAccountCanonicalStatus(
      state.aiCore,
      accountId,
      state.gameClock.simEpochMs,
      100,
      150_000,
      state.money
    );
    expect(canonical.eligible).toBe(true);
    expect(canonical.credit.overageActive).toBe(true);

    const res = settleApiOperationWithOverageAction(state, accountId, 'op_overage_only', 150_000);
    expect(res.error).toBeUndefined();
    expect(res.creditUsedUsd).toBe(0);
    expect(res.overageUsd).toBe(150_000);
    expect(res.state.money).toBe(4_850_000);
    expect(res.state.aiCore.accounts[accountId]!.budget.prepaidCreditBalanceUsd).toBe(0);
    expect(res.state.aiCore.accounts[accountId]!.budget.totalOverageSpendUsd).toBe(150_000);

    const txs = res.state.aiCore.accounts[accountId]!.billingTransactions ?? [];
    expect(txs.some((t) => t.type === 'api_credit_overage' && t.amountUsd === 150_000)).toBe(true);
    expect(txs.some((t) => t.type === 'api_usage_charge')).toBe(false);
  });

  it('Test E — partial credit boundary (80,000 credit + 40,000 wallet overage = 120,000 total, no double charge)', () => {
    const { state, accountId } = createPaygState(1_000_000, 80_000, true);

    const directSplit = splitCreditAndOverage({
      costUsd: 120_000,
      prepaidCreditBalanceUsd: 80_000,
      creditOveragesEnabled: true,
      walletBalanceUsd: 1_000_000,
    });
    expect(directSplit).toEqual({
      creditUsedUsd: 80_000,
      overageUsd: 40_000,
      creditBalanceAfterUsd: 0,
      authorized: true,
    });

    const res = settleApiOperationWithOverageAction(state, accountId, 'op_boundary_120k', 120_000);
    expect(res.error).toBeUndefined();
    expect(res.creditUsedUsd).toBe(80_000);
    expect(res.overageUsd).toBe(40_000);
    expect(res.state.aiCore.accounts[accountId]!.budget.prepaidCreditBalanceUsd).toBe(0);
    expect(res.state.money).toBe(960_000); // Deducted ONLY 40,000!

    const txs = res.state.aiCore.accounts[accountId]!.billingTransactions ?? [];
    expect(txs.some((t) => t.type === 'api_usage_charge' && t.amountUsd === 80_000)).toBe(true);
    expect(txs.some((t) => t.type === 'api_credit_overage' && t.amountUsd === 40_000)).toBe(true);
  });

  it('Test F — insufficient wallet with overages ON pauses safely with zero negative balances', () => {
    const { state, accountId } = createPaygState(25_000, 0, true);
    const canonical = getAccountCanonicalStatus(
      state.aiCore,
      accountId,
      state.gameClock.simEpochMs,
      100,
      50_000,
      state.money
    );
    expect(canonical.eligible).toBe(false);
    expect(canonical.blockingReason).toBe('insufficient_wallet_for_overage');

    const res = settleApiOperationWithOverageAction(state, accountId, 'op_too_expensive', 50_000);
    expect(res.error).toBe('insufficient_wallet_for_overage');
    expect(res.state.money).toBe(25_000);
    expect(res.state.aiCore.accounts[accountId]!.budget.prepaidCreditBalanceUsd).toBe(0);
  });

  it('Test G — toggle state, credit balance, and overage spend persist across save/load', () => {
    const { state: base, accountId } = createPaygState(500_000, 80_000, false);
    const toggled = updateApiBillingSettingsAction(base, accountId, {
      creditOveragesEnabled: true,
    });
    const settled = settleApiOperationWithOverageAction(toggled, accountId, 'op_persist', 120_000);
    expect(settled.error).toBeUndefined();

    const reloaded = parseAndApplyOffline(JSON.stringify(settled.state), 1_760_000_090_000);
    const acct = reloaded.state.aiCore.accounts[accountId]!;
    expect(acct.budget.creditOveragesEnabled).toBe(true);
    expect(acct.budget.prepaidCreditBalanceUsd).toBe(0);
    expect(acct.budget.totalOverageSpendUsd).toBe(40_000);
    expect(reloaded.state.money).toBe(460_000);
  });

  it('Test H — retrying/reloading an already settled operation never double charges + all 15 locales covered', () => {
    const { state, accountId } = createPaygState(500_000, 80_000, true);
    const first = settleApiOperationWithOverageAction(state, accountId, 'op_idempotent_1', 120_000);
    expect(first.error).toBeUndefined();
    expect(first.state.money).toBe(460_000);

    const retry = settleApiOperationWithOverageAction(
      first.state,
      accountId,
      'op_idempotent_1',
      120_000
    );
    expect(retry.duplicate).toBe(true);
    expect(retry.creditUsedUsd).toBe(0);
    expect(retry.overageUsd).toBe(0);
    expect(retry.state.money).toBe(460_000);
    expect(retry.state.aiCore.accounts[accountId]!.budget.prepaidCreditBalanceUsd).toBe(0);

    for (const locale of SUPPORTED_LOCALES) {
      const copy = getCreditOverageCopy(locale);
      expect(copy.toggleLabel.length).toBeGreaterThan(2);
      expect(copy.usingCreditsBadge.length).toBeGreaterThan(2);
      expect(copy.overageActiveBadge.length).toBeGreaterThan(2);
    }
  });
});
