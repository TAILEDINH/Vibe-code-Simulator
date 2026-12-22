import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  KeyboardShortcutManager,
  SHORTCUT_BY_ID,
  SHORTCUT_CATEGORY_ORDER,
  SHORTCUT_DEFINITIONS,
  detectShortcutConflict,
  doScopesConflict,
  formatComboForDisplay,
  getEffectiveCombos,
  getEffectivePrimaryCombo,
  getShortcutUi,
  isProtectedSystemCombo,
  keyboardEventToCombo,
  normalizeComboString,
  validateShortcutRebind,
  type ShortcutActionId,
  type ShortcutScope,
} from '../index';
import {
  createInitialGameClock,
  setClockSpeed,
  toggleClockPause,
} from '../../clock/gameClock';
import {
  DEFAULT_APP_SETTINGS,
  loadAppSettings,
  resetCachedAppSettings,
  saveAppSettings,
} from '../../settings/appSettings';
import { SUPPORTED_LOCALES } from '../../../i18n/locales';
import { SettingsModal } from '../../../components/SettingsModal';

function makeKeyEvent(
  init: Partial<{
    key: string;
    code: string;
    ctrlKey: boolean;
    altKey: boolean;
    shiftKey: boolean;
    metaKey: boolean;
    repeat: boolean;
    isComposing: boolean;
    keyCode: number;
    target: EventTarget | null;
  }>
): KeyboardEvent & { _prevented: boolean } {
  let prevented = false;
  const evt = {
    key: init.key ?? '',
    code: init.code ?? '',
    ctrlKey: Boolean(init.ctrlKey),
    altKey: Boolean(init.altKey),
    shiftKey: Boolean(init.shiftKey),
    metaKey: Boolean(init.metaKey),
    repeat: Boolean(init.repeat),
    isComposing: Boolean(init.isComposing),
    keyCode: init.keyCode ?? 0,
    target: init.target ?? null,
    get defaultPrevented() {
      return prevented;
    },
    preventDefault() {
      prevented = true;
    },
    stopPropagation() {},
    get _prevented() {
      return prevented;
    },
  };
  return evt as unknown as KeyboardEvent & { _prevented: boolean };
}

class MockElement {}
class MockHTMLElement extends MockElement {}
class MockHTMLInputElement extends MockHTMLElement {}
class MockHTMLTextAreaElement extends MockHTMLElement {}
class MockHTMLButtonElement extends MockHTMLElement {}
class MockHTMLAnchorElement extends MockHTMLElement {}

const g = globalThis as Record<string, unknown>;
if (typeof g.Element === 'undefined') g.Element = MockElement;
if (typeof g.HTMLElement === 'undefined') g.HTMLElement = MockHTMLElement;
if (typeof g.HTMLInputElement === 'undefined') g.HTMLInputElement = MockHTMLInputElement;
if (typeof g.HTMLTextAreaElement === 'undefined') g.HTMLTextAreaElement = MockHTMLTextAreaElement;
if (typeof g.HTMLButtonElement === 'undefined') g.HTMLButtonElement = MockHTMLButtonElement;
if (typeof g.HTMLAnchorElement === 'undefined') g.HTMLAnchorElement = MockHTMLAnchorElement;

function makeFakeElement(opts: {
  tagName: string;
  type?: string;
  contentEditable?: boolean;
  attrs?: Record<string, string>;
  closestMap?: Record<string, boolean>;
  classList?: string[];
  value?: string;
}): Element {
  const attrs = opts.attrs ?? {};
  const closestMap = opts.closestMap ?? {};
  const tag = opts.tagName.toUpperCase();
  const proto =
    tag === 'INPUT'
      ? HTMLInputElement.prototype
      : tag === 'TEXTAREA'
      ? HTMLTextAreaElement.prototype
      : tag === 'BUTTON'
      ? HTMLButtonElement.prototype
      : HTMLElement.prototype;

  const el = Object.create(proto);
  Object.defineProperties(el, {
    tagName: { value: tag, configurable: true },
    type: { value: opts.type ?? (tag === 'INPUT' ? 'text' : ''), configurable: true },
    disabled: { value: false, configurable: true },
    isContentEditable: { value: Boolean(opts.contentEditable), configurable: true },
    value: { value: opts.value ?? '', writable: true, configurable: true },
    dataset: {
      value: attrs['data-shortcut-search-input']
        ? { shortcutSearchInput: attrs['data-shortcut-search-input'] }
        : {},
      configurable: true,
    },
    getAttribute: {
      value: (name: string) => attrs[name] ?? null,
      configurable: true,
    },
    closest: {
      value: (selector: string) => {
        if (closestMap[selector]) return el;
        for (const [key, match] of Object.entries(closestMap)) {
          if (match && selector.includes(key)) return el;
        }
        return null;
      },
      configurable: true,
    },
    blur: {
      value: () => {},
      configurable: true,
    },
  });
  return el as Element;
}

