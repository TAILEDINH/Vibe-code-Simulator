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
import {
  APP_DISPLAY_VERSION,
  type AppSettings,
} from '../core/settings/appSettings';
import {
  type SaveLoadResult,
  type SaveSlotMetadata,
} from '../engine/saveManager';
import type { Locale } from '../i18n/types';
import { MainMenuSceneCanvas } from './MainMenuSceneCanvas';
import { SaveManagerModal } from './SaveManagerModal';
import { SettingsModal } from './SettingsModal';
import { audioManager } from '../core/audio/audioManager';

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
  const isVi = settings.locale === 'vi';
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

  const [studioNameDraft, setStudioNameDraft] = useState('NovaForge AI Studio');
  const [slotNameDraft, setSlotNameDraft] = useState(
    isVi ? 'Hành trình Mới' : 'Fresh Run'
  );
  const [startSpeedDraft, setStartSpeedDraft] = useState<0.5 | 1 | 2>(
    settings.defaultSimSpeed
  );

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

      {/* Compact top-right language switcher */}
      <div className="main-menu-topbar">
        <div className="menu-lang-switch" role="group" aria-label="Language">
          {(['vi', 'en'] as const).map((loc) => (
            <button
              key={loc}
              type="button"
              className={settings.locale === loc ? 'active' : ''}
              onClick={() => {
                audioManager.playUi('ui_tab');
                onToggleLocaleQuick(loc);
              }}
            >
              {loc.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      {/* Left-anchored Main Menu Navigation Column */}
      <aside className="main-menu-rail" aria-label="Main Menu">
        <div className="main-menu-brand">
          <div className="main-menu-kicker">
            {isVi ? 'MÔ PHỎNG XÂY DỰNG STUDIO AI' : 'AUTONOMOUS AI STUDIO SIMULATION'}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <h1 className="main-menu-title" style={{ margin: 0 }}>VIBE CODE SIMULATOR</h1>
            {isDemoEdition() && (
              <span
                data-testid="demo-edition-badge"
                className="pill pill-teal mono"
                style={{ fontSize: 11, fontWeight: 900, letterSpacing: '0.06em' }}
              >
                DEMO EDITION
              </span>
            )}
          </div>
          <p className="main-menu-tagline">
            {isDemoEdition()
              ? isVi
                ? 'Phiên bản Demo — Xây dựng & phát hành 2 sản phẩm phần mềm hoàn chỉnh (Website hoặc App Di động) từ căn phòng nhỏ.'
                : 'Demo Edition — Build & launch two complete software products (Website or Mobile App) from your starter studio.'
              : isVi
              ? 'Từ căn phòng nhỏ đến đế chế AI tự vận hành — thiết kế, đào tạo đội ngũ robot và phát hành sản phẩm toàn cầu.'
              : 'Grow from a rented apartment into a living 42nd-floor AI studio — orchestrate agents, ship products, and scale.'}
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
                <span>{isVi ? 'Tiếp Tục' : 'Continue'}</span>
              </div>
            </button>
          ) : (
            <button
              type="button"
              className="menu-nav-item muted-disabled"
              data-testid="menu-continue-btn"
              disabled
              title={isVi ? 'Chưa có bản lưu hợp lệ' : 'No saved game yet'}
            >
              <div className="menu-nav-row-top">
                <Play size={17} />
                <span>{isVi ? 'Tiếp Tục' : 'Continue'}</span>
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
              setSlotNameDraft(
                isVi
                  ? `Hành trình Mới`
                  : `New Studio Run`
              );
              setStartSpeedDraft(settings.defaultSimSpeed);
              setNewGameOpen(true);
            }}
          >
            <div className="menu-nav-row-top">
              <Plus size={18} />
              <span>{isVi ? 'Trò Chơi Mới' : 'New Game'}</span>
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
              <span>{isVi ? 'Tải Trò Chơi' : 'Load Game'}</span>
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
                <span>{isVi ? 'Hướng Dẫn Chơi' : 'Guide Center'}</span>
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
              <span>{isVi ? 'Cài Đặt' : 'Settings'}</span>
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
              <span>{isVi ? 'Thông Tin & Tác Giả' : 'Credits'}</span>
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
              <span>{isVi ? 'Thoát Trò Chơi' : 'Exit Game'}</span>
            </div>
          </button>
        </nav>

        <footer className="main-menu-footer mono">
          <span>v{APP_DISPLAY_VERSION}</span>
          <span>·</span>
          <span>{isDemoEdition() ? 'Demo Edition' : isVi ? 'Phiên bản Studio 2.5D' : '2.5D Studio Edition'}</span>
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
                <h2 className="menu-dialog-title">
                  {isVi ? 'Bắt Đầu Trò Chơi Mới' : 'Start New Game'}
                </h2>
                <p className="menu-dialog-subtitle">
                  {isVi
                    ? 'Khởi đầu hành trình mới từ căn phòng trọ. Mọi bản lưu hiện có vẫn được giữ nguyên an toàn.'
                    : 'Begin a fresh founder run from Day 1. All existing save slots remain completely preserved.'}
                </p>
              </div>
              <button
                type="button"
                className="menu-icon-close"
                onClick={() => setNewGameOpen(false)}
                aria-label={isVi ? 'Đóng' : 'Close'}
              >
                <X size={16} />
              </button>
            </header>

            <div className="menu-dialog-body">
              <div>
                <label className="menu-field-label" htmlFor="ng-studio-name">
                  {isVi ? 'Tên Studio của bạn' : 'Studio Name'}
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
                  {isVi ? 'Tên ô lưu mới' : 'Save Slot Name'}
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
                <label className="menu-field-label">
                  {isVi ? 'Tốc độ mô phỏng khởi đầu' : 'Starting Simulation Speed'}
                </label>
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
                {isVi ? 'Hủy' : 'Cancel'}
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
                    slotName: slotNameDraft.trim() || studioNameDraft.trim() || 'New Run',
                    startingSpeed: startSpeedDraft,
                  });
                }}
              >
                <Play size={15} />
                <span>{isVi ? 'Bắt Đầu Hành Trình' : 'Start New Studio'}</span>
              </button>
            </footer>
          </div>
        </div>
      )}

      {/* Load Game / Save Manager Modal */}
      <SaveManagerModal
        open={loadOpen}
        mode="load"
        locale={settings.locale}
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
                <h2 className="menu-dialog-title">
                  {isVi ? 'Thông Tin & Tác Giả' : 'Credits'}
                </h2>
                <p className="menu-dialog-subtitle mono">
                  Vibe Code Simulator · v{APP_DISPLAY_VERSION}
                </p>
              </div>
              <button
                type="button"
                className="menu-icon-close"
                onClick={() => setCreditsOpen(false)}
                aria-label={isVi ? 'Đóng' : 'Close'}
              >
                <X size={16} />
              </button>
            </header>
            <div className="menu-dialog-body" style={{ gap: 14 }}>
              <div>
                <div className="menu-field-label">
                  {isVi ? 'Thiết kế Mô phỏng & Kiến trúc 2.5D' : 'Simulation Design & 2.5D World Architecture'}
                </div>
                <p className="credits-text">
                  Vibe Code Simulator Studio Team — Isometric Physical Neighborhood, 42nd-Floor Virtual Studio, Autonomous Agent Orchestration & Economic Engine.
                </p>
              </div>
              <div>
                <div className="menu-field-label">
                  {isVi ? 'Nhân vật & Hình ảnh' : 'Character & Environment Direction'}
                </div>
                <p className="credits-text">
                  Stylized Daylight Architectural Isometric Cast — Redesigned Founder, Neighborhood Pedestrians, Vehicle Traffic & Ceramic AI Agent Robots.
                </p>
              </div>
              <div>
                <div className="menu-field-label">
                  {isVi ? 'Nhạc Nền Gốc & Thiết Kế Âm Thanh' : 'Original Soundtrack & Sound Design'}
                </div>
                <p className="credits-text">
                  Vibe Code Simulator Audio Studio — Original 4-Theme Instrumental Soundtrack (Dawn of the Studio, Neighborhood Morning, 42nd Floor Pulse, Quiet Focus), Spatial Neighborhood & High-Rise Ambient Beds, and 33 Custom UI/World/Construction SFX (100% Original Royalty-Free Assets).
                </p>
              </div>
              <div>
                <div className="menu-field-label">
                  {isVi ? 'Tài nguyên mở & Kiểu chữ' : 'Open Assets & Typography'}
                </div>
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
                {isVi ? 'Đóng' : 'Close'}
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
                <h2 className="menu-dialog-title">
                  {isVi ? 'Thoát Vibe Code Simulator?' : 'Exit Vibe Code Simulator?'}
                </h2>
              </div>
              <button
                type="button"
                className="menu-icon-close"
                onClick={() => setExitOpen(false)}
                aria-label={isVi ? 'Đóng' : 'Close'}
              >
                <X size={16} />
              </button>
            </header>
            <div className="menu-dialog-body">
              <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.55, color: 'var(--ink-secondary)' }}>
                {isElectronDesktop
                  ? isVi
                    ? 'Tất cả bản lưu và cài đặt đã được ghi an toàn vào ổ đĩa. Bạn muốn đóng ứng dụng ngay bây giờ?'
                    : 'All saves and settings are safely written to disk. Close the application now?'
                  : isVi
                  ? 'Tất cả bản lưu và cài đặt đã được lưu trữ an toàn trên trình duyệt. Bạn có thể đóng tab trình duyệt này bất kỳ lúc nào.'
                  : 'All saves and settings are safely stored in your browser. You may safely close this browser tab at any time.'}
              </p>
            </div>
            <footer className="menu-dialog-footer">
              <button
                type="button"
                className="menu-btn-secondary"
                onClick={() => setExitOpen(false)}
              >
                {isVi ? 'Ở lại Menu' : 'Stay on Menu'}
              </button>
              {isElectronDesktop && (
                <button
                  type="button"
                  className="menu-btn-danger"
                  onClick={() => window.desktopSettings?.quitApp?.()}
                >
                  <Power size={14} />
                  <span>{isVi ? 'Đóng Ứng Dụng' : 'Quit Application'}</span>
                </button>
              )}
            </footer>
          </div>
        </div>
      )}
    </div>
  );
}
