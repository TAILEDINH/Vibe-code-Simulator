import {
  deepMergeWithFallback,
  interpolateTemplate,
  resolveDotPath,
  selectPluralForm,
  type DeepPartial,
} from './deepMerge';
import { EN_DICT } from './en';
import {
  DEFAULT_LOCALE,
  FALLBACK_LOCALE,
  LOCALE_LIST,
  LOCALE_METADATA,
  SUPPORTED_LOCALES,
  detectSystemLocale,
  getDefaultCurrencyForLocale,
  getLocaleMetadata,
  isSupportedLocale,
  isVietnameseLocale,
  matchSupportedLocale,
  normalizeLocale,
} from './locales';
import { DE_DE_DICT, DE_DE_UI } from './locales/de-DE';
import { ES_419_DICT, ES_419_UI } from './locales/es-419';
import { ES_ES_DICT, ES_ES_UI } from './locales/es-ES';
import { FR_FR_DICT, FR_FR_UI } from './locales/fr-FR';
import { JA_JP_DICT, JA_JP_UI } from './locales/ja-JP';
import { KO_KR_DICT, KO_KR_UI } from './locales/ko-KR';
import { PL_PL_DICT, PL_PL_UI } from './locales/pl-PL';
import { PT_BR_DICT, PT_BR_UI } from './locales/pt-BR';
import { RU_RU_DICT, RU_RU_UI } from './locales/ru-RU';
import { TH_TH_DICT, TH_TH_UI } from './locales/th-TH';
import { TR_TR_DICT, TR_TR_UI } from './locales/tr-TR';
import { ZH_CN_DICT, ZH_CN_UI } from './locales/zh-CN';
import { ZH_TW_DICT, ZH_TW_UI } from './locales/zh-TW';
import type { Locale, SupportedLocale } from './types';
import { EN_UI, VI_UI, type UiDict } from './ui';
import { TranslationDict, VI_DICT } from './vi';

export {
  DEFAULT_LOCALE,
  FALLBACK_LOCALE,
  LOCALE_LIST,
  LOCALE_METADATA,
  SUPPORTED_LOCALES,
  detectSystemLocale,
  getDefaultCurrencyForLocale,
  getLocaleMetadata,
  isSupportedLocale,
  isVietnameseLocale,
  matchSupportedLocale,
  normalizeLocale,
};

export * from './currency';
export * from './magnitudes';
export { getSimplifiedUi, SIMPLIFIED_UI_BY_LOCALE, type SimplifiedUiCopy } from './simplifiedUiCopy';
export type {
  CurrencyCode,
  CurrencyDefinition,
  LegacyLocale,
  Locale,
  LocaleMetadata,
  PluralForms,
  SupportedLocale,
} from './types';
export type { TranslationDict } from './vi';
export type { UiDict } from './ui';

const RAW_DICTIONARIES: Record<SupportedLocale, DeepPartial<TranslationDict>> = {
  'en-US': EN_DICT,
  'vi-VN': VI_DICT,
  'zh-CN': ZH_CN_DICT,
  'zh-TW': ZH_TW_DICT,
  'ja-JP': JA_JP_DICT,
  'ko-KR': KO_KR_DICT,
  'ru-RU': RU_RU_DICT,
  'de-DE': DE_DE_DICT,
  'fr-FR': FR_FR_DICT,
  'pl-PL': PL_PL_DICT,
  'es-ES': ES_ES_DICT,
  'es-419': ES_419_DICT,
  'pt-BR': PT_BR_DICT,
  'tr-TR': TR_TR_DICT,
  'th-TH': TH_TH_DICT,
};

const RAW_UI_DICTIONARIES: Record<SupportedLocale, DeepPartial<UiDict>> = {
  'en-US': EN_UI,
  'vi-VN': VI_UI,
  'zh-CN': ZH_CN_UI,
  'zh-TW': ZH_TW_UI,
  'ja-JP': JA_JP_UI,
  'ko-KR': KO_KR_UI,
  'ru-RU': RU_RU_UI,
  'de-DE': DE_DE_UI,
  'fr-FR': FR_FR_UI,
  'pl-PL': PL_PL_UI,
  'es-ES': ES_ES_UI,
  'es-419': ES_419_UI,
  'pt-BR': PT_BR_UI,
  'tr-TR': TR_TR_UI,
  'th-TH': TH_TH_UI,
};

