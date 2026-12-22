import { getLocaleMetadata, normalizeLocale } from './locales';
import type { Locale, PluralForms } from './types';

export type DeepPartial<T> = {
  [K in keyof T]?: T[K] extends readonly (infer U)[]
    ? readonly U[]
    : T[K] extends object
    ? DeepPartial<T[K]>
    : T[K];
};

/**
 * Recursively merges a locale override object onto a complete English fallback object.
 * Guarantees that every leaf key resolves to a non-empty localized string or English fallback —
 * raw translation keys can never leak to players.
 */
export function deepMergeWithFallback<T extends object>(
  fallback: T,
  override?: DeepPartial<T>
): T {
  if (!override) return fallback;
  const result: Record<string, unknown> = Array.isArray(fallback)
    ? ([...fallback] as unknown as Record<string, unknown>)
    : ({ ...(fallback as Record<string, unknown>) });

  for (const key of Object.keys(fallback)) {
    const baseVal = (fallback as Record<string, unknown>)[key];
    const overVal = (override as Record<string, unknown>)[key];

    if (overVal === undefined || overVal === null) {
      result[key] = baseVal;
      continue;
    }

    if (typeof baseVal === 'string') {
      result[key] = typeof overVal === 'string' && overVal.trim().length > 0 ? overVal : baseVal;
      continue;
    }

    if (Array.isArray(baseVal)) {
      result[key] =
        Array.isArray(overVal) && overVal.length > 0 ? overVal : baseVal;
      continue;
    }

    if (typeof baseVal === 'object' && baseVal !== null && typeof overVal === 'object') {
      result[key] = deepMergeWithFallback(
        baseVal as Record<string, unknown>,
        overVal as DeepPartial<Record<string, unknown>>
      );
      continue;
    }

    result[key] = overVal;
  }

  // Preserve extra keys from override that do not exist in fallback
  // (e.g. Slavic `few`/`many` plural rules not present in English `{ one, other }`)
  if (!Array.isArray(fallback) && typeof override === 'object') {
    for (const key of Object.keys(override)) {
      if (!(key in (fallback as Record<string, unknown>))) {
        const overVal = (override as Record<string, unknown>)[key];
        if (overVal !== undefined && overVal !== null) {
          if (typeof overVal === 'string' && overVal.trim().length === 0) continue;
          result[key] = overVal;
        }
      }
    }
  }

  return result as T;
}

export function resolveDotPath(root: unknown, path: string): unknown {
  if (!root || typeof root !== 'object' || !path) return undefined;
  const segments = path.split('.');
  let current: unknown = root;
  for (const seg of segments) {
    if (current && typeof current === 'object' && seg in (current as Record<string, unknown>)) {
      current = (current as Record<string, unknown>)[seg];
    } else {
      return undefined;
    }
  }
  return current;
}

export function interpolateTemplate(
  template: string,
  params?: Record<string, string | number>
): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (_, key: string) =>
    params[key] !== undefined ? String(params[key]) : `{${key}}`
  );
}

/**
 * Selects the grammatically correct plural template for a locale using Intl.PluralRules
 * (supporting Slavic few/many rules in Russian & Polish, English one/other, East Asian other, etc.).
 */
export function selectPluralForm(
  forms: PluralForms,
  count: number,
  locale: Locale,
  params?: Record<string, string | number>
): string {
  const safeCount = Number.isFinite(count) ? count : 0;
  const normLocale = normalizeLocale(locale);
  const intlTag = getLocaleMetadata(normLocale).intlTag;

  let template: string | undefined;
  if (safeCount === 0 && forms.zero) {
    template = forms.zero;
  } else {
    try {
      const rule = new Intl.PluralRules(intlTag).select(Math.abs(safeCount));
      template = forms[rule] ?? forms.other;
    } catch {
      template = safeCount === 1 && forms.one ? forms.one : forms.other;
    }
  }

  const formattedCount = new Intl.NumberFormat(intlTag).format(safeCount);
  return interpolateTemplate(template || forms.other, {
    ...params,
    count: params?.count ?? formattedCount,
  });
}
