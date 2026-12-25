import {
  CURRENCY_DEFINITIONS,
  convertFromUsd,
  convertToUsd,
  getCurrencyDefinition,
  getExchangeRateForCurrency,
  resolveDisplayCurrency,
} from './currency';
import { getLocaleMetadata, isVietnameseLocale, normalizeLocale } from './locales';
import { formatLocalizedMagnitude } from './magnitudes';
import type { CurrencyCode, Locale, SupportedLocale } from './types';

/**
 * Canonical offline USD -> VND reference rate (State Bank of Vietnam central rate, 17 Dec 2026).
 * Preserved as named exports for backward compatibility with existing modules & tests.
 */
export const USD_TO_VND_RATE = CURRENCY_DEFINITIONS.VND.ratePerUsd;
export const VND_PER_UNIT = USD_TO_VND_RATE;

export function getExchangeRate(locale: Locale, currency?: CurrencyCode): number {
  const target = resolveDisplayCurrency(locale, currency);
  return getExchangeRateForCurrency(target);
}

export function convertUSDToVND(usd: number): number {
  if (!Number.isFinite(usd)) return 0;
  return Math.round(usd * USD_TO_VND_RATE);
}

export function convertVNDToUSD(vnd: number): number {
  if (!Number.isFinite(vnd)) return 0;
  return Math.round((vnd / USD_TO_VND_RATE) * 100) / 100;
}

export interface FormatCurrencyOptions {
  currency?: CurrencyCode;
  decimals?: number;
  compact?: boolean;
  /** Always render full uncompacted digits (useful for tooltips & exact audit views). */
  exact?: boolean;
  showCode?: boolean;
  preserveCents?: boolean;
}

export interface FormatCompactNumberOptions {
  minimumFractionDigits?: number;
  maximumFractionDigits?: number;
  style?: 'short' | 'long';
}

/**
 * Formats a number using the active display language's researched magnitude vocabulary
 * (e.g. Vietnamese `Nghìn / Triệu / Tỷ / Nghìn tỷ`, English `K / M / B / T`, Chinese `万 / 亿 / 万亿`,
 * Japanese `万 / 億 / 兆`, Korean `만 / 억 / 조`, German long-scale `Tsd. / Mio. / Mrd. / Bio.`, etc.).
 * Values below the smallest tier retain normal locale-aware formatting.
 * Presentation-only: never modifies the input value.
 */
export function formatCompactNumber(
  value: number,
  locale: Locale,
  options?: FormatCompactNumberOptions
): string {
  return formatLocalizedMagnitude(value, locale, options);
}

/**
 * Currencies whose Intl 'symbol' display may collide with bare '$' in some locales.
 * We ensure unambiguous visual prefixes (e.g., CA$, A$, MX$, NT$, S$, HK$, R$).
 */
const AMBIGUOUS_DOLLAR_PREFIX: Partial<Record<CurrencyCode, string>> = {
  CAD: 'CA$',
  AUD: 'A$',
  MXN: 'MX$',
  TWD: 'NT$',
  SGD: 'S$',
  HKD: 'HK$',
  BRL: 'R$',
};

