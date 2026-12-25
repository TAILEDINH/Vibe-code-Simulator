import { beforeEach, describe, expect, it } from 'vitest';
import {
  DEFAULT_LOCALE,
  FALLBACK_LOCALE,
  LOCALE_LIST,
  LOCALE_METADATA,
  SUPPORTED_LOCALES,
  detectSystemLocale,
  getDefaultCurrencyForLocale,
  getDict,
  getUi,
  interpolate,
  isVietnameseLocale,
  matchSupportedLocale,
  normalizeLocale,
  resetActiveCurrency,
  t,
  tp,
} from '../index';
import { deepMergeWithFallback } from '../deepMerge';
import { EN_DICT } from '../en';
import { EN_UI } from '../ui';
import {
  createFirstLaunchAppSettings,
  normalizeAppSettings,
  resetCachedAppSettings,
} from '../../core/settings/appSettings';
import { formatGameDate, formatNumber, formatPercent, formatWeekday } from '../format';
import { parseAndApplyOffline } from '../../engine/storage';
import { createInitialState } from '../../engine/simulation';

function flattenLeaves(obj: Record<string, unknown>, prefix = ''): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      Object.assign(out, flattenLeaves(v as Record<string, unknown>, path));
    } else if (typeof v === 'string') {
      out[path] = v;
    }
  }
  return out;
}

