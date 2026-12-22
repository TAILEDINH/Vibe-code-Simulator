import {
  doScopesConflict,
  isProtectedSystemCombo,
  normalizeComboString,
} from './keyCombo';
import type {
  ShortcutActionId,
  ShortcutCategory,
  ShortcutConflict,
  ShortcutDefinition,
  ShortcutOverridesMap,
  ShortcutPlatform,
  ShortcutValidationResult,
} from './types';

const DESKTOP_PLATFORMS: ShortcutPlatform[] = ['windows', 'macos', 'linux', 'web'];

export const SHORTCUT_CATEGORY_ORDER: ShortcutCategory[] = [
  'general',
  'game_clock',
  'world_navigation',
  'project_workflow',
  'ai_management',
  'academy',
  'contextual',
];

/**
 * Single authoritative registry of all keyboard shortcuts in Vibe Code Simulator Demo Edition.
 * Every shortcut maps to an existing game/UI action — never bypassing Demo Edition restrictions
 * and never triggering unconfirmed spending, plan purchases, AI requests, or destructive changes.
 */
export const SHORTCUT_DEFINITIONS: readonly ShortcutDefinition[] = [
  // A. General Navigation
  {
    id: 'nav.escape',
    category: 'general',
    scope: 'global',
    defaultCombo: 'Escape',
    repeatable: false,
    requiresConfirmation: false,
    remappable: false,
    allowInInput: true,
    isGlobal: true,
    platforms: DESKTOP_PLATFORMS,
  },
  {
    id: 'nav.guide',
    category: 'general',
    scope: 'global',
    defaultCombo: 'F1',
    repeatable: false,
    requiresConfirmation: false,
    remappable: true,
    allowInInput: true,
    isGlobal: true,
    platforms: DESKTOP_PLATFORMS,
  },
  {
    id: 'nav.settings',
    category: 'general',
    scope: 'global',
    defaultCombo: 'Ctrl+,',
    repeatable: false,
    requiresConfirmation: false,
    remappable: true,
    allowInInput: true,
    isGlobal: true,
    platforms: DESKTOP_PLATFORMS,
  },
  {
    id: 'nav.finance',
    category: 'general',
    scope: 'gameplay',
    defaultCombo: 'F',
    repeatable: false,
    requiresConfirmation: false,
    remappable: true,
    isGlobal: true,
    platforms: DESKTOP_PLATFORMS,
  },
  {
    id: 'nav.open_jobs',
    category: 'general',
    scope: 'gameplay',
    defaultCombo: 'Alt+1',
    repeatable: false,
    requiresConfirmation: false,
    remappable: true,
    isGlobal: true,
    platforms: DESKTOP_PLATFORMS,
  },
  {
    id: 'nav.open_development',
    category: 'general',
    scope: 'gameplay',
    defaultCombo: 'Alt+2',
    repeatable: false,
    requiresConfirmation: false,
    remappable: true,
    isGlobal: true,
    platforms: DESKTOP_PLATFORMS,
  },
  {
    id: 'nav.open_products',
    category: 'general',
    scope: 'gameplay',
    defaultCombo: 'Alt+3',
    repeatable: false,
    requiresConfirmation: false,
    remappable: true,
    isGlobal: true,
    platforms: DESKTOP_PLATFORMS,
  },
  {
    id: 'nav.open_ai',
    category: 'general',
    scope: 'gameplay',
    defaultCombo: 'Alt+4',
    repeatable: false,
    requiresConfirmation: false,
    remappable: true,
    isGlobal: true,
    platforms: DESKTOP_PLATFORMS,
  },
  {
    id: 'nav.open_studio',
    category: 'general',
    scope: 'gameplay',
    defaultCombo: 'Alt+5',
    repeatable: false,
    requiresConfirmation: false,
    remappable: true,
    isGlobal: true,
    platforms: DESKTOP_PLATFORMS,
  },
  {
    id: 'nav.open_academy',
    category: 'general',
    scope: 'gameplay',
    defaultCombo: 'Alt+6',
    repeatable: false,
    requiresConfirmation: false,
    remappable: true,
    isGlobal: true,
    platforms: DESKTOP_PLATFORMS,
  },

  // B. GameClock & Simulation Control (mandatory Space / 1 / 2 / 3)
  {
    id: 'clock.toggle_pause',
    category: 'game_clock',
    scope: 'gameplay',
    defaultCombo: 'Space',
    repeatable: false,
    requiresConfirmation: false,
    remappable: true,
    isGlobal: true,
    platforms: DESKTOP_PLATFORMS,
  },
  {
    id: 'clock.speed_1x',
    category: 'game_clock',
    scope: 'gameplay',
    defaultCombo: '1',
    repeatable: false,
    requiresConfirmation: false,
    remappable: true,
    isGlobal: true,
    platforms: DESKTOP_PLATFORMS,
  },
  {
    id: 'clock.speed_2x',
    category: 'game_clock',
    scope: 'gameplay',
    defaultCombo: '2',
    repeatable: false,
    requiresConfirmation: false,
    remappable: true,
    isGlobal: true,
    platforms: DESKTOP_PLATFORMS,
  },
  {
    id: 'clock.speed_4x',
    category: 'game_clock',
    scope: 'gameplay',
    defaultCombo: '3',
    repeatable: false,
    requiresConfirmation: false,
    remappable: true,
    isGlobal: true,
    platforms: DESKTOP_PLATFORMS,
  },
  {
    id: 'clock.speed_slow',
    category: 'game_clock',
    scope: 'gameplay',
    defaultCombo: 'Shift+1',
    repeatable: false,
    requiresConfirmation: false,
    remappable: true,
    isGlobal: true,
    platforms: DESKTOP_PLATFORMS,
  },

  // C. World Navigation & Camera Control
  {
    id: 'camera.pan_up',
    category: 'world_navigation',
    scope: 'world_viewport',
    defaultCombo: 'W',
    repeatable: true,
    requiresConfirmation: false,
    remappable: true,
    isGlobal: false,
    platforms: DESKTOP_PLATFORMS,
  },
  {
    id: 'camera.pan_left',
    category: 'world_navigation',
    scope: 'world_viewport',
    defaultCombo: 'A',
    repeatable: true,
    requiresConfirmation: false,
    remappable: true,
    isGlobal: false,
    platforms: DESKTOP_PLATFORMS,
  },
  {
    id: 'camera.pan_down',
    category: 'world_navigation',
    scope: 'world_viewport',
    defaultCombo: 'S',
    repeatable: true,
    requiresConfirmation: false,
    remappable: true,
    isGlobal: false,
    platforms: DESKTOP_PLATFORMS,
  },
  {
    id: 'camera.pan_right',
    category: 'world_navigation',
    scope: 'world_viewport',
    defaultCombo: 'D',
    repeatable: true,
    requiresConfirmation: false,
    remappable: true,
    isGlobal: false,
    platforms: DESKTOP_PLATFORMS,
  },
  {
    id: 'camera.zoom_in',
    category: 'world_navigation',
    scope: 'world_viewport',
    defaultCombo: '+',
    altDefaultCombos: ['='],
    repeatable: true,
    requiresConfirmation: false,
    remappable: true,
    isGlobal: false,
    platforms: DESKTOP_PLATFORMS,
  },
  {
    id: 'camera.zoom_out',
    category: 'world_navigation',
    scope: 'world_viewport',
    defaultCombo: '-',
    repeatable: true,
    requiresConfirmation: false,
    remappable: true,
    isGlobal: false,
    platforms: DESKTOP_PLATFORMS,
  },
  {
    id: 'camera.reset',
    category: 'world_navigation',
    scope: 'world_viewport',
    defaultCombo: '0',
    repeatable: false,
    requiresConfirmation: false,
    remappable: true,
    isGlobal: false,
    platforms: DESKTOP_PLATFORMS,
  },
  {
    id: 'world.switch_space',
    category: 'world_navigation',
    scope: 'world_viewport',
    defaultCombo: 'V',
    repeatable: false,
    requiresConfirmation: false,
    remappable: true,
    isGlobal: false,
    platforms: DESKTOP_PLATFORMS,
  },
  {
    id: 'world.toggle_build',
    category: 'world_navigation',
    scope: 'world_viewport',
    defaultCombo: 'B',
    repeatable: false,
    requiresConfirmation: false,
    remappable: true,
    isGlobal: false,
    platforms: DESKTOP_PLATFORMS,
  },

  // D. Project & Development Workflow (Contextual to Development window)
  {
    id: 'project.tab_ideas',
    category: 'project_workflow',
    scope: 'project_workspace',
    defaultCombo: '[',
    repeatable: false,
    requiresConfirmation: false,
    remappable: true,
    isGlobal: false,
    platforms: DESKTOP_PLATFORMS,
  },
  {
    id: 'project.tab_active',
    category: 'project_workflow',
    scope: 'project_workspace',
    defaultCombo: ']',
    repeatable: false,
    requiresConfirmation: false,
    remappable: true,
    isGlobal: false,
    platforms: DESKTOP_PLATFORMS,
  },
  {
    id: 'project.prev_project',
    category: 'project_workflow',
    scope: 'project_workspace',
    defaultCombo: 'Alt+ArrowUp',
    repeatable: false,
    requiresConfirmation: false,
    remappable: true,
    isGlobal: false,
    platforms: DESKTOP_PLATFORMS,
  },
  {
    id: 'project.next_project',
    category: 'project_workflow',
    scope: 'project_workspace',
    defaultCombo: 'Alt+ArrowDown',
    repeatable: false,
    requiresConfirmation: false,
    remappable: true,
    isGlobal: false,
    platforms: DESKTOP_PLATFORMS,
  },
  {
    id: 'project.toggle_logs',
    category: 'project_workflow',
    scope: 'project_workspace',
    defaultCombo: 'L',
    repeatable: false,
    requiresConfirmation: false,
    remappable: true,
    isGlobal: false,
    platforms: DESKTOP_PLATFORMS,
  },

  // E. AI Account & Resource Management + Search
  {
    id: 'ai.tab_accounts',
    category: 'ai_management',
    scope: 'ai_panel',
    defaultCombo: 'Alt+Q',
    repeatable: false,
    requiresConfirmation: false,
    remappable: true,
    isGlobal: false,
    platforms: DESKTOP_PLATFORMS,
  },
  {
    id: 'ai.tab_catalog',
    category: 'ai_management',
    scope: 'ai_panel',
    defaultCombo: 'Alt+W',
    repeatable: false,
    requiresConfirmation: false,
    remappable: true,
    isGlobal: false,
    platforms: DESKTOP_PLATFORMS,
  },
  {
    id: 'search.focus',
    category: 'ai_management',
    scope: 'searchable_panel',
    defaultCombo: 'Ctrl+F',
    altDefaultCombos: ['/'],
    repeatable: false,
    requiresConfirmation: false,
    remappable: true,
    allowInInput: true,
    isGlobal: false,
    platforms: DESKTOP_PLATFORMS,
  },

  // F. Academy & Media Playback (Contextual to focused video player)
  {
    id: 'academy.video_toggle_play',
    category: 'academy',
    scope: 'academy_video',
    defaultCombo: 'Space',
    repeatable: false,
    requiresConfirmation: false,
    remappable: true,
    isGlobal: false,
    platforms: DESKTOP_PLATFORMS,
  },
  {
    id: 'academy.video_seek_back',
    category: 'academy',
    scope: 'academy_video',
    defaultCombo: 'ArrowLeft',
    repeatable: true,
    requiresConfirmation: false,
    remappable: true,
    isGlobal: false,
    platforms: DESKTOP_PLATFORMS,
  },
  {
    id: 'academy.video_seek_forward',
    category: 'academy',
    scope: 'academy_video',
    defaultCombo: 'ArrowRight',
    repeatable: true,
    requiresConfirmation: false,
    remappable: true,
    isGlobal: false,
    platforms: DESKTOP_PLATFORMS,
  },
  {
    id: 'academy.video_restart',
    category: 'academy',
    scope: 'academy_video',
    defaultCombo: 'Home',
    repeatable: false,
    requiresConfirmation: false,
    remappable: true,
    isGlobal: false,
    platforms: DESKTOP_PLATFORMS,
  },
  {
    id: 'academy.video_toggle_mute',
    category: 'academy',
    scope: 'academy_video',
    defaultCombo: 'M',
    repeatable: false,
    requiresConfirmation: false,
    remappable: true,
    isGlobal: false,
    platforms: DESKTOP_PLATFORMS,
  },
  {
    id: 'academy.video_toggle_captions',
    category: 'academy',
    scope: 'academy_video',
    defaultCombo: 'C',
    repeatable: false,
    requiresConfirmation: false,
    remappable: true,
    isGlobal: false,
    platforms: DESKTOP_PLATFORMS,
  },

  // G. Other Contextual Actions (Virtual Studio Build Mode)
  {
    id: 'build.rotate',
    category: 'contextual',
    scope: 'virtual_build',
    defaultCombo: 'R',
    repeatable: false,
    requiresConfirmation: false,
    remappable: true,
    isGlobal: false,
    platforms: DESKTOP_PLATFORMS,
  },
  {
    id: 'build.undo',
    category: 'contextual',
    scope: 'virtual_build',
    defaultCombo: 'Ctrl+Z',
    repeatable: false,
    requiresConfirmation: false,
    remappable: false,
    isGlobal: false,
    platforms: DESKTOP_PLATFORMS,
  },
  {
    id: 'build.redo',
    category: 'contextual',
    scope: 'virtual_build',
    defaultCombo: 'Ctrl+Y',
    altDefaultCombos: ['Ctrl+Shift+Z'],
    repeatable: false,
    requiresConfirmation: false,
    remappable: false,
    isGlobal: false,
    platforms: DESKTOP_PLATFORMS,
  },
];

