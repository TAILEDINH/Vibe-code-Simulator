import { beforeEach, describe, expect, it } from 'vitest';
import { resetActiveCurrency, setActiveCurrency } from '../currency';
import {
  formatCompactCurrency,
  formatCompactNumber,
  formatCompactTokens,
  formatCurrency,
  formatExactCurrency,
  formatSignedCurrency,
} from '../format';

describe('Compact Number Formatting (K / M / B / T)', () => {
  beforeEach(() => {
    resetActiveCurrency();
  });

  it('formats standard K, M, B, T reference examples accurately', () => {
    expect(formatCompactNumber(1_500, 'en-US')).toBe('1.5K');
    expect(formatCompactNumber(125_000, 'en-US')).toBe('125K');
    expect(formatCompactNumber(1_250_000, 'en-US')).toBe('1.25M');
    expect(formatCompactNumber(850_000_000, 'en-US')).toBe('850M');
    expect(formatCompactNumber(2_500_000_000, 'en-US')).toBe('2.5B');
    expect(formatCompactNumber(1_200_000_000_000, 'en-US')).toBe('1.2T');
  });

  it('retains normal formatting for values below 1,000', () => {
    expect(formatCompactNumber(0, 'en-US')).toBe('0');
    expect(formatCompactNumber(42, 'en-US')).toBe('42');
    expect(formatCompactNumber(999, 'en-US')).toBe('999');
    expect(formatCompactNumber(12.5, 'en-US')).toBe('12.5');
    expect(formatCompactNumber(12.5, 'vi-VN')).toBe('12,5');
  });

  it('handles negative values and rounding rollover cleanly', () => {
    expect(formatCompactNumber(-1_500, 'en-US')).toBe('-1.5K');
    expect(formatCompactNumber(-1_250_000, 'en-US')).toBe('-1.25M');
    expect(formatCompactNumber(999_999, 'en-US')).toBe('1M');
    expect(formatCompactNumber(999_999_500, 'en-US')).toBe('1B');
    expect(formatCompactNumber(999_999_500_000, 'en-US')).toBe('1T');
    expect(formatCompactNumber(-999_999, 'en-US')).toBe('-1M');
  });

  it('respects locale-specific decimal separators and localized magnitude words', () => {
    expect(formatCompactNumber(1_250_000, 'vi-VN')).toBe('1,25 Triệu');
    expect(formatCompactNumber(1_500, 'de-DE')).toBe('1,5 Tsd.');
    expect(formatCompactNumber(2_500_000_000, 'fr-FR')).toBe('2,5 Md');
  });

  it('handles non-finite values safely without throwing', () => {
    expect(formatCompactNumber(Number.NaN, 'en-US')).toBe('0');
    expect(formatCompactNumber(Number.POSITIVE_INFINITY, 'en-US')).toBe('0');
    expect(formatCompactNumber(Number.NEGATIVE_INFINITY, 'en-US')).toBe('0');
  });

  it('preserves currency symbols, positions, and disambiguation in compact mode', () => {
    setActiveCurrency('USD');
    expect(formatCurrency(1_250_000, 'en-US')).toBe('$1.25M');
    expect(formatCurrency(-850_000, 'en-US')).toBe('-$850K');
    expect(formatCurrency(500, 'en-US')).toBe('$500');

    setActiveCurrency('EUR');
    const eurEn = formatCurrency(850_000 / (1 / 1.0711), 'en-US');
    expect(eurEn).toContain('€');
    expect(eurEn).toContain('850K');

    setActiveCurrency('VND');
    expect(formatCurrency(100, 'vi-VN')).toBe('2,57 Triệu ₫');
    expect(formatCompactCurrency(100, 'vi-VN')).toBe('2,57 Triệu ₫');
    expect(formatCurrency(100, 'en-US')).toContain('₫');
    expect(formatCurrency(100, 'en-US')).toContain('2.57M');

    setActiveCurrency('CAD');
    expect(formatCurrency(1_000_000, 'en-US')).toContain('CA$');
  });

  it('preserves exact uncompacted digits via formatExactCurrency and { exact: true }', () => {
    setActiveCurrency('USD');
    expect(formatExactCurrency(1_250_000, 'en-US')).toBe('$1,250,000');
    expect(formatCurrency(1_250_000, 'en-US', { exact: true })).toBe('$1,250,000');

    setActiveCurrency('VND');
    expect(formatExactCurrency(120, 'vi-VN')).toBe('3.084.840 ₫');
    expect(formatCurrency(120, 'vi-VN', { exact: true })).toBe('3.084.840 ₫');
  });

  it('formats signed compact currency values cleanly', () => {
    setActiveCurrency('USD');
    expect(formatSignedCurrency(1_250_000, 'en-US')).toBe('+$1.25M');
    expect(formatSignedCurrency(-850_000, 'en-US')).toBe('-$850K');
    expect(formatSignedCurrency(0, 'en-US')).toBe('$0');
  });

  it('formats token counts with uppercase K, M, B, T suffixes', () => {
    expect(formatCompactTokens(850, 'en-US')).toBe('850');
    expect(formatCompactTokens(1_500, 'en-US')).toBe('1.5K');
    expect(formatCompactTokens(125_000, 'en-US')).toBe('125K');
    expect(formatCompactTokens(1_250_000, 'en-US')).toBe('1.25M');
    expect(formatCompactTokens(2_500_000_000, 'en-US')).toBe('2.5B');
    expect(formatCompactTokens(1_200_000_000_000, 'en-US')).toBe('1.2T');
    expect(formatCompactTokens(-50, 'en-US')).toBe('0');
  });
});
