import { getLocaleMetadata, normalizeLocale } from './locales';
import type { Locale, SupportedLocale } from './types';

export interface MagnitudeTier {
  threshold: number;
  short: string;
  longOne: string;
  longOther: string;
}

export interface LocaleMagnitudeConfig {
  locale: SupportedLocale;
  scaleSystem: 'short_scale' | 'long_scale' | 'myriad_scale';
  /** Rollover threshold for jumping to the next tier (1000 for Western/VI, 10000 for East Asian myriad). */
  rolloverBase: 1000 | 10000;
  /** Space between the formatted numeric part and the magnitude label. */
  spaceBeforeUnit: boolean;
  /** Ordered strictly from largest threshold to smallest. */
  tiers: readonly MagnitudeTier[];
}

/**
 * Researched large-number magnitude vocabularies for ALL 15 supported languages.
 * Magnitude language is strictly decoupled from currency code/symbol:
 * e.g. in Vietnamese (`vi-VN`), USD, EUR, and VND ALL use Vietnamese words
 * (`Nghìn`, `Triệu`, `Tỷ`, `Nghìn tỷ`), never English `K/M/B/T`.
 *
 * Long-scale locales (`de-DE`, `fr-FR`, `es-ES`, `es-419`, `pl-PL`) strictly map:
 *   10^9  -> milliard / Milliarde / mil millones / miliard (NEVER "billion"/"billón"!)
 *   10^12 -> billion / Billion / billón / bilion
 *
 * East Asian myriad-scale locales (`zh-CN`, `zh-TW`, `ja-JP`, `ko-KR`) strictly group by 10^4:
 *   10^4  -> 万 / 萬 / 万 / 만
 *   10^8  -> 亿 / 億 / 億 / 억
 *   10^12 -> 万亿 / 兆 / 兆 / 조
 */
