import { describe, expect, it } from 'vitest';
import { EN_DICT } from '../../../i18n/en';
import { VI_DICT } from '../../../i18n/vi';
import { ACADEMY_LESSONS } from '../../academy/curriculum';
import { VERIFIED_MEDIA_CATALOG } from '../../academy/mediaCatalog';
import { GUIDE_TOPICS } from '../../guide/guideCatalog';
import {
  ACCOUNT_MARKETPLACE_PLANS,
  migrateAndDeduplicateAiCore,
  rebrandLegacyAccountDisplayName,
} from '../accountManager';
import { createDefaultAiCoreState } from '../defaults';
import {
  getAccountDisplayName,
  getModelDisplayName,
  getModelDisplaySlug,
  getPlanDisplayName,
  getProviderDisplayName,
  sanitizeLegacyBrandText,
} from '../displayFormat';
import {
  EXTENDED_CATALOG_MODELS,
  MODEL_DEVELOPERS,
  SERVING_PLATFORMS,
} from '../modelCatalog';
import {
  PROVIDER_ACCOUNTING_PROFILES,
  PROVIDER_REGISTRY,
  SUBSCRIPTION_PLAN_REGISTRY,
} from '../providers';

const FORBIDDEN_PLAYER_FACING_TERMS = [
  /\bAI Factory Simulator\b/i,
  /\bOpenAI\b/i,
  /\bAnthropic\b/i,
  /\bChatGPT\b/i,
  /\bGPT-/i,
  /\bClaude\b/i,
  /\bGemini\b/i,
  /\bGemma\b/i,
  /\bDeepSeek\b/i,
  /\bGrok\b/i,
  /\bMistral\b/i,
  /\bCodestral\b/i,
  /\bDevstral\b/i,
  /\bPixtral\b/i,
  /\bAlibaba\b/i,
  /\bQwen/i,
  /\bQwQ\b/i,
  /\bMoonshot\b/i,
  /\bKimi\b/i,
  /\bZhipu\b/i,
  /\bGLM\b/i,
  /\bMiniMax\b/i,
  /\bABAB\b/i,
  /\bLlama\b/i,
  /\bCohere\b/i,
  /\bOpenRouter\b/i,
  /\bMicrosoft\b/i,
  /\bPhi-/i,
  /\bAmazon Nova\b/i,
];

function assertNoForbiddenTerms(label: string, text: string | undefined | null) {
  if (!text) return;
  for (const pat of FORBIDDEN_PLAYER_FACING_TERMS) {
    expect(text, `${label} matched forbidden pattern ${pat}: "${text}"`).not.toMatch(pat);
  }
}

