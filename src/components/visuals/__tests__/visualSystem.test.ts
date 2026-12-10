import { describe, expect, it } from 'vitest';
import manifestData from '../../../../assets/ASSET_MANIFEST.json';
import { FULL_DEFAULT_MODEL_CATALOG, PROVIDER_LIST } from '../../../core/ai';
import {
  AGENT_ROLE_THEMES,
  CONCEPT_VISUAL_LIBRARY,
  GAME_ICON_KEYS,
  SUPPORTED_PROVIDER_EMBLEMS,
} from '../index';

describe('Visual Language System & Asset License Manifest', () => {
  it('maintains a valid ASSET_MANIFEST.json with verified licenses and commercial permissions', () => {
    expect(manifestData.iconSystem.primaryLibrary).toBe('Lucide Icons');
    expect(manifestData.iconSystem.license).toBe('ISC');
    expect(Array.isArray(manifestData.assets)).toBe(true);
    expect(manifestData.assets.length).toBeGreaterThanOrEqual(8);

    for (const entry of manifestData.assets) {
      expect(typeof entry.filename).toBe('string');
      expect(typeof entry.license).toBe('string');
      expect(entry.license.length).toBeGreaterThan(2);
      expect(entry.commercialUse).toBe(true);
      expect(Array.isArray(entry.usedIn)).toBe(true);
    }
  });

  it('covers all active Providers, 8 Agent Roles, 14 AI Concepts, and 27+ Icon domains without legacy models', () => {
    for (const p of PROVIDER_LIST) {
      expect(SUPPORTED_PROVIDER_EMBLEMS).toContain(p.id);
    }
    expect(Object.keys(AGENT_ROLE_THEMES)).toEqual(
      expect.arrayContaining([
        'planner',
        'researcher',
        'designer',
        'architect',
        'coder',
        'qa',
        'reviewer',
        'subagent',
      ])
    );
    expect(CONCEPT_VISUAL_LIBRARY.length).toBeGreaterThanOrEqual(14);
    expect(CONCEPT_VISUAL_LIBRARY.some((c) => c.key === 'agi_frontier')).toBe(true);
    expect(GAME_ICON_KEYS.length).toBeGreaterThanOrEqual(27);
    expect(FULL_DEFAULT_MODEL_CATALOG['sparky_basic']).toBeUndefined();
    expect(FULL_DEFAULT_MODEL_CATALOG['openai/gpt-5']).toBeDefined();
  });
});
