import {
  DEFAULT_LOCALE,
  detectSystemLocale,
  getDefaultCurrencyForLocale,
  isSupportedCurrency,
  normalizeCurrency,
  normalizeLocale,
  setActiveCurrency,
} from '../../i18n';
import type { CurrencyCode, SupportedLocale } from '../../i18n/types';
import type { SimSpeed } from '../../types/game';
import {
  ACTIVE_THEME_ID,
  applyThemePrototypeToDom,
  resolveThemePrototypeId,
  type ThemePrototypeId,
} from '../../theme/designTokens';
import {
  normalizeShortcutOverrides,
  type ShortcutOverridesMap,
} from '../shortcuts';

export const APP_SETTINGS_STORAGE_KEY = 'ai_factory_app_settings_v1';
export const APP_DISPLAY_VERSION = '1.4.0';

export type WindowDisplayMode = 'windowed' | 'fullscreen' | 'borderless';
export type DisplayResolutionId = 'auto' | '1280x720' | '1366x860' | '1600x900' | '1920x1080';
export type GraphicsQualityPreset = 'low' | 'medium' | 'high';
export type ShadowQualityLevel = 'off' | 'soft' | 'high';
export type EffectsQualityLevel = 'minimal' | 'standard' | 'full';
export type AmbientDensityLevel = 'low' | 'standard' | 'lively';
export type FpsLimitOption = 30 | 60 | 0;

export interface AppSettings {
  // Display
  windowMode: WindowDisplayMode;
  resolution: DisplayResolutionId;
  uiScale: 0.9 | 1 | 1.1;
  uiTheme: ThemePrototypeId;

  // Graphics
  qualityPreset: GraphicsQualityPreset;
  shadowQuality: ShadowQualityLevel;
  effectsQuality: EffectsQualityLevel;
  antiAliasing: boolean;
  fpsLimit: FpsLimitOption;
  ambientDensity: AmbientDensityLevel;

  // Audio
  masterVolume: number; // 0..1
  musicVolume: number; // 0..1
  sfxVolume: number; // 0..1
  ambientVolume: number; // 0..1
  uiVolume: number; // 0..1
  muted: boolean;

  // Language & Currency (stored independently)
  locale: SupportedLocale;
  currency: CurrencyCode;
  localeManuallySelected: boolean;
  currencyManuallySelected: boolean;

  // Gameplay & Accessibility
  cameraSensitivity: number; // 0.6..1.8
  defaultSimSpeed: Extract<SimSpeed, 0.5 | 1 | 2>;
  autosaveIntervalSec: 0 | 60 | 180 | 300;
  highReadabilityText: boolean;
  reducedMotion: boolean;

  // Controls & Keyboard Shortcuts (custom overrides; empty object = defaults)
  keyboardShortcuts: ShortcutOverridesMap;
}

export const DEFAULT_APP_SETTINGS: AppSettings = {
  windowMode: 'windowed',
  resolution: 'auto',
  uiScale: 1,
  uiTheme: ACTIVE_THEME_ID,

  qualityPreset: 'high',
  shadowQuality: 'high',
  effectsQuality: 'full',
  antiAliasing: true,
  fpsLimit: 60,
  ambientDensity: 'standard',

  masterVolume: 0.85,
  musicVolume: 0.55,
  sfxVolume: 0.8,
  ambientVolume: 0.5,
  uiVolume: 0.78,
  muted: false,

  locale: DEFAULT_LOCALE,
  currency: getDefaultCurrencyForLocale(DEFAULT_LOCALE),
  localeManuallySelected: false,
  currencyManuallySelected: false,

  cameraSensitivity: 1.0,
  defaultSimSpeed: 1,
  autosaveIntervalSec: 180,
  highReadabilityText: false,
  reducedMotion: false,

  keyboardShortcuts: {},
};

export interface DesktopSettingsBridge {
  readSettings: () => string | null;
  writeSettings: (json: string) => boolean;
  applyDisplay?: (opts: {
    windowMode: WindowDisplayMode;
    resolution: DisplayResolutionId;
  }) => Promise<{ ok: boolean }>;
  quitApp?: () => void;
}

declare global {
  interface Window {
    desktopSettings?: DesktopSettingsBridge;
  }
}

function clamp01(val: unknown, fallback: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.max(0, Math.min(1, Math.round(val * 100) / 100));
}

