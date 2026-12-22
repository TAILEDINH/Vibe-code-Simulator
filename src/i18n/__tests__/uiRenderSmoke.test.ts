import React from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import App from '../../App';
import { MainMenuScreen } from '../../components/MainMenuScreen';
import { SettingsModal } from '../../components/SettingsModal';
import { TopBar } from '../../components/TopBar';
import { BottomToolbar } from '../../components/BottomToolbar';
import { TimeStatusHud } from '../../components/TimeStatusHud';
import { PauseMenuModal } from '../../components/PauseMenuModal';
import { SleepConfirmModal } from '../../components/SleepConfirmModal';
import { DemoEndingModal } from '../../components/DemoEndingModal';
import { SaveManagerModal } from '../../components/SaveManagerModal';
import { createInitialState } from '../../engine/simulation';
import {
  DEFAULT_APP_SETTINGS,
  saveAppSettings,
} from '../../core/settings/appSettings';
import {
  SUPPORTED_CURRENCIES,
  SUPPORTED_LOCALES,
  resetActiveCurrency,
  setActiveCurrency,
} from '../index';

function installMockBrowserGlobals() {
  const store = new Map<string, string>();
  const mockLocalStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, String(v));
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
    clear: () => store.clear(),
    get length() {
      return store.size;
    },
    key: (idx: number) => Array.from(store.keys())[idx] ?? null,
  };

  const noop = () => {};
  const attrs = new Map<string, string>();
  const mockDocument = {
    documentElement: {
      lang: 'vi-VN',
      dataset: {} as Record<string, string>,
      style: { setProperty: noop, fontSize: '', colorScheme: '' },
      setAttribute: (k: string, v: string) => attrs.set(k, v),
      getAttribute: (k: string) => attrs.get(k) ?? null,
      removeAttribute: (k: string) => attrs.delete(k),
      classList: { add: noop, remove: noop, toggle: noop, contains: () => false },
    },
    body: {
      dataset: {} as Record<string, string>,
      style: { setProperty: noop },
      classList: { add: noop, remove: noop, toggle: noop, contains: () => false },
    },
    title: 'Vibe Code Simulator',
    addEventListener: noop,
    removeEventListener: noop,
    querySelector: () => null,
    querySelectorAll: () => [],
  };

  const mockWindow = {
    localStorage: mockLocalStorage,
    matchMedia: () => ({
      matches: false,
      media: '',
      addEventListener: noop,
      removeEventListener: noop,
      addListener: noop,
      removeListener: noop,
    }),
    addEventListener: noop,
    removeEventListener: noop,
    setTimeout: globalThis.setTimeout,
    clearTimeout: globalThis.clearTimeout,
    setInterval: globalThis.setInterval,
    clearInterval: globalThis.clearInterval,
    requestAnimationFrame: () => 0,
    cancelAnimationFrame: noop,
    innerWidth: 1440,
    innerHeight: 900,
    devicePixelRatio: 1,
    location: { reload: noop, href: 'http://localhost:3000/' },
  };

  (globalThis as Record<string, unknown>).window = mockWindow;
  (globalThis as Record<string, unknown>).localStorage = mockLocalStorage;
  (globalThis as Record<string, unknown>).document = mockDocument;

  return { store };
}