export const SHORTCUT_BY_ID: Record<ShortcutActionId, ShortcutDefinition> =
  SHORTCUT_DEFINITIONS.reduce((acc, def) => {
    acc[def.id] = def;
    return acc;
  }, {} as Record<ShortcutActionId, ShortcutDefinition>);

export function getEffectivePrimaryCombo(
  actionId: ShortcutActionId,
  overrides?: ShortcutOverridesMap | null
): string | null {
  const def = SHORTCUT_BY_ID[actionId];
  if (!def) return null;
  if (!def.remappable || !overrides || !(actionId in overrides)) {
    return def.defaultCombo;
  }
  const custom = overrides[actionId];
  if (custom === null) return null; // Explicitly disabled
  const normalized = normalizeComboString(custom);
  return normalized ?? def.defaultCombo;
}

export function getEffectiveCombos(
  actionId: ShortcutActionId,
  overrides?: ShortcutOverridesMap | null
): string[] {
  const def = SHORTCUT_BY_ID[actionId];
  if (!def) return [];
  if (!def.remappable || !overrides || !(actionId in overrides)) {
    return [def.defaultCombo, ...(def.altDefaultCombos ?? [])];
  }
  const custom = overrides[actionId];
  if (custom === null) return [];
  const normalized = normalizeComboString(custom);
  if (!normalized) return [def.defaultCombo, ...(def.altDefaultCombos ?? [])];
  // Keep "=" alias if user kept "+" for zoom_in
  if (normalized === def.defaultCombo && def.altDefaultCombos?.length) {
    return [normalized, ...def.altDefaultCombos];
  }
  return [normalized];
}

