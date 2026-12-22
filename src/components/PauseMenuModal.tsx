import { useState } from 'react';
import {
  FolderOpen,
  HelpCircle,
  Home,
  Play,
  Power,
  RotateCcw,
  Save,
  Settings,
} from 'lucide-react';
import { formatPlaytime } from '../engine/saveManager';
import { audioManager } from '../core/audio/audioManager';
import { getUi } from '../i18n';
import { formatGameDate } from '../i18n/format';
import type { GameState } from '../types/game';

interface PauseMenuModalProps {
  open: boolean;
  state: GameState;
  playtimeSec: number;
  onResume: () => void;
  onOpenSave: () => void;
  onOpenLoad: () => void;
  onOpenGuide?: () => void;
  onOpenSettings: () => void;
  onRequestReset?: () => void;
  onReturnToMainMenu: (saveFirst: boolean) => void;
  onExitGame: (saveFirst: boolean) => void;
}

export function PauseMenuModal({
  open,
  state,
  playtimeSec,
  onResume,
  onOpenSave,
  onOpenLoad,
  onOpenGuide,
  onOpenSettings,
  onRequestReset,
  onReturnToMainMenu,
  onExitGame,
}: PauseMenuModalProps) {
  const [confirmAction, setConfirmAction] = useState<'main_menu' | 'exit' | null>(null);

  if (!open) return null;

  const ui = getUi(state.locale);
  const p = ui.pause;
  const gameDay = (state.calendar?.totalDaysElapsed ?? 0) + 1;
  const formattedDate = formatGameDate(state.gameClock.simEpochMs, state.locale);
  const isElectronDesktop =
    typeof window !== 'undefined' && Boolean(window.desktopSettings?.quitApp);

  return (
    <div
      className="menu-overlay-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={p.ariaLabel}
      data-testid="pause-menu-modal"
    >
      <div className="pause-menu-card">
        <div className="pause-menu-header">
          <div className="main-menu-kicker">{p.kicker}</div>
          <h2 className="pause-menu-title">{state.studioName}</h2>
          <div className="pause-menu-meta mono">
            <span>
              {ui.common.day} {gameDay} ({formattedDate})
            </span>
            <span>·</span>
            <span>{formatPlaytime(playtimeSec, state.locale)}</span>
          </div>
        </div>

        {confirmAction === null ? (
          <div className="pause-menu-actions">
            <button
              type="button"
              className="menu-nav-item primary"
              data-testid="pause-resume-btn"
              onMouseEnter={() => audioManager.playUi('ui_hover')}
              onClick={() => {
                audioManager.playUi('ui_panel_close');
                onResume();
              }}
            >
              <div className="menu-nav-row-top">
                <Play size={17} />
                <span>{p.resume}</span>
              </div>
            </button>

            <button
              type="button"
              className="menu-nav-item"
              data-testid="pause-save-btn"
              onMouseEnter={() => audioManager.playUi('ui_hover')}
              onClick={() => {
                audioManager.playUi('ui_click');
                onOpenSave();
              }}
            >
              <div className="menu-nav-row-top">
                <Save size={17} />
                <span>{p.saveGame}</span>
              </div>
            </button>

            <button
              type="button"
              className="menu-nav-item"
              data-testid="pause-load-btn"
              onMouseEnter={() => audioManager.playUi('ui_hover')}
              onClick={() => {
                audioManager.playUi('ui_click');
                onOpenLoad();
              }}
            >
              <div className="menu-nav-row-top">
                <FolderOpen size={17} />
                <span>{p.loadGame}</span>
              </div>
            </button>

            {onOpenGuide && (
              <button
                type="button"
                className="menu-nav-item"
                data-testid="pause-guide-btn"
                onMouseEnter={() => audioManager.playUi('ui_hover')}
                onClick={() => {
                  audioManager.playUi('ui_click');
                  onOpenGuide();
                }}
              >
                <div className="menu-nav-row-top">
                  <HelpCircle size={17} color="#38BDF8" />
                  <span>{p.guideCenter}</span>
                </div>
              </button>
            )}

            <button
              type="button"
              className="menu-nav-item"
              data-testid="pause-settings-btn"
              onMouseEnter={() => audioManager.playUi('ui_hover')}
              onClick={() => {
                audioManager.playUi('ui_click');
                onOpenSettings();
              }}
            >
              <div className="menu-nav-row-top">
                <Settings size={17} />
                <span>{p.settings}</span>
              </div>
            </button>

            <div className="pause-menu-divider" />

            {onRequestReset && (
              <button
                type="button"
                className="menu-nav-item"
                data-testid="pause-reset-btn"
                onMouseEnter={() => audioManager.playUi('ui_hover')}
                onClick={() => {
                  audioManager.playUi('ui_click');
                  onRequestReset();
                }}
              >
                <div className="menu-nav-row-top">
                  <RotateCcw size={17} color="#F59E0B" />
                  <span>{p.resetRun}</span>
                </div>
              </button>
            )}

            <button
              type="button"
              className="menu-nav-item"
              data-testid="pause-main-menu-btn"
              onMouseEnter={() => audioManager.playUi('ui_hover')}
              onClick={() => {
                audioManager.playUi('ui_click');
                setConfirmAction('main_menu');
              }}
            >
              <div className="menu-nav-row-top">
                <Home size={17} />
                <span>{p.returnMainMenu}</span>
              </div>
            </button>

            <button
              type="button"
              className="menu-nav-item subtle-exit"
              data-testid="pause-exit-btn"
              onMouseEnter={() => audioManager.playUi('ui_hover')}
              onClick={() => {
                audioManager.playUi('ui_click');
                setConfirmAction('exit');
              }}
            >
              <div className="menu-nav-row-top">
                <Power size={17} />
                <span>{p.exitGame}</span>
              </div>
            </button>
          </div>
        ) : (
          <div className="pause-confirm-box">
            <h3 style={{ margin: 0, fontSize: 16 }}>
              {confirmAction === 'main_menu' ? p.confirmMenuTitle : p.confirmExitTitle}
            </h3>
            <p style={{ margin: '8px 0 16px', fontSize: 13, color: 'var(--ink-secondary)', lineHeight: 1.5 }}>
              {confirmAction === 'exit' && !isElectronDesktop
                ? p.confirmBrowserNote
                : p.confirmSaveNote}
            </p>
            <div className="pause-confirm-buttons">
              <button
                type="button"
                className="menu-btn-primary"
                data-testid="pause-confirm-save-go"
                onClick={() => {
                  audioManager.playUi('ui_confirm');
                  const act = confirmAction;
                  setConfirmAction(null);
                  if (act === 'main_menu') onReturnToMainMenu(true);
                  else onExitGame(true);
                }}
              >
                <Save size={15} />
                <span>
                  {confirmAction === 'main_menu' ? p.saveAndMenu : p.saveAndExit}
                </span>
              </button>
              <button
                type="button"
                className="menu-btn-secondary"
                onClick={() => {
                  audioManager.playUi('ui_click');
                  const act = confirmAction;
                  setConfirmAction(null);
                  if (act === 'main_menu') onReturnToMainMenu(false);
                  else onExitGame(false);
                }}
              >
                {confirmAction === 'main_menu' ? p.menuWithoutSave : p.exitWithoutSave}
              </button>
              <button
                type="button"
                className="menu-btn-ghost"
                onClick={() => {
                  audioManager.playUi('ui_cancel');
                  setConfirmAction(null);
                }}
              >
                {ui.common.cancel}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
