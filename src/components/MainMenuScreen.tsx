import { useEffect, useState } from 'react';
import {
  Award,
  FolderOpen,
  HelpCircle,
  Play,
  Plus,
  Power,
  Settings,
  X,
} from 'lucide-react';
import { isDemoEdition } from '../core/demo';
import type { DifficultyId } from '../core/economy/types';
import {
  APP_DISPLAY_VERSION,
  type AppSettings,
} from '../core/settings/appSettings';
import {
  type SaveLoadResult,
  type SaveSlotMetadata,
} from '../engine/saveManager';
import { getDict, getUi, normalizeLocale } from '../i18n';
import type { Locale } from '../i18n/types';
import { LanguageSelector } from './LanguageSelector';
import { MainMenuSceneCanvas } from './MainMenuSceneCanvas';
import { SaveManagerModal } from './SaveManagerModal';
import { SettingsModal } from './SettingsModal';
import { audioManager } from '../core/audio/audioManager';
import { shortcutManager } from '../core/shortcuts';

interface MainMenuScreenProps {
  settings: AppSettings;
  latestSave: SaveSlotMetadata | null;
  activeSlotId: string | null;
  externalModal?: 'none' | 'new_game' | 'load' | 'settings' | 'credits';
  onExternalModalHandled?: () => void;
  onContinue: () => void;
  onStartNewGame: (opts: {
    studioName: string;
    slotName: string;
    startingSpeed: 0.5 | 1 | 2;
    difficulty: DifficultyId;
  }) => void;
  onLoadedSave: (result: SaveLoadResult) => void;
  onSettingsApplied: (next: AppSettings) => void;
  onToggleLocaleQuick: (locale: Locale) => void;
  onSlotsChanged: () => void;
  onOpenGuide?: () => void;
}

