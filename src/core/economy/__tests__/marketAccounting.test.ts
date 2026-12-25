import { describe, expect, it } from 'vitest';
import {
  assertMarketCellInvariants,
  computeMarketShares,
  computeTamSamSom,
  createInitialWorldEconomy,
  investInMarketDevelopment,
  makeMarketId,
  simulateDailyMarketTick,
} from '../index';

describe('Finite Market Accounting & Conservation', () => {
  it('enforces finite customer pool conservation across every seed market', () => {
    const econ = createInitialWorldEconomy('normal');
    for (const cell of Object.values(econ.markets)) {
      const check = assertMarketCellInvariants(cell);
      expect(check.valid, `${cell.marketId}: ${check.issues.join('; ')}`).toBe(true);
      expect(cell.totalPotentialCustomers).toBeLessThanOrEqual(cell.maxCapacityBound);
      expect(cell.unservedCustomers).toBeGreaterThanOrEqual(0);
    }
  });

  it('uses explicit buyer units (property management targets landlords, not tenants)', () => {
    const econ = createInitialWorldEconomy('normal');
    const pmId = makeMarketId('property_management', 'town', 'small_landlords');
    const cell = econ.markets[pmId];
    expect(cell).toBeDefined();
    expect(cell.buyerUnit).toBe('small landlord');
    expect(cell.totalPotentialCustomers).toBe(12000);
  });

  it('calculates consistent TAM >= SAM >= SOM and separates customer vs revenue share', () => {
    const econ = createInitialWorldEconomy('normal');
    const pmId = makeMarketId('property_management', 'town', 'small_landlords');
    const cell = {
      ...econ.markets[pmId],
      playerCustomersByProductId: { prod_premium: 500 },
      unservedCustomers: econ.markets[pmId].unservedCustomers - 500,
    };
    const tss = computeTamSamSom(cell, { difficulty: 'normal', productQuality: 82, proposedPriceUsd: 50 });
    expect(tss.tam).toBeGreaterThanOrEqual(tss.sam);
    expect(tss.sam).toBeGreaterThanOrEqual(tss.som);

    const shares = computeMarketShares(cell, econ.competitors, { prod_premium: 120 });
    expect(shares.playerCustomers).toBe(500);
    expect(shares.playerRevenueShare).toBeGreaterThan(shares.playerCustomerShare);
  });

  it('never exceeds market capacity across 60 simulated days with heavy marketing', () => {
    let econ = createInitialWorldEconomy('easy');
    const marketId = makeMarketId('property_management', 'town', 'small_landlords');
    for (let day = 1; day <= 60; day++) {
      const res = simulateDailyMarketTick({
        economy: econ,
        difficulty: 'easy',
        currentDay: day,
        products: [
          {
            productId: 'prod_a',
            marketId,
            qualityScore: 95,
            pricingUsd: 25,
            reputation: 90,
            awarenessScore: 100,
            retentionRate: 0.96,
            marketingPressure: 500,
          },
        ],
      });
      econ = res.nextEconomy;
      const check = assertMarketCellInvariants(econ.markets[marketId]);
      expect(check.valid, `Day ${day}: ${check.issues.join('; ')}`).toBe(true);
    }
  });

  it('applies bounded diminishing returns for market development investment', () => {
    const econ = createInitialWorldEconomy('normal');
    const marketId = makeMarketId('rental_management', 'local_area', 'small_landlords');
    const first = investInMarketDevelopment({ economy: econ, marketId, budgetUsd: 5000, currentDay: 1 });
    const second = investInMarketDevelopment({ economy: first.nextEconomy, marketId, budgetUsd: 5000, currentDay: 2 });
    expect(first.ok).toBe(true);
    expect(second.ok).toBe(true);
    expect(first.addedPotentialCustomers).toBeGreaterThan(second.addedPotentialCustomers);
    expect(second.nextEconomy.markets[marketId].totalPotentialCustomers).toBeLessThanOrEqual(
      second.nextEconomy.markets[marketId].maxCapacityBound
    );
  });
});
