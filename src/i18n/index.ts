import { EN_DICT } from './en';
import { Locale } from './types';
import { TranslationDict, VI_DICT } from './vi';

export const DEFAULT_LOCALE: Locale = 'vi';

const DICTIONARIES: Record<Locale, TranslationDict> = {
  vi: VI_DICT,
  en: EN_DICT,
};

export function getDict(locale: Locale): TranslationDict {
  return DICTIONARIES[locale] ?? VI_DICT;
}

export function interpolate(
  template: string,
  params?: Record<string, string | number>
): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (_, key: string) =>
    params[key] !== undefined ? String(params[key]) : `{${key}}`
  );
}

export function getSkillRankText(level: number, locale: Locale): string {
  const d = getDict(locale).ranks;
  if (level >= 80) return d.lead;
  if (level >= 60) return d.specialist;
  if (level >= 40) return d.practitioner;
  if (level >= 20) return d.apprentice;
  return d.novice;
}