export const LOCALE_MAGNITUDE_CONFIGS: Record<SupportedLocale, LocaleMagnitudeConfig> = {
  'en-US': {
    locale: 'en-US',
    scaleSystem: 'short_scale',
    rolloverBase: 1000,
    spaceBeforeUnit: false,
    tiers: [
      { threshold: 1e15, short: 'Q', longOne: ' Quadrillion', longOther: ' Quadrillion' },
      { threshold: 1e12, short: 'T', longOne: ' Trillion', longOther: ' Trillion' },
      { threshold: 1e9, short: 'B', longOne: ' Billion', longOther: ' Billion' },
      { threshold: 1e6, short: 'M', longOne: ' Million', longOther: ' Million' },
      { threshold: 1e3, short: 'K', longOne: ' Thousand', longOther: ' Thousand' },
    ],
  },
  'vi-VN': {
    locale: 'vi-VN',
    scaleSystem: 'short_scale',
    rolloverBase: 1000,
    spaceBeforeUnit: true,
    tiers: [
      { threshold: 1e15, short: 'Triệu tỷ', longOne: 'Triệu tỷ', longOther: 'Triệu tỷ' },
      { threshold: 1e12, short: 'Nghìn tỷ', longOne: 'Nghìn tỷ', longOther: 'Nghìn tỷ' },
      { threshold: 1e9, short: 'Tỷ', longOne: 'Tỷ', longOther: 'Tỷ' },
      { threshold: 1e6, short: 'Triệu', longOne: 'Triệu', longOther: 'Triệu' },
      { threshold: 1e3, short: 'Nghìn', longOne: 'Nghìn', longOther: 'Nghìn' },
    ],
  },
  'zh-CN': {
    locale: 'zh-CN',
    scaleSystem: 'myriad_scale',
    rolloverBase: 10000,
    spaceBeforeUnit: false,
    tiers: [
      { threshold: 1e12, short: '万亿', longOne: '万亿', longOther: '万亿' },
      { threshold: 1e8, short: '亿', longOne: '亿', longOther: '亿' },
      { threshold: 1e4, short: '万', longOne: '万', longOther: '万' },
    ],
  },
  'zh-TW': {
    locale: 'zh-TW',
    scaleSystem: 'myriad_scale',
    rolloverBase: 10000,
    spaceBeforeUnit: false,
    tiers: [
      { threshold: 1e12, short: '兆', longOne: '兆', longOther: '兆' },
      { threshold: 1e8, short: '億', longOne: '億', longOther: '億' },
      { threshold: 1e4, short: '萬', longOne: '萬', longOther: '萬' },
    ],
  },
  'ja-JP': {
    locale: 'ja-JP',
    scaleSystem: 'myriad_scale',
    rolloverBase: 10000,
    spaceBeforeUnit: false,
    tiers: [
      { threshold: 1e12, short: '兆', longOne: '兆', longOther: '兆' },
      { threshold: 1e8, short: '億', longOne: '億', longOther: '億' },
      { threshold: 1e4, short: '万', longOne: '万', longOther: '万' },
    ],
  },
  'ko-KR': {
    locale: 'ko-KR',
    scaleSystem: 'myriad_scale',
    rolloverBase: 10000,
    spaceBeforeUnit: false,
    tiers: [
      { threshold: 1e12, short: '조', longOne: '조', longOther: '조' },
      { threshold: 1e8, short: '억', longOne: '억', longOther: '억' },
      { threshold: 1e4, short: '만', longOne: '만', longOther: '만' },
    ],
  },
  'ru-RU': {
    locale: 'ru-RU',
    scaleSystem: 'short_scale',
    rolloverBase: 1000,
    spaceBeforeUnit: true,
    tiers: [
      { threshold: 1e12, short: 'трлн', longOne: 'триллион', longOther: 'трлн' },
      { threshold: 1e9, short: 'млрд', longOne: 'миллиард', longOther: 'млрд' },
      { threshold: 1e6, short: 'млн', longOne: 'миллион', longOther: 'млн' },
      { threshold: 1e3, short: 'тыс.', longOne: 'тысяча', longOther: 'тыс.' },
    ],
  },
  'es-ES': {
    locale: 'es-ES',
    scaleSystem: 'long_scale',
    rolloverBase: 1000,
    spaceBeforeUnit: true,
    tiers: [
      { threshold: 1e12, short: 'B', longOne: 'billón', longOther: 'billones' },
      { threshold: 1e9, short: 'mil M', longOne: 'mil millones', longOther: 'mil millones' },
      { threshold: 1e6, short: 'M', longOne: 'millón', longOther: 'millones' },
      { threshold: 1e3, short: 'mil', longOne: 'mil', longOther: 'mil' },
    ],
  },
  'es-419': {
    locale: 'es-419',
    scaleSystem: 'long_scale',
    rolloverBase: 1000,
    spaceBeforeUnit: true,
    tiers: [
      { threshold: 1e12, short: 'B', longOne: 'billón', longOther: 'billones' },
      { threshold: 1e9, short: 'mil M', longOne: 'mil millones', longOther: 'mil millones' },
      { threshold: 1e6, short: 'M', longOne: 'millón', longOther: 'millones' },
      { threshold: 1e3, short: 'mil', longOne: 'mil', longOther: 'mil' },
    ],
  },
  'pt-BR': {
    locale: 'pt-BR',
    scaleSystem: 'short_scale',
    rolloverBase: 1000,
    spaceBeforeUnit: true,
    tiers: [
      { threshold: 1e12, short: 'tri', longOne: 'trilhão', longOther: 'trilhões' },
      { threshold: 1e9, short: 'bi', longOne: 'bilhão', longOther: 'bilhões' },
      { threshold: 1e6, short: 'mi', longOne: 'milhão', longOther: 'milhões' },
      { threshold: 1e3, short: 'mil', longOne: 'mil', longOther: 'mil' },
    ],
  },
  'de-DE': {
    locale: 'de-DE',
    scaleSystem: 'long_scale',
    rolloverBase: 1000,
    spaceBeforeUnit: true,
    tiers: [
      { threshold: 1e12, short: 'Bio.', longOne: 'Billion', longOther: 'Billionen' },
      { threshold: 1e9, short: 'Mrd.', longOne: 'Milliarde', longOther: 'Milliarden' },
      { threshold: 1e6, short: 'Mio.', longOne: 'Million', longOther: 'Millionen' },
      { threshold: 1e3, short: 'Tsd.', longOne: 'Tausend', longOther: 'Tausend' },
    ],
  },
  'fr-FR': {
    locale: 'fr-FR',
    scaleSystem: 'long_scale',
    rolloverBase: 1000,
    spaceBeforeUnit: true,
    tiers: [
      { threshold: 1e12, short: 'Bn', longOne: 'billion', longOther: 'billions' },
      { threshold: 1e9, short: 'Md', longOne: 'milliard', longOther: 'milliards' },
      { threshold: 1e6, short: 'M', longOne: 'million', longOther: 'millions' },
      { threshold: 1e3, short: 'k', longOne: 'mille', longOther: 'mille' },
    ],
  },
  'pl-PL': {
    locale: 'pl-PL',
    scaleSystem: 'long_scale',
    rolloverBase: 1000,
    spaceBeforeUnit: true,
    tiers: [
      { threshold: 1e12, short: 'bln', longOne: 'bilion', longOther: 'bln' },
      { threshold: 1e9, short: 'mld', longOne: 'miliard', longOther: 'mld' },
      { threshold: 1e6, short: 'mln', longOne: 'milion', longOther: 'mln' },
      { threshold: 1e3, short: 'tys.', longOne: 'tysiąc', longOther: 'tys.' },
    ],
  },
  'tr-TR': {
    locale: 'tr-TR',
    scaleSystem: 'short_scale',
    rolloverBase: 1000,
    spaceBeforeUnit: true,
    tiers: [
      { threshold: 1e12, short: 'trilyon', longOne: 'trilyon', longOther: 'trilyon' },
      { threshold: 1e9, short: 'milyar', longOne: 'milyar', longOther: 'milyar' },
      { threshold: 1e6, short: 'milyon', longOne: 'milyon', longOther: 'milyon' },
      { threshold: 1e3, short: 'bin', longOne: 'bin', longOther: 'bin' },
    ],
  },
  'th-TH': {
    locale: 'th-TH',
    scaleSystem: 'short_scale',
    rolloverBase: 1000,
    spaceBeforeUnit: true,
    tiers: [
      { threshold: 1e12, short: 'ล้านล้าน', longOne: 'ล้านล้าน', longOther: 'ล้านล้าน' },
      { threshold: 1e9, short: 'พันล้าน', longOne: 'พันล้าน', longOther: 'พันล้าน' },
      { threshold: 1e6, short: 'ล้าน', longOne: 'ล้าน', longOther: 'ล้าน' },
      { threshold: 1e3, short: 'พัน', longOne: 'พัน', longOther: 'พัน' },
    ],
  },
};

