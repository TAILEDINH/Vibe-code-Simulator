import { describe, expect, it, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { SettingsModal } from '../SettingsModal';
import { DEFAULT_APP_SETTINGS } from '../../core/settings/appSettings';
import { SUPPORTED_LOCALES } from '../../i18n/locales';
import { KeyboardShortcutManager, type ShortcutScope } from '../../core/shortcuts';

const INDEX_CSS_PATH = path.resolve(__dirname, '../../index.css');
const DESKTOP_POLICY_PATH = path.resolve(
  __dirname,
  '../../core/desktop/desktopInteractionPolicy.ts'
);

function extractCssBlock(css: string, selector: string, fromIndex = 0): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`${escaped}\\s*\\{([^}]*)\\}`, 'g');
  re.lastIndex = fromIndex;
  const match = re.exec(css);
  return match ? match[1] : '';
}

describe('Settings Scrolling Layout & Event Regression Suite', () => {
  const css = fs.readFileSync(INDEX_CSS_PATH, 'utf8');

  it('bounds .settings-dialog-shell with a definite viewport-safe height and keeps header/footer non-shrinking', () => {
    const shell = extractCssBlock(css, '.settings-dialog-shell');
    expect(shell).toContain('height: min(700px, calc(100vh - 32px))');
    expect(shell).toContain('max-height: calc(100vh - 32px)');

    const header = extractCssBlock(css, '.menu-dialog-header');
    expect(header).toContain('flex-shrink: 0');

    const footer = extractCssBlock(css, '.menu-dialog-footer');
    expect(footer).toContain('flex-shrink: 0');
  });

  it('prevents implicit CSS Grid auto-row overflow clipping in .settings-layout and .settings-content', () => {
    const layout = extractCssBlock(css, '.settings-layout');
    expect(layout).toContain('display: grid');
    expect(layout).toContain('grid-template-rows: minmax(0, 1fr)');
    expect(layout).toContain('flex: 1 1 auto');
    expect(layout).toContain('min-height: 0');
    // Regression guard: rigid min-height/max-height previously caused clipping & footer collapse
    expect(layout).not.toContain('min-height: 410px');
    expect(layout).not.toContain('max-height: 62vh');

    const content = extractCssBlock(css, '.settings-content');
    expect(content).toContain('min-height: 0');
    expect(content).toContain('height: 100%');
    expect(content).toContain('overflow-y: auto');
    expect(content).toContain('overflow-x: hidden');
    expect(content).toContain('overscroll-behavior: contain');
    expect(content).toContain('scrollbar-gutter: stable');
  });

  it('defines explicit two-row grid tracks in @media (max-width: 720px) so stacked narrow windows scroll cleanly', () => {
    const baseLayoutIdx = css.indexOf('.settings-layout {');
    const mediaIdx = css.indexOf('@media (max-width: 720px)', baseLayoutIdx);
    expect(mediaIdx).toBeGreaterThan(baseLayoutIdx);

    const responsiveLayout = extractCssBlock(css, '.settings-layout', mediaIdx);
    expect(responsiveLayout).toContain('grid-template-columns: minmax(0, 1fr)');
    expect(responsiveLayout).toContain('grid-template-rows: auto minmax(0, 1fr)');

    const shortViewportIdx = css.indexOf('@media (max-height: 640px)', baseLayoutIdx);
    expect(shortViewportIdx).toBeGreaterThan(baseLayoutIdx);
    const shortShell = extractCssBlock(css, '.settings-dialog-shell', shortViewportIdx);
    expect(shortShell).toContain('height: calc(100vh - 24px)');
  });

  it('contains nested LanguageSelector popover scroll without blocking Settings scrolling', () => {
    const langMenu = extractCssBlock(css, '.lang-selector-menu');
    expect(langMenu).toContain('overflow-y: auto');
    expect(langMenu).toContain('overscroll-behavior: contain');
  });

  it('never blocks normal mouse wheel or trackpad scrolling in desktopInteractionPolicy', () => {
    const policySrc = fs.readFileSync(DESKTOP_POLICY_PATH, 'utf8');
    const wheelMatch = policySrc.match(/const onWheel\s*=\s*\(event:\s*WheelEvent\)\s*=>\s*\{([\s\S]*?)\};/);
    expect(wheelMatch).not.toBeNull();
    const wheelBody = wheelMatch![1];
    // Must only preventDefault when Ctrl/Meta pinch-zoom is held
    expect(wheelBody).toContain('event.ctrlKey || event.metaKey');
    expect(wheelBody).toContain('event.preventDefault()');
  });

  it('renders focusable keyboard-scrollable SettingsModal structure across all 15 locales', () => {
    for (const locale of SUPPORTED_LOCALES) {
      const html = renderToStaticMarkup(
        React.createElement(SettingsModal, {
          open: true,
          settings: { ...DEFAULT_APP_SETTINGS, locale },
          onClose: vi.fn(),
          onApplied: vi.fn(),
        })
      );
      expect(html).toContain('settings-dialog-shell');
      expect(html).toContain('data-testid="settings-content"');
      expect(html).toContain('tabindex="0"');
      expect(html).toContain('role="region"');
      expect(html).toContain('settings-tab-controls');
      expect(html).toContain('settings-tab-language');
    }
  });

  it('allows native keyboard scrolling keys (ArrowDown/PageDown/Home/End/Space) while Settings modal is open', () => {
    const manager = new KeyboardShortcutManager();
    // When SettingsModal is open, App sets activeScopes to ['global'] only (gameplay disabled)
    manager.setContextProvider(() => ({
      activeScopes: new Set<ShortcutScope>(['global']),
    }));
    const clockSpy = vi.fn();
    manager.registerHandler('clock.toggle_pause', clockSpy);

    for (const [key, code] of [
      ['ArrowDown', 'ArrowDown'],
      ['ArrowUp', 'ArrowUp'],
      ['PageDown', 'PageDown'],
      ['PageUp', 'PageUp'],
      ['Home', 'Home'],
      ['End', 'End'],
      [' ', 'Space'],
    ]) {
      let prevented = false;
      const evt = {
        key,
        code,
        ctrlKey: false,
        altKey: false,
        shiftKey: false,
        metaKey: false,
        repeat: false,
        isComposing: false,
        keyCode: 0,
        target: null,
        get defaultPrevented() {
          return prevented;
        },
        preventDefault() {
          prevented = true;
        },
      } as unknown as KeyboardEvent;

      expect(manager.handleKeyDown(evt)).toBe(false);
      expect(prevented).toBe(false);
    }
    expect(clockSpy).not.toHaveBeenCalled();
  });
});
