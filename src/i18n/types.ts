/**
 * Canonical 15 supported BCP-47 locales for Vibe Code Simulator.
 * Includes regional Chinese (zh-CN, zh-TW) and regional Spanish (es-ES, es-419),
 * preserving Vietnamese (vi-VN) as the project's default fallback locale.
 */
export type SupportedLocale =
  | 'en-US'
  | 'zh-CN'
  | 'ru-RU'
  | 'es-ES'
  | 'pt-BR'
  | 'de-DE'
  | 'fr-FR'
  | 'ja-JP'
  | 'pl-PL'
  | 'ko-KR'
  | 'tr-TR'
  | 'zh-TW'
  | 'es-419'
  | 'th-TH'
  | 'vi-VN';

/**
 * Legacy short locale codes preserved for backward compatibility with existing saves,
 * settings files, and unit tests.
 */
export type LegacyLocale = 'vi' | 'en';

export type Locale = SupportedLocale | LegacyLocale;

/**
 * All 23 supported offline display currencies.
 * Internal simulation math and save data ALWAYS remain in USD base units.
 */
export type CurrencyCode =
  | 'USD'
  | 'EUR'
  | 'GBP'
  | 'CNY'
  | 'TWD'
  | 'RUB'
  | 'JPY'
  | 'KRW'
  | 'BRL'
  | 'PLN'
  | 'TRY'
  | 'MXN'
  | 'THB'
  | 'VND'
  | 'IDR'
  | 'INR'
  | 'PHP'
  | 'MYR'
  | 'SGD'
  | 'HKD'
  | 'CAD'
  | 'AUD'
  | 'CHF';

export interface LocaleMetadata {
  code: SupportedLocale;
  nativeName: string;
  englishName: string;
  flag: string;
  flagCode: string;
  shortBadge: string;
  defaultCurrency: CurrencyCode;
  intlTag: string;
  direction: 'ltr';
}

export type ExchangeRateSourceType =
  | 'base'
  | 'ecb_derived_via_eur'
  | 'central_bank_official'
  | 'direct_usd_cross';

export interface CurrencyDefinition {
  code: CurrencyCode;
  symbol: string;
  /** Disambiguated symbol used in compact/HUD views when bare '$' would be ambiguous */
  disambiguatedSymbol: string;
  englishName: string;
  nativeName: string;
  /** Exact conversion factor: 1 USD = ratePerUsd units of this currency */
  ratePerUsd: number;
  /** Original ECB quote per 1 EUR (when derived from ECB reference rates) */
  ecbPerEur?: number;
  /** Default fraction digits for whole gameplay display values */
  defaultFractionDigits: 0 | 2;
  /** Fraction digits for small/fractional values (e.g. micro API costs, unit prices) */
  microFractionDigits: 0 | 2 | 3 | 4;
  /** Whether the currency is a zero-decimal / high-denomination display unit */
  isZeroDecimal: boolean;
  sourceName: string;
  referenceDate: string;
  sourceType: ExchangeRateSourceType;
}

export interface PluralForms {
  zero?: string;
  one?: string;
  two?: string;
  few?: string;
  many?: string;
  other: string;
}
