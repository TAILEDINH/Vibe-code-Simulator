import { describe, expect, it } from 'vitest';
import { createInitialState } from '../../../engine/simulation';
import { parseAndApplyOffline } from '../../../engine/storage';
import {
  SUPPORTED_MOD_SCHEMA_VERSION,
  validateModDataBundle,
} from '../index';

describe('Mod Data Validator & v14 → v15 Save Migration', () => {
  it('accepts a valid declarative mod bundle and rejects bad schema, duplicates, and negative economics', () => {
    const valid = validateModDataBundle({
      schemaVersion: SUPPORTED_MOD_SCHEMA_VERSION,
      industries: [
        { id: 'ind_mod_logistics', nameEn: 'Smart Logistics', baseWillingnessToPayUsd: 60, baseQualityExpectation: 70 },
      ],
      models: [
        { id: 'mod_model_v1', providerId: 'openai', inputPricePer1M: 1.5, outputPricePer1M: 6.0 },
      ],
    });
    expect(valid.valid).toBe(true);

    const invalid = validateModDataBundle({
      schemaVersion: 99,
      industries: [
        { id: 'dup', nameEn: 'A', baseWillingnessToPayUsd: -10 },
        { id: 'dup', nameEn: 'B', baseWillingnessToPayUsd: 20 },
      ],
      markets: [
        { industryId: 'missing_ind', regionId: 'local_area', segmentId: 'small_businesses', totalPotentialCustomers: 100 },
      ],
    });
    expect(invalid.valid).toBe(false);
    expect(invalid.issues.length).toBeGreaterThanOrEqual(4);
  });

  it('migrates a legacy v14 save without difficulty/economy safely to Normal without altering cash', () => {
    const legacy = createInitialState(1000, 'en-US', 'normal');
    const originalMoney = legacy.money;
    const rawV14 = JSON.stringify({
      ...legacy,
      version: 14,
      difficulty: undefined,
      economy: undefined,
    });

    const loaded = parseAndApplyOffline(rawV14, 2000);
    expect(loaded.state.version).toBe(15);
    expect(loaded.state.difficulty).toBe('normal');
    expect(loaded.state.economy).toBeDefined();
    expect(loaded.state.money).toBe(originalMoney);
    expect(loaded.state.economy?.researchReports).toHaveLength(0);
    expect(Object.keys(loaded.state.economy?.markets ?? {}).length).toBeGreaterThan(0);

    // Idempotent second load
    const reloaded = parseAndApplyOffline(JSON.stringify(loaded.state), 3000);
    expect(reloaded.state.difficulty).toBe('normal');
    expect(reloaded.state.money).toBe(originalMoney);
  });
});
