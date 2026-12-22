import { isEditableElement } from '../desktop/desktopInteractionPolicy';
import { keyboardEventToCombo } from './keyCombo';
import {
  SHORTCUT_BY_ID,
  SHORTCUT_DEFINITIONS,
  getEffectiveCombos,
} from './registry';
import type {
  ShortcutActionId,
  ShortcutExecutionContext,
  ShortcutOverridesMap,
  ShortcutScope,
} from './types';

export interface ShortcutHandlerEvent {
  actionId: ShortcutActionId;
  source: 'keyboard' | 'mouse' | 'touch' | 'programmatic';
  nativeEvent?: KeyboardEvent;
}

export type ShortcutActionHandler = (
  event: ShortcutHandlerEvent
) => boolean | void;

/**
 * Scope evaluation priority: more specific contextual scopes are evaluated BEFORE broader scopes.
 * This ensures, for example, that `academy_video` owns `Space` while focused instead of `gameplay` GameClock,
 * and `virtual_build` / `searchable_panel` / `project_workspace` / `ai_panel` handle their contextual keys first.
 */
const SCOPE_PRIORITY: Record<ShortcutScope, number> = {
  academy_video: 100,
  searchable_panel: 90,
  virtual_build: 80,
  project_workspace: 70,
  ai_panel: 65,
  world_viewport: 50,
  gameplay: 30,
  global: 10,
};

function isInteractiveNonTextControl(target: EventTarget | null): boolean {
  if (typeof Element === 'undefined' || !(target instanceof Element)) return false;
  if (target.closest('select, [role="listbox"], [role="option"], [role="combobox"]')) {
    return true;
  }
  if (typeof HTMLInputElement !== 'undefined' && target instanceof HTMLInputElement) {
    const t = (target.type || 'text').toLowerCase();
    return t === 'checkbox' || t === 'radio' || t === 'range' || t === 'button' || t === 'submit';
  }
  if (
    (typeof HTMLButtonElement !== 'undefined' && target instanceof HTMLButtonElement) ||
    (typeof HTMLAnchorElement !== 'undefined' && target instanceof HTMLAnchorElement)
  ) {
    return true;
  }
  if (target.closest('button, a[href], [role="button"], [role="switch"], [role="tab"]')) {
    return true;
  }
  return false;
}

function isFocusedInsideAcademyVideo(target: EventTarget | null): boolean {
  if (typeof Element === 'undefined' || !(target instanceof Element)) return false;
  return Boolean(target.closest('[data-academy-video-root="true"]'));
}

function isFocusedOnSearchInput(target: EventTarget | null): boolean {
  if (typeof HTMLInputElement === 'undefined' || !(target instanceof HTMLInputElement)) {
    return false;
  }
  return Boolean(
    target.type === 'search' ||
      target.dataset.shortcutSearchInput === 'true' ||
      target.closest('[data-shortcut-search-scope="true"]')
  );
}

/**
 * Centralized, context-aware keyboard shortcut & action dispatch manager.
 *
 * Design guarantees:
 * - Single `window` keydown listener (no duplicated global listeners across components).
 * - Decouples key events from gameplay logic: `dispatchAction()` can be called from keyboard,
 *   mouse, touch controls, or future controller adapters.
 * - Zero stale closures: handlers are stored in a live registry and replaced cleanly on unmount.
 * - Strict input safety: typing, copy/paste/cut/undo/redo/select-all, and native Tab/Enter accessibility
 *   are preserved unconditionally.
 */
export class KeyboardShortcutManager {
  private handlers = new Map<ShortcutActionId, ShortcutActionHandler>();
  private escapeLayers = new Map<
    string,
    { priority: number; handler: () => boolean | void }
  >();
  private overrides: ShortcutOverridesMap = {};
  private recordingShortcut = false;
  private contextProvider: () => ShortcutExecutionContext = () => ({
    activeScopes: new Set<ShortcutScope>(['global']),
    isRecordingShortcut: false,
  });
  private installed = false;
  private boundKeyDown: ((event: KeyboardEvent) => void) | null = null;

  public setRecordingShortcut(recording: boolean): void {
    this.recordingShortcut = recording;
  }

  public isRecordingShortcut(): boolean {
    return this.recordingShortcut;
  }

  public setOverrides(overrides: ShortcutOverridesMap | null | undefined): void {
    this.overrides = overrides ? { ...overrides } : {};
  }

  public getOverrides(): ShortcutOverridesMap {
    return { ...this.overrides };
  }

  public setContextProvider(provider: () => ShortcutExecutionContext): () => void {
    this.contextProvider = provider;
    return () => {
      if (this.contextProvider === provider) {
        this.contextProvider = () => ({
          activeScopes: new Set<ShortcutScope>(['global']),
          isRecordingShortcut: false,
        });
      }
    };
  }

  /**
   * Registers an action handler for a stable action ID.
   * Returns an unsubscribe function that only removes this exact handler (preventing race conditions).
   */
  public registerHandler(
    actionId: ShortcutActionId,
    handler: ShortcutActionHandler
  ): () => void {
    this.handlers.set(actionId, handler);
    return () => {
      if (this.handlers.get(actionId) === handler) {
        this.handlers.delete(actionId);
      }
    };
  }

  /**
   * Registers a prioritized Escape dismissal layer.
   * Higher priority numbers run first; the first layer returning `true` (or void) consumes Escape
   * so only the topmost appropriate popover/modal/nested view closes.
   */
  public registerEscapeLayer(
    layerId: string,
    priority: number,
    handler: () => boolean | void
  ): () => void {
    const entry = { priority, handler };
    this.escapeLayers.set(layerId, entry);
    return () => {
      if (this.escapeLayers.get(layerId) === entry) {
        this.escapeLayers.delete(layerId);
      }
    };
  }

