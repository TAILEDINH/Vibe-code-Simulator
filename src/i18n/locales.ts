import type { CurrencyCode, Locale, LocaleMetadata, SupportedLocale } from './types';

export const DEFAULT_LOCALE: SupportedLocale = 'vi-VN';
export const FALLBACK_LOCALE: SupportedLocale = 'en-US';

export const SUPPORTED_LOCALES: readonly SupportedLocale[] = [
  'en-US',
  'zh-CN',
  'ru-RU',
  'es-ES',
  'pt-BR',
  'de-DE',
  'fr-FR',
  'ja-JP',
  'pl-PL',
  'ko-KR',
  'tr-TR',
  'zh-TW',
  'es-419',
  'th-TH',
  'vi-VN',
] as const;

export const LOCALE_METADATA: Record<SupportedLocale, LocaleMetadata> = {
  'en-US': {
    code: 'en-US',
    nativeName: 'English',
    englishName: 'English (United States)',
    flag: '🇺🇸',
    flagCode: 'US',
    shortBadge: 'EN',
    defaultCurrency: 'USD',
    intlTag: 'en-US',
    direction: 'ltr',
  },
  'zh-CN': {
    code: 'zh-CN',
    nativeName: '简体中文',
    englishName: 'Simplified Chinese',
    flag: '🇨🇳',
    flagCode: 'CN',
    shortBadge: '简中',
    defaultCurrency: 'CNY',
    intlTag: 'zh-CN',
    direction: 'ltr',
  },
  'ru-RU': {
    code: 'ru-RU',
    nativeName: 'Русский',
    englishName: 'Russian',
    flag: '🇷🇺',
    flagCode: 'RU',
    shortBadge: 'RU',
    defaultCurrency: 'RUB',
    intlTag: 'ru-RU',
    direction: 'ltr',
  },
  'es-ES': {
    code: 'es-ES',
    nativeName: 'Español',
    englishName: 'Spanish (Spain)',
    flag: '🇪🇸',
    flagCode: 'ES',
    shortBadge: 'ES',
    defaultCurrency: 'EUR',
    intlTag: 'es-ES',
    direction: 'ltr',
  },
  'pt-BR': {
    code: 'pt-BR',
    nativeName: 'Português',
    englishName: 'Portuguese (Brazil)',
    flag: '🇧🇷',
    flagCode: 'BR',
    shortBadge: 'PT',
    defaultCurrency: 'BRL',
    intlTag: 'pt-BR',
    direction: 'ltr',
  },
  'de-DE': {
    code: 'de-DE',
    nativeName: 'Deutsch',
    englishName: 'German',
    flag: '🇩🇪',
    flagCode: 'DE',
    shortBadge: 'DE',
    defaultCurrency: 'EUR',
    intlTag: 'de-DE',
    direction: 'ltr',
  },
  'fr-FR': {
    code: 'fr-FR',
    nativeName: 'Français',
    englishName: 'French',
    flag: '🇫🇷',
    flagCode: 'FR',
    shortBadge: 'FR',
    defaultCurrency: 'EUR',
    intlTag: 'fr-FR',
    direction: 'ltr',
  },
  'ja-JP': {
    code: 'ja-JP',
    nativeName: '日本語',
    englishName: 'Japanese',
    flag: '🇯🇵',
    flagCode: 'JP',
    shortBadge: 'JA',
    defaultCurrency: 'JPY',
    intlTag: 'ja-JP',
    direction: 'ltr',
  },
  'pl-PL': {
    code: 'pl-PL',
    nativeName: 'Polski',
    englishName: 'Polish',
    flag: '🇵🇱',
    flagCode: 'PL',
    shortBadge: 'PL',
    defaultCurrency: 'PLN',
    intlTag: 'pl-PL',
    direction: 'ltr',
  },
  'ko-KR': {
    code: 'ko-KR',
    nativeName: '한국어',
    englishName: 'Korean',
    flag: '🇰🇷',
    flagCode: 'KR',
    shortBadge: 'KO',
    defaultCurrency: 'KRW',
    intlTag: 'ko-KR',
    direction: 'ltr',
  },
  'tr-TR': {
    code: 'tr-TR',
    nativeName: 'Türkçe',
    englishName: 'Turkish',
    flag: '🇹🇷',
    flagCode: 'TR',
    shortBadge: 'TR',
    defaultCurrency: 'TRY',
    intlTag: 'tr-TR',
    direction: 'ltr',
  },
  'zh-TW': {
    code: 'zh-TW',
    nativeName: '繁體中文',
    englishName: 'Traditional Chinese',
    flag: '🇹🇼',
    flagCode: 'TW',
    shortBadge: '繁中',
    defaultCurrency: 'TWD',
    intlTag: 'zh-TW',
    direction: 'ltr',
  },
  'es-419': {
    code: 'es-419',
    nativeName: 'Español (Latinoamérica)',
    englishName: 'Spanish (Latin America)',
    flag: '🇲🇽',
    flagCode: 'MX',
    shortBadge: 'LAT',
    defaultCurrency: 'MXN',
    intlTag: 'es-MX',
    direction: 'ltr',
  },
  'th-TH': {
    code: 'th-TH',
    nativeName: 'ไทย',
    englishName: 'Thai',
    flag: '🇹🇭',
    flagCode: 'TH',
    shortBadge: 'TH',
    defaultCurrency: 'THB',
    intlTag: 'th-TH',
    direction: 'ltr',
  },
  'vi-VN': {
    code: 'vi-VN',
    nativeName: 'Tiếng Việt',
    englishName: 'Vietnamese',
    flag: '🇻🇳',
    flagCode: 'VN',
    shortBadge: 'VI',
    defaultCurrency: 'VND',
    intlTag: 'vi-VN',
    direction: 'ltr',
  },
};