const RESOLVED_DICT_CACHE: Partial<Record<SupportedLocale, TranslationDict>> = {
  'en-US': EN_DICT,
};

const RESOLVED_UI_CACHE: Partial<Record<SupportedLocale, UiDict>> = {
  'en-US': EN_UI,
};

/**
 * Returns the complete, English-fallback-guaranteed core translation dictionary
 * for any SupportedLocale or legacy Locale ('vi' | 'en').
 */
export function getDict(locale: Locale | string | null | undefined): TranslationDict {
  const normalized = normalizeLocale(locale);
  const cached = RESOLVED_DICT_CACHE[normalized];
  if (cached) return cached;

  const merged = deepMergeWithFallback(EN_DICT, RAW_DICTIONARIES[normalized]);
  RESOLVED_DICT_CACHE[normalized] = merged;
  return merged;
}

/**
 * Returns the complete, English-fallback-guaranteed UI dictionary
 * (menus, settings, HUD, modals, plural forms) for any locale.
 */
export function getUi(locale: Locale | string | null | undefined): UiDict {
  const normalized = normalizeLocale(locale);
  const cached = RESOLVED_UI_CACHE[normalized];
  if (cached) return cached;

  const merged = deepMergeWithFallback(EN_UI, RAW_UI_DICTIONARIES[normalized]);
  RESOLVED_UI_CACHE[normalized] = merged;
  return merged;
}

/**
 * Centralized interpolation helper supporting {param} placeholders.
 */
export function interpolate(
  template: string,
  params?: Record<string, string | number>
): string {
  return interpolateTemplate(template, params);
}

/**
 * Resolves a dot-delimited translation key from either the core dictionary (`getDict`)
 * or UI dictionary (`getUi`), falling back safely to English and never exposing raw keys
 * when a fallbackText is supplied.
 */
export function t(
  locale: Locale | string | null | undefined,
  key: string,
  params?: Record<string, string | number>,
  fallbackText?: string
): string {
  const dict = getDict(locale);
  const ui = getUi(locale);

  let val = resolveDotPath(dict, key);
  if (typeof val !== 'string') {
    val = resolveDotPath(ui, key);
  }
  if (typeof val !== 'string') {
    val = resolveDotPath(EN_DICT, key);
  }
  if (typeof val !== 'string') {
    val = resolveDotPath(EN_UI, key);
  }
  if (typeof val === 'string' && val.trim().length > 0) {
    return interpolateTemplate(val, params);
  }
  if (fallbackText) {
    return interpolateTemplate(fallbackText, params);
  }
  return '';
}

export type PluralKey = keyof UiDict['plurals'];

/**
 * Formats a localized plural string using Intl.PluralRules for the given locale.
 */
export function tp(
  locale: Locale | string | null | undefined,
  pluralKey: PluralKey,
  count: number,
  params?: Record<string, string | number>
): string {
  const ui = getUi(locale);
  const forms = ui.plurals[pluralKey] ?? EN_UI.plurals[pluralKey];
  return selectPluralForm(forms, count, normalizeLocale(locale), params);
}

/**
 * Returns all default localized studio names across all 15 locales so save migration
 * can detect whether a player kept the default name or entered a custom studio name.
 */
export function isDefaultStudioName(name: string | null | undefined): boolean {
  if (!name || !name.trim()) return true;
  const trimmed = name.trim();
  return SUPPORTED_LOCALES.some((loc) => getDict(loc).app.studioName === trimmed);
}

export function getSkillRankText(level: number, locale: Locale): string {
  const d = getDict(locale).ranks;
  if (level >= 80) return d.lead;
  if (level >= 60) return d.specialist;
  if (level >= 40) return d.practitioner;
  if (level >= 20) return d.apprentice;
  return d.novice;
}