describe('Vibe Code Simulator — Fictional Rebrand & Save Migration', () => {
  it('replaces all player-facing provider, plan, developer, platform, and model names with original fictional names', () => {
    for (const [id, prov] of Object.entries(PROVIDER_REGISTRY)) {
      assertNoForbiddenTerms(`PROVIDER_REGISTRY.${id}.name`, prov.name);
      assertNoForbiddenTerms(`PROVIDER_REGISTRY.${id}.description`, prov.description);
      assertNoForbiddenTerms(`PROVIDER_REGISTRY.${id}.accountRequirements`, prov.accountRequirements);
      assertNoForbiddenTerms(`PROVIDER_REGISTRY.${id}.providerRules`, prov.providerRules);
      for (const fam of prov.modelFamilies) {
        assertNoForbiddenTerms(`PROVIDER_REGISTRY.${id}.modelFamilies`, fam);
      }
    }

    for (const [id, plan] of Object.entries(SUBSCRIPTION_PLAN_REGISTRY)) {
      assertNoForbiddenTerms(`SUBSCRIPTION_PLAN_REGISTRY.${id}.name`, plan.name);
      assertNoForbiddenTerms(`SUBSCRIPTION_PLAN_REGISTRY.${id}.description`, plan.description);
      assertNoForbiddenTerms(`SUBSCRIPTION_PLAN_REGISTRY.${id}.pricingSourceUrl`, plan.pricingSourceUrl);
    }

    for (const [id, prof] of Object.entries(PROVIDER_ACCOUNTING_PROFILES)) {
      assertNoForbiddenTerms(`PROVIDER_ACCOUNTING_PROFILES.${id}.pricingReferenceUrl`, prof.pricingReferenceUrl);
    }

    for (const [id, dev] of Object.entries(MODEL_DEVELOPERS)) {
      assertNoForbiddenTerms(`MODEL_DEVELOPERS.${id}.name`, dev.name);
      assertNoForbiddenTerms(`MODEL_DEVELOPERS.${id}.summary`, dev.summary);
    }

    for (const [id, plat] of Object.entries(SERVING_PLATFORMS)) {
      assertNoForbiddenTerms(`SERVING_PLATFORMS.${id}.name`, plat.name);
    }

    const models = Object.values(EXTENDED_CATALOG_MODELS);
    expect(models.length).toBe(74);
    const seenNames = new Set<string>();
    const seenSlugs = new Set<string>();

    for (const m of models) {
      assertNoForbiddenTerms(`MODEL.${m.id}.officialName`, m.officialName);
      assertNoForbiddenTerms(`MODEL.${m.id}.family`, m.family);
      assertNoForbiddenTerms(`MODEL.${m.id}.displaySlug`, m.displaySlug);
      assertNoForbiddenTerms(`MODEL.${m.id}.sourceReference`, m.sourceReference);
      expect(m.officialName.trim().length).toBeGreaterThan(2);
      expect(m.displaySlug?.trim().length).toBeGreaterThan(3);
      seenNames.add(m.officialName);
      seenSlugs.add(m.displaySlug!);
    }
    expect(seenNames.size).toBe(74);
    expect(seenSlugs.size).toBe(74);

    for (const [id, mp] of Object.entries(ACCOUNT_MARKETPLACE_PLANS)) {
      assertNoForbiddenTerms(`ACCOUNT_MARKETPLACE_PLANS.${id}.displayName`, mp.displayName);
      assertNoForbiddenTerms(`ACCOUNT_MARKETPLACE_PLANS.${id}.description`, mp.description);
    }

    for (const [id, ref] of Object.entries(VERIFIED_MEDIA_CATALOG)) {
      assertNoForbiddenTerms(`VERIFIED_MEDIA_CATALOG.${id}.titleEn`, ref.titleEn);
      assertNoForbiddenTerms(`VERIFIED_MEDIA_CATALOG.${id}.titleVi`, ref.titleVi);
      assertNoForbiddenTerms(`VERIFIED_MEDIA_CATALOG.${id}.sourceUrl`, ref.sourceUrl);
      assertNoForbiddenTerms(`VERIFIED_MEDIA_CATALOG.${id}.creatorOrPublisher`, ref.creatorOrPublisher);
    }

    function scanObjectStrings(prefix: string, obj: unknown) {
      if (typeof obj === 'string') {
        assertNoForbiddenTerms(prefix, obj);
      } else if (Array.isArray(obj)) {
        obj.forEach((v, i) => scanObjectStrings(`${prefix}[${i}]`, v));
      } else if (obj && typeof obj === 'object') {
        for (const [k, v] of Object.entries(obj)) {
          scanObjectStrings(`${prefix}.${k}`, v);
        }
      }
    }

    scanObjectStrings('EN_DICT', EN_DICT);
    scanObjectStrings('VI_DICT', VI_DICT);
    scanObjectStrings('ACADEMY_LESSONS', ACADEMY_LESSONS);
    scanObjectStrings('GUIDE_TOPICS', GUIDE_TOPICS);
  });

  it('displayFormat helpers never leak raw internal IDs and sanitize legacy persisted text', () => {
    expect(getProviderDisplayName('anthropic')).toBe('Veridian Research');
    expect(getProviderDisplayName('openai')).toBe('AetherMind Labs');
    expect(getModelDisplayName('anthropic/claude-haiku-3.5')).toBe('Quill 3.5 Swift');
    expect(getModelDisplayName('anthropic/claude-opus-4.5')).toBe('Quill 4.5 Crown');
    expect(getModelDisplayName('best_coding')).toBe('Best Coding Model');
    expect(getModelDisplayName('unknown/vendor-model-x')).toBe('AI Model');
    expect(getModelDisplaySlug('openai/gpt-5')).toBe('aethermind/helix-5');
    expect(getPlanDisplayName('anthropic_pro')).toBe('Veridian Quill Max Tier');
    expect(getAccountDisplayName('missing_acct_id', {})).toBe('AI Account');

    expect(
      sanitizeLegacyBrandText(
        'Delivered "App" via anthropic (anthropic/claude-opus-4.5) in AI Factory Simulator'
      )
    ).toBe('Delivered "App" via Veridian Research (Quill 4.5 Crown) in Vibe Code Simulator');
  });

  it('migrates legacy saved account display names and stale model metadata without resetting balances or quotas', () => {
    expect(rebrandLegacyAccountDisplayName('OpenAI — Account #1', 'openai', 'openai_pro')).toBe(
      'AetherMind Labs — Account #1'
    );
    expect(rebrandLegacyAccountDisplayName('Anthropic Claude Max Account', 'anthropic', 'anthropic_pro')).toBe(
      'Veridian Quill Max Tier'
    );
    expect(rebrandLegacyAccountDisplayName('My Custom Studio Account', 'openai', 'openai_pro')).toBe(
      'My Custom Studio Account'
    );

    const base = createDefaultAiCoreState(1_700_000_000_000, 'starter');
    const legacyAiCore = {
      ...base,
      accounts: {
        ...base.accounts,
        [Object.keys(base.accounts)[0]]: {
          ...Object.values(base.accounts)[0],
          displayName: 'OpenAI — Account #1',
        },
      },
      models: {
        ...base.models,
        'openai/gpt-5': {
          ...base.models['openai/gpt-5'],
          officialName: 'GPT-5',
          family: 'GPT',
          displaySlug: undefined,
        },
      },
    };

    const migrated = migrateAndDeduplicateAiCore(
      legacyAiCore,
      1_700_000_000_000,
      1_700_000_000_000
    );

    const firstAccount = Object.values(migrated.accounts)[0];
    expect(firstAccount.displayName).toBe('AetherMind Labs — Account #1');
    expect(firstAccount.providerId).toBe('openai');
    expect(migrated.models['openai/gpt-5'].officialName).toBe('Helix 5');
    expect(migrated.models['openai/gpt-5'].family).toBe('Helix');
    expect(migrated.models['openai/gpt-5'].displaySlug).toBe('aethermind/helix-5');
  });
});