export const LOCALE_LIST: readonly LocaleMetadata[] = SUPPORTED_LOCALES.map(
  (code) => LOCALE_METADATA[code]
);

const SUPPORTED_SET = new Set<string>(SUPPORTED_LOCALES);

const LATAM_SPANISH_REGIONS = new Set([
  '419',
  'mx',
  'ar',
  'bo',
  'cl',
  'co',
  'cr',
  'cu',
  'do',
  'ec',
  'gt',
  'hn',
  'ni',
  'pa',
  'pe',
  'pr',
  'py',
  'sv',
  'uy',
  've',
]);

const TRADITIONAL_CHINESE_REGIONS = new Set(['tw', 'hk', 'mo', 'hant']);

export function isSupportedLocale(value: unknown): value is SupportedLocale {
  return typeof value === 'string' && SUPPORTED_SET.has(value);
}

/**
 * Matches any BCP-47 tag, OS locale string, or legacy short code ('vi', 'en')
 * to one of the 15 supported locales, returning null if unsupported.
 */
export function matchSupportedLocale(input: unknown): SupportedLocale | null {
  if (typeof input !== 'string') return null;
  const trimmed = input.trim();
  if (!trimmed) return null;

  const normalizedTag = trimmed.replace(/_/g, '-');
  if (SUPPORTED_SET.has(normalizedTag)) {
    return normalizedTag as SupportedLocale;
  }

  const parts = normalizedTag.toLowerCase().split('-').filter(Boolean);
  const lang = parts[0];
  const subtags = parts.slice(1);

  switch (lang) {
    case 'vi':
      return 'vi-VN';
    case 'en':
      return 'en-US';
    case 'zh': {
      if (subtags.some((t) => TRADITIONAL_CHINESE_REGIONS.has(t))) {
        return 'zh-TW';
      }
      return 'zh-CN';
    }
    case 'ru':
      return 'ru-RU';
    case 'es': {
      if (subtags.some((t) => LATAM_SPANISH_REGIONS.has(t))) {
        return 'es-419';
      }
      return 'es-ES';
    }
    case 'pt':
      return 'pt-BR';
    case 'de':
      return 'de-DE';
    case 'fr':
      return 'fr-FR';
    case 'ja':
      return 'ja-JP';
    case 'pl':
      return 'pl-PL';
    case 'ko':
      return 'ko-KR';
    case 'tr':
      return 'tr-TR';
    case 'th':
      return 'th-TH';
    default:
      return null;
  }
}

/**
 * Normalizes any Locale (canonical BCP-47, legacy 'vi'/'en', or unknown) into a SupportedLocale.
 */
export function normalizeLocale(
  input: unknown,
  fallback: SupportedLocale = DEFAULT_LOCALE
): SupportedLocale {
  return matchSupportedLocale(input) ?? fallback;
}

/**
 * Returns true if the given locale resolves to Vietnamese ('vi' or 'vi-VN').
 * Used safely by legacy bilingual helpers so non-Vietnamese locales fall back to English.
 */
export function isVietnameseLocale(locale: Locale | string | null | undefined): boolean {
  return normalizeLocale(locale) === 'vi-VN';
}

export function getLocaleMetadata(locale: Locale | string | null | undefined): LocaleMetadata {
  return LOCALE_METADATA[normalizeLocale(locale)];
}

export function getDefaultCurrencyForLocale(locale: Locale | string | null | undefined): CurrencyCode {
  return getLocaleMetadata(locale).defaultCurrency;
}

/**
 * Auto-detects the player's OS/browser locale on first launch.
 * Falls back cleanly to the project's default locale (vi-VN) if unsupported or unavailable.
 */
export function detectSystemLocale(
  candidates?: readonly string[] | null,
  fallback: SupportedLocale = DEFAULT_LOCALE
): SupportedLocale {
  const list: string[] = [];
  if (candidates && candidates.length > 0) {
    list.push(...candidates);
  } else if (typeof navigator !== 'undefined') {
    if (Array.isArray(navigator.languages)) {
      list.push(...navigator.languages);
    }
    if (typeof navigator.language === 'string') {
      list.push(navigator.language);
    }
  }

  for (const cand of list) {
    const matched = matchSupportedLocale(cand);
    if (matched) return matched;
  }
  return fallback;
}
