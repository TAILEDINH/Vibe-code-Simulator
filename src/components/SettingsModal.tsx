import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Accessibility,
  AlertTriangle,
  Ban,
  Coins,
  Globe,
  Keyboard,
  Monitor,
  Moon,
  RotateCcw,
  Sliders,
  Sun,
  Volume2,
  X,
} from 'lucide-react';
import {
  DEFAULT_APP_SETTINGS,
  applyDisplaySettingsToHost,
  applyQualityPreset,
  saveAppSettings,
  type AmbientDensityLevel,
  type AppSettings,
  type DisplayResolutionId,
  type EffectsQualityLevel,
  type FpsLimitOption,
  type GraphicsQualityPreset,
  type ShadowQualityLevel,
  type WindowDisplayMode,
} from '../core/settings/appSettings';
import { audioManager } from '../core/audio/audioManager';
import {
  CURRENCY_LIST,
  EXCHANGE_RATE_SNAPSHOT_META,
  getCurrencyDefinition,
  getDefaultCurrencyForLocale,
  getUi,
  interpolate,
  isVietnameseLocale,
  normalizeCurrency,
  normalizeLocale,
} from '../i18n';
import { formatCurrency, formatNumber } from '../i18n/format';
import type { CurrencyCode, SupportedLocale } from '../i18n/types';
import { LanguageSelector } from './LanguageSelector';
import {
  AVAILABLE_THEME_IDS,
  THEME_PROTOTYPES,
  applyThemePrototypeToDom,
  type ThemeId,
} from '../theme/designTokens';
import {
  SHORTCUT_BY_ID,
  SHORTCUT_CATEGORY_ORDER,
  SHORTCUT_DEFINITIONS,
  formatComboForDisplay,
  getEffectivePrimaryCombo,
  getShortcutUi,
  keyboardEventToCombo,
  shortcutManager,
  validateShortcutRebind,
  type ShortcutActionId,
} from '../core/shortcuts';

type SettingsTabId = 'display' | 'graphics' | 'audio' | 'language' | 'controls' | 'gameplay';

interface SettingsModalProps {
  open: boolean;
  settings: AppSettings;
  onClose: () => void;
  onApplied: (next: AppSettings) => void;
}

function areSettingsEqual(a: AppSettings, b: AppSettings): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

