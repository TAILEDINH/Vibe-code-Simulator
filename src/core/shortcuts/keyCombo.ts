import type { ShortcutScope } from './types';

export interface ParsedKeyCombo {
  ctrl: boolean;
  alt: boolean;
  shift: boolean;
  meta: boolean;
  key: string; // Canonical key token (e.g. "Space", "1", "W", "F1", ",", "+", "-", "ArrowLeft", "Escape")
}

const MODIFIER_ONLY_KEYS = new Set([
  'Control',
  'Shift',
  'Alt',
  'Meta',
  'OS',
  'AltGraph',
  'CapsLock',
  'NumLock',
  'ScrollLock',
]);

/**
 * Combos that are reserved for essential OS/browser/text-editing/accessibility operations
 * and must never be overwritten by arbitrary user remappings.
 */
const PROTECTED_SYSTEM_COMBOS = new Set([
  'Escape',
  'Tab',
  'Shift+Tab',
  'Enter',
  'Backspace',
  'Delete',
  'Ctrl+C',
  'Ctrl+V',
  'Ctrl+X',
  'Ctrl+A',
  'Ctrl+Z',
  'Ctrl+Y',
  'Ctrl+Shift+Z',
  'F5',
  'F11',
  'F12',
]);

/**
 * Normalizes a raw `KeyboardEvent.key` or string token into a consistent canonical key token.
 */
export function normalizeKeyToken(rawKey: string, code?: string): string | null {
  if (!rawKey && !code) return null;

  // Prefer layout-stable digit/letter resolution when Alt/Shift modifies characters (e.g., Shift+1 -> "!" or Alt+1 on macOS)
  if (code) {
    if (/^Digit[0-9]$/.test(code)) {
      return code.slice(5);
    }
    if (/^Numpad[0-9]$/.test(code)) {
      return code.slice(6);
    }
    if (/^Key[A-Z]$/.test(code)) {
      return code.slice(3).toUpperCase();
    }
    if (code === 'Space') return 'Space';
    if (code === 'Equal' || code === 'NumpadAdd') return rawKey === '+' || code === 'NumpadAdd' ? '+' : '=';
    if (code === 'Minus' || code === 'NumpadSubtract') return '-';
    if (code === 'Comma') return ',';
    if (code === 'Period') return '.';
    if (code === 'Slash') return '/';
    if (code === 'BracketLeft') return '[';
    if (code === 'BracketRight') return ']';
  }

  const trimmed = rawKey === ' ' ? 'Space' : rawKey.trim();
  if (!trimmed) return null;
  if (MODIFIER_ONLY_KEYS.has(trimmed)) return null;

  const lower = trimmed.toLowerCase();
  if (lower === ' ' || lower === 'space' || lower === 'spacebar') return 'Space';
  if (lower === 'esc' || lower === 'escape') return 'Escape';
  if (lower === 'left' || lower === 'arrowleft') return 'ArrowLeft';
  if (lower === 'right' || lower === 'arrowright') return 'ArrowRight';
  if (lower === 'up' || lower === 'arrowup') return 'ArrowUp';
  if (lower === 'down' || lower === 'arrowdown') return 'ArrowDown';
  if (lower === 'home') return 'Home';
  if (lower === 'end') return 'End';
  if (lower === 'pageup') return 'PageUp';
  if (lower === 'pagedown') return 'PageDown';
  if (lower === 'tab') return 'Tab';
  if (lower === 'enter' || lower === 'return') return 'Enter';
  if (lower === 'backspace') return 'Backspace';
  if (lower === 'delete' || lower === 'del') return 'Delete';
  if (lower === 'plus' || lower === 'add') return '+';
  if (lower === 'minus' || lower === 'subtract') return '-';
  if (lower === 'comma') return ',';
  if (/^f([1-9]|1[0-2])$/.test(lower)) return lower.toUpperCase();
  if (trimmed.length === 1) {
    if (/[a-z]/i.test(trimmed)) return trimmed.toUpperCase();
    return trimmed;
  }
  return trimmed;
}

export function serializeParsedCombo(parsed: ParsedKeyCombo): string {
  const parts: string[] = [];
  if (parsed.ctrl || parsed.meta) parts.push('Ctrl');
  if (parsed.alt) parts.push('Alt');
  if (parsed.shift) parts.push('Shift');
  parts.push(parsed.key);
  return parts.join('+');
}

export function parseKeyCombo(combo: string | null | undefined): ParsedKeyCombo | null {
  if (!combo || typeof combo !== 'string') return null;
  const raw = combo.trim();
  if (!raw) return null;

  // Handle standalone "+" or modifier+"+" carefully (e.g. "+" or "Ctrl++")
  if (raw === '+') {
    return { ctrl: false, alt: false, shift: false, meta: false, key: '+' };
  }

  let ctrl = false;
  let alt = false;
  let shift = false;
  let meta = false;
  let keyToken: string | null = null;

  // Split by '+' while preserving trailing '+' as the key token
  const endsWithPlus = raw.endsWith('++');
  const working = endsWithPlus ? raw.slice(0, -1) : raw;
  const parts = working
    .split('+')
    .map((p) => p.trim())
    .filter((p) => p.length > 0);

  if (endsWithPlus) {
    parts.push('+');
  }

  for (let i = 0; i < parts.length; i += 1) {
    const part = parts[i];
    const lower = part.toLowerCase();
    const isLast = i === parts.length - 1;
    if (!isLast && (lower === 'ctrl' || lower === 'control' || lower === 'cmdorctrl' || lower === 'mod')) {
      ctrl = true;
    } else if (!isLast && (lower === 'meta' || lower === 'cmd' || lower === 'command')) {
      meta = true;
      ctrl = true; // Cross-platform Ctrl/Cmd equivalence
    } else if (!isLast && (lower === 'alt' || lower === 'option')) {
      alt = true;
    } else if (!isLast && lower === 'shift') {
      shift = true;
    } else {
      keyToken = normalizeKeyToken(part);
    }
  }

  if (!keyToken) return null;
  return { ctrl, alt, shift, meta, key: keyToken };
}

