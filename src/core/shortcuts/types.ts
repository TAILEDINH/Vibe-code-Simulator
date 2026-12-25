export type ShortcutCategory =
  | 'general'
  | 'game_clock'
  | 'world_navigation'
  | 'project_workflow'
  | 'ai_management'
  | 'academy'
  | 'contextual';

export type ShortcutScope =
  | 'global'
  | 'gameplay'
  | 'world_viewport'
  | 'virtual_build'
  | 'project_workspace'
  | 'ai_panel'
  | 'academy_video'
  | 'searchable_panel';

export type ShortcutPlatform = 'windows' | 'macos' | 'linux' | 'web';

export type ShortcutActionId =
  // General Navigation
  | 'nav.escape'
  | 'nav.guide'
  | 'nav.settings'
  | 'nav.finance'
  | 'nav.open_jobs'
  | 'nav.open_development'
  | 'nav.open_products'
  | 'nav.open_ai'
  | 'nav.open_studio'
  | 'nav.open_academy'
  // GameClock & Simulation
  | 'clock.toggle_pause'
  | 'clock.speed_1x'
  | 'clock.speed_2x'
  | 'clock.speed_4x'
  | 'clock.speed_slow'
  // World Navigation & Camera
  | 'camera.pan_up'
  | 'camera.pan_left'
  | 'camera.pan_down'
  | 'camera.pan_right'
  | 'camera.zoom_in'
  | 'camera.zoom_out'
  | 'camera.reset'
  | 'world.switch_space'
  | 'world.toggle_build'
  // Project & Development Workflow
  | 'project.tab_ideas'
  | 'project.tab_active'
  | 'project.prev_project'
  | 'project.next_project'
  | 'project.toggle_logs'
  // AI Account & Resource Management
  | 'ai.tab_accounts'
  | 'ai.tab_catalog'
  | 'search.focus'
  // Academy & Media Playback
  | 'academy.video_toggle_play'
  | 'academy.video_seek_back'
  | 'academy.video_seek_forward'
  | 'academy.video_restart'
  | 'academy.video_toggle_mute'
  | 'academy.video_toggle_captions'
  // Other Contextual (Virtual Studio Build Mode)
  | 'build.rotate'
  | 'build.undo'
  | 'build.redo';

export interface ShortcutDefinition {
  /** Stable action identifier reusable across keyboard, mouse, touch, and future controller layers. */
  id: ShortcutActionId;
  category: ShortcutCategory;
  scope: ShortcutScope;
  /** Canonical default combo (e.g., "Space", "1", "Ctrl+,", "Alt+1", "W", "+"). */
  defaultCombo: string;
  /** Optional secondary default bindings (e.g., "=" for "+", "Ctrl+Shift+Z" for "Ctrl+Y"). */
  altDefaultCombos?: string[];
  /** Whether holding the key is safe to repeat continuously (e.g., camera pan, zoom, video seek). */
  repeatable: boolean;
  /** Whether triggering the action requires explicit player confirmation before mutating state. */
  requiresConfirmation: boolean;
  /** Whether the player may remap or disable this shortcut in Settings. */
  remappable: boolean;
  /** Whether the shortcut is allowed to fire even while focus is inside an editable text control. */
  allowInInput?: boolean;
  /** True when active broadly across gameplay/app, false when restricted to a specific panel or focus target. */
  isGlobal: boolean;
  platforms: ShortcutPlatform[];
}

/**
 * Custom shortcut overrides persisted in AppSettings.
 * - Omitted key: use defaultCombo
 * - string value: user-assigned canonical combo
 * - null value: explicitly disabled by user (only valid for remappable shortcuts)
 */
export type ShortcutOverridesMap = Partial<Record<ShortcutActionId, string | null>>;

export interface ShortcutExecutionContext {
  activeScopes: ReadonlySet<ShortcutScope>;
  /** True when the user is currently recording a replacement keybinding inside Settings. */
  isRecordingShortcut?: boolean;
}

export interface ShortcutConflict {
  conflictingActionId: ShortcutActionId;
  combo: string;
  sharedScopes: ShortcutScope[];
}

export interface ShortcutValidationResult {
  valid: boolean;
  normalizedCombo: string | null;
  reason?:
    | 'empty'
    | 'modifier_only'
    | 'protected_system_combo'
    | 'not_remappable'
    | 'conflict';
  conflict?: ShortcutConflict;
}