export function normalizeShortcutOverrides(raw: unknown): ShortcutOverridesMap {
  if (!raw || typeof raw !== 'object') return {};
  const result: ShortcutOverridesMap = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    const def = SHORTCUT_BY_ID[key as ShortcutActionId];
    if (!def || !def.remappable) continue;
    if (value === null) {
      result[def.id] = null;
      continue;
    }
    if (typeof value === 'string') {
      const normalized = normalizeComboString(value);
      if (!normalized || isProtectedSystemCombo(normalized)) continue;
      if (normalized !== def.defaultCombo) {
        result[def.id] = normalized;
      }
    }
  }
  return result;
}

export function detectShortcutConflict(
  actionId: ShortcutActionId,
  candidateCombo: string,
  overrides?: ShortcutOverridesMap | null
): ShortcutConflict | null {
  const targetDef = SHORTCUT_BY_ID[actionId];
  if (!targetDef) return null;
  const normalized = normalizeComboString(candidateCombo);
  if (!normalized) return null;

  for (const other of SHORTCUT_DEFINITIONS) {
    if (other.id === actionId) continue;
    if (!doScopesConflict(targetDef.scope, other.scope)) continue;
    const otherCombos = getEffectiveCombos(other.id, overrides);
    if (otherCombos.includes(normalized)) {
      return {
        conflictingActionId: other.id,
        combo: normalized,
        sharedScopes:
          targetDef.scope === other.scope
            ? [targetDef.scope]
            : [targetDef.scope, other.scope],
      };
    }
  }
  return null;
}

export function validateShortcutRebind(
  actionId: ShortcutActionId,
  candidateCombo: string,
  overrides?: ShortcutOverridesMap | null
): ShortcutValidationResult {
  const def = SHORTCUT_BY_ID[actionId];
  if (!def || !def.remappable) {
    return { valid: false, normalizedCombo: null, reason: 'not_remappable' };
  }
  const normalized = normalizeComboString(candidateCombo);
  if (!normalized) {
    return { valid: false, normalizedCombo: null, reason: 'modifier_only' };
  }
  if (isProtectedSystemCombo(normalized)) {
    return { valid: false, normalizedCombo: normalized, reason: 'protected_system_combo' };
  }
  const conflict = detectShortcutConflict(actionId, normalized, overrides);
  if (conflict) {
    return {
      valid: false,
      normalizedCombo: normalized,
      reason: 'conflict',
      conflict,
    };
  }
  return { valid: true, normalizedCombo: normalized };
}
