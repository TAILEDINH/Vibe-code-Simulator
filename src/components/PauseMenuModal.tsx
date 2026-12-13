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
import { simClockToCalendarView } from '../core/clock';
import { audioManager } from '../core/audio/audioManager';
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

  const isVi = state.locale === 'vi';
  const cal = simClockToCalendarView(state.gameClock.simEpochMs);
  const gameDay = (state.calendar?.totalDaysElapsed ?? 0) + 1;
  const isElectronDesktop =
    typeof window !== 'undefined' && Boolean(window.desktopSettings?.quitApp);

  return (
    <div
      className="menu-overlay-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={isVi ? 'Menu Tạm Dừng' : 'Pause Menu'}
      data-testid="pause-menu-modal"
    >
      <div className="pause-menu-card">
        <div className="pause-menu-header">
          <div className="main-menu-kicker">
            {isVi ? 'ĐANG TẠM DỪNG MÔ PHỎNG' : 'SIMULATION PAUSED'}
          </div>
          <h2 className="pause-menu-title">{state.studioName}</h2>
          <div className="pause-menu-meta mono">
            <span>
              {isVi ? 'Ngày' : 'Day'} {gameDay} ({cal.formattedDateDdMmYyyy})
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
                <span>{isVi ? 'Tiếp Tục Chơi' : 'Resume'}</span>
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
                <span>{isVi ? 'Lưu Trò Chơi' : 'Save Game'}</span>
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
                <span>{isVi ? 'Tải Trò Chơi' : 'Load Game'}</span>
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
                  <span>{isVi ? 'Trung tâm Hướng dẫn' : 'Guide Center'}</span>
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
                <span>{isVi ? 'Cài Đặt' : 'Settings'}</span>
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
                  <span>{isVi ? 'Chơi lại Từ Đầu (Reset)' : 'Reset Current Run'}</span>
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
                <span>{isVi ? 'Về Menu Chính' : 'Return to Main Menu'}</span>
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
                <span>{isVi ? 'Thoát Trò Chơi' : 'Exit Game'}</span>
              </div>
            </button>
          </div>
        ) : (
          <div className="pause-confirm-box">
            <h3 style={{ margin: 0, fontSize: 16 }}>
              {confirmAction === 'main_menu'
                ? isVi
                  ? 'Lưu tiến trình trước khi về Menu Chính?'
                  : 'Save progress before returning to Main Menu?'
                : isVi
                ? 'Lưu tiến trình trước khi thoát?'
                : 'Save progress before exiting?'}
            </h3>
            <p style={{ margin: '8px 0 16px', fontSize: 13, color: 'var(--ink-secondary)', lineHeight: 1.5 }}>
              {confirmAction === 'exit' && !isElectronDesktop
                ? isVi
                  ? 'Bạn có thể lưu tự động ngay rồi về Menu Chính hoặc đóng tab trình duyệt một cách an toàn.'
                  : 'You can save your progress safely and return to the Main Menu or close this browser tab.'
                : isVi
                ? 'Chọn "Lưu & Tiếp tục" để cập nhật ô Tự động lưu trước khi rời khỏi phiên chơi.'
                : 'Choose "Save & Continue" to update your Autosave slot before leaving gameplay.'}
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
                  {confirmAction === 'main_menu'
                    ? isVi
                      ? 'Lưu & Về Menu Chính'
                      : 'Save & Return to Menu'
                    : isVi
                    ? 'Lưu & Thoát'
                    : 'Save & Exit'}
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
                {confirmAction === 'main_menu'
                  ? isVi
                    ? 'Không lưu, Về Menu'
                    : 'Return Without Saving'
                  : isVi
                  ? 'Không lưu, Thoát'
                  : 'Exit Without Saving'}
              </button>
              <button
                type="button"
                className="menu-btn-ghost"
                onClick={() => {
                  audioManager.playUi('ui_cancel');
                  setConfirmAction(null);
                }}
              >
                {isVi ? 'Hủy' : 'Cancel'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