function formatCurrencyPartsIntl(
  amount: number,
  intlTag: string,
  currency: CurrencyCode,
  minFractionDigits: number,
  maxFractionDigits: number,
  compact: boolean
): string {
  const useCompact = compact && Math.abs(amount) >= 1_000;

  if (useCompact) {
    const compactNum = formatCompactNumber(Math.abs(amount), intlTag as Locale);
    const isNeg = amount < 0 && compactNum !== '0';
    const sign = isNeg ? '-' : '';

    if (currency === 'VND' && intlTag === 'vi-VN') {
      return `${sign}${compactNum} ₫`;
    }
    if (currency === 'USD' && intlTag === 'en-US') {
      return `${sign}$${compactNum}`;
    }

    try {
      const templateFmt = new Intl.NumberFormat(intlTag, {
        style: 'currency',
        currency,
        currencyDisplay: 'symbol',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
      });
      const parts = templateFmt.formatToParts(isNeg ? -1 : 1);
      const disambig = AMBIGUOUS_DOLLAR_PREFIX[currency];
      let replacedInteger = false;
      const rendered = parts
        .map((part) => {
          if (part.type === 'currency') {
            if (disambig && (part.value === '$' || part.value === 'US$')) {
              return disambig;
            }
            if (currency === 'CNY' && part.value === '¥' && intlTag !== 'zh-CN') {
              return 'CN¥';
            }
            if (currency === 'JPY' && part.value === '¥' && intlTag !== 'ja-JP') {
              return 'JP¥';
            }
            return part.value;
          }
          if (part.type === 'integer') {
            if (!replacedInteger) {
              replacedInteger = true;
              return compactNum;
            }
            return '';
          }
          if (part.type === 'group' || part.type === 'decimal' || part.type === 'fraction') {
            return '';
          }
          return part.value;
        })
        .join('');
      return rendered.replace(/\u00a0/g, ' ');
    } catch {
      const def = getCurrencyDefinition(currency);
      return `${sign}${def.disambiguatedSymbol}${compactNum}`;
    }
  }

  // Preserve classic Vietnamese formatting ("1.200.000 ₫") cleanly for vi-VN + VND
  if (currency === 'VND' && intlTag === 'vi-VN') {
    const rounded = Math.round(amount);
    const sign = rounded < 0 ? '-' : '';
    const num = new Intl.NumberFormat('vi-VN', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(Math.abs(rounded));
    return `${sign}${num} ₫`;
  }

  // Preserve clean US Dollar formatting ("$120" / "-$235") for en-US + USD
  if (currency === 'USD' && intlTag === 'en-US') {
    const rounded =
      maxFractionDigits > 0
        ? Math.round(amount * Math.pow(10, maxFractionDigits)) /
          Math.pow(10, maxFractionDigits)
        : Math.round(amount);
    const sign = rounded < 0 ? '-' : '';
    const num = new Intl.NumberFormat('en-US', {
      minimumFractionDigits: minFractionDigits,
      maximumFractionDigits: maxFractionDigits,
    }).format(Math.abs(rounded));
    return `${sign}$${num}`;
  }

  try {
    const fmt = new Intl.NumberFormat(intlTag, {
      style: 'currency',
      currency,
      currencyDisplay: 'symbol',
      notation: 'standard',
      minimumFractionDigits: minFractionDigits,
      maximumFractionDigits: maxFractionDigits,
    });
    const parts = fmt.formatToParts(amount);
    const disambig = AMBIGUOUS_DOLLAR_PREFIX[currency];
    const rendered = parts
      .map((part) => {
        if (part.type === 'currency') {
          if (disambig && (part.value === '$' || part.value === 'US$')) {
            return disambig;
          }
          // Disambiguate CNY vs JPY when both render '¥' outside their native locales
          if (currency === 'CNY' && part.value === '¥' && intlTag !== 'zh-CN') {
            return 'CN¥';
          }
          if (currency === 'JPY' && part.value === '¥' && intlTag !== 'ja-JP') {
            return 'JP¥';
          }
        }
        return part.value;
      })
      .join('');
    // Normalize non-breaking spaces to regular spaces for predictable layout & test matching
    return rendered.replace(/\u00a0/g, ' ');
  } catch {
    const def = getCurrencyDefinition(currency);
    const sign = amount < 0 ? '-' : '';
    const num = Math.abs(amount).toFixed(maxFractionDigits);
    return `${sign}${def.disambiguatedSymbol}${num}`;
  }
}

/**
 * Formats an internal USD base amount into the active (or explicitly specified) display currency
 * using locale-aware number/currency formatting.
 * NEVER modifies the underlying USD value.
 */
export function formatCurrency(
  unitsUsd: number,
  locale: Locale,
  options?: FormatCurrencyOptions
): string {
  const safe = Number.isFinite(unitsUsd) ? unitsUsd : 0;
  const normLocale = normalizeLocale(locale);
  const intlTag = getLocaleMetadata(normLocale).intlTag;
  const currency = resolveDisplayCurrency(normLocale, options?.currency);
  const def = getCurrencyDefinition(currency);
  const converted = convertFromUsd(safe, currency);

  let minFrac: number;
  let maxFrac: number;
  if (typeof options?.decimals === 'number') {
    minFrac = Math.max(0, Math.min(4, options.decimals));
    maxFrac = minFrac;
  } else if (def.isZeroDecimal) {
    minFrac = 0;
    maxFrac = 0;
  } else if (options?.preserveCents) {
    minFrac = 2;
    maxFrac = 2;
  } else {
    minFrac = def.defaultFractionDigits;
    maxFrac = def.defaultFractionDigits;
  }

  const normalizedAmount =
    maxFrac === 0
      ? Math.round(converted) === 0
        ? 0
        : Math.round(converted)
      : Math.abs(converted) < 1e-9
      ? 0
      : converted;

  const shouldCompact =
    options?.exact === true
      ? false
      : typeof options?.compact === 'boolean'
      ? options.compact
      : Math.abs(normalizedAmount) >= 1_000;

  const formatted = formatCurrencyPartsIntl(
    normalizedAmount,
    intlTag,
    currency,
    minFrac,
    maxFrac,
    shouldCompact
  );

  if (options?.showCode && !formatted.includes(currency)) {
    return `${formatted} ${currency}`;
  }
  return formatted;
}

/**
 * Formats an internal USD base amount with full exact digits (no K/M/B/T compaction).
 * Ideal for hover tooltips (`title`) and detailed ledger audit cells.
 */
export function formatExactCurrency(
  unitsUsd: number,
  locale: Locale,
  options?: Omit<FormatCurrencyOptions, 'compact' | 'exact'>
): string {
  return formatCurrency(unitsUsd, locale, { ...options, compact: false, exact: true });
}

export function formatSignedCurrency(
  unitsUsd: number,
  locale: Locale,
  options?: FormatCurrencyOptions
): string {
  const safe = Number.isFinite(unitsUsd) ? unitsUsd : 0;
  const prefix = safe > 0 ? '+' : '';
  return `${prefix}${formatCurrency(safe, locale, options)}`;
}

export function formatCompactCurrency(
  unitsUsd: number,
  locale: Locale,
  options?: Omit<FormatCurrencyOptions, 'compact'>
): string {
  return formatCurrency(unitsUsd, locale, { ...options, compact: true });
}

/**
 * Parses a localized display-currency input string or number back into internal USD base units.
 */
export function parseLocalizedCurrency(
  input: string | number,
  locale: Locale,
  currency?: CurrencyCode
): number {
  const normLocale = normalizeLocale(locale);
  const targetCurrency = resolveDisplayCurrency(normLocale, currency);

  if (typeof input === 'number') {
    if (!Number.isFinite(input)) return 0;
    return targetCurrency === 'USD' ? input : convertToUsd(input, targetCurrency);
  }

  const cleaned = input.replace(/[^\d.,-]/g, '').trim();
  if (!cleaned) return 0;

  // Determine the locale's decimal separator via Intl
  let decimalSep = '.';
  try {
    const parts = new Intl.NumberFormat(getLocaleMetadata(normLocale).intlTag).formatToParts(1.1);
    decimalSep = parts.find((p) => p.type === 'decimal')?.value ?? '.';
  } catch {
    decimalSep = isVietnameseLocale(normLocale) ? ',' : '.';
  }

  let normalizedNumStr: string;
  if (decimalSep === ',') {
    normalizedNumStr = cleaned.replace(/\./g, '').replace(',', '.');
  } else {
    normalizedNumStr = cleaned.replace(/,/g, '');
  }

  const parsed = Number(normalizedNumStr);
  if (!Number.isFinite(parsed)) return 0;
  return targetCurrency === 'USD' ? parsed : convertToUsd(parsed, targetCurrency);
}

const BASE_START_UTC = Date.UTC(2026, 5, 1); // 01/06/2026

/**
 * Formats in-game day index as DD/MM/YYYY (canonical compact calendar) when locale is omitted,
 * or locale-aware short date when a locale is explicitly supplied.
 */
export function formatGameDate(totalDaysOrEpochMs: number, locale?: Locale): string {
  const d =
    Math.abs(totalDaysOrEpochMs) >= 1_000_000_000_000
      ? new Date(totalDaysOrEpochMs)
      : new Date(BASE_START_UTC + totalDaysOrEpochMs * 86_400_000);
  if (!locale) {
    const dd = String(d.getUTCDate()).padStart(2, '0');
    const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
    const yyyy = d.getUTCFullYear();
    return `${dd}/${mm}/${yyyy}`;
  }
  const intlTag = getLocaleMetadata(locale).intlTag;
  try {
    return new Intl.DateTimeFormat(intlTag, {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      timeZone: 'UTC',
    }).format(d);
  } catch {
    const dd = String(d.getUTCDate()).padStart(2, '0');
    const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
    const yyyy = d.getUTCFullYear();
    return `${dd}/${mm}/${yyyy}`;
  }
}

export function formatDateTime(epochMs: number, locale: Locale): string {
  const intlTag = getLocaleMetadata(locale).intlTag;
  try {
    return new Intl.DateTimeFormat(intlTag, {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(epochMs));
  } catch {
    return new Date(epochMs).toLocaleString();
  }
}

const WEEKDAYS_VI = [
  'Thứ 2',
  'Thứ 3',
  'Thứ 4',
  'Thứ 5',
  'Thứ 6',
  'Thứ 7',
  'Chủ nhật',
];
const WEEKDAYS_EN = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

// Reference Monday 2026-06-01 UTC
const MONDAY_REF_UTC = Date.UTC(2026, 5, 1, 12, 0, 0);

export function formatWeekday(dayOfWeek: number, locale: Locale): string {
  const idx = (((dayOfWeek - 1) % 7) + 7) % 7;
  const norm = normalizeLocale(locale);
  if (norm === 'vi-VN') return WEEKDAYS_VI[idx];
  if (norm === 'en-US') return WEEKDAYS_EN[idx];
  try {
    const dt = new Date(MONDAY_REF_UTC + idx * 86_400_000);
    return new Intl.DateTimeFormat(getLocaleMetadata(norm).intlTag, {
      weekday: 'short',
      timeZone: 'UTC',
    }).format(dt);
  } catch {
    return WEEKDAYS_EN[idx];
  }
}

/**
 * 24-hour clock mapping: 16h left -> 08:00, 12h left -> 12:00, 0h left -> 24:00.
 */
export function formatClock24(hoursRemaining: number): string {
  const hour = Math.max(8, Math.min(24, Math.round(24 - hoursRemaining)));
  return `${String(hour).padStart(2, '0')}:00`;
}

const HOUR_UNIT_LONG: Record<SupportedLocale, string> = {
  'en-US': 'h',
  'zh-CN': '小时',
  'ru-RU': 'ч',
  'es-ES': 'h',
  'pt-BR': 'h',
  'de-DE': 'Std.',
  'fr-FR': 'h',
  'ja-JP': '時間',
  'pl-PL': 'godz.',
  'ko-KR': '시간',
  'tr-TR': 'sa',
  'zh-TW': '小時',
  'es-419': 'h',
  'th-TH': 'ชม.',
  'vi-VN': ' giờ',
};

const HOUR_UNIT_SHORT: Record<SupportedLocale, string> = {
  'en-US': 'h',
  'zh-CN': '时',
  'ru-RU': 'ч',
  'es-ES': 'h',
  'pt-BR': 'h',
  'de-DE': 'h',
  'fr-FR': 'h',
  'ja-JP': '時間',
  'pl-PL': 'g',
  'ko-KR': '시간',
  'tr-TR': 's',
  'zh-TW': '時',
  'es-419': 'h',
  'th-TH': 'ชม.',
  'vi-VN': 'g',
};

export function formatHours(hours: number, locale: Locale, decimals = 0): string {
  const norm = normalizeLocale(locale);
  const intlTag = getLocaleMetadata(norm).intlTag;
  const val = new Intl.NumberFormat(intlTag, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(decimals > 0 ? hours : Math.round(hours));
  const unit = HOUR_UNIT_LONG[norm] ?? 'h';
  if (unit.startsWith(' ')) return `${val}${unit}`;
  if (norm === 'de-DE' || norm === 'pl-PL' || norm === 'ru-RU' || norm === 'tr-TR' || norm === 'th-TH') {
    return `${val} ${unit}`;
  }
  return `${val}${unit}`;
}

export function formatHoursShort(hours: number, locale: Locale, decimals = 0): string {
  const norm = normalizeLocale(locale);
  const intlTag = getLocaleMetadata(norm).intlTag;
  const val = new Intl.NumberFormat(intlTag, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(decimals > 0 ? hours : Math.round(hours));
  return `${val}${HOUR_UNIT_SHORT[norm] ?? 'h'}`;
}

export function formatNumber(
  n: number,
  locale: Locale,
  options?: Intl.NumberFormatOptions
): string {
  const safe = Number.isFinite(n) ? n : 0;
  const intlTag = getLocaleMetadata(locale).intlTag;
  try {
    return new Intl.NumberFormat(intlTag, options).format(safe);
  } catch {
    return safe.toLocaleString('en-US');
  }
}

/**
 * Formats a ratio (0..1 when isRatio=true) or percentage value (0..100 when isRatio=false)
 * using locale-aware decimal separators and percent signs.
 */
export function formatPercent(
  value: number,
  locale: Locale,
  options?: number | { isRatio?: boolean; decimals?: number }
): string {
  const safe = Number.isFinite(value) ? value : 0;
  const resolved = typeof options === 'number' ? { decimals: options } : options;
  const ratio = resolved?.isRatio ? safe : safe / 100;
  const decimals = resolved?.decimals ?? 0;
  const intlTag = getLocaleMetadata(locale).intlTag;
  try {
    return new Intl.NumberFormat(intlTag, {
      style: 'percent',
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    })
      .format(ratio)
      .replace(/\u00a0/g, ' ');
  } catch {
    return `${(ratio * 100).toFixed(decimals)}%`;
  }
}

export function formatCompactTokens(tokens: number, locale: Locale): string {
  const safe = Math.max(0, Math.round(Number.isFinite(tokens) ? tokens : 0));
  return formatCompactNumber(safe, locale);
}

const UNKNOWN_COST_LABEL: Record<SupportedLocale, string> = {
  'en-US': 'Unknown',
  'zh-CN': '未知',
  'ru-RU': 'Неизвестно',
  'es-ES': 'Desconocido',
  'pt-BR': 'Desconhecido',
  'de-DE': 'Unbekannt',
  'fr-FR': 'Inconnu',
  'ja-JP': '不明',
  'pl-PL': 'Nieznany',
  'ko-KR': '알 수 없음',
  'tr-TR': 'Bilinmiyor',
  'zh-TW': '未知',
  'es-419': 'Desconocido',
  'th-TH': 'ไม่ทราบ',
  'vi-VN': 'Chưa rõ',
};

/**
 * Formats micro-scale simulated API/token costs (in internal USD) into the active display currency
 * with appropriate fractional precision (and '<1 ₫' / '<1 ¥' handling for zero-decimal currencies).
 */
export function formatUsdCost(
  usd: number | null,
  locale: Locale,
  currency?: CurrencyCode
): string {
  const normLocale = normalizeLocale(locale);
  if (usd === null || !Number.isFinite(usd)) {
    return UNKNOWN_COST_LABEL[normLocale] ?? 'Unknown';
  }
  const targetCurrency = resolveDisplayCurrency(normLocale, currency);
  const def = getCurrencyDefinition(targetCurrency);
  const converted = convertFromUsd(usd, targetCurrency);

  if (def.isZeroDecimal) {
    const rounded = Math.round(converted);
    if (rounded === 0 && usd > 0) {
      return targetCurrency === 'VND' ? '<1 ₫' : `<${formatCurrency(1 / def.ratePerUsd, normLocale, { currency: targetCurrency, decimals: 0 })}`;
    }
    return formatCurrency(usd, normLocale, { currency: targetCurrency, decimals: 0 });
  }

  if (usd === 0) {
    return formatCurrency(0, normLocale, { currency: targetCurrency, decimals: 2 });
  }
  if (Math.abs(converted) < 0.01) {
    return formatCurrency(usd, normLocale, { currency: targetCurrency, decimals: 4 });
  }
  if (Math.abs(converted) < 1) {
    return formatCurrency(usd, normLocale, {
      currency: targetCurrency,
      decimals: Math.min(3, def.microFractionDigits || 3),
    });
  }
  return formatCurrency(usd, normLocale, { currency: targetCurrency, decimals: 2 });
}
