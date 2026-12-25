import { beforeEach, describe, expect, it } from 'vitest';
import { resetActiveCurrency, setActiveCurrency } from '../currency';
import { formatCurrency } from '../format';
import { SUPPORTED_LOCALES } from '../locales';
import { LOCALE_MAGNITUDE_CONFIGS, formatLocalizedMagnitude } from '../magnitudes';

describe('15-Locale Economic Magnitude System', () => {
  beforeEach(() => {
    resetActiveCurrency();
  });

  it('defines magnitude configs for ALL 15 supported locales', () => {
    expect(SUPPORTED_LOCALES).toHaveLength(15);
    for (const loc of SUPPORTED_LOCALES) {
      expect(LOCALE_MAGNITUDE_CONFIGS[loc]).toBeDefined();
      expect(LOCALE_MAGNITUDE_CONFIGS[loc].tiers.length).toBeGreaterThanOrEqual(3);
    }
  });

  it('uses Vietnamese magnitude words (Nghìn / Triệu / Tỷ / Nghìn tỷ) regardless of currency', () => {
    expect(formatLocalizedMagnitude(1_000, 'vi-VN')).toBe('1 Nghìn');
    expect(formatLocalizedMagnitude(850_000_000, 'vi-VN')).toBe('850 Triệu');
    expect(formatLocalizedMagnitude(2_300_000_000, 'vi-VN')).toBe('2,3 Tỷ');
    expect(formatLocalizedMagnitude(5_400_000_000_000, 'vi-VN')).toBe('5,4 Nghìn tỷ');

    // Language controls magnitude words; currency controls symbol ONLY!
    setActiveCurrency('USD');
    const viUsd = formatCurrency(5_400_000_000_000, 'vi-VN');
    expect(viUsd).toContain('Nghìn tỷ');
    expect(viUsd).toContain('$');

    setActiveCurrency('EUR');
    const viEur = formatCurrency(1_000_000_000, 'vi-VN');
    expect(viEur).toContain('Triệu'); // 1B USD -> ~934M EUR -> Triệu in Vietnamese
    expect(viEur).toContain('€');

    setActiveCurrency('USD');
    expect(formatCurrency(5_400_000_000_000, 'en-US')).toBe('$5.4T');
  });

  it('respects long-scale rules (10^9 != billion/billón)', () => {
    expect(formatLocalizedMagnitude(2_500_000_000, 'de-DE')).toBe('2,5 Mrd.');
    expect(formatLocalizedMagnitude(2_500_000_000_000, 'de-DE')).toBe('2,5 Bio.');
    expect(formatLocalizedMagnitude(2_500_000_000, 'fr-FR')).toBe('2,5 Md');
    expect(formatLocalizedMagnitude(2_500_000_000_000, 'fr-FR')).toBe('2,5 Bn');
    expect(formatLocalizedMagnitude(2_500_000_000, 'es-ES')).toBe('2,5 mil M');
    expect(formatLocalizedMagnitude(2_500_000_000_000, 'es-ES')).toBe('2,5 B');
    expect(formatLocalizedMagnitude(2_500_000_000, 'pl-PL')).toBe('2,5 mld');
    expect(formatLocalizedMagnitude(2_500_000_000_000, 'pl-PL')).toBe('2,5 bln');
  });

  it('respects East Asian myriad (10^4) grouping and rollover', () => {
    expect(formatLocalizedMagnitude(15_000, 'zh-CN')).toBe('1.5万');
    expect(formatLocalizedMagnitude(250_000_000, 'zh-CN')).toBe('2.5亿');
    expect(formatLocalizedMagnitude(5_400_000_000_000, 'zh-CN')).toBe('5.4万亿');
    expect(formatLocalizedMagnitude(99_999_999, 'zh-CN')).toBe('1亿');

    expect(formatLocalizedMagnitude(250_000_000, 'zh-TW')).toBe('2.5億');
    expect(formatLocalizedMagnitude(5_400_000_000_000, 'zh-TW')).toBe('5.4兆');

    expect(formatLocalizedMagnitude(250_000_000, 'ja-JP')).toBe('2.5億');
    expect(formatLocalizedMagnitude(5_400_000_000_000, 'ja-JP')).toBe('5.4兆');

    expect(formatLocalizedMagnitude(250_000_000, 'ko-KR')).toBe('2.5억');
    expect(formatLocalizedMagnitude(5_400_000_000_000, 'ko-KR')).toBe('5.4조');
  });

  it('handles Russian, Portuguese, Turkish, and Thai magnitude labels', () => {
    expect(formatLocalizedMagnitude(3_000_000_000, 'ru-RU')).toContain('млрд');
    expect(formatLocalizedMagnitude(3_000_000_000, 'pt-BR')).toContain('bi');
    expect(formatLocalizedMagnitude(3_000_000_000, 'tr-TR')).toContain('milyar');
    expect(formatLocalizedMagnitude(3_000_000_000, 'th-TH')).toContain('พันล้าน');
  });
});