describe('White-Screen Recovery & Full UI Render Smoke Suite', () => {
  beforeEach(() => {
    resetActiveCurrency();
    installMockBrowserGlobals();
  });

  afterEach(() => {
    resetActiveCurrency();
  });

  it('renders root <App /> into non-empty Main Menu markup without crashing (default, legacy vi/en saves, and all 15 locales)', () => {
    // 1. Default cold boot
    const htmlCold = renderToString(React.createElement(App));
    expect(htmlCold.length).toBeGreaterThan(500);
    expect(htmlCold).toContain('Vibe Code Simulator');

    // 2. Legacy 'en' save + legacy settings
    localStorage.setItem(
      'ai_factory_app_settings_v1',
      JSON.stringify({ locale: 'en', muted: false })
    );
    const htmlLegacyEn = renderToString(React.createElement(App));
    expect(htmlLegacyEn.length).toBeGreaterThan(500);
    expect(htmlLegacyEn).toContain('data-testid="menu-language-select"');

    // 3. Every one of the 15 supported locales + distinct currency
    for (let i = 0; i < SUPPORTED_LOCALES.length; i += 1) {
      const loc = SUPPORTED_LOCALES[i];
      const cur = SUPPORTED_CURRENCIES[i % SUPPORTED_CURRENCIES.length];
      saveAppSettings({
        ...DEFAULT_APP_SETTINGS,
        locale: loc,
        currency: cur,
        localeManuallySelected: true,
        currencyManuallySelected: true,
      });
      const html = renderToString(React.createElement(App));
      expect(html.length, `<App /> rendered empty for ${loc}/${cur}`).toBeGreaterThan(500);
      expect(html).not.toContain('undefined');
    }
  });

  it('renders MainMenuScreen, SettingsModal, TopBar, BottomToolbar, TimeStatusHud, PauseMenuModal, SleepConfirmModal, DemoEndingModal, and SaveManagerModal cleanly across all 15 locales', () => {
    const noop = () => {};
    const baseState = createInitialState(1_780_000_000_000);

    for (let i = 0; i < SUPPORTED_LOCALES.length; i += 1) {
      const loc = SUPPORTED_LOCALES[i];
      const cur = SUPPORTED_CURRENCIES[(i * 3) % SUPPORTED_CURRENCIES.length];
      setActiveCurrency(cur);
      const state = { ...baseState, locale: loc };
      const settings = {
        ...DEFAULT_APP_SETTINGS,
        locale: loc,
        currency: cur,
      };

      const menuHtml = renderToString(
        React.createElement(MainMenuScreen, {
          settings,
          latestSave: null,
          activeSlotId: null,
          onContinue: noop,
          onStartNewGame: noop,
          onLoadedSave: noop,
          onSettingsApplied: noop,
          onToggleLocaleQuick: noop,
          onSlotsChanged: noop,
        })
      );
      expect(menuHtml.length).toBeGreaterThan(200);
      expect(menuHtml).toContain('menu-language-select');

      const settingsHtml = renderToString(
        React.createElement(SettingsModal, {
          open: true,
          settings,
          onClose: noop,
          onApplied: noop,
        })
      );
      expect(settingsHtml.length).toBeGreaterThan(300);

      const topBarHtml = renderToString(
        React.createElement(TopBar, {
          state,
          selectedAccountId: state.aiSystem?.accounts?.[0]?.id ?? null,
          onSelectAccount: noop,
          onToggleSound: noop,
          onToggleLocale: noop,
          onOpenAiQuota: noop,
          onOpenFinancialLedger: noop,
          onOpenPauseMenu: noop,
          onToggleTheme: noop,
        })
      );
      expect(topBarHtml.length).toBeGreaterThan(200);
      expect(topBarHtml).not.toContain('hud-language-select');
      expect(topBarHtml).toContain('hud-theme-toggle-btn');

      const bottomHtml = renderToString(
        React.createElement(BottomToolbar, {
          state,
          activeWindow: null,
          onSelectWindow: noop,
        })
      );
      expect(bottomHtml.length).toBeGreaterThan(200);

      const timeHtml = renderToString(
        React.createElement(TimeStatusHud, {
          state,
          dailyNetEst: 15,
          simSpeed: 1,
          onChangeSpeed: noop,
          onFastForward: noop,
          onEndDay: noop,
          onZoomIn: noop,
          onZoomOut: noop,
          onResetCamera: noop,
        })
      );
      expect(timeHtml.length).toBeGreaterThan(150);

      const pauseHtml = renderToString(
        React.createElement(PauseMenuModal, {
          open: true,
          state,
          playtimeSec: 120,
          onResume: noop,
          onOpenSave: noop,
          onOpenLoad: noop,
          onOpenSettings: noop,
          onReturnToMainMenu: noop,
          onExitGame: noop,
        })
      );
      expect(pauseHtml.length).toBeGreaterThan(150);

      const sleepHtml = renderToString(
        React.createElement(SleepConfirmModal, {
          open: true,
          state,
          onCancel: noop,
          onConfirmSleep: noop,
        })
      );
      expect(sleepHtml.length).toBeGreaterThan(150);

      const demoHtml = renderToString(
        React.createElement(DemoEndingModal, {
          state,
          onReviewProducts: noop,
          onReturnToMainMenu: noop,
        })
      );
      expect(demoHtml.length).toBeGreaterThan(150);

      const saveHtml = renderToString(
        React.createElement(SaveManagerModal, {
          open: true,
          mode: 'load',
          locale: loc,
          activeSlotId: null,
          currentState: state,
          onClose: noop,
          onLoaded: noop,
        })
      );
      expect(saveHtml.length).toBeGreaterThan(150);
    }
  });

  it('renders LanguageSelector with uniform offline SVG flag + native language name only (no locale/currency codes or English subtitles)', async () => {
    const { LanguageSelector, LocaleFlagIcon } = await import('../../components/LanguageSelector');
    const { LOCALE_LIST } = await import('../index');

    const expected: Record<string, { nativeName: string; flag: string; flagCode: string }> = {
      'en-US': { nativeName: 'English', flag: '🇺🇸', flagCode: 'US' },
      'zh-CN': { nativeName: '简体中文', flag: '🇨🇳', flagCode: 'CN' },
      'ru-RU': { nativeName: 'Русский', flag: '🇷🇺', flagCode: 'RU' },
      'es-ES': { nativeName: 'Español', flag: '🇪🇸', flagCode: 'ES' },
      'pt-BR': { nativeName: 'Português', flag: '🇧🇷', flagCode: 'BR' },
      'de-DE': { nativeName: 'Deutsch', flag: '🇩🇪', flagCode: 'DE' },
      'fr-FR': { nativeName: 'Français', flag: '🇫🇷', flagCode: 'FR' },
      'ja-JP': { nativeName: '日本語', flag: '🇯🇵', flagCode: 'JP' },
      'pl-PL': { nativeName: 'Polski', flag: '🇵🇱', flagCode: 'PL' },
      'ko-KR': { nativeName: '한국어', flag: '🇰🇷', flagCode: 'KR' },
      'tr-TR': { nativeName: 'Türkçe', flag: '🇹🇷', flagCode: 'TR' },
      'zh-TW': { nativeName: '繁體中文', flag: '🇹🇼', flagCode: 'TW' },
      'es-419': { nativeName: 'Español (Latinoamérica)', flag: '🇲🇽', flagCode: 'MX' },
      'th-TH': { nativeName: 'ไทย', flag: '🇹🇭', flagCode: 'TH' },
      'vi-VN': { nativeName: 'Tiếng Việt', flag: '🇻🇳', flagCode: 'VN' },
    };

    expect(LOCALE_LIST).toHaveLength(15);

    for (const loc of LOCALE_LIST) {
      expect(expected[loc.code]).toBeDefined();
      expect(loc.nativeName).toBe(expected[loc.code].nativeName);
      expect(loc.flag).toBe(expected[loc.code].flag);
      expect(loc.flagCode).toBe(expected[loc.code].flagCode);

      const flagHtml = renderToString(
        React.createElement(LocaleFlagIcon, { flagCode: loc.flagCode, flagEmoji: loc.flag })
      );
      expect(flagHtml).toContain('<svg');
      expect(flagHtml).toContain('<rect');

      const selectorHtml = renderToString(
        React.createElement(LanguageSelector, {
          value: loc.code,
          onChange: () => {},
          ariaLabel: 'Language',
          testId: 'settings-language-select',
          variant: 'settings',
        })
      );
      expect(selectorHtml).toContain(loc.nativeName);
      expect(selectorHtml).toContain(`data-flag-code="${loc.flagCode}"`);
      // Trigger label must contain ONLY native name — never locale code, currency code, or English subtitle
      const labelMatch = selectorHtml.match(
        /<span class="lang-selector-trigger-label">([^<]+)<\/span>/
      );
      expect(labelMatch?.[1]).toBe(loc.nativeName);
      expect(labelMatch?.[1]).not.toContain(loc.code);
      expect(labelMatch?.[1]).not.toContain(loc.defaultCurrency);
    }
  });
});