export function normalizeAppSettings(raw: unknown): AppSettings {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_APP_SETTINGS };
  const p = raw as Partial<AppSettings> & { locale?: unknown; currency?: unknown };
  const windowMode: WindowDisplayMode =
    p.windowMode === 'fullscreen' || p.windowMode === 'borderless' || p.windowMode === 'windowed'
      ? p.windowMode
      : DEFAULT_APP_SETTINGS.windowMode;
  const resolution: DisplayResolutionId =
    p.resolution === '1280x720' ||
    p.resolution === '1366x860' ||
    p.resolution === '1600x900' ||
    p.resolution === '1920x1080' ||
    p.resolution === 'auto'
      ? p.resolution
      : DEFAULT_APP_SETTINGS.resolution;
  const uiScale: 0.9 | 1 | 1.1 =
    p.uiScale === 0.9 || p.uiScale === 1.1 || p.uiScale === 1 ? p.uiScale : 1;
  const uiTheme: ThemePrototypeId = resolveThemePrototypeId(p.uiTheme);
  const qualityPreset: GraphicsQualityPreset =
    p.qualityPreset === 'low' || p.qualityPreset === 'medium' || p.qualityPreset === 'high'
      ? p.qualityPreset
      : 'high';
  const shadowQuality: ShadowQualityLevel =
    p.shadowQuality === 'off' || p.shadowQuality === 'soft' || p.shadowQuality === 'high'
      ? p.shadowQuality
      : 'high';
  const effectsQuality: EffectsQualityLevel =
    p.effectsQuality === 'minimal' || p.effectsQuality === 'standard' || p.effectsQuality === 'full'
      ? p.effectsQuality
      : 'full';
  const ambientDensity: AmbientDensityLevel =
    p.ambientDensity === 'low' || p.ambientDensity === 'standard' || p.ambientDensity === 'lively'
      ? p.ambientDensity
      : 'standard';
  const fpsLimit: FpsLimitOption =
    p.fpsLimit === 30 || p.fpsLimit === 60 || p.fpsLimit === 0 ? p.fpsLimit : 60;
  const locale: SupportedLocale = normalizeLocale(p.locale, DEFAULT_LOCALE);
  const defaultCurrencyForLoc = getDefaultCurrencyForLocale(locale);
  const hasExplicitValidCurrency = isSupportedCurrency(p.currency);
  const currency: CurrencyCode = hasExplicitValidCurrency
    ? normalizeCurrency(p.currency, defaultCurrencyForLoc)
    : defaultCurrencyForLoc;
  const localeManuallySelected =
    typeof p.localeManuallySelected === 'boolean'
      ? p.localeManuallySelected
      : typeof p.locale === 'string';
  const currencyManuallySelected =
    typeof p.currencyManuallySelected === 'boolean'
      ? p.currencyManuallySelected
      : hasExplicitValidCurrency && currency !== defaultCurrencyForLoc;
  const cameraSensitivity =
    typeof p.cameraSensitivity === 'number' && Number.isFinite(p.cameraSensitivity)
      ? Math.max(0.6, Math.min(1.8, Math.round(p.cameraSensitivity * 10) / 10))
      : 1.0;
  const defaultSimSpeed: Extract<SimSpeed, 0.5 | 1 | 2> =
    p.defaultSimSpeed === 0.5 || p.defaultSimSpeed === 2 ? p.defaultSimSpeed : 1;
  const autosaveIntervalSec: 0 | 60 | 180 | 300 =
    p.autosaveIntervalSec === 0 ||
    p.autosaveIntervalSec === 60 ||
    p.autosaveIntervalSec === 180 ||
    p.autosaveIntervalSec === 300
      ? p.autosaveIntervalSec
      : 180;

  return {
    windowMode,
    resolution,
    uiScale,
    uiTheme,
    qualityPreset,
    shadowQuality,
    effectsQuality,
    antiAliasing: typeof p.antiAliasing === 'boolean' ? p.antiAliasing : true,
    fpsLimit,
    ambientDensity,
    masterVolume: clamp01(p.masterVolume, DEFAULT_APP_SETTINGS.masterVolume),
    musicVolume: clamp01(p.musicVolume, DEFAULT_APP_SETTINGS.musicVolume),
    sfxVolume: clamp01(p.sfxVolume, DEFAULT_APP_SETTINGS.sfxVolume),
    ambientVolume: clamp01(p.ambientVolume, DEFAULT_APP_SETTINGS.ambientVolume),
    uiVolume: clamp01(p.uiVolume, DEFAULT_APP_SETTINGS.uiVolume),
    muted: typeof p.muted === 'boolean' ? p.muted : false,
    locale,
    currency,
    localeManuallySelected,
    currencyManuallySelected,
    cameraSensitivity,
    defaultSimSpeed,
    autosaveIntervalSec,
    highReadabilityText: Boolean(p.highReadabilityText),
    reducedMotion: Boolean(p.reducedMotion),
    keyboardShortcuts: normalizeShortcutOverrides(p.keyboardShortcuts),
  };
}

