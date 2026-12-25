/**
 * Centralized Desktop-Game Interaction Policy for Vibe Code Simulator.
 *
 * Eliminates unwanted web-browser behaviors (accidental UI text highlighting,
 * double-click word selection, decorative image dragging, browser context menus,
 * accidental Ctrl+Wheel/Ctrl+± zoom, Backspace/Alt+Arrow navigation, and accidental
 * file-drop navigation) while explicitly preserving legitimate text editing,
 * copy/paste in inputs/textareas/chat/reports, sliders, dropdowns, and gameplay controls.
 */

import { openExternalUrl, toggleDesktopFullscreen } from '../../platform';

const TEXT_INPUT_TYPES = new Set([
  'text',
  'search',
  'email',
  'password',
  'url',
  'tel',
  'number',
]);

export function isEditableElement(node: EventTarget | null): boolean {
  if (typeof Element === 'undefined' || !(node instanceof Element)) return false;
  const el =
    typeof HTMLElement !== 'undefined' && node instanceof HTMLElement
      ? node
      : node.parentElement;
  if (!el) return false;
  if (el.isContentEditable) return true;
  if (el.tagName === 'TEXTAREA') {
    return !(el as HTMLTextAreaElement).disabled;
  }
  if (el.tagName === 'INPUT') {
    const input = el as HTMLInputElement;
    if (input.disabled) return false;
    const t = (input.type || 'text').toLowerCase();
    return TEXT_INPUT_TYPES.has(t);
  }
  return Boolean(el.closest('[contenteditable="true"], [contenteditable=""]'));
}

export function isExplicitlySelectableTarget(node: EventTarget | null): boolean {
  if (!(node instanceof Node)) return false;
  const el = node instanceof Element ? node : node.parentElement;
  if (!el) return false;
  if (isEditableElement(el)) return true;
  // Interactive controls inside a selectable container (e.g. Copy buttons) stay non-selectable
  if (el.closest('button, [role="button"], select, input[type="range"], input[type="checkbox"], input[type="radio"]')) {
    return false;
  }
  return Boolean(el.closest('.allow-select, [data-selectable="true"]'));
}

export function isDesktopPolicyActive(): boolean {
  return typeof document !== 'undefined' && document.documentElement.dataset.desktopPolicy === 'active';
}