export function normalizeComboString(combo: string | null | undefined): string | null {
  const parsed = parseKeyCombo(combo);
  return parsed ? serializeParsedCombo(parsed) : null;
}

/**
 * Extracts a canonical shortcut combo from a live DOM `KeyboardEvent`.
 * Returns null if the user only pressed a modifier key (Ctrl, Shift, Alt, Meta).
 */
export function keyboardEventToCombo(event: {
  key: string;
  code?: string;
  ctrlKey?: boolean;
  altKey?: boolean;
  shiftKey?: boolean;
  metaKey?: boolean;
}): string | null {
  if (MODIFIER_ONLY_KEYS.has(event.key)) return null;
  const key = normalizeKeyToken(event.key, event.code);
  if (!key) return null;

  // On US keyboards pressing "+" requires Shift+Equal; normalize un-modified "+" so Shift is not double-counted
  const isImplicitShiftChar =
    key === '+' && !event.ctrlKey && !event.altKey && !event.metaKey;

  return serializeParsedCombo({
    ctrl: Boolean(event.ctrlKey || event.metaKey),
    alt: Boolean(event.altKey),
    shift: isImplicitShiftChar ? false : Boolean(event.shiftKey),
    meta: false,
    key,
  });
}

export function matchesKeyboardEvent(
  combo: string,
  event: {
    key: string;
    code?: string;
    ctrlKey?: boolean;
    altKey?: boolean;
    shiftKey?: boolean;
    metaKey?: boolean;
  }
): boolean {
  const target = normalizeComboString(combo);
  if (!target) return false;
  const actual = keyboardEventToCombo(event);
  if (!actual) return false;
  return actual === target;
}

export function isProtectedSystemCombo(combo: string): boolean {
  const normalized = normalizeComboString(combo);
  if (!normalized) return true;
  return PROTECTED_SYSTEM_COMBOS.has(normalized);
}

/**
 * Formats a canonical combo into clean, compact desktop keycap tokens for display in tooltips and Settings.
 */
export function formatComboForDisplay(combo: string | null | undefined): string {
  if (!combo) return '—';
  const parsed = parseKeyCombo(combo);
  if (!parsed) return combo;

  const tokens: string[] = [];
  if (parsed.ctrl) tokens.push('Ctrl');
  if (parsed.alt) tokens.push('Alt');
  if (parsed.shift) tokens.push('Shift');

  const keyDisplayMap: Record<string, string> = {
    Escape: 'Esc',
    Space: 'Space',
    ArrowLeft: '←',
    ArrowRight: '→',
    ArrowUp: '↑',
    ArrowDown: '↓',
    Home: 'Home',
    End: 'End',
  };
  tokens.push(keyDisplayMap[parsed.key] ?? parsed.key);
  return tokens.join(' + ');
}

/**
 * Determines whether two scopes can be active simultaneously (meaning assigning the same
 * key to both scopes would cause a conflict).
 *
 * Notice:
 * - `academy_video` intentionally shadows `gameplay` ONLY while the video player has focus,
 *   so `Space` is valid in both `gameplay` (GameClock) and `academy_video` (Video Play/Pause).
 * - `world_viewport` and `virtual_build` can be active at the same time (Virtual Studio in Build Mode).
 * - `project_workspace`, `ai_panel`, and `academy_video` are mutually exclusive windows,
 *   while `gameplay` and `global` overlap with them unless explicitly contextualized.
 */
export function doScopesConflict(a: ShortcutScope, b: ShortcutScope): boolean {
  if (a === b) return true;

  // Global overlaps with everything
  if (a === 'global' || b === 'global') return true;

  // Academy video focus explicitly preempts gameplay Space/arrows cleanly
  if (
    (a === 'academy_video' && b === 'gameplay') ||
    (a === 'gameplay' && b === 'academy_video')
  ) {
    return false;
  }

  // Gameplay overlaps with world_viewport, virtual_build, project_workspace, ai_panel, searchable_panel
  if (a === 'gameplay' || b === 'gameplay') {
    return true;
  }

  // Virtual build mode runs on top of the world viewport
  if (
    (a === 'world_viewport' && b === 'virtual_build') ||
    (a === 'virtual_build' && b === 'world_viewport')
  ) {
    return true;
  }

  // Searchable panels include ai_panel, virtual_build (catalog), and Guide
  if (
    (a === 'searchable_panel' && (b === 'ai_panel' || b === 'virtual_build')) ||
    (b === 'searchable_panel' && (a === 'ai_panel' || a === 'virtual_build'))
  ) {
    return true;
  }

  // Separate windows/modes (world_viewport vs project_workspace vs ai_panel vs academy_video) do not conflict
  return false;
}
