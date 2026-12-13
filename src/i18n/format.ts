import { Locale } from './types';

/**
 * Canonical FX rate: 1 USD = 26,000 VND.
 * All internal simulation amounts are stored in USD base units.
 * Display & input strictly convert using this single source of truth.
 */
export const USD_TO_VND_RATE = 26_000;
export const VND_PER_UNIT = USD_TO_VND_RATE;

export function getExchangeRate(locale: Locale): number {
  return locale === 'vi' ? USD_TO_VND_RATE : 1;
}

export function convertUSDToVND(usd: number): number {
  if (!Number.isFinite(usd)) return 0;
  return Math.round(usd * USD_TO_VND_RATE);
}

export function convertVNDToUSD(vnd: number): number {
  if (!Number.isFinite(vnd)) return 0;
  return Math.round((vnd / USD_TO_VND_RATE) * 100) / 100;
}

export function formatCurrency(
  units: number,
  locale: Locale,
  options?: { decimals?: number }
): string {
  const safe = Number.isFinite(units) ? units : 0;
  if (locale === 'en') {
    const decimals = options?.decimals ?? 0;
    const rounded =
      decimals > 0
        ? Math.round(safe * Math.pow(10, decimals)) / Math.pow(10, decimals)
        : Math.round(safe);
    const sign = rounded < 0 ? '-' : '';
    const formatted = Math.abs(rounded).toLocaleString('en-US', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
    return `${sign}$${formatted}`;
  }
  const vnd = convertUSDToVND(safe);
  const sign = vnd < 0 ? '-' : '';
  return `${sign}${Math.abs(vnd).toLocaleString('vi-VN')} ₫`;
}

export function parseLocalizedCurrency(input: string | number, locale: Locale): number {
  if (typeof input === 'number') {
    if (!Number.isFinite(input)) return 0;
    return locale === 'vi' ? convertVNDToUSD(input) : input;
  }
  const cleaned = input.replace(/[^\d.,-]/g, '').trim();
  if (!cleaned) return 0;
  if (locale === 'vi') {
    // In Vietnamese format, '.' is thousands separator and ',' is decimal
    const normalized = cleaned.replace(/\./g, '').replace(',', '.');
    const vndVal = Number(normalized);
    return Number.isFinite(vndVal) ? convertVNDToUSD(vndVal) : 0;
  }
  const normalized = cleaned.replace(/,/g, '');
  const usdVal = Number(normalized);
  return Number.isFinite(usdVal) ? usdVal : 0;
}

export function formatSignedCurrency(units: number, locale: Locale): string {
  const prefix = units > 0 ? '+' : '';
  return `${prefix}${formatCurrency(units, locale)}`;
}

const BASE_START_UTC = Date.UTC(2026, 5, 1); // 01/06/2026

/**
 * Formats in-game day index as DD/MM/YYYY.
 */
export function formatGameDate(totalDaysElapsed: number): string {
  const d = new Date(BASE_START_UTC + totalDaysElapsed * 86_400_000);
  const dd = String(d.getUTCDate()).padStart(2, '0');
  const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
  const yyyy = d.getUTCFullYear();
  return `${dd}/${mm}/${yyyy}`;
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

export function formatWeekday(dayOfWeek: number, locale: Locale): string {
  const idx = ((dayOfWeek - 1) % 7 + 7) % 7;
  return locale === 'vi' ? WEEKDAYS_VI[idx] : WEEKDAYS_EN[idx];
}

/**
 * 24-hour clock mapping: 16h left -> 08:00, 12h left -> 12:00, 0h left -> 24:00.
 */
export function formatClock24(hoursRemaining: number): string {
  const hour = Math.max(8, Math.min(24, Math.round(24 - hoursRemaining)));
  return `${String(hour).padStart(2, '0')}:00`;
}

export function formatHours(hours: number, locale: Locale, decimals = 0): string {
  if (locale === 'vi') {
    const val = decimals > 0 ? hours.toFixed(decimals).replace('.', ',') : String(Math.round(hours));
    return `${val} giờ`;
  }
  const val = decimals > 0 ? hours.toFixed(decimals) : String(Math.round(hours));
  return `${val}h`;
}

export function formatHoursShort(hours: number, locale: Locale, decimals = 0): string {
  if (locale === 'vi') {
    const val = decimals > 0 ? hours.toFixed(decimals).replace('.', ',') : String(Math.round(hours));
    return `${val}g`;
  }
  const val = decimals > 0 ? hours.toFixed(decimals) : String(Math.round(hours));
  return `${val}h`;
}

export function formatNumber(n: number, locale: Locale): string {
  return n.toLocaleString(locale === 'vi' ? 'vi-VN' : 'en-US');
}

export function formatCompactTokens(tokens: number, locale: Locale): string {
  const safe = Math.max(0, Math.round(tokens));
  const loc = locale === 'vi' ? 'vi-VN' : 'en-US';
  if (safe >= 1_000_000) {
    const val = (safe / 1_000_000).toFixed(safe % 1_000_000 === 0 ? 0 : 1);
    return `${locale === 'vi' ? val.replace('.', ',') : val}M`;
  }
  if (safe >= 1_000) {
    const val = (safe / 1_000).toFixed(safe >= 10_000 || safe % 1_000 === 0 ? 0 : 1);
    return `${locale === 'vi' ? val.replace('.', ',') : val}k`;
  }
  return safe.toLocaleString(loc);
}

export function formatUsdCost(usd: number | null, locale: Locale): string {
  if (usd === null) {
    return locale === 'vi' ? 'Chưa rõ' : 'Unknown';
  }
  if (locale === 'vi') {
    const vnd = convertUSDToVND(usd);
    if (vnd === 0 && usd > 0) return '<1 ₫';
    return `${vnd.toLocaleString('vi-VN')} ₫`;
  }
  if (usd === 0) return '$0.00';
  if (usd < 0.01) return `$${usd.toFixed(4)}`;
  return `$${usd.toFixed(3)}`;
}
