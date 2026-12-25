import { interpolateTemplate } from '../../i18n/deepMerge';
import { normalizeLocale } from '../../i18n/locales';
import type { Locale, SupportedLocale } from '../../i18n/types';
import type { WindowId } from '../../types/game';
import { GUIDE_TOPICS, GUIDE_TOPIC_MAP } from './guideCatalog';
import { GUIDED_WALKTHROUGHS, WALKTHROUGH_MAP } from './walkthroughs';
import { GUIDE_DE_DE } from './locales/de-DE';
import { GUIDE_EN_US } from './locales/en-US';
import { GUIDE_ES_419 } from './locales/es-419';
import { GUIDE_ES_ES } from './locales/es-ES';
import { GUIDE_FR_FR } from './locales/fr-FR';
import { GUIDE_JA_JP } from './locales/ja-JP';
import { GUIDE_KO_KR } from './locales/ko-KR';
import { GUIDE_PL_PL } from './locales/pl-PL';
import { GUIDE_PT_BR } from './locales/pt-BR';
import { GUIDE_RU_RU } from './locales/ru-RU';
import { GUIDE_TH_TH } from './locales/th-TH';
import { GUIDE_TR_TR } from './locales/tr-TR';
import { GUIDE_VI_VN } from './locales/vi-VN';
import { GUIDE_ZH_CN } from './locales/zh-CN';
import { GUIDE_ZH_TW } from './locales/zh-TW';
import type {
  AcademyNavStrings,
  DemoObjectiveStrings,
  GuideLocaleBundle,
  GuideTopicId,
  GuideUiStrings,
  ResolvedGuideTopic,
  ResolvedGuidedWalkthrough,
  WalkthroughId,
} from './types';

export const GUIDE_LOCALE_BUNDLES: Record<SupportedLocale, GuideLocaleBundle> = {
  'en-US': GUIDE_EN_US,
  'zh-CN': GUIDE_ZH_CN,
  'ru-RU': GUIDE_RU_RU,
  'es-ES': GUIDE_ES_ES,
  'pt-BR': GUIDE_PT_BR,
  'de-DE': GUIDE_DE_DE,
  'fr-FR': GUIDE_FR_FR,
  'ja-JP': GUIDE_JA_JP,
  'pl-PL': GUIDE_PL_PL,
  'ko-KR': GUIDE_KO_KR,
  'tr-TR': GUIDE_TR_TR,
  'zh-TW': GUIDE_ZH_TW,
  'es-419': GUIDE_ES_419,
  'th-TH': GUIDE_TH_TH,
  'vi-VN': GUIDE_VI_VN,
};

/**
 * Returns the complete Guide localization bundle for any SupportedLocale or legacy Locale.
 */
export function getGuideBundle(locale: Locale | string | null | undefined): GuideLocaleBundle {
  const normalized = normalizeLocale(locale);
  return GUIDE_LOCALE_BUNDLES[normalized] ?? GUIDE_EN_US;
}

export function getGuideUi(locale: Locale | string | null | undefined): GuideUiStrings {
  return getGuideBundle(locale).ui;
}

export function formatGuideUi(
  template: string,
  params?: Record<string, string | number>
): string {
  return interpolateTemplate(template, params);
}

export function getWindowOnboardingHint(
  windowId: WindowId,
  locale: Locale | string | null | undefined
): string {
  const bundle = getGuideBundle(locale);
  return bundle.windowHints[windowId] ?? GUIDE_EN_US.windowHints[windowId];
}

export function getDemoObjectiveCopy(
  locale: Locale | string | null | undefined
): DemoObjectiveStrings {
  return getGuideBundle(locale).demoObjectives;
}

export function getAcademyNavCopy(
  locale: Locale | string | null | undefined
): AcademyNavStrings {
  return getGuideBundle(locale).academyNav;
}

/**
 * Resolves a single Guide topic in the requested locale (with safe fallback only if ever missing).
 */
export function getLocalizedGuideTopic(
  topicId: GuideTopicId,
  locale: Locale | string | null | undefined
): ResolvedGuideTopic {
  const base = GUIDE_TOPIC_MAP[topicId] ?? GUIDE_TOPICS[0];
  const bundle = getGuideBundle(locale);
  const localized = bundle.topics[base.id] ?? GUIDE_EN_US.topics[base.id];
  return {
    id: base.id,
    category: localized.category,
    title: localized.title,
    summary: localized.summary,
    whatItDoes: localized.whatItDoes,
    whyItMatters: localized.whyItMatters,
    steps: localized.steps,
    rules: localized.rules,
    mistakes: localized.mistakes,
    relatedTopics: base.relatedTopics,
    relatedGlossaryConcept: base.relatedGlossaryConcept,
    walkthroughId: base.walkthroughId,
  };
}

/**
 * Resolves all 17 Guide topics in their canonical order for the active locale.
 */
export function getLocalizedGuideTopics(
  locale: Locale | string | null | undefined
): ResolvedGuideTopic[] {
  return GUIDE_TOPICS.map((topic) => getLocalizedGuideTopic(topic.id, locale));
}

/**
 * Resolves a live interactive walkthrough and all its steps in the active locale.
 */
export function getLocalizedWalkthrough(
  walkthroughId: WalkthroughId,
  locale: Locale | string | null | undefined
): ResolvedGuidedWalkthrough {
  const base = WALKTHROUGH_MAP[walkthroughId] ?? GUIDED_WALKTHROUGHS[0];
  const bundle = getGuideBundle(locale);
  const localized = bundle.walkthroughs[base.id] ?? GUIDE_EN_US.walkthroughs[base.id];
  return {
    id: base.id,
    topicId: base.topicId,
    title: localized.title,
    estimatedSec: base.estimatedSec,
    steps: base.steps.map((step) => {
      const locStep = localized.steps[step.id] ?? GUIDE_EN_US.walkthroughs[base.id].steps[step.id];
      return {
        id: step.id,
        targetSelector: step.targetSelector,
        ensureWindow: step.ensureWindow,
        advanceOnTargetClick: step.advanceOnTargetClick,
        title: locStep.title,
        instruction: locStep.instruction,
        tip: locStep.tip,
      };
    }),
  };
}
