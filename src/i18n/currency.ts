import { getDefaultCurrencyForLocale } from './locales';
import type { CurrencyCode, CurrencyDefinition, Locale } from './types';

/**
 * Internal simulation currency is ALWAYS USD.
 * All exchange rates below are static offline display-conversion factors only.
 * They NEVER modify internal balances, prices, formulas, or saved financial values.
 */
export const BASE_CURRENCY: CurrencyCode = 'USD';

export const EXCHANGE_RATE_SNAPSHOT_META = {
  referenceDate: '2026-12-17',
  ecbBasePair: '1 EUR = 1.0711 USD',
  ecbEurToUsd: 1.0711,
  disclaimer:
    'Static offline exchange-rate snapshot (17 December 2026 reference) used strictly for display conversion. Internal simulation accounting remains in USD.',
} as const;

const ECB_EUR_TO_USD = EXCHANGE_RATE_SNAPSHOT_META.ecbEurToUsd;

function ecbRatePerUsd(unitsPerEur: number): number {
  return unitsPerEur / ECB_EUR_TO_USD;
}

export const SUPPORTED_CURRENCIES: readonly CurrencyCode[] = [
  'USD',
  'EUR',
  'GBP',
  'CNY',
  'TWD',
  'RUB',
  'JPY',
  'KRW',
  'BRL',
  'PLN',
  'TRY',
  'MXN',
  'THB',
  'VND',
  'IDR',
  'INR',
  'PHP',
  'MYR',
  'SGD',
  'HKD',
  'CAD',
  'AUD',
  'CHF',
] as const;