export function applyQualityPreset(
  current: AppSettings,
  preset: GraphicsQualityPreset
): AppSettings {
  if (preset === 'low') {
    return {
      ...current,
      qualityPreset: 'low',
      shadowQuality: 'off',
      effectsQuality: 'minimal',
      antiAliasing: false,
      ambientDensity: 'low',
    };
  }
  if (preset === 'medium') {
    return {
      ...current,
      qualityPreset: 'medium',
      shadowQuality: 'soft',
      effectsQuality: 'standard',
      antiAliasing: true,
      ambientDensity: 'standard',
    };
  }
  return {
    ...current,
    qualityPreset: 'high',
    shadowQuality: 'high',
    effectsQuality: 'full',
    antiAliasing: true,
    ambientDensity: 'lively',
  };
}

export function getAmbientPopulationForDensity(density: AmbientDensityLevel): {
  maxVehicles: number;
  maxPedestrians: number;
} {
  if (density === 'low') return { maxVehicles: 8, maxPedestrians: 14 };
  if (density === 'lively') return { maxVehicles: 19, maxPedestrians: 40 };
  return { maxVehicles: 15, maxPedestrians: 30 };
}

type SettingsListener = (settings: AppSettings) => void;
const listeners = new Set<SettingsListener>();
let cachedSettings: AppSettings | null = null;

export function createFirstLaunchAppSettings(
  systemLocales?: readonly string[] | null
): AppSettings {
  const detectedLocale = detectSystemLocale(systemLocales, DEFAULT_LOCALE);
  return {
    ...DEFAULT_APP_SETTINGS,
    locale: detectedLocale,
    currency: getDefaultCurrencyForLocale(detectedLocale),
    localeManuallySelected: false,
    currencyManuallySelected: false,
  };
}

export function resetCachedAppSettings(): void {
  cachedSettings = null;
}

export function loadAppSettings(): AppSettings {
  if (typeof window === 'undefined') {
    cachedSettings = { ...DEFAULT_APP_SETTINGS };
    setActiveCurrency(cachedSettings.currency);
    return cachedSettings;
  }
  try {
    const desktopRaw = window.desktopSettings?.readSettings?.();
    if (desktopRaw) {
      cachedSettings = normalizeAppSettings(JSON.parse(desktopRaw));
      setActiveCurrency(cachedSettings.currency);
      return cachedSettings;
    }
  } catch {
    // Fallback cleanly to localStorage
  }
  try {
    const raw = window.localStorage?.getItem(APP_SETTINGS_STORAGE_KEY);
    if (raw) {
      cachedSettings = normalizeAppSettings(JSON.parse(raw));
      setActiveCurrency(cachedSettings.currency);
      return cachedSettings;
    }
  } catch {
    // Fallback cleanly to first-launch detection
  }
  cachedSettings = createFirstLaunchAppSettings();
  setActiveCurrency(cachedSettings.currency);
  return cachedSettings;
}

export function getAppSettings(): AppSettings {
  if (!cachedSettings) {
    return loadAppSettings();
  }
  return cachedSettings;
}

export function saveAppSettings(next: AppSettings): AppSettings {
  const normalized = normalizeAppSettings(next);
  cachedSettings = normalized;
  setActiveCurrency(normalized.currency);
  const serialized = JSON.stringify(normalized, null, 2);
  if (typeof window !== 'undefined') {
    try {
      window.desktopSettings?.writeSettings?.(serialized);
    } catch {
      // Ignore desktop write fallback
    }
    try {
      window.localStorage?.setItem(APP_SETTINGS_STORAGE_KEY, serialized);
    } catch {
      // Ignore quota / private mode
    }
    applyAppSettingsToDom(normalized);
  }
  listeners.forEach((fn) => {
    try {
      fn(normalized);
    } catch {
      // Isolate listener errors
    }
  });
  return normalized;
}

export function subscribeAppSettings(listener: SettingsListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function applyAppSettingsToDom(settings: AppSettings): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.lang = settings.locale;
  root.style.setProperty('--ui-scale', String(settings.uiScale));
  root.style.fontSize = `${Math.round(16 * settings.uiScale)}px`;
  root.classList.toggle('high-readability', settings.highReadabilityText);
  root.classList.toggle('reduced-motion', settings.reducedMotion);
  applyThemePrototypeToDom(settings.uiTheme);
}

export async function applyDisplaySettingsToHost(settings: AppSettings): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  if (window.desktopSettings?.applyDisplay) {
    try {
      const res = await window.desktopSettings.applyDisplay({
        windowMode: settings.windowMode,
        resolution: settings.resolution,
      });
      return Boolean(res?.ok);
    } catch {
      return false;
    }
  }
  // Browser Fullscreen API integration
  try {
    if (settings.windowMode === 'fullscreen' || settings.windowMode === 'borderless') {
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      }
    } else if (document.fullscreenElement && document.exitFullscreen) {
      await document.exitFullscreen();
    }
    return true;
  } catch {
    return false;
  }
}
