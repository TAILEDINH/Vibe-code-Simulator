import { describe, expect, it } from 'vitest';
import {
  METRIC_SERIES_COLORS,
  computeIndexedSeriesValues,
  getAvailableAnalyticsPeriods,
} from '../../../components/InteractiveMultiSeriesChart';

describe('Interactive Financial & Market Share Analytics Helpers', () => {
  it('computes Base=100 indexed series accurately and preserves null observation gaps', () => {
    const indexed = computeIndexedSeriesValues([null, 200, 300, null, 400]);
    expect(indexed).toEqual([null, 100, 150, null, 200]);

    const allZero = computeIndexedSeriesValues([0, 0, null, 0]);
    expect(allZero).toEqual([0, 0, null, 0]);
  });

  it('gates reporting periods honestly based on observed history length', () => {
    const shortHistory = getAvailableAnalyticsPeriods(2);
    expect(shortHistory.find((p) => p.key === '30d')?.enabled).toBe(true);
    expect(shortHistory.find((p) => p.key === '90d')?.enabled).toBe(false);
    expect(shortHistory.find((p) => p.key === '6m')?.enabled).toBe(false);
    expect(shortHistory.find((p) => p.key === '12m')?.enabled).toBe(false);
    expect(shortHistory.find((p) => p.key === 'all')?.enabled).toBe(true);

    const longHistory = getAvailableAnalyticsPeriods(24);
    expect(longHistory.every((p) => p.enabled)).toBe(true);
  });

  it('keeps stable semantic series colors across reports', () => {
    expect(METRIC_SERIES_COLORS.revenue).toBe('#10b981');
    expect(METRIC_SERIES_COLORS.marketSpend).toBe('#06b6d4');
    expect(METRIC_SERIES_COLORS.customers).toBe('#3b82f6');
    expect(METRIC_SERIES_COLORS.competitor).toBe('#8b5cf6');
    expect(METRIC_SERIES_COLORS.tax).toBe('#f59e0b');
    expect(METRIC_SERIES_COLORS.expense).toBe('#ef4444');
  });
});