export const CURRENCY_DEFINITIONS: Record<CurrencyCode, CurrencyDefinition> = {
  USD: {
    code: 'USD',
    symbol: '$',
    disambiguatedSymbol: '$',
    englishName: 'US Dollar',
    nativeName: 'US Dollar',
    ratePerUsd: 1,
    ecbPerEur: 1.0711,
    defaultFractionDigits: 0,
    microFractionDigits: 3,
    isZeroDecimal: false,
    sourceName: 'Internal Base Currency (ECB EUR/USD = 1.0711)',
    referenceDate: '2026-12-17',
    sourceType: 'base',
  },
  EUR: {
    code: 'EUR',
    symbol: '€',
    disambiguatedSymbol: '€',
    englishName: 'Euro',
    nativeName: 'Euro',
    ratePerUsd: ecbRatePerUsd(1.0),
    ecbPerEur: 1.0,
    defaultFractionDigits: 0,
    microFractionDigits: 3,
    isZeroDecimal: false,
    sourceName: 'European Central Bank (ECB)',
    referenceDate: '2026-12-17',
    sourceType: 'ecb_derived_via_eur',
  },
  GBP: {
    code: 'GBP',
    symbol: '£',
    disambiguatedSymbol: '£',
    englishName: 'British Pound',
    nativeName: 'British Pound',
    ratePerUsd: ecbRatePerUsd(0.83848),
    ecbPerEur: 0.83848,
    defaultFractionDigits: 0,
    microFractionDigits: 3,
    isZeroDecimal: false,
    sourceName: 'European Central Bank (ECB)',
    referenceDate: '2026-12-17',
    sourceType: 'ecb_derived_via_eur',
  },
  CNY: {
    code: 'CNY',
    symbol: '¥',
    disambiguatedSymbol: 'CN¥',
    englishName: 'Chinese Yuan',
    nativeName: '人民币',
    ratePerUsd: ecbRatePerUsd(7.1818),
    ecbPerEur: 7.1818,
    defaultFractionDigits: 0,
    microFractionDigits: 2,
    isZeroDecimal: false,
    sourceName: 'European Central Bank (ECB)',
    referenceDate: '2026-12-17',
    sourceType: 'ecb_derived_via_eur',
  },
  TWD: {
    code: 'TWD',
    symbol: 'NT$',
    disambiguatedSymbol: 'NT$',
    englishName: 'New Taiwan Dollar',
    nativeName: '新台幣',
    ratePerUsd: 33.0992,
    defaultFractionDigits: 0,
    microFractionDigits: 2,
    isZeroDecimal: false,
    sourceName: 'USD/TWD Cross-Rate Reference',
    referenceDate: '2026-12-17',
    sourceType: 'direct_usd_cross',
  },
  RUB: {
    code: 'RUB',
    symbol: '₽',
    disambiguatedSymbol: '₽',
    englishName: 'Russian Ruble',
    nativeName: 'Российский рубль',
    ratePerUsd: 83.2852,
    defaultFractionDigits: 0,
    microFractionDigits: 2,
    isZeroDecimal: false,
    sourceName: 'Bank of Russia Official Exchange Rate',
    referenceDate: '2026-12-18',
    sourceType: 'central_bank_official',
  },
  JPY: {
    code: 'JPY',
    symbol: '¥',
    disambiguatedSymbol: 'JP¥',
    englishName: 'Japanese Yen',
    nativeName: '日本円',
    ratePerUsd: ecbRatePerUsd(172.65),
    ecbPerEur: 172.65,
    defaultFractionDigits: 0,
    microFractionDigits: 0,
    isZeroDecimal: true,
    sourceName: 'European Central Bank (ECB)',
    referenceDate: '2026-12-17',
    sourceType: 'ecb_derived_via_eur',
  },
  KRW: {
    code: 'KRW',
    symbol: '₩',
    disambiguatedSymbol: '₩',
    englishName: 'South Korean Won',
    nativeName: '대한민국 원',
    ratePerUsd: ecbRatePerUsd(1440.18),
    ecbPerEur: 1440.18,
    defaultFractionDigits: 0,
    microFractionDigits: 0,
    isZeroDecimal: true,
    sourceName: 'European Central Bank (ECB)',
    referenceDate: '2026-12-17',
    sourceType: 'ecb_derived_via_eur',
  },
  BRL: {
    code: 'BRL',
    symbol: 'R$',
    disambiguatedSymbol: 'R$',
    englishName: 'Brazilian Real',
    nativeName: 'Real brasileiro',
    ratePerUsd: ecbRatePerUsd(6.1274),
    ecbPerEur: 6.1274,
    defaultFractionDigits: 0,
    microFractionDigits: 2,
    isZeroDecimal: false,
    sourceName: 'European Central Bank (ECB)',
    referenceDate: '2026-12-17',
    sourceType: 'ecb_derived_via_eur',
  },
  PLN: {
    code: 'PLN',
    symbol: 'zł',
    disambiguatedSymbol: 'zł',
    englishName: 'Polish Złoty',
    nativeName: 'Polski złoty',
    ratePerUsd: ecbRatePerUsd(4.4565),
    ecbPerEur: 4.4565,
    defaultFractionDigits: 0,
    microFractionDigits: 2,
    isZeroDecimal: false,
    sourceName: 'European Central Bank (ECB)',
    referenceDate: '2026-12-17',
    sourceType: 'ecb_derived_via_eur',
  },
  TRY: {
    code: 'TRY',
    symbol: '₺',
    disambiguatedSymbol: '₺',
    englishName: 'Turkish Lira',
    nativeName: 'Türk Lirası',
    ratePerUsd: ecbRatePerUsd(54.9552),
    ecbPerEur: 54.9552,
    defaultFractionDigits: 0,
    microFractionDigits: 2,
    isZeroDecimal: false,
    sourceName: 'European Central Bank (ECB)',
    referenceDate: '2026-12-17',
    sourceType: 'ecb_derived_via_eur',
  },
  MXN: {
    code: 'MXN',
    symbol: 'MX$',
    disambiguatedSymbol: 'MX$',
    englishName: 'Mexican Peso',
    nativeName: 'Peso mexicano',
    ratePerUsd: ecbRatePerUsd(21.2684),
    ecbPerEur: 21.2684,
    defaultFractionDigits: 0,
    microFractionDigits: 2,
    isZeroDecimal: false,
    sourceName: 'European Central Bank (ECB)',
    referenceDate: '2026-12-17',
    sourceType: 'ecb_derived_via_eur',
  },
  THB: {
    code: 'THB',
    symbol: '฿',
    disambiguatedSymbol: '฿',
    englishName: 'Thai Baht',
    nativeName: 'บาทไทย',
    ratePerUsd: ecbRatePerUsd(36.455),
    ecbPerEur: 36.455,
    defaultFractionDigits: 0,
    microFractionDigits: 2,
    isZeroDecimal: false,
    sourceName: 'European Central Bank (ECB)',
    referenceDate: '2026-12-17',
    sourceType: 'ecb_derived_via_eur',
  },
  VND: {
    code: 'VND',
    symbol: '₫',
    disambiguatedSymbol: '₫',
    englishName: 'Vietnamese Dong',
    nativeName: 'Đồng Việt Nam',
    ratePerUsd: 25707,
    defaultFractionDigits: 0,
    microFractionDigits: 0,
    isZeroDecimal: true,
    sourceName: 'State Bank of Vietnam Central Rate (via VietinBank)',
    referenceDate: '2026-12-17',
    sourceType: 'central_bank_official',
  },
  IDR: {
    code: 'IDR',
    symbol: 'Rp',
    disambiguatedSymbol: 'Rp',
    englishName: 'Indonesian Rupiah',
    nativeName: 'Rupiah Indonesia',
    ratePerUsd: ecbRatePerUsd(19759.17),
    ecbPerEur: 19759.17,
    defaultFractionDigits: 0,
    microFractionDigits: 0,
    isZeroDecimal: true,
    sourceName: 'European Central Bank (ECB)',
    referenceDate: '2026-12-17',
    sourceType: 'ecb_derived_via_eur',
  },
  INR: {
    code: 'INR',
    symbol: '₹',
    disambiguatedSymbol: '₹',
    englishName: 'Indian Rupee',
    nativeName: 'भारतीय रुपया',
    ratePerUsd: ecbRatePerUsd(98.864),
    ecbPerEur: 98.864,
    defaultFractionDigits: 0,
    microFractionDigits: 2,
    isZeroDecimal: false,
    sourceName: 'European Central Bank (ECB)',
    referenceDate: '2026-12-17',
    sourceType: 'ecb_derived_via_eur',
  },
  PHP: {
    code: 'PHP',
    symbol: '₱',
    disambiguatedSymbol: '₱',
    englishName: 'Philippine Peso',
    nativeName: 'Piso ng Pilipinas',
    ratePerUsd: ecbRatePerUsd(68.709),
    ecbPerEur: 68.709,
    defaultFractionDigits: 0,
    microFractionDigits: 2,
    isZeroDecimal: false,
    sourceName: 'European Central Bank (ECB)',
    referenceDate: '2026-12-17',
    sourceType: 'ecb_derived_via_eur',
  },
  MYR: {
    code: 'MYR',
    symbol: 'RM',
    disambiguatedSymbol: 'RM',
    englishName: 'Malaysian Ringgit',
    nativeName: 'Ringgit Malaysia',
    ratePerUsd: ecbRatePerUsd(4.4799),
    ecbPerEur: 4.4799,
    defaultFractionDigits: 0,
    microFractionDigits: 2,
    isZeroDecimal: false,
    sourceName: 'European Central Bank (ECB)',
    referenceDate: '2026-12-17',
    sourceType: 'ecb_derived_via_eur',
  },
  SGD: {
    code: 'SGD',
    symbol: 'S$',
    disambiguatedSymbol: 'S$',
    englishName: 'Singapore Dollar',
    nativeName: 'Singapore Dollar',
    ratePerUsd: ecbRatePerUsd(1.3942),
    ecbPerEur: 1.3942,
    defaultFractionDigits: 0,
    microFractionDigits: 2,
    isZeroDecimal: false,
    sourceName: 'European Central Bank (ECB)',
    referenceDate: '2026-12-17',
    sourceType: 'ecb_derived_via_eur',
  },
  HKD: {
    code: 'HKD',
    symbol: 'HK$',
    disambiguatedSymbol: 'HK$',
    englishName: 'Hong Kong Dollar',
    nativeName: '港元',
    ratePerUsd: ecbRatePerUsd(8.3904),
    ecbPerEur: 8.3904,
    defaultFractionDigits: 0,
    microFractionDigits: 2,
    isZeroDecimal: false,
    sourceName: 'European Central Bank (ECB)',
    referenceDate: '2026-12-17',
    sourceType: 'ecb_derived_via_eur',
  },
  CAD: {
    code: 'CAD',
    symbol: 'CA$',
    disambiguatedSymbol: 'CA$',
    englishName: 'Canadian Dollar',
    nativeName: 'Canadian Dollar',
    ratePerUsd: ecbRatePerUsd(1.5465),
    ecbPerEur: 1.5465,
    defaultFractionDigits: 0,
    microFractionDigits: 2,
    isZeroDecimal: false,
    sourceName: 'European Central Bank (ECB)',
    referenceDate: '2026-12-17',
    sourceType: 'ecb_derived_via_eur',
  },
  AUD: {
    code: 'AUD',
    symbol: 'A$',
    disambiguatedSymbol: 'A$',
    englishName: 'Australian Dollar',
    nativeName: 'Australian Dollar',
    ratePerUsd: ecbRatePerUsd(1.6631),
    ecbPerEur: 1.6631,
    defaultFractionDigits: 0,
    microFractionDigits: 2,
    isZeroDecimal: false,
    sourceName: 'European Central Bank (ECB)',
    referenceDate: '2026-12-17',
    sourceType: 'ecb_derived_via_eur',
  },
  CHF: {
    code: 'CHF',
    symbol: 'CHF',
    disambiguatedSymbol: 'CHF',
    englishName: 'Swiss Franc',
    nativeName: 'Schweizer Franken',
    ratePerUsd: ecbRatePerUsd(0.9302),
    ecbPerEur: 0.9302,
    defaultFractionDigits: 0,
    microFractionDigits: 2,
    isZeroDecimal: false,
    sourceName: 'European Central Bank (ECB)',
    referenceDate: '2026-12-17',
    sourceType: 'ecb_derived_via_eur',
  },
};