export function MainMenuScreen({
  settings,
  latestSave,
  activeSlotId,
  externalModal = 'none',
  onExternalModalHandled,
  onContinue,
  onStartNewGame,
  onLoadedSave,
  onSettingsApplied,
  onToggleLocaleQuick,
  onSlotsChanged,
  onOpenGuide,
}: MainMenuScreenProps) {
  const activeLocale = normalizeLocale(settings.locale);
  const d = getDict(activeLocale);
  const ui = getUi(activeLocale);
  const mm = ui.mainMenu;

  const [newGameOpen, setNewGameOpen] = useState(false);
  const [loadOpen, setLoadOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [creditsOpen, setCreditsOpen] = useState(false);
  const [exitOpen, setExitOpen] = useState(false);

  useEffect(() => {
    if (externalModal === 'none') return;
    setNewGameOpen(externalModal === 'new_game');
    setLoadOpen(externalModal === 'load');
    setSettingsOpen(externalModal === 'settings');
    setCreditsOpen(externalModal === 'credits');
    onExternalModalHandled?.();
  }, [externalModal, onExternalModalHandled]);

  useEffect(() => {
    const unsubEsc = shortcutManager.registerEscapeLayer('main_menu_modals', 350, () => {
      if (exitOpen) {
        setExitOpen(false);
        return true;
      }
      if (creditsOpen) {
        setCreditsOpen(false);
        return true;
      }
      if (loadOpen) {
        setLoadOpen(false);
        return true;
      }
      if (newGameOpen) {
        setNewGameOpen(false);
        return true;
      }
      return false;
    });
    const unsubSettings = shortcutManager.registerHandler('nav.settings', () => {
      if (settingsOpen) return false;
      audioManager.playUi('ui_panel_open');
      setNewGameOpen(false);
      setLoadOpen(false);
      setCreditsOpen(false);
      setExitOpen(false);
      setSettingsOpen(true);
      return true;
    });
    return () => {
      unsubEsc();
      unsubSettings();
    };
  }, [newGameOpen, loadOpen, settingsOpen, creditsOpen, exitOpen]);

  const [studioNameDraft, setStudioNameDraft] = useState('NovaForge AI Studio');
  const [slotNameDraft, setSlotNameDraft] = useState(ui.saveManager.defaultSaveName);
  const [startSpeedDraft, setStartSpeedDraft] = useState<0.5 | 1 | 2>(
    settings.defaultSimSpeed
  );
  const [difficultyDraft, setDifficultyDraft] = useState<DifficultyId>('normal');

  const anyModalOpen = newGameOpen || loadOpen || settingsOpen || creditsOpen || exitOpen;
  const hasContinue = Boolean(latestSave);
  const isElectronDesktop =
    typeof window !== 'undefined' && Boolean(window.desktopSettings?.quitApp);

  return (
    <div className="main-menu-root" data-testid="main-menu-screen">
      {/* Live animated 2.5D neighborhood & redesigned Founder diorama */}
      <MainMenuSceneCanvas paused={anyModalOpen} />

      {/* Measured left editorial scrim keeping right-side studio art crisp & unobstructed */}
      <div className="main-menu-scrim" aria-hidden="true" />

      {/* Compact top-right 15-language selector */}
      <div className="main-menu-topbar">
        <LanguageSelector
          value={activeLocale}
          onChange={(nextLoc) => {
            audioManager.playUi('ui_tab');
            onToggleLocaleQuick(nextLoc);
          }}
          ariaLabel={ui.settings.languageTitle}
          testId="menu-language-select"
          variant="menu"
          align="right"
        />
      </div>

      {/* Left-anchored Main Menu Navigation Column */}
      <aside className="main-menu-rail" aria-label="Main Menu">
        <div className="main-menu-brand">
          <div className="main-menu-kicker">{d.app.tagline.toUpperCase()}</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <h1 className="main-menu-title" style={{ margin: 0 }}>VIBE CODE SIMULATOR</h1>
            {isDemoEdition() && (
              <span
                data-testid="demo-edition-badge"
                className="pill pill-teal mono"
                style={{ fontSize: 11, fontWeight: 900, letterSpacing: '0.06em' }}
              >
                {mm.demoEdition.toUpperCase()}
              </span>
            )}
          </div>
          <p className="main-menu-tagline">
            {isDemoEdition()
              ? ui.demoEnding.story
              : d.app.tagline}
          </p>
        </div>

        <nav className="main-menu-nav">
          {hasContinue && latestSave ? (
            <button
              type="button"
              className="menu-nav-item primary"
              data-testid="menu-continue-btn"
              onMouseEnter={() => audioManager.playUi('ui_hover')}
              onClick={() => {
                audioManager.playUi('ui_confirm');
                onContinue();
              }}
            >
              <div className="menu-nav-row-top">
                <Play size={18} />
                <span>{mm.continueGame}</span>
              </div>
            </button>
          ) : (
            <button
              type="button"
              className="menu-nav-item muted-disabled"
              data-testid="menu-continue-btn"
              disabled
              title={ui.saveManager.emptySlots}
            >
              <div className="menu-nav-row-top">
                <Play size={17} />
                <span>{mm.continueGame}</span>
              </div>
            </button>
          )}

          <button
            type="button"
            className={`menu-nav-item ${!hasContinue ? 'primary' : ''}`}
            data-testid="menu-new-game-btn"
            onMouseEnter={() => audioManager.playUi('ui_hover')}
            onClick={() => {
              audioManager.playUi('ui_panel_open');
              setSlotNameDraft(ui.saveManager.defaultSaveName);
              setStartSpeedDraft(settings.defaultSimSpeed);
              setNewGameOpen(true);
            }}
          >
            <div className="menu-nav-row-top">
              <Plus size={18} />
              <span>{mm.newGame}</span>
            </div>
          </button>

          <button
            type="button"
            className="menu-nav-item"
            data-testid="menu-load-game-btn"
            onMouseEnter={() => audioManager.playUi('ui_hover')}
            onClick={() => {
              audioManager.playUi('ui_panel_open');
              setLoadOpen(true);
            }}
          >
            <div className="menu-nav-row-top">
              <FolderOpen size={17} />
              <span>{mm.loadGame}</span>
            </div>
          </button>

          {onOpenGuide && (
            <button
              type="button"
              className="menu-nav-item"
              data-testid="menu-guide-btn"
              onMouseEnter={() => audioManager.playUi('ui_hover')}
              onClick={() => {
                audioManager.playUi('ui_panel_open');
                onOpenGuide();
              }}
            >
              <div className="menu-nav-row-top">
                <HelpCircle size={17} color="#38BDF8" />
                <span>{mm.guideCenter}</span>
              </div>
            </button>
          )}

          <button
            type="button"
            className="menu-nav-item"
            data-testid="menu-settings-btn"
            onMouseEnter={() => audioManager.playUi('ui_hover')}
            onClick={() => {
              audioManager.playUi('ui_panel_open');
              setSettingsOpen(true);
            }}
          >
            <div className="menu-nav-row-top">
              <Settings size={17} />
              <span>{mm.settings}</span>
            </div>
          </button>

          <button
            type="button"
            className="menu-nav-item"
            data-testid="menu-credits-btn"
            onMouseEnter={() => audioManager.playUi('ui_hover')}
            onClick={() => {
              audioManager.playUi('ui_panel_open');
              setCreditsOpen(true);
            }}
          >
            <div className="menu-nav-row-top">
              <Award size={17} />
              <span>{mm.credits}</span>
            </div>
          </button>

          <button
            type="button"
            className="menu-nav-item subtle-exit"
            data-testid="menu-exit-btn"
            onMouseEnter={() => audioManager.playUi('ui_hover')}
            onClick={() => {
              audioManager.playUi('ui_panel_open');
              setExitOpen(true);
            }}
          >
            <div className="menu-nav-row-top">
              <Power size={17} />
              <span>{mm.exitGame}</span>
            </div>
          </button>
        </nav>

        <footer className="main-menu-footer mono">
          <span>v{APP_DISPLAY_VERSION}</span>
          <span>·</span>
          <span>{isDemoEdition() ? mm.demoEdition : mm.studioEdition}</span>
        </footer>
      </aside>

      {/* New Game Setup Dialog */}
      {newGameOpen && (
        <div
          className="menu-overlay-backdrop"
          role="dialog"
          aria-modal="true"
          data-testid="new-game-modal"
        >
          <div className="menu-dialog-shell menu-dialog-compact">
            <header className="menu-dialog-header">
              <div>
                <h2 className="menu-dialog-title">{mm.startNewGameTitle}</h2>
                <p className="menu-dialog-subtitle">{mm.startNewGameSubtitle}</p>
              </div>
              <button
                type="button"
                className="menu-icon-close"
                onClick={() => setNewGameOpen(false)}
                aria-label={ui.common.close}
              >
                <X size={16} />
              </button>
            </header>

            <div className="menu-dialog-body">
              <div>
                <label className="menu-field-label" htmlFor="ng-studio-name">
                  {mm.studioNameLabel}
                </label>
                <input
                  id="ng-studio-name"
                  type="text"
                  className="menu-text-input"
                  maxLength={40}
                  value={studioNameDraft}
                  onChange={(e) => setStudioNameDraft(e.target.value)}
                />
              </div>

              <div>
                <label className="menu-field-label" htmlFor="ng-slot-name">
                  {mm.saveSlotNameLabel}
                </label>
                <input
                  id="ng-slot-name"
                  type="text"
                  className="menu-text-input"
                  maxLength={48}
                  value={slotNameDraft}
                  onChange={(e) => setSlotNameDraft(e.target.value)}
                />
              </div>

              <div>
                <label className="menu-field-label">{mm.startingSpeedLabel}</label>
                <div className="menu-segmented">
                  {([0.5, 1, 2] as const).map((sp) => (
                    <button
                      key={sp}
                      type="button"
                      className={startSpeedDraft === sp ? 'active' : ''}
                      onClick={() => setStartSpeedDraft(sp)}
                    >
                      {sp}×
                    </button>
                  ))}
                </div>
              </div>

              {!isDemoEdition() && (
                <div>
                  <label className="menu-field-label">Difficulty</label>
                  <div className="menu-segmented" data-testid="new-game-difficulty-select">
                    {(['easy', 'normal', 'hard'] as const).map((diff) => (
                      <button
                        key={diff}
                        type="button"
                        data-testid={`difficulty-btn-${diff}`}
                        className={difficultyDraft === diff ? 'active' : ''}
                        onClick={() => setDifficultyDraft(diff)}
                      >
                        {diff === 'easy' ? 'Easy' : diff === 'normal' ? 'Normal' : 'Hard'}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <footer className="menu-dialog-footer">
              <button
                type="button"
                className="menu-btn-secondary"
                onClick={() => {
                  audioManager.playUi('ui_cancel');
                  setNewGameOpen(false);
                }}
              >
                {ui.common.cancel}
              </button>
              <button
                type="button"
                className="menu-btn-primary"
                data-testid="new-game-confirm-btn"
                onClick={() => {
                  audioManager.playUi('ui_confirm');
                  setNewGameOpen(false);
                  onStartNewGame({
                    studioName: studioNameDraft.trim() || 'NovaForge AI Studio',
                    slotName: slotNameDraft.trim() || studioNameDraft.trim() || ui.saveManager.defaultSaveName,
                    startingSpeed: startSpeedDraft,
                    difficulty: isDemoEdition() ? 'normal' : difficultyDraft,
                  });
                }}
              >
                <Play size={15} />
                <span>{mm.startNewStudioBtn}</span>
              </button>
            </footer>
          </div>
        </div>
      )}

      {/* Load Game / Save Manager Modal */}
      <SaveManagerModal
        open={loadOpen}
        mode="load"
        locale={activeLocale}
        activeSlotId={activeSlotId}
        onClose={() => setLoadOpen(false)}
        onLoaded={(res) => {
          setLoadOpen(false);
          onLoadedSave(res);
        }}
        onSlotsChanged={onSlotsChanged}
      />

      {/* Complete Settings Modal */}
      <SettingsModal
        open={settingsOpen}
        settings={settings}
        onClose={() => setSettingsOpen(false)}
        onApplied={onSettingsApplied}
      />

      {/* Credits Modal */}
      {creditsOpen && (
        <div
          className="menu-overlay-backdrop"
          role="dialog"
          aria-modal="true"
          data-testid="credits-modal"
        >
          <div className="menu-dialog-shell menu-dialog-compact">
            <header className="menu-dialog-header">
              <div>
                <h2 className="menu-dialog-title">{mm.creditsTitle}</h2>
                <p className="menu-dialog-subtitle mono">
                  Vibe Code Simulator · v{APP_DISPLAY_VERSION}
                </p>
              </div>
              <button
                type="button"
                className="menu-icon-close"
                onClick={() => setCreditsOpen(false)}
                aria-label={ui.common.close}
              >
                <X size={16} />
              </button>
            </header>
            <div className="menu-dialog-body" style={{ gap: 14 }}>
              <div>
                <div className="menu-field-label">{mm.creditsDesignHeading}</div>
                <p className="credits-text">
                  Vibe Code Simulator Studio Team — Isometric Physical Neighborhood, 42nd-Floor Virtual Studio, Autonomous Agent Orchestration & Economic Engine.
                </p>
              </div>
              <div>
                <div className="menu-field-label">{mm.creditsVisualHeading}</div>
                <p className="credits-text">
                  Stylized Daylight Architectural Isometric Cast — Redesigned Founder, Neighborhood Pedestrians, Vehicle Traffic & Ceramic AI Agent Robots.
                </p>
              </div>
              <div>
                <div className="menu-field-label">{mm.creditsAudioHeading}</div>
                <p className="credits-text">
                  Vibe Code Simulator Audio Studio — Original 4-Theme Instrumental Soundtrack, Spatial Neighborhood & High-Rise Ambient Beds, and 33 Custom UI/World/Construction SFX.
                </p>
              </div>
              <div>
                <div className="menu-field-label">{mm.creditsAssetsHeading}</div>
                <p className="credits-text">
                  Kenney Furniture Pack (CC0 1.0 Universal) · Lucide Icons · Be Vietnam Pro & JetBrains Mono Typography.
                </p>
              </div>
            </div>
            <footer className="menu-dialog-footer">
              <span />
              <button
                type="button"
                className="menu-btn-primary"
                onClick={() => {
                  audioManager.playUi('ui_panel_close');
                  setCreditsOpen(false);
                }}
              >
                {ui.common.close}
              </button>
            </footer>
          </div>
        </div>
      )}

      {/* Exit Game Confirmation */}
      {exitOpen && (
        <div
          className="menu-overlay-backdrop"
          role="dialog"
          aria-modal="true"
          data-testid="exit-game-modal"
        >
          <div className="menu-dialog-shell menu-dialog-compact">
            <header className="menu-dialog-header">
              <div>
                <h2 className="menu-dialog-title">{mm.exitTitle}</h2>
              </div>
              <button
                type="button"
                className="menu-icon-close"
                onClick={() => setExitOpen(false)}
                aria-label={ui.common.close}
              >
                <X size={16} />
              </button>
            </header>
            <div className="menu-dialog-body">
              <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.55, color: 'var(--ink-secondary)' }}>
                {isElectronDesktop ? mm.exitDesktopBody : mm.exitBrowserBody}
              </p>
            </div>
            <footer className="menu-dialog-footer">
              <button
                type="button"
                className="menu-btn-secondary"
                onClick={() => setExitOpen(false)}
              >
                {mm.stayOnMenu}
              </button>
              {isElectronDesktop && (
                <button
                  type="button"
                  className="menu-btn-danger"
                  onClick={() => window.desktopSettings?.quitApp?.()}
                >
                  <Power size={14} />
                  <span>{mm.quitApp}</span>
                </button>
              )}
            </footer>
          </div>
        </div>
      )}
    </div>
  );
}