describe('15-Language Localization System', () => {
  beforeEach(() => {
    resetActiveCurrency();
    resetCachedAppSettings();
  });

  it('registers all 15 required locales with accurate default currencies', () => {
    expect(SUPPORTED_LOCALES).toHaveLength(15);
    expect(LOCALE_LIST).toHaveLength(15);
    expect(DEFAULT_LOCALE).toBe('vi-VN');
    expect(FALLBACK_LOCALE).toBe('en-US');

    const expectedDefaults: Record<string, string> = {
      'en-US': 'USD',
      'zh-CN': 'CNY',
      'ru-RU': 'RUB',
      'es-ES': 'EUR',
      'pt-BR': 'BRL',
      'de-DE': 'EUR',
      'fr-FR': 'EUR',
      'ja-JP': 'JPY',
      'pl-PL': 'PLN',
      'ko-KR': 'KRW',
      'tr-TR': 'TRY',
      'zh-TW': 'TWD',
      'es-419': 'MXN',
      'th-TH': 'THB',
      'vi-VN': 'VND',
    };

    for (const [loc, cur] of Object.entries(expectedDefaults)) {
      expect(LOCALE_METADATA[loc as keyof typeof LOCALE_METADATA]).toBeDefined();
      expect(getDefaultCurrencyForLocale(loc)).toBe(cur);
    }
  });

  it('guarantees 100% key parity, non-empty strings, and zero raw key leakage across all 15 locales', () => {
    const enCoreLeaves = flattenLeaves(EN_DICT as unknown as Record<string, unknown>);
    const enCoreKeys = Object.keys(enCoreLeaves).sort();
    const enUiLeaves = flattenLeaves(EN_UI as unknown as Record<string, unknown>);
    const enUiKeys = Object.keys(enUiLeaves).sort();

    for (const loc of SUPPORTED_LOCALES) {
      const dict = getDict(loc);
      const ui = getUi(loc);

      const coreLeaves = flattenLeaves(dict as unknown as Record<string, unknown>);
      const uiLeaves = flattenLeaves(ui as unknown as Record<string, unknown>);

      expect(Object.keys(coreLeaves).sort()).toEqual(enCoreKeys);
      for (const reqKey of enUiKeys) {
        expect(uiLeaves[reqKey], `Missing UI key ${loc}:${reqKey}`).toBeDefined();
      }

      for (const [key, val] of Object.entries(coreLeaves)) {
        expect(val.trim().length, `Empty core translation ${loc}:${key}`).toBeGreaterThan(0);
        expect(val, `Raw key leaked in ${loc}:${key}`).not.toBe(key);
      }
      for (const [key, val] of Object.entries(uiLeaves)) {
        expect(val.trim().length, `Empty UI translation ${loc}:${key}`).toBeGreaterThan(0);
        expect(val, `Raw key leaked in ${loc}:${key}`).not.toBe(key);
      }
    }
  });

  it('contains genuine native translations across every non-English locale (distinct from English)', () => {
    for (const loc of SUPPORTED_LOCALES) {
      if (loc === 'en-US') continue;
      const ui = getUi(loc);
      expect(ui.mainMenu.newGame).not.toBe(EN_UI.mainMenu.newGame);
      expect(ui.settings.title).not.toBe(EN_UI.settings.title);
      expect(ui.pause.resume).not.toBe(EN_UI.pause.resume);
    }
    // Regional distinction checks: Simplified vs Traditional Chinese, Spain vs LatAm Spanish
    expect(getUi('zh-CN').settings.title).not.toBe(getUi('zh-TW').settings.title);
    expect(getUi('es-ES').settings.controlsWheelKey).toBe('Rueda del ratón');
    expect(getUi('es-419').settings.controlsWheelKey).toBe('Rueda del mouse');
    expect(getDict('es-ES').zones.computer).not.toBe(getDict('es-419').zones.computer);
  });

  it('falls back cleanly to English when a partial translation omits keys', () => {
    const merged = deepMergeWithFallback(
      { a: 'Hello', nested: { b: 'World', c: 'Keep me' } },
      { a: 'Bonjour', nested: { b: '' } }
    );
    expect(merged.a).toBe('Bonjour');
    expect(merged.nested.b).toBe('World'); // empty override falls back to English
    expect(merged.nested.c).toBe('Keep me'); // omitted override falls back to English

    expect(t('fr-FR', 'mainMenu.continueGame')).toBe('Continuer');
    expect(t('fr-FR', 'nonexistent.missing.key', undefined, 'Safe fallback')).toBe('Safe fallback');
    expect(t('fr-FR', 'nonexistent.missing.key')).toBe('');
  });

  it('supports interpolation and locale-aware pluralization (including Slavic one/few/many)', () => {
    expect(interpolate('Day {day}: {name}', { day: 3, name: 'Studio' })).toBe('Day 3: Studio');

    // English plural rules
    expect(tp('en-US', 'days', 1)).toBe('1 day');
    expect(tp('en-US', 'days', 5)).toBe('5 days');

    // Russian Slavic plural rules (1 день / 2 дня / 5 дней)
    expect(tp('ru-RU', 'days', 1)).toBe('1 день');
    expect(tp('ru-RU', 'days', 2)).toBe('2 дня');
    expect(tp('ru-RU', 'days', 5)).toBe('5 дней');

    // Polish Slavic plural rules (1 dzień / 2 dni / 5 dni)
    expect(tp('pl-PL', 'days', 1)).toBe('1 dzień');
    expect(tp('pl-PL', 'days', 3)).toBe('3 dni');
    expect(tp('pl-PL', 'days', 7)).toBe('7 dni');

    // Japanese / Vietnamese invariants
    expect(tp('ja-JP', 'products', 2)).toBe('2 製品');
    expect(tp('vi-VN', 'products', 2)).toBe('2 sản phẩm');
  });

  it('normalizes legacy vi/en codes and auto-detects OS locales with safe fallback', () => {
    expect(normalizeLocale('vi')).toBe('vi-VN');
    expect(normalizeLocale('en')).toBe('en-US');
    expect(isVietnameseLocale('vi')).toBe(true);
    expect(isVietnameseLocale('vi-VN')).toBe(true);
    expect(isVietnameseLocale('ja-JP')).toBe(false);

    expect(matchSupportedLocale('zh-Hans-CN')).toBe('zh-CN');
    expect(matchSupportedLocale('zh-Hant-HK')).toBe('zh-TW');
    expect(matchSupportedLocale('zh-TW')).toBe('zh-TW');
    expect(matchSupportedLocale('es-MX')).toBe('es-419');
    expect(matchSupportedLocale('es-AR')).toBe('es-419');
    expect(matchSupportedLocale('es-ES')).toBe('es-ES');
    expect(matchSupportedLocale('pt-PT')).toBe('pt-BR');
    expect(matchSupportedLocale('sv-SE')).toBeNull();

    // First-launch OS detection selects matching locale + suggested default currency
    const jpBoot = createFirstLaunchAppSettings(['ja-JP', 'en-US']);
    expect(jpBoot.locale).toBe('ja-JP');
    expect(jpBoot.currency).toBe('JPY');

    // Unsupported OS locale falls back to project default (vi-VN / VND)
    const fallbackBoot = createFirstLaunchAppSettings(['sv-SE', 'fi-FI']);
    expect(fallbackBoot.locale).toBe('vi-VN');
    expect(fallbackBoot.currency).toBe('VND');
    expect(detectSystemLocale(['ar-EG'], 'en-US')).toBe('en-US');
  });

  it('formats numbers, percentages, dates, and weekdays across locales cleanly', () => {
    expect(formatNumber(12345.67, 'en-US')).toBe('12,345.67');
    expect(formatNumber(12345.67, 'de-DE')).toBe('12.345,67');
    expect(formatPercent(42.5, 'en-US', 1)).toContain('42.5');
    expect(formatPercent(42.5, 'de-DE', 1)).toContain('42,5');

    for (const loc of SUPPORTED_LOCALES) {
      const d = formatGameDate(Date.UTC(2026, 5, 15, 8, 0), loc);
      const wd = formatWeekday(1, loc);
      expect(d.length).toBeGreaterThan(4);
      expect(wd.length).toBeGreaterThan(0);
    }
  });

  it('migrates legacy settings and saves non-destructively while keeping currency independent of language', () => {
    // Legacy settings with short 'en' code and no currency
    const legacyEn = normalizeAppSettings({ locale: 'en' });
    expect(legacyEn.locale).toBe('en-US');
    expect(legacyEn.currency).toBe('USD');

    // Legacy settings with short 'vi' code
    const legacyVi = normalizeAppSettings({ locale: 'vi' });
    expect(legacyVi.locale).toBe('vi-VN');
    expect(legacyVi.currency).toBe('VND');

    // Independent language + currency combination persisted cleanly
    const customCombo = normalizeAppSettings({
      locale: 'ja-JP',
      currency: 'USD',
      localeManuallySelected: true,
      currencyManuallySelected: true,
    });
    expect(customCombo.locale).toBe('ja-JP');
    expect(customCombo.currency).toBe('USD');
    expect(customCombo.currencyManuallySelected).toBe(true);

    // Legacy save with locale 'en' migrates cleanly to 'en-US' without altering money
    const baseState = createInitialState(Date.UTC(2026, 5, 1, 8, 0), 'en');
    const serialized = JSON.stringify({ ...baseState, locale: 'en', money: 432.5 });
    const restored = parseAndApplyOffline(serialized, Date.UTC(2026, 5, 1, 9, 0)).state;
    expect(restored.locale).toBe('en-US');
    expect(restored.money).toBe(432.5);
  });
});