export const CURRENCY_LIST: readonly CurrencyDefinition[] = SUPPORTED_CURRENCIES.map(
  (code) => CURRENCY_DEFINITIONS[code]
);

const SUPPORTED_CURRENCY_SET = new Set<string>(SUPPORTED_CURRENCIES);

export function isSupportedCurrency(value: unknown): value is CurrencyCode {
  return typeof value === 'string' && SUPPORTED_CURRENCY_SET.has(value);
}

export function normalizeCurrency(
  value: unknown,
  fallback: CurrencyCode = BASE_CURRENCY
): CurrencyCode {
  if (typeof value === 'string') {
    const upper = value.trim().toUpperCase();
    if (SUPPORTED_CURRENCY_SET.has(upper)) {
      return upper as CurrencyCode;
    }
  }
  return fallback;
}

export function getCurrencyDefinition(currency: CurrencyCode): CurrencyDefinition {
  return CURRENCY_DEFINITIONS[currency] ?? CURRENCY_DEFINITIONS[BASE_CURRENCY];
}

export function getExchangeRateForCurrency(currency: CurrencyCode): number {
  return getCurrencyDefinition(currency).ratePerUsd;
}

/**
 * Converts an internal USD base amount to the target display currency.
 * Display-only conversion: never mutates the input or game state.
 */