export function installDesktopInteractionPolicy(): () => void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return () => {};
  }

  document.documentElement.dataset.desktopPolicy = 'active';

  const onSelectStart = (event: Event) => {
    if (!isExplicitlySelectableTarget(event.target)) {
      event.preventDefault();
    }
  };

  const onMouseDown = (event: MouseEvent) => {
    // Prevent double-click / shift-click word highlighting on non-editable UI text
    if (event.detail > 1 && !isExplicitlySelectableTarget(event.target)) {
      event.preventDefault();
    }
    // Clear any stale browser selection when clicking ordinary game UI
    if (!isExplicitlySelectableTarget(event.target)) {
      const sel = window.getSelection();
      if (sel && sel.type === 'Range' && sel.toString().length > 0) {
        if (!isExplicitlySelectableTarget(sel.anchorNode)) {
          sel.removeAllRanges();
        }
      }
    }
  };

  const onDragStart = (event: DragEvent) => {
    const target = event.target;
    if (target instanceof HTMLElement) {
      // Allow explicit intentional drag widgets if ever marked with data-game-draggable
      if (target.closest('[data-game-draggable="true"]')) return;
      if (isEditableElement(target)) return;
    }
    event.preventDefault();
  };

  const onContextMenu = (event: MouseEvent) => {
    if (isEditableElement(event.target)) {
      return; // Preserve native Cut/Copy/Paste context menu in text fields
    }
    if (isExplicitlySelectableTarget(event.target)) {
      const sel = window.getSelection();
      if (sel && sel.toString().trim().length > 0) {
        return; // Preserve Copy menu when text is intentionally selected in logs/chat/reports
      }
    }
    event.preventDefault();
  };

  const onWheel = (event: WheelEvent) => {
    // Block accidental Chromium/browser page zoom via Ctrl+Wheel or trackpad pinch
    if (event.ctrlKey || event.metaKey) {
      event.preventDefault();
    }
  };

  // Attach the non-passive capture wheel listener ONLY while Ctrl/Meta is held.
  // A permanent non-passive window wheel listener disables Chromium/WebView2
  // compositor-thread smooth scrolling across every panel in the game.
  let ctrlMetaWheelAttached = false;
  const syncCtrlMetaWheelListener = (shouldAttach: boolean) => {
    if (shouldAttach && !ctrlMetaWheelAttached) {
      window.addEventListener('wheel', onWheel, { passive: false, capture: true });
      ctrlMetaWheelAttached = true;
    } else if (!shouldAttach && ctrlMetaWheelAttached) {
      window.removeEventListener('wheel', onWheel, true);
      ctrlMetaWheelAttached = false;
    }
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Control' || event.key === 'Meta' || event.ctrlKey || event.metaKey) {
      syncCtrlMetaWheelListener(true);
    }
    const editable = isEditableElement(event.target);
    const isTauri = typeof window !== 'undefined' && Boolean(window.desktopInfo?.isTauri);

    if (isTauri && event.key === 'F11') {
      event.preventDefault();
      void toggleDesktopFullscreen();
      return;
    }

    if (isTauri && !(import.meta as { env?: { DEV?: boolean } }).env?.DEV) {
      const keyLower = (event.key || '').toLowerCase();
      if (
        event.key === 'F5' ||
        event.key === 'F12' ||
        ((event.ctrlKey || event.metaKey) && keyLower === 'r') ||
        ((event.ctrlKey || event.metaKey) && event.shiftKey && keyLower === 'i')
      ) {
        event.preventDefault();
        return;
      }
    }

    // Block accidental browser zoom shortcuts (Ctrl/Cmd + / - / = / 0)
    if (
      (event.ctrlKey || event.metaKey) &&
      (event.key === '+' || event.key === '-' || event.key === '=' || event.key === '0')
    ) {
      event.preventDefault();
      return;
    }

    // Block browser history back/forward navigation shortcuts
    if (event.altKey && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
      event.preventDefault();
      return;
    }

    // Block accidental Backspace navigation outside editable controls
    if (event.key === 'Backspace' && !editable) {
      event.preventDefault();
      return;
    }

    // Block accidental Ctrl+A selecting the entire game screen outside editable/selectable areas
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'a' && !editable) {
      if (!isExplicitlySelectableTarget(event.target)) {
        event.preventDefault();
      }
    }
  };

  const onDragOverOrDrop = (event: DragEvent) => {
    // Prevent dropping files onto the window from navigating away from the game
    if (event.target instanceof HTMLElement && event.target.closest('[data-allow-file-drop="true"]')) {
      return;
    }
    event.preventDefault();
  };

  const onUnhandledRejection = (event: PromiseRejectionEvent) => {
    console.error('[Vibe Code Simulator] Unhandled async rejection:', event.reason);
  };

  const onDocumentClick = (event: MouseEvent) => {
    if (typeof window === 'undefined' || !window.desktopInfo?.isTauri) return;
    const target = event.target;
    if (!(target instanceof Element)) return;
    const anchor = target.closest('a[href]');
    if (!anchor) return;
    const href = anchor.getAttribute('href') || '';
    if (/^https?:\/\//i.test(href)) {
      event.preventDefault();
      void openExternalUrl(href);
    }
  };

  const onKeyUp = (event: KeyboardEvent) => {
    if (!event.ctrlKey && !event.metaKey) {
      syncCtrlMetaWheelListener(false);
    }
  };

  const onWindowBlur = () => {
    syncCtrlMetaWheelListener(false);
  };

  document.addEventListener('selectstart', onSelectStart, true);
  document.addEventListener('mousedown', onMouseDown, true);
  document.addEventListener('dragstart', onDragStart, true);
  document.addEventListener('contextmenu', onContextMenu, true);
  document.addEventListener('click', onDocumentClick, true);
  window.addEventListener('keydown', onKeyDown, true);
  window.addEventListener('keyup', onKeyUp, true);
  window.addEventListener('blur', onWindowBlur);
  window.addEventListener('dragover', onDragOverOrDrop);
  window.addEventListener('drop', onDragOverOrDrop);
  window.addEventListener('unhandledrejection', onUnhandledRejection);

  return () => {
    delete document.documentElement.dataset.desktopPolicy;
    document.removeEventListener('selectstart', onSelectStart, true);
    document.removeEventListener('mousedown', onMouseDown, true);
    document.removeEventListener('dragstart', onDragStart, true);
    document.removeEventListener('contextmenu', onContextMenu, true);
    document.removeEventListener('click', onDocumentClick, true);
    syncCtrlMetaWheelListener(false);
    window.removeEventListener('keydown', onKeyDown, true);
    window.removeEventListener('keyup', onKeyUp, true);
    window.removeEventListener('blur', onWindowBlur);
    window.removeEventListener('dragover', onDragOverOrDrop);
    window.removeEventListener('drop', onDragOverOrDrop);
    window.removeEventListener('unhandledrejection', onUnhandledRejection);
  };
}