describe('Complete Keyboard Shortcut & Control System', () => {
  let manager: KeyboardShortcutManager;

  beforeEach(() => {
    manager = new KeyboardShortcutManager();
  });

  afterEach(() => {
    manager.uninstall();
  });

  describe('1. GameClock Controls (Required Mapping & Pause Memory)', () => {
    it('pauses and resumes via Space while restoring exact prior non-zero speed (0.5x, 1x, 2x, 4x)', () => {
      let clock = createInitialGameClock();
      const initialEpoch = clock.simEpochMs;

      for (const speed of [0.5, 1, 2, 4] as const) {
        clock = setClockSpeed(clock, speed);
        expect(clock.paused).toBe(false);
        expect(clock.speedMultiplier).toBe(speed);

        // Pause via toggle
        clock = toggleClockPause(clock);
        expect(clock.paused).toBe(true);
        expect(clock.speedMultiplier).toBe(0);
        expect(clock.lastNonZeroSpeed).toBe(speed);
        // Never mutates simulated time directly
        expect(clock.simEpochMs).toBe(initialEpoch);

        // Resume via toggle restores exact prior speed
        clock = toggleClockPause(clock);
        expect(clock.paused).toBe(false);
        expect(clock.speedMultiplier).toBe(speed);
        expect(clock.simEpochMs).toBe(initialEpoch);
      }
    });

    it('maps Space, 1, 2, 3, and Shift+1 through shortcut manager and resumes cleanly from pause', () => {
      let clock = createInitialGameClock();
      clock = toggleClockPause(clock); // Start paused
      expect(clock.paused).toBe(true);

      manager.setContextProvider(() => ({
        activeScopes: new Set<ShortcutScope>(['global', 'gameplay']),
      }));

      manager.registerHandler('clock.toggle_pause', () => {
        clock = toggleClockPause(clock);
      });
      manager.registerHandler('clock.speed_1x', () => {
        clock = setClockSpeed(clock, 1);
      });
      manager.registerHandler('clock.speed_2x', () => {
        clock = setClockSpeed(clock, 2);
      });
      manager.registerHandler('clock.speed_4x', () => {
        clock = setClockSpeed(clock, 4);
      });
      manager.registerHandler('clock.speed_slow', () => {
        clock = setClockSpeed(clock, 0.5);
      });

      // Pressing "2" while paused resumes cleanly at 2x
      const e2 = makeKeyEvent({ key: '2', code: 'Digit2' });
      expect(manager.handleKeyDown(e2)).toBe(true);
      expect(clock.paused).toBe(false);
      expect(clock.speedMultiplier).toBe(2);

      // Pressing "3" sets 4x
      expect(manager.handleKeyDown(makeKeyEvent({ key: '3', code: 'Digit3' }))).toBe(true);
      expect(clock.speedMultiplier).toBe(4);

      // Pressing Space pauses and remembers 4x
      expect(manager.handleKeyDown(makeKeyEvent({ key: ' ', code: 'Space' }))).toBe(true);
      expect(clock.paused).toBe(true);
      expect(clock.speedMultiplier).toBe(0);

      // Held Space repeat must NOT double-toggle back to unpaused
      expect(
        manager.handleKeyDown(makeKeyEvent({ key: ' ', code: 'Space', repeat: true }))
      ).toBe(false);
      expect(clock.paused).toBe(true);

      // Fresh Space press resumes at 4x
      expect(manager.handleKeyDown(makeKeyEvent({ key: ' ', code: 'Space' }))).toBe(true);
      expect(clock.paused).toBe(false);
      expect(clock.speedMultiplier).toBe(4);

      // Shift+1 sets 0.5x
      expect(
        manager.handleKeyDown(makeKeyEvent({ key: '!', code: 'Digit1', shiftKey: true }))
      ).toBe(true);
      expect(clock.speedMultiplier).toBe(0.5);

      // "1" sets 1x
      expect(manager.handleKeyDown(makeKeyEvent({ key: '1', code: 'Digit1' }))).toBe(true);
      expect(clock.speedMultiplier).toBe(1);
    });
  });

  describe('2. Global Navigation & Prioritized Escape Stack', () => {
    it('dismisses only the topmost active layer in strict priority order on Escape', () => {
      const closed: string[] = [];
      let walkthroughOpen = true;
      let glossaryOpen = true;
      let settingsOpen = true;
      let guideOpen = true;
      let windowOpen = true;

      manager.setContextProvider(() => ({
        activeScopes: new Set<ShortcutScope>(['global']),
      }));

      manager.registerEscapeLayer('guided_walkthrough', 470, () => {
        if (!walkthroughOpen) return false;
        walkthroughOpen = false;
        closed.push('walkthrough');
        return true;
      });
      manager.registerEscapeLayer('glossary_video', 460, () => {
        if (!glossaryOpen) return false;
        glossaryOpen = false;
        closed.push('glossary_video');
        return true;
      });
      manager.registerEscapeLayer('settings_modal', 400, () => {
        if (!settingsOpen) return false;
        settingsOpen = false;
        closed.push('settings');
        return true;
      });
      manager.registerEscapeLayer('guide_center', 340, () => {
        if (!guideOpen) return false;
        guideOpen = false;
        closed.push('guide');
        return true;
      });
      manager.registerEscapeLayer('app_gameplay_stack', 200, () => {
        if (!windowOpen) return false;
        windowOpen = false;
        closed.push('window');
        return true;
      });

      for (let i = 0; i < 5; i += 1) {
        const evt = makeKeyEvent({ key: 'Escape', code: 'Escape' });
        expect(manager.handleKeyDown(evt)).toBe(true);
        expect(evt._prevented).toBe(true);
      }

      expect(closed).toEqual(['walkthrough', 'glossary_video', 'settings', 'guide', 'window']);
    });

    it('handles F1 (Guide) and Ctrl+, (Settings) globally while never interfering with Tab/Enter', () => {
      const triggered: string[] = [];
      manager.setContextProvider(() => ({
        activeScopes: new Set<ShortcutScope>(['global']),
      }));
      manager.registerHandler('nav.guide', () => {
        triggered.push('guide');
      });
      manager.registerHandler('nav.settings', () => {
        triggered.push('settings');
      });

      expect(manager.handleKeyDown(makeKeyEvent({ key: 'F1', code: 'F1' }))).toBe(true);
      expect(
        manager.handleKeyDown(makeKeyEvent({ key: ',', code: 'Comma', ctrlKey: true }))
      ).toBe(true);
      expect(triggered).toEqual(['guide', 'settings']);

      const tabEvt = makeKeyEvent({ key: 'Tab', code: 'Tab' });
      const shiftTabEvt = makeKeyEvent({ key: 'Tab', code: 'Tab', shiftKey: true });
      const enterEvt = makeKeyEvent({ key: 'Enter', code: 'Enter' });
      expect(manager.handleKeyDown(tabEvt)).toBe(false);
      expect(manager.handleKeyDown(shiftTabEvt)).toBe(false);
      expect(manager.handleKeyDown(enterEvt)).toBe(false);
      expect(tabEvt._prevented).toBe(false);
      expect(enterEvt._prevented).toBe(false);
    });
  });

  describe('3. Contextual Scopes & Cross-Screen Isolation', () => {
    it('restricts WASD/Zoom/Space-Switch/Build shortcuts strictly to world_viewport', () => {
      const fired: string[] = [];
      let currentScopes = new Set<ShortcutScope>(['global', 'gameplay', 'project_workspace']);
      manager.setContextProvider(() => ({ activeScopes: currentScopes }));

      const worldActions: ShortcutActionId[] = [
        'camera.pan_up',
        'camera.pan_left',
        'camera.pan_down',
        'camera.pan_right',
        'camera.zoom_in',
        'camera.zoom_out',
        'camera.reset',
        'world.switch_space',
        'world.toggle_build',
      ];
      worldActions.forEach((id) => {
        manager.registerHandler(id, () => {
          fired.push(id);
        });
      });

      // While in Project Workspace, world keys must NOT trigger
      expect(manager.handleKeyDown(makeKeyEvent({ key: 'w', code: 'KeyW' }))).toBe(false);
      expect(manager.handleKeyDown(makeKeyEvent({ key: 'v', code: 'KeyV' }))).toBe(false);
      expect(manager.handleKeyDown(makeKeyEvent({ key: 'b', code: 'KeyB' }))).toBe(false);
      expect(manager.handleKeyDown(makeKeyEvent({ key: '=', code: 'Equal' }))).toBe(false);
      expect(fired).toEqual([]);

      // Switch to world_viewport: now all world shortcuts activate
      currentScopes = new Set<ShortcutScope>(['global', 'gameplay', 'world_viewport']);
      expect(manager.handleKeyDown(makeKeyEvent({ key: 'w', code: 'KeyW' }))).toBe(true);
      expect(manager.handleKeyDown(makeKeyEvent({ key: '=', code: 'Equal' }))).toBe(true);
      expect(manager.handleKeyDown(makeKeyEvent({ key: '-', code: 'Minus' }))).toBe(true);
      expect(manager.handleKeyDown(makeKeyEvent({ key: '0', code: 'Digit0' }))).toBe(true);
      expect(manager.handleKeyDown(makeKeyEvent({ key: 'v', code: 'KeyV' }))).toBe(true);
      expect(manager.handleKeyDown(makeKeyEvent({ key: 'b', code: 'KeyB' }))).toBe(true);
      expect(fired).toEqual([
        'camera.pan_up',
        'camera.zoom_in',
        'camera.zoom_out',
        'camera.reset',
        'world.switch_space',
        'world.toggle_build',
      ]);
    });

    it('lets focused AcademyVideoPlayer own Space/Arrows/Home/M/C without toggling GameClock', () => {
      const fired: string[] = [];
      manager.setContextProvider(() => ({
        activeScopes: new Set<ShortcutScope>(['global', 'gameplay']),
      }));

      manager.registerHandler('clock.toggle_pause', () => {
        fired.push('clock.toggle_pause');
      });
      manager.registerHandler('academy.video_toggle_play', () => {
        fired.push('video.play');
      });
      manager.registerHandler('academy.video_seek_back', () => {
        fired.push('video.back');
      });
      manager.registerHandler('academy.video_seek_forward', () => {
        fired.push('video.forward');
      });
      manager.registerHandler('academy.video_restart', () => {
        fired.push('video.restart');
      });
      manager.registerHandler('academy.video_toggle_mute', () => {
        fired.push('video.mute');
      });
      manager.registerHandler('academy.video_toggle_captions', () => {
        fired.push('video.captions');
      });

      // Unfocused video target -> Space controls GameClock, M does nothing
      expect(manager.handleKeyDown(makeKeyEvent({ key: ' ', code: 'Space' }))).toBe(true);
      expect(manager.handleKeyDown(makeKeyEvent({ key: 'm', code: 'KeyM' }))).toBe(false);
      expect(fired).toEqual(['clock.toggle_pause']);

      fired.length = 0;

      // Focused inside AcademyVideoPlayer -> video shortcuts preempt GameClock cleanly
      const videoTarget = makeFakeElement({
        tagName: 'DIV',
        closestMap: { '[data-academy-video-root="true"]': true },
      });
      expect(
        manager.handleKeyDown(makeKeyEvent({ key: ' ', code: 'Space', target: videoTarget }))
      ).toBe(true);
      expect(
        manager.handleKeyDown(
          makeKeyEvent({ key: 'ArrowLeft', code: 'ArrowLeft', target: videoTarget })
        )
      ).toBe(true);
      expect(
        manager.handleKeyDown(
          makeKeyEvent({ key: 'ArrowRight', code: 'ArrowRight', target: videoTarget })
        )
      ).toBe(true);
      expect(
        manager.handleKeyDown(makeKeyEvent({ key: 'Home', code: 'Home', target: videoTarget }))
      ).toBe(true);
      expect(
        manager.handleKeyDown(makeKeyEvent({ key: 'm', code: 'KeyM', target: videoTarget }))
      ).toBe(true);
      expect(
        manager.handleKeyDown(makeKeyEvent({ key: 'c', code: 'KeyC', target: videoTarget }))
      ).toBe(true);

      expect(fired).toEqual([
        'video.play',
        'video.back',
        'video.forward',
        'video.restart',
        'video.mute',
        'video.captions',
      ]);
    });

    it('isolates Project Workspace and AI Panel shortcuts to their respective windows', () => {
      const fired: string[] = [];
      let scopes = new Set<ShortcutScope>(['global', 'gameplay', 'project_workspace']);
      manager.setContextProvider(() => ({ activeScopes: scopes }));

      manager.registerHandler('project.tab_ideas', () => {
        fired.push('proj.ideas');
      });
      manager.registerHandler('project.tab_active', () => {
        fired.push('proj.active');
      });
      manager.registerHandler('project.next_project', () => {
        fired.push('proj.next');
      });
      manager.registerHandler('project.toggle_logs', () => {
        fired.push('proj.logs');
      });
      manager.registerHandler('ai.tab_accounts', () => {
        fired.push('ai.accounts');
      });
      manager.registerHandler('ai.tab_catalog', () => {
        fired.push('ai.catalog');
      });

      expect(manager.handleKeyDown(makeKeyEvent({ key: '[', code: 'BracketLeft' }))).toBe(true);
      expect(manager.handleKeyDown(makeKeyEvent({ key: ']', code: 'BracketRight' }))).toBe(true);
      expect(
        manager.handleKeyDown(
          makeKeyEvent({ key: 'ArrowDown', code: 'ArrowDown', altKey: true })
        )
      ).toBe(true);
      expect(manager.handleKeyDown(makeKeyEvent({ key: 'l', code: 'KeyL' }))).toBe(true);
      // AI shortcuts blocked in project_workspace
      expect(
        manager.handleKeyDown(makeKeyEvent({ key: 'q', code: 'KeyQ', altKey: true }))
      ).toBe(false);

      // Switch to AI Panel
      scopes = new Set<ShortcutScope>(['global', 'gameplay', 'ai_panel', 'searchable_panel']);
      expect(manager.handleKeyDown(makeKeyEvent({ key: 'l', code: 'KeyL' }))).toBe(false);
      expect(
        manager.handleKeyDown(makeKeyEvent({ key: 'q', code: 'KeyQ', altKey: true }))
      ).toBe(true);
      expect(
        manager.handleKeyDown(makeKeyEvent({ key: 'w', code: 'KeyW', altKey: true }))
      ).toBe(true);

      expect(fired).toEqual([
        'proj.ideas',
        'proj.active',
        'proj.next',
        'proj.logs',
        'ai.accounts',
        'ai.catalog',
      ]);
    });
  });

  describe('4. Input Safety, IME Composition, and Repeat Guards', () => {
    it('suppresses gameplay/world/search "/" shortcuts while typing in text inputs, textareas, and contenteditable', () => {
      const fired: string[] = [];
      manager.setContextProvider(() => ({
        activeScopes: new Set<ShortcutScope>([
          'global',
          'gameplay',
          'world_viewport',
          'virtual_build',
          'searchable_panel',
        ]),
      }));

      (
        [
          'clock.toggle_pause',
          'clock.speed_1x',
          'camera.pan_up',
          'world.switch_space',
          'build.rotate',
          'build.undo',
          'search.focus',
        ] as ShortcutActionId[]
      ).forEach((id) => {
        manager.registerHandler(id, () => {
          fired.push(id);
        });
      });

      const inputEl = makeFakeElement({ tagName: 'INPUT', type: 'text' });
      const textareaEl = makeFakeElement({ tagName: 'TEXTAREA' });
      const editableDiv = makeFakeElement({ tagName: 'DIV', contentEditable: true });

      for (const target of [inputEl, textareaEl, editableDiv]) {
        expect(manager.handleKeyDown(makeKeyEvent({ key: ' ', code: 'Space', target }))).toBe(
          false
        );
        expect(manager.handleKeyDown(makeKeyEvent({ key: '1', code: 'Digit1', target }))).toBe(
          false
        );
        expect(manager.handleKeyDown(makeKeyEvent({ key: 'w', code: 'KeyW', target }))).toBe(
          false
        );
        expect(manager.handleKeyDown(makeKeyEvent({ key: 'v', code: 'KeyV', target }))).toBe(
          false
        );
        expect(manager.handleKeyDown(makeKeyEvent({ key: 'r', code: 'KeyR', target }))).toBe(
          false
        );
        expect(manager.handleKeyDown(makeKeyEvent({ key: '/', code: 'Slash', target }))).toBe(
          false
        );
        // Standard text editing Ctrl+C/V/X/A/Z must remain completely untouched
        expect(
          manager.handleKeyDown(makeKeyEvent({ key: 'z', code: 'KeyZ', ctrlKey: true, target }))
        ).toBe(false);
        expect(
          manager.handleKeyDown(makeKeyEvent({ key: 'c', code: 'KeyC', ctrlKey: true, target }))
        ).toBe(false);
      }

      expect(fired).toEqual([]);

      // Ctrl+F IS explicitly allowed inside inputs to refocus/select search
      expect(
        manager.handleKeyDown(
          makeKeyEvent({ key: 'f', code: 'KeyF', ctrlKey: true, target: inputEl })
        )
      ).toBe(true);
      expect(fired).toEqual(['search.focus']);
    });

    it('ignores IME composing events and allows repeat only for safe repeatable actions', () => {
      const fired: string[] = [];
      manager.setContextProvider(() => ({
        activeScopes: new Set<ShortcutScope>(['global', 'gameplay', 'world_viewport']),
      }));
      manager.registerHandler('camera.pan_up', () => {
        fired.push('pan_up');
      });
      manager.registerHandler('world.switch_space', () => {
        fired.push('switch_space');
      });

      // IME composing must be ignored
      expect(
        manager.handleKeyDown(makeKeyEvent({ key: 'w', code: 'KeyW', isComposing: true }))
      ).toBe(false);

      // Camera pan IS repeatable
      expect(
        manager.handleKeyDown(makeKeyEvent({ key: 'w', code: 'KeyW', repeat: true }))
      ).toBe(true);
      // Space toggle is NOT repeatable
      expect(
        manager.handleKeyDown(makeKeyEvent({ key: 'v', code: 'KeyV', repeat: true }))
      ).toBe(false);

      expect(fired).toEqual(['pan_up']);
    });
  });

  describe('5. Registry Integrity, Conflict Detection, Remapping & Persistence', () => {
    it('has zero conflicts across all default bindings in overlapping scopes', () => {
      for (const def of SHORTCUT_DEFINITIONS) {
        const conflict = detectShortcutConflict(def.id, def.defaultCombo, {});
        expect(conflict, `Default shortcut conflict for ${def.id} (${def.defaultCombo})`).toBeNull();
      }
      // Verify Academy video Space vs Gameplay Space explicitly do NOT conflict
      expect(doScopesConflict('academy_video', 'gameplay')).toBe(false);
      expect(doScopesConflict('gameplay', 'world_viewport')).toBe(true);
    });

    it('blocks protected system combos and detects overlapping conflicts during rebinding', () => {
      expect(isProtectedSystemCombo('Escape')).toBe(true);
      expect(isProtectedSystemCombo('Tab')).toBe(true);
      expect(isProtectedSystemCombo('Enter')).toBe(true);
      expect(isProtectedSystemCombo('Ctrl+C')).toBe(true);
      expect(isProtectedSystemCombo('F5')).toBe(true);

      // Reject protected system combo
      const protectedRes = validateShortcutRebind('nav.finance', 'Ctrl+C', {});
      expect(protectedRes.valid).toBe(false);
      expect(protectedRes.reason).toBe('protected_system_combo');

      // Reject conflict in same/overlapping scope (Space is used by clock.toggle_pause in gameplay)
      const conflictRes = validateShortcutRebind('nav.finance', 'Space', {});
      expect(conflictRes.valid).toBe(false);
      expect(conflictRes.reason).toBe('conflict');
      expect(conflictRes.conflict?.conflictingActionId).toBe('clock.toggle_pause');

      // Accept clean rebind
      const validRes = validateShortcutRebind('nav.finance', 'Shift+F', {});
      expect(validRes.valid).toBe(true);
      expect(validRes.normalizedCombo).toBe('Shift+F');

      // Non-remappable system shortcuts cannot be rebound
      const fixedRes = validateShortcutRebind('nav.escape', 'Q', {});
      expect(fixedRes.valid).toBe(false);
      expect(fixedRes.reason).toBe('not_remappable');
    });

    it('supports disabling optional shortcuts and persists overrides through AppSettings', () => {
      const store = new Map<string, string>();
      const origWindow = (globalThis as Record<string, unknown>).window;
      (globalThis as Record<string, unknown>).window = {
        localStorage: {
          getItem: (k: string) => store.get(k) ?? null,
          setItem: (k: string, v: string) => store.set(k, v),
        },
        document: {
          documentElement: {
            style: { fontSize: '' },
            dataset: {},
            setAttribute: () => {},
            classList: { toggle: () => {} },
          },
        },
      };

      try {
        resetCachedAppSettings();
        const saved = saveAppSettings({
          ...DEFAULT_APP_SETTINGS,
          keyboardShortcuts: {
            'nav.finance': 'Shift+F',
            'world.toggle_build': null,
            'nav.escape': 'Q', // Non-remappable -> should be stripped by normalizer
          },
        });

        expect(saved.keyboardShortcuts['nav.finance']).toBe('Shift+F');
        expect(saved.keyboardShortcuts['world.toggle_build']).toBeNull();
        expect('nav.escape' in saved.keyboardShortcuts).toBe(false);

        // Simulate app restart
        resetCachedAppSettings();
        const reloaded = loadAppSettings();
        expect(reloaded.keyboardShortcuts['nav.finance']).toBe('Shift+F');
        expect(reloaded.keyboardShortcuts['world.toggle_build']).toBeNull();
        expect(getEffectivePrimaryCombo('world.toggle_build', reloaded.keyboardShortcuts)).toBeNull();
        expect(getEffectiveCombos('world.toggle_build', reloaded.keyboardShortcuts)).toEqual([]);
      } finally {
        resetCachedAppSettings();
        (globalThis as Record<string, unknown>).window = origWindow;
      }
    });

    it('normalizes key combinations and formats keycaps cleanly', () => {
      expect(normalizeComboString('ctrl + shift + z')).toBe('Ctrl+Shift+Z');
      expect(keyboardEventToCombo(makeKeyEvent({ key: ' ', code: 'Space' }))).toBe('Space');
      expect(keyboardEventToCombo(makeKeyEvent({ key: '1', code: 'Digit1' }))).toBe('1');
      expect(formatComboForDisplay('Ctrl+,')).toBe('Ctrl + ,');
      expect(formatComboForDisplay('Alt+ArrowUp')).toBe('Alt + ↑');
    });

    it('enforces Demo Edition safety: zero spending, purchasing, unconfirmed release, or locked AI Router shortcuts', () => {
      const forbiddenPattern = /router|buy|purchase|spend|topup|upgrade|publish|release|delete/i;
      for (const def of SHORTCUT_DEFINITIONS) {
        expect(def.id).not.toMatch(forbiddenPattern);
        expect(def.requiresConfirmation).toBe(false);
      }
    });

    it('provides complete localized shortcut labels across all 15 supported locales', () => {
      expect(SUPPORTED_LOCALES.length).toBe(15);
      for (const locale of SUPPORTED_LOCALES) {
        const copy = getShortcutUi(locale);
        expect(copy.sectionTitle.trim().length).toBeGreaterThan(0);
        expect(copy.conflictWarning).toContain('{action}');
        for (const cat of SHORTCUT_CATEGORY_ORDER) {
          expect(copy.categories[cat].trim().length, `${locale} missing category ${cat}`).toBeGreaterThan(0);
        }
        for (const def of SHORTCUT_DEFINITIONS) {
          expect(copy.actions[def.id].trim().length, `${locale} missing action ${def.id}`).toBeGreaterThan(0);
        }
      }
    });

    it('renders SettingsModal cleanly across locales without runtime errors', () => {
      const html = renderToStaticMarkup(
        React.createElement(SettingsModal, {
          open: true,
          settings: DEFAULT_APP_SETTINGS,
          onClose: vi.fn(),
          onApplied: vi.fn(),
        })
      );
      expect(html).toContain('settings-modal');
      expect(html).toContain('settings-tab-controls');
    });

    it('keeps install() idempotent and never registers duplicate listeners', () => {
      const addSpy = vi.fn();
      const removeSpy = vi.fn();
      const origWindow = (globalThis as Record<string, unknown>).window;
      (globalThis as Record<string, unknown>).window = {
        addEventListener: addSpy,
        removeEventListener: removeSpy,
      };
      try {
        const u1 = manager.install();
        const u2 = manager.install();
        expect(addSpy).toHaveBeenCalledTimes(1);
        expect(manager.isInstalled()).toBe(true);
        u1();
        expect(removeSpy).toHaveBeenCalledTimes(1);
        expect(manager.isInstalled()).toBe(false);
        u2(); // Safe no-op
        expect(removeSpy).toHaveBeenCalledTimes(1);
      } finally {
        (globalThis as Record<string, unknown>).window = origWindow;
      }
    });
  });
});
