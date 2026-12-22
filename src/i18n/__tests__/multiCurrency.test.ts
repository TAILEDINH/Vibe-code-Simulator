import { beforeEach, describe, expect, it } from 'vitest';
import {
  BASE_CURRENCY,
  CURRENCY_DEFINITIONS,
  CURRENCY_LIST,
  EXCHANGE_RATE_SNAPSHOT_META,
  SUPPORTED_CURRENCIES,
  convertFromUsd,
  convertToUsd,
  getActiveCurrency,
  resetActiveCurrency,
  setActiveCurrency,
} from '../currency';
import {
  formatCompactCurrency,
  formatCurrency,
  formatSignedCurrency,
  formatUsdCost,
  parseLocalizedCurrency,
} from '../format';
import { createInitialState, doJob, setLocale } from '../../engine/simulation';
import { computeWeeklyLivingExpenses } from '../../engine/formulas';
import { JOBS } from '../../data/jobs';

describe('Multi-Currency Display Engine (23 Currencies, 17 Dec 2026 Snapshot)', () => {
  beforeEach(() => {
    resetActiveCurrency();
  });

  it('defines all 23 required currencies with USD as internal base', () => {
    expect(BASE_CURRENCY).toBe('USD');
    expect(SUPPORTED_CURRENCIES).toHaveLength(23);
    expect(CURRENCY_LIST).toHaveLength(23);
    expect(EXCHANGE_RATE_SNAPSHOT_META.referenceDate).toBe('2026-12-17');
    expect(EXCHANGE_RATE_SNAPSHOT_META.ecbEurToUsd).toBe(1.0711);

    const required = [
      'USD', 'EUR', 'GBP', 'CNY', 'TWD', 'RUB', 'JPY', 'KRW', 'BRL', 'PLN',
      'TRY', 'MXN', 'THB', 'VND', 'IDR', 'INR', 'PHP', 'MYR', 'SGD', 'HKD',
      'CAD', 'AUD', 'CHF',
    ];
    expect([...SUPPORTED_CURRENCIES]).toEqual(required);
  });

  it('matches the exact authoritative 17 Dec 2026 exchange-rate snapshot', () => {
    const ecbBase = 1.0711;
    expect(CURRENCY_DEFINITIONS.USD.ratePerUsd).toBe(1);
    expect(CURRENCY_DEFINITIONS.EUR.ratePerUsd).toBeCloseTo(1 / ecbBase, 6);
    expect(CURRENCY_DEFINITIONS.GBP.ratePerUsd).toBeCloseTo(0.83848 / ecbBase, 6);
    expect(CURRENCY_DEFINITIONS.CNY.ratePerUsd).toBeCloseTo(7.1818 / ecbBase, 6);
    expect(CURRENCY_DEFINITIONS.TWD.ratePerUsd).toBe(33.0992);
    expect(CURRENCY_DEFINITIONS.RUB.ratePerUsd).toBe(83.2852);
    expect(CURRENCY_DEFINITIONS.JPY.ratePerUsd).toBeCloseTo(172.65 / ecbBase, 6);
    expect(CURRENCY_DEFINITIONS.KRW.ratePerUsd).toBeCloseTo(1440.18 / ecbBase, 6);
    expect(CURRENCY_DEFINITIONS.BRL.ratePerUsd).toBeCloseTo(6.1274 / ecbBase, 6);
    expect(CURRENCY_DEFINITIONS.PLN.ratePerUsd).toBeCloseTo(4.4565 / ecbBase, 6);
    expect(CURRENCY_DEFINITIONS.TRY.ratePerUsd).toBeCloseTo(54.9552 / ecbBase, 6);
    expect(CURRENCY_DEFINITIONS.MXN.ratePerUsd).toBeCloseTo(21.2684 / ecbBase, 6);
    expect(CURRENCY_DEFINITIONS.THB.ratePerUsd).toBeCloseTo(36.455 / ecbBase, 6);
    expect(CURRENCY_DEFINITIONS.VND.ratePerUsd).toBe(25707);
    expect(CURRENCY_DEFINITIONS.IDR.ratePerUsd).toBeCloseTo(19759.17 / ecbBase, 6);
    expect(CURRENCY_DEFINITIONS.INR.ratePerUsd).toBeCloseTo(98.864 / ecbBase, 6);
    expect(CURRENCY_DEFINITIONS.PHP.ratePerUsd).toBeCloseTo(68.709 / ecbBase, 6);
    expect(CURRENCY_DEFINITIONS.MYR.ratePerUsd).toBeCloseTo(4.4799 / ecbBase, 6);
    expect(CURRENCY_DEFINITIONS.SGD.ratePerUsd).toBeCloseTo(1.3942 / ecbBase, 6);
    expect(CURRENCY_DEFINITIONS.HKD.ratePerUsd).toBeCloseTo(8.3904 / ecbBase, 6);
    expect(CURRENCY_DEFINITIONS.CAD.ratePerUsd).toBeCloseTo(1.5465 / ecbBase, 6);
    expect(CURRENCY_DEFINITIONS.AUD.ratePerUsd).toBeCloseTo(1.6631 / ecbBase, 6);
    expect(CURRENCY_DEFINITIONS.CHF.ratePerUsd).toBeCloseTo(0.9302 / ecbBase, 6);
  });

  it('formats zero, negative, fractional, large, compact, and micro values cleanly across all 23 currencies', () => {
    for (const cur of SUPPORTED_CURRENCIES) {
      const zero = formatCurrency(0, 'en-US', { currency: cur });
      const pos = formatCurrency(100, 'en-US', { currency: cur });
      const neg = formatCurrency(-45.5, 'en-US', { currency: cur, preserveCents: true });
      const big = formatCurrency(125000, 'en-US', { currency: cur });
      const compact = formatCompactCurrency(250000, 'en-US', { currency: cur });
      const signed = formatSignedCurrency(50, 'en-US', { currency: cur });
      const micro = formatUsdCost(0.025, 'en-US', cur);

      expect(zero.length).toBeGreaterThan(0);
      expect(pos.length).toBeGreaterThan(0);
      expect(neg.startsWith('-')).toBe(true);
      expect(big.length).toBeGreaterThan(0);
      expect(compact.length).toBeGreaterThan(0);
      expect(signed.startsWith('+')).toBe(true);
      expect(micro.length).toBeGreaterThan(0);
    }
  });

  it('supports completely independent Language + Currency combinations', () => {
    // Japanese UI + USD display currency
    setActiveCurrency('USD');
    expect(getActiveCurrency()).toBe('USD');
    expect(formatCurrency(100, 'ja-JP')).toBe('$100');

    // English UI + EUR display currency
    setActiveCurrency('EUR');
    expect(formatCurrency(107.11, 'en-US')).toContain('100');
    expect(formatCurrency(107.11, 'en-US')).toContain('€');

    // Vietnamese UI + JPY display currency
    setActiveCurrency('JPY');
    const viJpy = formatCurrency(10, 'vi-VN');
    expect(viJpy).toContain('¥');
    expect(viJpy).not.toContain('₫');

    // German UI + CHF display currency
    setActiveCurrency('CHF');
    const deChf = formatCurrency(100, 'de-DE');
    expect(deChf).toContain('CHF');
  });

  it('round-trips USD <-> display currency conversions cleanly for user input parsing', () => {
    expect(convertFromUsd(100, 'VND')).toBe(2570700);
    expect(convertToUsd(2570700, 'VND')).toBe(100);
    expect(parseLocalizedCurrency('2.570.700 ₫', 'vi-VN', 'VND')).toBe(100);
    expect(parseLocalizedCurrency('$250.50', 'en-US', 'USD')).toBe(250.5);
  });

  it('keeps internal USD economy, job payouts, weekly bills, and save values 100% invariant when switching language & currency', () => {
    const startMs = Date.UTC(2026, 5, 1, 8, 0);
    const s1 = createInitialState(startMs, 'en-US');
    const initialMoneyUsd = s1.money;
    const initialBillsUsd = computeWeeklyLivingExpenses(
      s1.aiPlanId,
      s1.publishedProducts,
      s1.worldStage
    );

    // Switch language & currency repeatedly
    setActiveCurrency('JPY');
    let s2 = setLocale(s1, 'ja-JP');
    setActiveCurrency('VND');
    s2 = setLocale(s2, 'vi-VN');
    setActiveCurrency('EUR');
    s2 = setLocale(s2, 'de-DE');

    expect(s2.money).toBe(initialMoneyUsd);
    expect(
      computeWeeklyLivingExpenses(s2.aiPlanId, s2.publishedProducts, s2.worldStage)
    ).toEqual(initialBillsUsd);

    // Perform an identical job under en-US+USD vs ja-JP+JPY — internal USD payout must be bit-identical
    const starterJobId = JOBS.find((j) => !j.requiredReputation)?.id ?? JOBS[0].id;
    setActiveCurrency('USD');
    const resUsd = doJob(createInitialState(startMs, 'en-US'), starterJobId, startMs);
    setActiveCurrency('JPY');
    const resJpy = doJob(createInitialState(startMs, 'ja-JP'), starterJobId, startMs);

    expect(resUsd.error).toBeUndefined();
    expect(resJpy.error).toBeUndefined();
    expect(resJpy.state.money).toBe(resUsd.state.money);
    expect(resUsd.state.money).toBeGreaterThan(initialMoneyUsd);
  });
});