export function SettingsModal({ open, settings, onClose, onApplied }: SettingsModalProps) {
  const [tab, setTab] = useState<SettingsTabId>('display');
  const [draft, setDraft] = useState<AppSettings>(settings);
  const [confirmDiscardOpen, setConfirmDiscardOpen] = useState(false);
  const [recordingActionId, setRecordingActionId] = useState<ShortcutActionId | null>(null);
  const [shortcutFeedback, setShortcutFeedback] = useState<{
    actionId: ShortcutActionId;
    message: string;
  } | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);

  // Reversible 10s Display Confirmation state
  const [displayConfirm, setDisplayConfirm] = useState<{
    previous: AppSettings;
    applied: AppSettings;
    secondsLeft: number;
  } | null>(null);

  useEffect(() => {
    if (open) {
      setDraft(settings);
      setConfirmDiscardOpen(false);
      setRecordingActionId(null);
      setShortcutFeedback(null);
      if (contentRef.current) {
        contentRef.current.scrollTop = 0;
      }
    } else {
      setRecordingActionId(null);
      setShortcutFeedback(null);
      audioManager.setPreviewSettings(null);
    }
  }, [open, settings]);

  useEffect(() => {
    if (contentRef.current) {
      contentRef.current.scrollTop = 0;
    }
    if (tab !== 'controls') {
      setRecordingActionId(null);
      setShortcutFeedback(null);
    }
  }, [tab]);

  // Live audio bus & theme preview while adjusting inside Settings (reverts cleanly if canceled)
  useEffect(() => {
    if (!open) return;
    audioManager.setPreviewSettings(draft);
    applyThemePrototypeToDom(draft.uiTheme);
    return () => {
      audioManager.setPreviewSettings(null);
      applyThemePrototypeToDom(settings.uiTheme);
    };
  }, [open, draft, settings.uiTheme]);

  // Auto-revert countdown if display settings changed
  useEffect(() => {
    if (!displayConfirm) return;
    if (displayConfirm.secondsLeft <= 0) {
      const reverted = saveAppSettings(displayConfirm.previous);
      void applyDisplaySettingsToHost(reverted);
      setDraft(reverted);
      onApplied(reverted);
      setDisplayConfirm(null);
      return;
    }
    const timer = window.setTimeout(() => {
      setDisplayConfirm((prev) =>
        prev ? { ...prev, secondsLeft: prev.secondsLeft - 1 } : null
      );
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [displayConfirm, onApplied]);

  const ui = getUi(draft.locale);
  const s = ui.settings;
  const scUi = getShortcutUi(draft.locale);
  const isVi = isVietnameseLocale(draft.locale);
  const isDirty = useMemo(() => !areSettingsEqual(draft, settings), [draft, settings]);

  const escapeStateRef = useRef({
    recordingActionId,
    displayConfirm,
    confirmDiscardOpen,
    isDirty,
    onClose,
  });
  escapeStateRef.current = {
    recordingActionId,
    displayConfirm,
    confirmDiscardOpen,
    isDirty,
    onClose,
  };

  // Centralized Escape priority layer (400) — respects key recording, unsaved-changes guard, and display confirm
  useEffect(() => {
    if (!open) return;
    return shortcutManager.registerEscapeLayer('settings_modal', 400, () => {
      const cur = escapeStateRef.current;
      if (cur.recordingActionId) {
        setRecordingActionId(null);
        setShortcutFeedback(null);
        return true;
      }
      if (cur.displayConfirm) {
        return true;
      }
      if (cur.confirmDiscardOpen) {
        setConfirmDiscardOpen(false);
        return true;
      }
      if (cur.isDirty) {
        audioManager.playUi('ui_click');
        setConfirmDiscardOpen(true);
      } else {
        audioManager.playUi('ui_panel_close');
        audioManager.setPreviewSettings(null);
        cur.onClose();
      }
      return true;
    });
  }, [open]);

  // Safe key capture listener while rebinding a shortcut
  useEffect(() => {
    if (!open || !recordingActionId) {
      shortcutManager.setRecordingShortcut(false);
      return;
    }
    shortcutManager.setRecordingShortcut(true);

    const onCaptureKey = (e: KeyboardEvent) => {
      if (e.isComposing) return;
      if (e.key === 'Shift' || e.key === 'Control' || e.key === 'Alt' || e.key === 'Meta') {
        return;
      }
      e.preventDefault();
      e.stopPropagation();

      if (e.key === 'Escape') {
        setRecordingActionId(null);
        setShortcutFeedback(null);
        return;
      }

      const candidate = keyboardEventToCombo(e);
      if (!candidate) return;

      const validation = validateShortcutRebind(
        recordingActionId,
        candidate,
        draft.keyboardShortcuts
      );

      if (!validation.valid || !validation.normalizedCombo) {
        audioManager.playUi('ui_error');
        const localized = getShortcutUi(draft.locale);
        const message =
          validation.reason === 'conflict' && validation.conflict
            ? interpolate(localized.conflictWarning, {
                action: localized.actions[validation.conflict.conflictingActionId],
              })
            : localized.protectedWarning;
        setShortcutFeedback({ actionId: recordingActionId, message });
        setRecordingActionId(null);
        return;
      }

      const def = SHORTCUT_BY_ID[recordingActionId];
      const nextCombo = validation.normalizedCombo;
      audioManager.playUi('ui_confirm');
      setDraft((prev) => {
        const nextMap = { ...(prev.keyboardShortcuts ?? {}) };
        if (def && nextCombo === def.defaultCombo) {
          delete nextMap[recordingActionId];
        } else {
          nextMap[recordingActionId] = nextCombo;
        }
        return { ...prev, keyboardShortcuts: nextMap };
      });
      setShortcutFeedback(null);
      setRecordingActionId(null);
    };

    window.addEventListener('keydown', onCaptureKey, true);
    return () => {
      window.removeEventListener('keydown', onCaptureKey, true);
      shortcutManager.setRecordingShortcut(false);
    };
  }, [open, recordingActionId, draft.keyboardShortcuts, draft.locale]);

  if (!open) return null;

  const isElectronDesktop =
    typeof window !== 'undefined' && Boolean(window.desktopSettings?.applyDisplay);

  const suggestedCurrency = getDefaultCurrencyForLocale(draft.locale);
  const activeCurrencyDef = getCurrencyDefinition(draft.currency);

  const handleRequestClose = () => {
    if (isDirty) {
      audioManager.playUi('ui_click');
      setConfirmDiscardOpen(true);
    } else {
      audioManager.playUi('ui_panel_close');
      audioManager.setPreviewSettings(null);
      onClose();
    }
  };

  const handleApply = async () => {
    const displayChanged =
      draft.windowMode !== settings.windowMode || draft.resolution !== settings.resolution;
    const prevSnapshot = { ...settings };
    const saved = saveAppSettings(draft);
    audioManager.setPreviewSettings(null);
    onApplied(saved);
    if (displayChanged) {
      await applyDisplaySettingsToHost(saved);
      setDisplayConfirm({
        previous: prevSnapshot,
        applied: saved,
        secondsLeft: 10,
      });
    } else {
      audioManager.playUi('ui_confirm');
    }
  };

  const handleRestoreDefaults = () => {
    audioManager.playUi('ui_click');
    setDraft({
      ...DEFAULT_APP_SETTINGS,
      locale: draft.locale,
      currency: getDefaultCurrencyForLocale(draft.locale),
      localeManuallySelected: draft.localeManuallySelected,
      currencyManuallySelected: false,
    });
  };

  const handleLanguageChange = (nextLocaleRaw: string) => {
    const nextLocale: SupportedLocale = normalizeLocale(nextLocaleRaw);
    setDraft((prev) => ({
      ...prev,
      locale: nextLocale,
      localeManuallySelected: true,
    }));
  };

  const handleCurrencyChange = (nextCurrencyRaw: string) => {
    const nextCurrency: CurrencyCode = normalizeCurrency(nextCurrencyRaw);
    setDraft((prev) => ({
      ...prev,
      currency: nextCurrency,
      currencyManuallySelected: true,
    }));
  };

  const tabs: Array<{ id: SettingsTabId; label: string; icon: React.ReactNode }> = [
    { id: 'display', label: s.tabDisplay, icon: <Monitor size={15} /> },
    { id: 'graphics', label: s.tabGraphics, icon: <Sliders size={15} /> },
    { id: 'audio', label: s.tabAudio, icon: <Volume2 size={15} /> },
    { id: 'language', label: s.tabLanguage, icon: <Globe size={15} /> },
    { id: 'controls', label: s.tabControls, icon: <Keyboard size={15} /> },
    { id: 'gameplay', label: s.tabGameplay, icon: <Accessibility size={15} /> },
  ];

  const rateFormatted = formatNumber(activeCurrencyDef.ratePerUsd, draft.locale, {
    maximumFractionDigits: activeCurrencyDef.isZeroDecimal ? 2 : 4,
  });

  return (
    <div
      className="menu-overlay-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={s.title}
      data-testid="settings-modal"
    >
      <div className="menu-dialog-shell menu-dialog-wide settings-dialog-shell">
        <header className="menu-dialog-header">
          <div>
            <h2 className="menu-dialog-title">{s.title}</h2>
            <p className="menu-dialog-subtitle">{s.subtitle}</p>
          </div>
          <button
            type="button"
            className="menu-icon-close"
            onClick={handleRequestClose}
            aria-label={ui.common.close}
          >
            <X size={16} />
          </button>
        </header>

        <div className="settings-layout">
          <nav className="settings-nav" aria-label={s.title}>
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                className={`settings-nav-btn ${tab === t.id ? 'active' : ''}`}
                data-testid={`settings-tab-${t.id}`}
                onClick={() => {
                  audioManager.playUi('ui_tab');
                  setTab(t.id);
                }}
              >
                {t.icon}
                <span>{t.label}</span>
              </button>
            ))}
          </nav>

          <div
            ref={contentRef}
            className="settings-content"
            data-testid="settings-content"
            role="region"
            aria-label={tabs.find((t) => t.id === tab)?.label ?? s.title}
            tabIndex={0}
          >
            {tab === 'display' && (
              <div className="settings-section">
                <div className="settings-row">
                  <div>
                    <div className="settings-row-title">{s.windowModeTitle}</div>
                    <div className="settings-row-desc">
                      {isElectronDesktop ? s.windowModeDesc : s.windowModeDesc}
                    </div>
                  </div>
                  <div className="menu-segmented">
                    {(
                      [
                        ['windowed', s.windowed],
                        ['borderless', s.borderless],
                        ['fullscreen', s.fullscreen],
                      ] as Array<[WindowDisplayMode, string]>
                    ).map(([val, label]) => (
                      <button
                        key={val}
                        type="button"
                        className={draft.windowMode === val ? 'active' : ''}
                        onClick={() => setDraft((d) => ({ ...d, windowMode: val }))}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="settings-row">
                  <div>
                    <div className="settings-row-title">{s.resolutionTitle}</div>
                    <div className="settings-row-desc">{s.resolutionDesc}</div>
                  </div>
                  <select
                    className="menu-text-input"
                    style={{ width: 210 }}
                    value={draft.resolution}
                    onChange={(e) =>
                      setDraft((d) => ({
                        ...d,
                        resolution: e.target.value as DisplayResolutionId,
                      }))
                    }
                  >
                    <option value="auto">{s.resolutionAuto}</option>
                    <option value="1280x720">1280 × 720 (HD)</option>
                    <option value="1366x860">1366 × 860 (Studio)</option>
                    <option value="1600x900">1600 × 900 (HD+)</option>
                    <option value="1920x1080">1920 × 1080 (Full HD)</option>
                  </select>
                </div>

                <div className="settings-row">
                  <div>
                    <div className="settings-row-title">{s.uiScaleTitle}</div>
                    <div className="settings-row-desc">{s.uiScaleDesc}</div>
                  </div>
                  <div className="menu-segmented">
                    {([0.9, 1, 1.1] as const).map((sc) => (
                      <button
                        key={sc}
                        type="button"
                        className={draft.uiScale === sc ? 'active' : ''}
                        onClick={() => setDraft((d) => ({ ...d, uiScale: sc }))}
                      >
                        {Math.round(sc * 100)}%
                      </button>
                    ))}
                  </div>
                </div>

                <div className="settings-row" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 10 }}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 12,
                      flexWrap: 'wrap',
                    }}
                  >
                    <div>
                      <div className="settings-row-title">{s.uiThemeTitle}</div>
                      <div className="settings-row-desc">{s.uiThemeDesc}</div>
                    </div>
                    <div className="menu-segmented" role="group" aria-label={s.uiThemeTitle}>
                      {AVAILABLE_THEME_IDS.map((id: ThemeId) => (
                        <button
                          key={id}
                          type="button"
                          data-testid={`settings-theme-seg-${id}`}
                          className={draft.uiTheme === id ? 'active' : ''}
                          onClick={() => setDraft((d) => ({ ...d, uiTheme: id }))}
                          style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                        >
                          {id === 'light' ? <Sun size={13} /> : <Moon size={13} />}
                          <span>{id === 'light' ? s.themeLight : s.themeDark}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                      gap: 10,
                    }}
                  >
                    {AVAILABLE_THEME_IDS.map((id: ThemeId) => {
                      const spec = THEME_PROTOTYPES[id];
                      const active = draft.uiTheme === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          data-testid={`settings-theme-${id}`}
                          onClick={() => setDraft((d) => ({ ...d, uiTheme: id }))}
                          style={{
                            textAlign: 'left',
                            padding: 11,
                            borderRadius: 11,
                            cursor: 'pointer',
                            background: spec.tokens.surfacePanel,
                            border: active
                              ? `2px solid ${spec.tokens.borderSelected}`
                              : `1px solid ${spec.tokens.borderDefault}`,
                            color: spec.tokens.textPrimary,
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 8,
                            boxShadow: 'none',
                            transition: 'border-color 140ms ease',
                          }}
                        >
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: 6,
                            }}
                          >
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 6,
                                fontSize: 12.5,
                                fontWeight: 700,
                                color: spec.tokens.textPrimary,
                              }}
                            >
                              {id === 'light' ? <Sun size={13} /> : <Moon size={13} />}
                              <span>{isVi ? spec.nameVi : spec.name}</span>
                            </span>
                            <span
                              style={{
                                width: 12,
                                height: 12,
                                borderRadius: 999,
                                background: spec.tokens.primaryGradient,
                                border: `1px solid ${spec.tokens.primaryBorder}`,
                                flexShrink: 0,
                              }}
                            />
                          </div>
                          <div style={{ display: 'flex', gap: 4 }}>
                            {[
                              spec.tokens.bgApp,
                              spec.tokens.surfacePanel,
                              spec.tokens.surfaceSecondary,
                              spec.tokens.surfaceElevated,
                              spec.tokens.primaryGradient,
                            ].map((fill, idx) => (
                              <span
                                key={idx}
                                style={{
                                  flex: 1,
                                  height: 12,
                                  borderRadius: 4,
                                  background: fill,
                                  border: `1px solid ${spec.tokens.borderSubtle}`,
                                }}
                              />
                            ))}
                          </div>
                          <div
                            style={{
                              fontSize: 11,
                              lineHeight: 1.35,
                              color: spec.tokens.textSecondary,
                            }}
                          >
                            {isVi ? spec.subtitleVi : spec.subtitle}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {tab === 'graphics' && (
              <div className="settings-section">
                <div className="settings-row">
                  <div>
                    <div className="settings-row-title">{s.qualityPresetTitle}</div>
                    <div className="settings-row-desc">{s.qualityPresetDesc}</div>
                  </div>
                  <div className="menu-segmented">
                    {(
                      [
                        ['low', s.presetLow],
                        ['medium', s.presetMedium],
                        ['high', s.presetHigh],
                      ] as Array<[GraphicsQualityPreset, string]>
                    ).map(([preset, label]) => (
                      <button
                        key={preset}
                        type="button"
                        className={draft.qualityPreset === preset ? 'active' : ''}
                        onClick={() => setDraft((d) => applyQualityPreset(d, preset))}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="settings-row">
                  <div>
                    <div className="settings-row-title">{s.shadowTitle}</div>
                    <div className="settings-row-desc">{s.shadowDesc}</div>
                  </div>
                  <div className="menu-segmented">
                    {(
                      [
                        ['off', ui.common.off],
                        ['soft', s.shadowSoft],
                        ['high', s.presetHigh],
                      ] as Array<[ShadowQualityLevel, string]>
                    ).map(([val, label]) => (
                      <button
                        key={val}
                        type="button"
                        className={draft.shadowQuality === val ? 'active' : ''}
                        onClick={() => setDraft((d) => ({ ...d, shadowQuality: val }))}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="settings-row">
                  <div>
                    <div className="settings-row-title">{s.effectsTitle}</div>
                    <div className="settings-row-desc">{s.effectsDesc}</div>
                  </div>
                  <div className="menu-segmented">
                    {(
                      [
                        ['minimal', s.effectsMinimal],
                        ['standard', s.effectsStandard],
                        ['full', s.effectsFull],
                      ] as Array<[EffectsQualityLevel, string]>
                    ).map(([val, label]) => (
                      <button
                        key={val}
                        type="button"
                        className={draft.effectsQuality === val ? 'active' : ''}
                        onClick={() => setDraft((d) => ({ ...d, effectsQuality: val }))}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="settings-row">
                  <div>
                    <div className="settings-row-title">{s.aaTitle}</div>
                    <div className="settings-row-desc">{s.aaDesc}</div>
                  </div>
                  <button
                    type="button"
                    className={`menu-toggle-btn ${draft.antiAliasing ? 'on' : ''}`}
                    onClick={() => setDraft((d) => ({ ...d, antiAliasing: !d.antiAliasing }))}
                  >
                    {draft.antiAliasing ? ui.common.on : ui.common.off}
                  </button>
                </div>

                <div className="settings-row">
                  <div>
                    <div className="settings-row-title">{s.fpsTitle}</div>
                    <div className="settings-row-desc">{s.fpsDesc}</div>
                  </div>
                  <div className="menu-segmented">
                    {(
                      [
                        [30, '30 FPS'],
                        [60, '60 FPS'],
                        [0, ui.common.unlimited],
                      ] as Array<[FpsLimitOption, string]>
                    ).map(([val, label]) => (
                      <button
                        key={val}
                        type="button"
                        className={draft.fpsLimit === val ? 'active' : ''}
                        onClick={() => setDraft((d) => ({ ...d, fpsLimit: val }))}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="settings-row">
                  <div>
                    <div className="settings-row-title">{s.trafficTitle}</div>
                    <div className="settings-row-desc">{s.trafficDesc}</div>
                  </div>
                  <div className="menu-segmented">
                    {(
                      [
                        ['low', s.trafficLow],
                        ['standard', s.trafficStandard],
                        ['lively', s.trafficLively],
                      ] as Array<[AmbientDensityLevel, string]>
                    ).map(([val, label]) => (
                      <button
                        key={val}
                        type="button"
                        className={draft.ambientDensity === val ? 'active' : ''}
                        onClick={() => setDraft((d) => ({ ...d, ambientDensity: val }))}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {tab === 'audio' && (
              <div className="settings-section">
                <div className="settings-row">
                  <div>
                    <div className="settings-row-title">{s.muteAllTitle}</div>
                    <div className="settings-row-desc">{s.muteAllDesc}</div>
                  </div>
                  <button
                    type="button"
                    data-testid="settings-audio-mute-btn"
                    className={`menu-toggle-btn ${draft.muted ? 'on' : ''}`}
                    onClick={() => {
                      setDraft((d) => ({ ...d, muted: !d.muted }));
                    }}
                  >
                    {draft.muted ? ui.common.muted : ui.common.active}
                  </button>
                </div>

                {(
                  [
                    ['masterVolume', s.masterVolTitle, s.masterVolDesc],
                    ['musicVolume', s.musicVolTitle, s.musicVolDesc],
                    ['sfxVolume', s.sfxVolTitle, s.sfxVolDesc],
                    ['ambientVolume', s.ambientVolTitle, s.ambientVolDesc],
                    ['uiVolume', s.uiVolTitle, s.uiVolDesc],
                  ] as const
                ).map(([key, label, desc]) => (
                  <div className="settings-row" key={key}>
                    <div>
                      <div className="settings-row-title">{label}</div>
                      <div className="settings-row-desc">{desc}</div>
                    </div>
                    <div className="settings-slider-wrap">
                      <input
                        type="range"
                        data-testid={`settings-slider-${key}`}
                        min={0}
                        max={100}
                        step={5}
                        disabled={draft.muted}
                        value={Math.round(draft[key] * 100)}
                        onChange={(e) => {
                          const v = Number(e.target.value) / 100;
                          setDraft((d) => ({ ...d, [key]: v }));
                        }}
                      />
                      <span className="mono settings-slider-val">
                        {Math.round(draft[key] * 100)}%
                      </span>
                    </div>
                  </div>
                ))}

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, paddingTop: 4 }}>
                  <button
                    type="button"
                    className="menu-btn-secondary menu-btn-compact"
                    data-testid="settings-test-ui-btn"
                    disabled={draft.muted}
                    onClick={() => {
                      audioManager.setPreviewSettings(draft);
                      audioManager.playUi('ui_confirm', { bypassCooldown: true });
                    }}
                  >
                    <Volume2 size={14} />
                    <span>{s.testUiBtn}</span>
                  </button>
                  <button
                    type="button"
                    className="menu-btn-secondary menu-btn-compact"
                    data-testid="settings-test-sfx-btn"
                    disabled={draft.muted}
                    onClick={() => {
                      audioManager.setPreviewSettings(draft);
                      audioManager.playSfx('build_place_furniture', { bypassCooldown: true });
                    }}
                  >
                    <Volume2 size={14} />
                    <span>{s.testSfxBtn}</span>
                  </button>
                </div>
              </div>
            )}

            {tab === 'language' && (
              <div className="settings-section">
                {/* 1. Interface Language Selector (15 Locales) */}
                <div className="settings-row">
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div className="settings-row-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Globe size={14} />
                      <span>{s.languageTitle}</span>
                    </div>
                    <div className="settings-row-desc">{s.languageDesc}</div>
                  </div>
                  <LanguageSelector
                    value={draft.locale}
                    onChange={handleLanguageChange}
                    ariaLabel={s.languageTitle}
                    testId="settings-language-select"
                    variant="settings"
                    align="right"
                  />
                </div>

                {/* 2. Independent Display Currency Selector (23 Currencies) */}
                <div className="settings-row">
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div className="settings-row-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Coins size={14} />
                      <span>{s.currencyTitle}</span>
                    </div>
                    <div className="settings-row-desc">{s.currencyDesc}</div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6 }}>
                    <select
                      className="menu-text-input"
                      data-testid="settings-currency-select"
                      aria-label={s.currencyTitle}
                      style={{ width: 256, maxWidth: '100%' }}
                      value={draft.currency}
                      onChange={(e) => handleCurrencyChange(e.target.value)}
                    >
                      {CURRENCY_LIST.map((cur) => (
                        <option key={cur.code} value={cur.code}>
                          {cur.code} ({cur.disambiguatedSymbol}) — {cur.nativeName}
                        </option>
                      ))}
                    </select>
                    {draft.currency !== suggestedCurrency && (
                      <button
                        type="button"
                        className="menu-btn-ghost"
                        data-testid="settings-sync-currency-btn"
                        style={{ fontSize: 11.5, padding: '3px 8px' }}
                        onClick={() =>
                          setDraft((prev) => ({
                            ...prev,
                            currency: suggestedCurrency,
                            currencyManuallySelected: false,
                          }))
                        }
                      >
                        {interpolate(s.currencySyncSuggestionBtn, { currency: suggestedCurrency })}
                      </button>
                    )}
                  </div>
                </div>

                {/* 3. Live Display-Conversion Preview & Static Snapshot Notice */}
                <div
                  data-testid="settings-currency-preview"
                  style={{
                    padding: '12px 14px',
                    borderRadius: 10,
                    background: 'var(--surface-secondary, rgba(15,23,42,0.04))',
                    border: '1px solid var(--border-subtle, rgba(148,163,184,0.25))',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: 10,
                    }}
                  >
                    <span style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text-primary)' }}>
                      {s.currencyPreviewLabel}
                    </span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
                      <span className="mono" style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--teal-dark)' }}>
                        $100 → {formatCurrency(100, draft.locale, { currency: draft.currency })}
                      </span>
                      <span className="mono" style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text-primary)' }}>
                        $2,500 → {formatCurrency(2500, draft.locale, { currency: draft.currency })}
                      </span>
                    </div>
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                    <strong className="mono">
                      1 USD = {rateFormatted} {activeCurrencyDef.code}
                    </strong>
                    {' · '}
                    <span>{EXCHANGE_RATE_SNAPSHOT_META.referenceDate}</span>
                    {' · '}
                    <span>{s.currencySnapshotNote}</span>
                  </div>
                </div>
              </div>
            )}

            {tab === 'controls' && (
              <div className="settings-section shortcut-settings-root" data-testid="settings-shortcuts-panel">
                <div className="shortcut-settings-header">
                  <div>
                    <div className="settings-row-title">{scUi.sectionTitle}</div>
                    <div className="settings-row-desc" style={{ maxWidth: 'none' }}>
                      {scUi.sectionSubtitle}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="menu-btn-secondary menu-btn-compact"
                    data-testid="settings-reset-shortcuts-btn"
                    disabled={Object.keys(draft.keyboardShortcuts ?? {}).length === 0}
                    onClick={() => {
                      audioManager.playUi('ui_click');
                      setRecordingActionId(null);
                      setShortcutFeedback(null);
                      setDraft((prev) => ({ ...prev, keyboardShortcuts: {} }));
                    }}
                  >
                    <RotateCcw size={13} />
                    <span>{scUi.resetAllBtn}</span>
                  </button>
                </div>

                {SHORTCUT_CATEGORY_ORDER.map((categoryId) => {
                  const items = SHORTCUT_DEFINITIONS.filter((def) => def.category === categoryId);
                  if (items.length === 0) return null;
                  return (
                    <section
                      key={categoryId}
                      className="shortcut-category-group"
                      data-testid={`shortcut-category-${categoryId}`}
                    >
                      <h3 className="shortcut-category-title">{scUi.categories[categoryId]}</h3>
                      <div className="shortcut-category-list">
                        {items.map((def) => {
                          const effectiveCombo = getEffectivePrimaryCombo(
                            def.id,
                            draft.keyboardShortcuts
                          );
                          const isRecording = recordingActionId === def.id;
                          const isOverridden = Boolean(
                            draft.keyboardShortcuts && def.id in draft.keyboardShortcuts
                          );
                          const feedback =
                            shortcutFeedback?.actionId === def.id
                              ? shortcutFeedback.message
                              : null;

                          return (
                            <div
                              key={def.id}
                              className={`shortcut-item-row ${isRecording ? 'is-recording' : ''}`}
                              data-testid={`shortcut-row-${def.id}`}
                            >
                              <div className="shortcut-item-main">
                                <div className="shortcut-item-info">
                                  <span className="shortcut-item-label">
                                    {scUi.actions[def.id]}
                                  </span>
                                  <span
                                    className={`shortcut-scope-tag ${
                                      def.isGlobal ? 'is-global' : 'is-contextual'
                                    }`}
                                  >
                                    {def.isGlobal ? scUi.scopeGlobal : scUi.scopeContextual}
                                  </span>
                                </div>

                                <div className="shortcut-item-controls">
                                  {def.remappable ? (
                                    <>
                                      <button
                                        type="button"
                                        className={`shortcut-key-btn mono ${
                                          isRecording
                                            ? 'recording'
                                            : effectiveCombo === null
                                            ? 'unbound'
                                            : ''
                                        }`}
                                        data-testid={`shortcut-rebind-${def.id}`}
                                        title={scUi.clickToRebind}
                                        onClick={() => {
                                          audioManager.playUi('ui_click');
                                          setShortcutFeedback(null);
                                          setRecordingActionId((prev) =>
                                            prev === def.id ? null : def.id
                                          );
                                        }}
                                      >
                                        {isRecording
                                          ? scUi.pressKeyPrompt
                                          : effectiveCombo === null
                                          ? scUi.unboundLabel
                                          : formatComboForDisplay(effectiveCombo)}
                                      </button>

                                      {effectiveCombo !== null && (
                                        <button
                                          type="button"
                                          className="shortcut-mini-btn"
                                          data-testid={`shortcut-disable-${def.id}`}
                                          title={scUi.disableBtn}
                                          aria-label={`${scUi.disableBtn}: ${scUi.actions[def.id]}`}
                                          onClick={() => {
                                            audioManager.playUi('ui_click');
                                            setRecordingActionId(null);
                                            setShortcutFeedback(null);
                                            setDraft((prev) => ({
                                              ...prev,
                                              keyboardShortcuts: {
                                                ...(prev.keyboardShortcuts ?? {}),
                                                [def.id]: null,
                                              },
                                            }));
                                          }}
                                        >
                                          <Ban size={12} />
                                        </button>
                                      )}

                                      {isOverridden && (
                                        <button
                                          type="button"
                                          className="shortcut-mini-btn"
                                          data-testid={`shortcut-reset-${def.id}`}
                                          title={scUi.resetOneBtn}
                                          aria-label={`${scUi.resetOneBtn}: ${scUi.actions[def.id]}`}
                                          onClick={() => {
                                            audioManager.playUi('ui_click');
                                            setRecordingActionId(null);
                                            setShortcutFeedback(null);
                                            setDraft((prev) => {
                                              const nextMap = { ...(prev.keyboardShortcuts ?? {}) };
                                              delete nextMap[def.id];
                                              return { ...prev, keyboardShortcuts: nextMap };
                                            });
                                          }}
                                        >
                                          <RotateCcw size={12} />
                                        </button>
                                      )}
                                    </>
                                  ) : (
                                    <div className="shortcut-fixed-wrap">
                                      <kbd className="controls-key mono">
                                        {formatComboForDisplay(def.defaultCombo)}
                                      </kbd>
                                      <span className="shortcut-fixed-tag">{scUi.fixedBadge}</span>
                                    </div>
                                  )}
                                </div>
                              </div>

                              {feedback && (
                                <div
                                  className="shortcut-feedback-alert"
                                  role="alert"
                                  data-testid="shortcut-feedback-alert"
                                >
                                  <AlertTriangle size={13} />
                                  <span>{feedback}</span>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  );
                })}

                <div className="shortcut-mouse-footer">
                  <div className="controls-row">
                    <kbd className="controls-key mono">{s.controlsDragKey}</kbd>
                    <span>{s.controlsDragAction}</span>
                  </div>
                  <div className="controls-row">
                    <kbd className="controls-key mono">{s.controlsWheelKey}</kbd>
                    <span>{s.controlsWheelAction}</span>
                  </div>
                </div>
              </div>
            )}

            {tab === 'gameplay' && (
              <div className="settings-section">
                <div className="settings-row">
                  <div>
                    <div className="settings-row-title">{s.cameraSensTitle}</div>
                    <div className="settings-row-desc">{s.cameraSensDesc}</div>
                  </div>
                  <div className="settings-slider-wrap">
                    <input
                      type="range"
                      min={60}
                      max={180}
                      step={10}
                      value={Math.round(draft.cameraSensitivity * 100)}
                      onChange={(e) =>
                        setDraft((d) => ({
                          ...d,
                          cameraSensitivity: Number(e.target.value) / 100,
                        }))
                      }
                    />
                    <span className="mono settings-slider-val">
                      {draft.cameraSensitivity.toFixed(1)}×
                    </span>
                  </div>
                </div>

                <div className="settings-row">
                  <div>
                    <div className="settings-row-title">{s.defaultSpeedTitle}</div>
                    <div className="settings-row-desc">{s.defaultSpeedDesc}</div>
                  </div>
                  <div className="menu-segmented">
                    {([0.5, 1, 2] as const).map((sp) => (
                      <button
                        key={sp}
                        type="button"
                        className={draft.defaultSimSpeed === sp ? 'active' : ''}
                        onClick={() => setDraft((d) => ({ ...d, defaultSimSpeed: sp }))}
                      >
                        {sp}×
                      </button>
                    ))}
                  </div>
                </div>

                <div className="settings-row">
                  <div>
                    <div className="settings-row-title">{s.autosaveTitle}</div>
                    <div className="settings-row-desc">{s.autosaveDesc}</div>
                  </div>
                  <div className="menu-segmented">
                    {(
                      [
                        [0, ui.common.off],
                        [60, s.autosave1m],
                        [180, s.autosave3m],
                        [300, s.autosave5m],
                      ] as Array<[0 | 60 | 180 | 300, string]>
                    ).map(([sec, label]) => (
                      <button
                        key={sec}
                        type="button"
                        className={draft.autosaveIntervalSec === sec ? 'active' : ''}
                        onClick={() => setDraft((d) => ({ ...d, autosaveIntervalSec: sec }))}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="settings-row">
                  <div>
                    <div className="settings-row-title">{s.highReadabilityTitle}</div>
                    <div className="settings-row-desc">{s.highReadabilityDesc}</div>
                  </div>
                  <button
                    type="button"
                    className={`menu-toggle-btn ${draft.highReadabilityText ? 'on' : ''}`}
                    onClick={() =>
                      setDraft((d) => ({ ...d, highReadabilityText: !d.highReadabilityText }))
                    }
                  >
                    {draft.highReadabilityText ? ui.common.on : ui.common.off}
                  </button>
                </div>

                <div className="settings-row">
                  <div>
                    <div className="settings-row-title">{s.reducedMotionTitle}</div>
                    <div className="settings-row-desc">{s.reducedMotionDesc}</div>
                  </div>
                  <button
                    type="button"
                    className={`menu-toggle-btn ${draft.reducedMotion ? 'on' : ''}`}
                    onClick={() => setDraft((d) => ({ ...d, reducedMotion: !d.reducedMotion }))}
                  >
                    {draft.reducedMotion ? ui.common.on : ui.common.off}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        <footer className="menu-dialog-footer">
          <button
            type="button"
            className="menu-btn-ghost"
            onClick={handleRestoreDefaults}
          >
            <RotateCcw size={14} />
            <span>{s.restoreDefaults}</span>
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {isDirty && (
              <span style={{ fontSize: 12, color: 'var(--amber-dark)', fontWeight: 600 }}>
                {s.unsavedChanges}
              </span>
            )}
            <button type="button" className="menu-btn-secondary" onClick={handleRequestClose}>
              {ui.common.cancel}
            </button>
            <button
              type="button"
              className="menu-btn-primary"
              data-testid="settings-apply-btn"
              disabled={!isDirty}
              onClick={handleApply}
            >
              {ui.common.apply}
            </button>
          </div>
        </footer>
      </div>

      {/* Unsaved Changes Guard */}
      {confirmDiscardOpen && (
        <div className="menu-subconfirm-backdrop">
          <div className="menu-subconfirm-card">
            <h3 style={{ margin: 0, fontSize: 16 }}>{s.discardTitle}</h3>
            <p style={{ margin: '8px 0 16px', fontSize: 13, color: 'var(--ink-secondary)' }}>
              {s.discardBody}
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button
                type="button"
                className="menu-btn-secondary"
                onClick={() => setConfirmDiscardOpen(false)}
              >
                {s.keepEditing}
              </button>
              <button
                type="button"
                className="menu-btn-danger"
                onClick={() => {
                  audioManager.playUi('ui_cancel');
                  audioManager.setPreviewSettings(null);
                  setConfirmDiscardOpen(false);
                  onClose();
                }}
              >
                {s.discardBtn}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reversible 10-Second Display Confirmation */}
      {displayConfirm && (
        <div className="menu-subconfirm-backdrop">
          <div className="menu-subconfirm-card">
            <h3 style={{ margin: 0, fontSize: 16 }}>{s.keepDisplayTitle}</h3>
            <p style={{ margin: '8px 0 16px', fontSize: 13, color: 'var(--ink-secondary)' }}>
              {interpolate(s.keepDisplayBody, { seconds: displayConfirm.secondsLeft })}
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button
                type="button"
                className="menu-btn-secondary"
                onClick={() => {
                  const reverted = saveAppSettings(displayConfirm.previous);
                  void applyDisplaySettingsToHost(reverted);
                  setDraft(reverted);
                  onApplied(reverted);
                  setDisplayConfirm(null);
                }}
              >
                {s.revertNow}
              </button>
              <button
                type="button"
                className="menu-btn-primary"
                onClick={() => setDisplayConfirm(null)}
              >
                {s.keepChanges}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