export interface FormatLocalizedMagnitudeOptions {
  style?: 'short' | 'long';
  minimumFractionDigits?: number;
  maximumFractionDigits?: number;
}

/**
 * Formats a numeric quantity using the active display language's researched magnitude system.
 * Presentation-only: never alters underlying numeric values.
 */
export function formatLocalizedMagnitude(
  value: number,
  locale: Locale,
  options?: FormatLocalizedMagnitudeOptions
): string {
  const safe = Number.isFinite(value) ? value : 0;
  const normLocale = normalizeLocale(locale);
  const config = LOCALE_MAGNITUDE_CONFIGS[normLocale] ?? LOCALE_MAGNITUDE_CONFIGS['en-US'];
  const intlTag = getLocaleMetadata(normLocale).intlTag;
  const abs = Math.abs(safe);
  const minThreshold = config.tiers[config.tiers.length - 1]?.threshold ?? 1000;

  if (abs < minThreshold) {
    if (safe === 0) return '0';
    try {
      return new Intl.NumberFormat(intlTag, {
        minimumFractionDigits: options?.minimumFractionDigits,
        maximumFractionDigits: options?.maximumFractionDigits ?? 2,
      }).format(safe);
    } catch {
      return String(safe);
    }
  }

  let tierIdx = config.tiers.findIndex((t) => abs >= t.threshold);
  if (tierIdx === -1) tierIdx = config.tiers.length - 1;

  const computePrecision = (scaledAbs: number): number => {
    if (typeof options?.maximumFractionDigits === 'number') {
      return Math.max(0, Math.min(4, options.maximumFractionDigits));
    }
    if (scaledAbs < 10) return 2;
    if (scaledAbs < 100) return 1;
    return 0;
  };

  let tier = config.tiers[tierIdx];
  let scaled = abs / tier.threshold;
  let maxFrac = computePrecision(scaled);
  let factor = Math.pow(10, maxFrac);
  let rounded = Math.round(scaled * factor) / factor;

  // Handle rounding rollover cleanly across tier boundaries (e.g. 999,999 -> 1M, 99,999,999 -> 1亿)
  while (rounded >= config.rolloverBase && tierIdx > 0) {
    tierIdx -= 1;
    tier = config.tiers[tierIdx];
    scaled = abs / tier.threshold;
    maxFrac = computePrecision(scaled);
    factor = Math.pow(10, maxFrac);
    rounded = Math.round(scaled * factor) / factor;
  }

  const minFrac =
    typeof options?.minimumFractionDigits === 'number'
      ? Math.max(0, Math.min(maxFrac, options.minimumFractionDigits))
      : 0;

  let numStr: string;
  try {
    numStr = new Intl.NumberFormat(intlTag, {
      minimumFractionDigits: minFrac,
      maximumFractionDigits: maxFrac,
      useGrouping: true,
    }).format(rounded);
  } catch {
    numStr = rounded.toFixed(maxFrac).replace(/\.?0+$/, '');
  }

  const style = options?.style ?? 'short';
  const rawLabel =
    style === 'long' ? (rounded === 1 ? tier.longOne : tier.longOther) : tier.short;
  const label = rawLabel.trimStart();
  const sep = style === 'long' ? (config.scaleSystem === 'myriad_scale' ? '' : ' ') : config.spaceBeforeUnit ? ' ' : '';
  const sign = safe < 0 && rounded > 0 ? '-' : '';
  return `${sign}${numStr}${sep}${label}`;
}