  /**
   * Mobile- & multi-input-compatible action invocation entry point.
   */
  public dispatchAction(
    actionId: ShortcutActionId,
    source: ShortcutHandlerEvent['source'] = 'programmatic',
    nativeEvent?: KeyboardEvent
  ): boolean {
    if (actionId === 'nav.escape' && this.escapeLayers.size > 0) {
      const ordered = Array.from(this.escapeLayers.values()).sort(
        (a, b) => b.priority - a.priority
      );
      for (const layer of ordered) {
        const res = layer.handler();
        if (res !== false) {
          return true;
        }
      }
    }
    const handler = this.handlers.get(actionId);
    if (!handler) return false;
    const result = handler({ actionId, source, nativeEvent });
    return result !== false;
  }

  public install(): () => void {
    if (typeof window === 'undefined') return () => {};
    if (this.installed) return () => this.uninstall();

    this.boundKeyDown = (event: KeyboardEvent) => {
      this.handleKeyDown(event);
    };
    window.addEventListener('keydown', this.boundKeyDown);
    this.installed = true;
    return () => this.uninstall();
  }

  public uninstall(): void {
    if (typeof window === 'undefined' || !this.installed || !this.boundKeyDown) return;
    window.removeEventListener('keydown', this.boundKeyDown);
    this.boundKeyDown = null;
    this.installed = false;
  }

  public isInstalled(): boolean {
    return this.installed;
  }

  public handleKeyDown(event: KeyboardEvent): boolean {
    if (event.defaultPrevented) return false;

    const ctx = this.contextProvider();
    if (this.recordingShortcut || ctx.isRecordingShortcut) return false;

    // Never interfere with IME composition (Chinese, Japanese, Korean, Vietnamese Telex/VNI)
    if (event.isComposing || event.keyCode === 229) return false;

    const combo = keyboardEventToCombo(event);
    if (!combo) return false;

    const target = event.target;
    const editable = isEditableElement(target);
    const inAcademyVideo = isFocusedInsideAcademyVideo(target);

    // Build effective active scopes dynamically (including academy_video focus scope)
    const activeScopes = new Set<ShortcutScope>(ctx.activeScopes);
    if (inAcademyVideo) {
      activeScopes.add('academy_video');
    }

    // Special ergonomic rule: Escape inside a non-empty search box clears it first without closing the modal
    if (combo === 'Escape' && editable && isFocusedOnSearchInput(target)) {
      const inputEl = target as HTMLInputElement;
      if (inputEl.value.length > 0) {
        return false; // Let the search input's own onKeyDown clear the query without closing the modal
      }
      inputEl.blur();
    }

    // Collect all candidate shortcuts matching this combo whose scope is active
    const candidates = SHORTCUT_DEFINITIONS.filter((def) => {
      if (!activeScopes.has(def.scope)) return false;
      const hasHandler =
        this.handlers.has(def.id) ||
        (def.id === 'nav.escape' && this.escapeLayers.size > 0);
      if (!hasHandler) return false;
      const combos = getEffectiveCombos(def.id, this.overrides);
      return combos.includes(combo);
    });

    if (candidates.length === 0) return false;

    // Sort highest scope priority first so contextual handlers cleanly shadow global ones
    candidates.sort((a, b) => SCOPE_PRIORITY[b.scope] - SCOPE_PRIORITY[a.scope]);

    for (const def of candidates) {
      // Repeat guard: never repeatedly trigger unsafe/toggle actions while holding a key
      if (event.repeat && !def.repeatable) {
        return false;
      }

      // Input safety: block non-input-safe shortcuts while typing in inputs/textareas/contenteditable
      if (editable) {
        if (!def.allowInInput) {
          continue;
        }
        // Even for search.focus ("Ctrl+F" / "/"), never hijack bare "/" while typing inside an input!
        if (def.id === 'search.focus' && combo === '/') {
          continue;
        }
      }

      // Preserve native Space activation on focused buttons/checkboxes/radios/selects
      // EXCEPT:
      // 1) `.speed-btn` (so clicking 2x then pressing Space immediately pauses GameClock)
      // 2) Focus inside AcademyVideoPlayer root/stage/video/play-btn/range-slider where Space toggles video playback
      if (combo === 'Space' && !editable) {
        const el = typeof Element !== 'undefined' && target instanceof Element ? target : null;
        if (def.scope === 'academy_video') {
          const btn = el?.closest('button');
          if (btn && btn.getAttribute('data-testid') !== 'video-play-toggle') {
            continue;
          }
        } else if (
          isInteractiveNonTextControl(target) &&
          !el?.closest('.speed-btn')
        ) {
          continue;
        }
      }

      // Preserve native ArrowLeft/ArrowRight scrubbing when focus is directly on a range slider
      if (
        def.scope === 'academy_video' &&
        (def.id === 'academy.video_seek_back' || def.id === 'academy.video_seek_forward') &&
        typeof HTMLInputElement !== 'undefined' &&
        target instanceof HTMLInputElement &&
        target.type === 'range'
      ) {
        continue;
      }

      const handled = this.dispatchAction(def.id, 'keyboard', event);
      if (handled) {
        // Prevent default ONLY when we actually handled the shortcut and doing so is safe
        event.preventDefault();
        return true;
      }
    }

    return false;
  }

  public getDefinition(actionId: ShortcutActionId) {
    return SHORTCUT_BY_ID[actionId];
  }
}

export const shortcutManager = new KeyboardShortcutManager();