export function convertFromUsd(amountUsd: number, currency: CurrencyCode): number {
  if (!Number.isFinite(amountUsd)) return 0;
  const def = getCurrencyDefinition(currency);
  const converted = amountUsd * def.ratePerUsd;
  if (def.isZeroDecimal) {
    return Math.round(converted);
  }
  return converted;
}

/**
 * Converts a display-currency user input amount back into internal USD base units.
 */
export function convertToUsd(amountDisplay: number, currency: CurrencyCode): number {
  if (!Number.isFinite(amountDisplay)) return 0;
  const rate = getExchangeRateForCurrency(currency);
  if (rate <= 0) return 0;
  return Math.round((amountDisplay / rate) * 100) / 100;
}

// ---------------------------------------------------------------------------
// Active Display Currency Store (Synced with AppSettings, independent of Locale)
// ---------------------------------------------------------------------------

type CurrencyListener = (currency: CurrencyCode | null) => void;
const currencyListeners = new Set<CurrencyListener>();
let activeCurrencyOverride: CurrencyCode | null = null;

/**
 * Sets the active player-chosen display currency (persisted via AppSettings).
 * All formatCurrency() calls automatically use this currency unless an explicit
 * override is passed in options.currency.
 */
export function setActiveCurrency(currency: CurrencyCode | null): void {
  const next = currency === null ? null : normalizeCurrency(currency);
  if (activeCurrencyOverride === next) return;
  activeCurrencyOverride = next;
  currencyListeners.forEach((fn) => {
    try {
      fn(next);
    } catch {
      // Isolate subscriber errors
    }
  });
}

export function getActiveCurrency(): CurrencyCode | null {
  return activeCurrencyOverride;
}

export function resetActiveCurrency(): void {
  setActiveCurrency(null);
}

export function subscribeActiveCurrency(listener: CurrencyListener): () => void {
  currencyListeners.add(listener);
  return () => {
    currencyListeners.delete(listener);
  };
}

/**
 * Resolves the currency to use for formatting:
 * 1. Explicit options.currency if provided
 * 2. Active player-selected currency from AppSettings (independent of language)
 * 3. Default currency suggested for the given locale (fallback for tests/SSR)
 */
export function resolveDisplayCurrency(
  locale: Locale | string | null | undefined,
  explicitCurrency?: CurrencyCode
): CurrencyCode {
  if (explicitCurrency && isSupportedCurrency(explicitCurrency)) {
    return explicitCurrency;
  }
  if (activeCurrencyOverride) {
    return activeCurrencyOverride;
  }
  return getDefaultCurrencyForLocale(locale);
}
