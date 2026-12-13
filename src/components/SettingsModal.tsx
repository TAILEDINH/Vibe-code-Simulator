import { useEffect, useMemo, useState } from 'react';
import {
  Accessibility,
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
  AVAILABLE_THEME_IDS,
  THEME_PROTOTYPES,
  applyThemePrototypeToDom,
  type ThemeId,
} from '../theme/designTokens';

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
    } else {
      audioManager.setPreviewSettings(null);
    }
  }, [open, settings]);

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

  const isVi = draft.locale === 'vi';
  const isDirty = useMemo(() => !areSettingsEqual(draft, settings), [draft, settings]);

  if (!open) return null;

  const isElectronDesktop =
    typeof window !== 'undefined' && Boolean(window.desktopSettings?.applyDisplay);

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
    });
  };

  const tabs: Array<{ id: SettingsTabId; label: string; icon: React.ReactNode }> = [
    { id: 'display', label: isVi ? 'Hiển thị' : 'Display', icon: <Monitor size={15} /> },
    { id: 'graphics', label: isVi ? 'Đồ họa' : 'Graphics', icon: <Sliders size={15} /> },
    { id: 'audio', label: isVi ? 'Âm thanh' : 'Audio', icon: <Volume2 size={15} /> },
    { id: 'language', label: isVi ? 'Ngôn ngữ' : 'Language', icon: <Globe size={15} /> },
    { id: 'controls', label: isVi ? 'Điều khiển' : 'Controls', icon: <Keyboard size={15} /> },
    {
      id: 'gameplay',
      label: isVi ? 'Lối chơi & Trợ năng' : 'Gameplay',
      icon: <Accessibility size={15} />,
    },
  ];

  return (
    <div
      className="menu-overlay-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={isVi ? 'Cài đặt hệ thống' : 'Settings'}
      data-testid="settings-modal"
    >
      <div className="menu-dialog-shell menu-dialog-wide">
        <header className="menu-dialog-header">
          <div>
            <h2 className="menu-dialog-title">
              {isVi ? 'Cài Đặt Hệ Thống' : 'Settings'}
            </h2>
            <p className="menu-dialog-subtitle">
              {isVi
                ? 'Cấu hình hiển thị, đồ họa, âm thanh và ngôn ngữ được lưu độc lập với các bản lưu tiến trình.'
                : 'Display, graphics, audio, and language preferences persist independently of your game saves.'}
            </p>
          </div>
          <button
            type="button"
            className="menu-icon-close"
            onClick={handleRequestClose}
            aria-label={isVi ? 'Đóng' : 'Close'}
          >
            <X size={16} />
          </button>
        </header>

        <div className="settings-layout">
          <nav className="settings-nav" aria-label="Settings Categories">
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

          <div className="settings-content">
            {tab === 'display' && (
              <div className="settings-section">
                <div className="settings-row">
                  <div>
                    <div className="settings-row-title">
                      {isVi ? 'Chế độ cửa sổ' : 'Window Mode'}
                    </div>
                    <div className="settings-row-desc">
                      {isElectronDesktop
                        ? isVi
                          ? 'Áp dụng trực tiếp cho cửa sổ ứng dụng desktop.'
                          : 'Applied directly to the desktop application window.'
                        : isVi
                        ? 'Hỗ trợ cửa sổ chuẩn hoặc Toàn màn hình trình duyệt.'
                        : 'Supports standard window or browser Fullscreen mode.'}
                    </div>
                  </div>
                  <div className="menu-segmented">
                    {(
                      [
                        ['windowed', isVi ? 'Cửa sổ' : 'Windowed'],
                        ['borderless', isVi ? 'Không viền' : 'Borderless'],
                        ['fullscreen', isVi ? 'Toàn màn hình' : 'Fullscreen'],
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
                    <div className="settings-row-title">
                      {isVi ? 'Độ phân giải mục tiêu' : 'Target Resolution'}
                    </div>
                    <div className="settings-row-desc">
                      {isVi
                        ? 'Tự động thích ứng theo màn hình hoặc chọn khung cố định cho chế độ cửa sổ.'
                        : 'Adapt automatically to your display or lock a fixed windowed resolution.'}
                    </div>
                  </div>
                  <select
                    className="menu-text-input"
                    style={{ width: 196 }}
                    value={draft.resolution}
                    onChange={(e) =>
                      setDraft((d) => ({
                        ...d,
                        resolution: e.target.value as DisplayResolutionId,
                      }))
                    }
                  >
                    <option value="auto">{isVi ? 'Tự động (Khuyên dùng)' : 'Auto (Recommended)'}</option>
                    <option value="1280x720">1280 × 720 (HD)</option>
                    <option value="1366x860">1366 × 860 (Studio)</option>
                    <option value="1600x900">1600 × 900 (HD+)</option>
                    <option value="1920x1080">1920 × 1080 (Full HD)</option>
                  </select>
                </div>

                <div className="settings-row">
                  <div>
                    <div className="settings-row-title">
                      {isVi ? 'Tỷ lệ giao diện (UI Scale)' : 'UI Scale'}
                    </div>
                    <div className="settings-row-desc">
                      {isVi
                        ? 'Điều chỉnh kích thước chữ và thanh công cụ phù hợp độ phân giải màn hình.'
                        : 'Scale interface text and HUD panels for comfortable legibility.'}
                    </div>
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
                      <div className="settings-row-title">
                        {isVi ? 'Chế độ giao diện' : 'UI Theme'}
                      </div>
                      <div className="settings-row-desc">
                        {isVi
                          ? 'Chọn giao diện Sáng ấm áp (mặc định) hoặc Tối phân tầng êm mắt (Soft Cyber Layers).'
                          : 'Choose warm Light mode (default) or stepped slate-navy Dark mode (Soft Cyber Layers).'}
                      </div>
                    </div>
                    <div className="menu-segmented" role="group" aria-label={isVi ? 'Chế độ giao diện' : 'UI Theme'}>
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
                          <span>
                            {id === 'light'
                              ? isVi
                                ? 'Sáng'
                                : 'Light'
                              : isVi
                              ? 'Tối'
                              : 'Dark'}
                          </span>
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
                    <div className="settings-row-title">
                      {isVi ? 'Mức chất lượng đồ họa' : 'Quality Preset'}
                    </div>
                    <div className="settings-row-desc">
                      {isVi
                        ? 'Tự động cân bằng độ sắc nét canvas, bóng đổ, hiệu ứng ánh sáng và mật độ phố.'
                        : 'Balances canvas pixel density, shadows, daylight effects, and street density.'}
                    </div>
                  </div>
                  <div className="menu-segmented">
                    {(
                      [
                        ['low', isVi ? 'Thấp' : 'Low'],
                        ['medium', isVi ? 'Trung bình' : 'Medium'],
                        ['high', isVi ? 'Cao' : 'High'],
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
                    <div className="settings-row-title">{isVi ? 'Chất lượng bóng đổ' : 'Shadow Quality'}</div>
                    <div className="settings-row-desc">
                      {isVi ? 'Bóng tiếp đất của nhân vật, xe cộ và tòa nhà.' : 'Contact shadows beneath characters, vehicles, and buildings.'}
                    </div>
                  </div>
                  <div className="menu-segmented">
                    {(
                      [
                        ['off', isVi ? 'Tắt' : 'Off'],
                        ['soft', isVi ? 'Mềm' : 'Soft'],
                        ['high', isVi ? 'Cao' : 'High'],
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
                    <div className="settings-row-title">{isVi ? 'Hiệu ứng ánh sáng' : 'Effects Quality'}</div>
                    <div className="settings-row-desc">
                      {isVi ? 'Tia nắng cửa sổ, hiệu ứng hoàn thành và ánh sáng môi trường.' : 'Window daylight beams, milestone cues, and atmospheric glow.'}
                    </div>
                  </div>
                  <div className="menu-segmented">
                    {(
                      [
                        ['minimal', isVi ? 'Tối giản' : 'Minimal'],
                        ['standard', isVi ? 'Tiêu chuẩn' : 'Standard'],
                        ['full', isVi ? 'Đầy đủ' : 'Full'],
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
                    <div className="settings-row-title">{isVi ? 'Khử răng cưa (Anti-Aliasing)' : 'Anti-Aliasing'}</div>
                    <div className="settings-row-desc">
                      {isVi ? 'Làm mịn đường nét isometric trên bản đồ 2.5D.' : 'Smooths isometric geometry and character outlines on canvas.'}
                    </div>
                  </div>
                  <button
                    type="button"
                    className={`menu-toggle-btn ${draft.antiAliasing ? 'on' : ''}`}
                    onClick={() => setDraft((d) => ({ ...d, antiAliasing: !d.antiAliasing }))}
                  >
                    {draft.antiAliasing ? (isVi ? 'Bật' : 'On') : isVi ? 'Tắt' : 'Off'}
                  </button>
                </div>

                <div className="settings-row">
                  <div>
                    <div className="settings-row-title">{isVi ? 'Giới hạn khung hình (FPS)' : 'Frame Rate Limit'}</div>
                    <div className="settings-row-desc">
                      {isVi ? 'Giảm tải GPU/pin trên laptop bằng mức 30 hoặc 60 FPS.' : 'Cap canvas rendering at 30 or 60 FPS to reduce laptop heat.'}
                    </div>
                  </div>
                  <div className="menu-segmented">
                    {(
                      [
                        [30, '30 FPS'],
                        [60, '60 FPS'],
                        [0, isVi ? 'Không giới hạn' : 'Unlimited'],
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
                    <div className="settings-row-title">{isVi ? 'Mật độ xe cộ & người đi bộ' : 'Neighborhood Traffic Density'}</div>
                    <div className="settings-row-desc">
                      {isVi ? 'Số lượng phương tiện và người dân di chuyển ngoài phố.' : 'Controls active street vehicles and walking pedestrians outside.'}
                    </div>
                  </div>
                  <div className="menu-segmented">
                    {(
                      [
                        ['low', isVi ? 'Thưa' : 'Low'],
                        ['standard', isVi ? 'Vừa' : 'Standard'],
                        ['lively', isVi ? 'Nhộn nhịp' : 'Lively'],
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
                    <div className="settings-row-title">{isVi ? 'Tắt toàn bộ âm thanh' : 'Mute All Audio'}</div>
                    <div className="settings-row-desc">
                      {isVi ? 'Ngắt tức thời nhạc nền, âm thanh môi trường, hiệu ứng thế giới và UI.' : 'Immediately silences music, ambient soundscapes, world SFX, and UI cues.'}
                    </div>
                  </div>
                  <button
                    type="button"
                    data-testid="settings-audio-mute-btn"
                    className={`menu-toggle-btn ${draft.muted ? 'on' : ''}`}
                    onClick={() => {
                      setDraft((d) => ({ ...d, muted: !d.muted }));
                    }}
                  >
                    {draft.muted ? (isVi ? 'Đang tắt tiếng' : 'Muted') : isVi ? 'Đang bật' : 'Active'}
                  </button>
                </div>

                {(
                  [
                    [
                      'masterVolume',
                      isVi ? 'Âm lượng tổng (Master)' : 'Master Volume',
                      isVi ? 'Điều chỉnh toàn bộ các kênh âm thanh của trò chơi.' : 'Global gain controlling all audio buses together.',
                    ],
                    [
                      'musicVolume',
                      isVi ? 'Nhạc nền gốc (Music)' : 'Music Volume',
                      isVi ? 'Nhạc Menu Chính, Physical Space, Virtual Studio và Học viện.' : 'Main Menu, Physical Space, Virtual Studio, and Academy themes.',
                    ],
                    [
                      'sfxVolume',
                      isVi ? 'Hiệu ứng trò chơi (SFX)' : 'SFX Volume',
                      isVi ? 'Xây dựng, bước chân, gõ phím AI Agent và cột mốc phát hành.' : 'Construction, footsteps, workstation activity, and milestones.',
                    ],
                    [
                      'ambientVolume',
                      isVi ? 'Âm thanh môi trường (Ambient)' : 'Ambient Volume',
                      isVi ? 'Gió sáng, xe cộ lướt qua ngoài phố và không gian tầng 42.' : 'Morning neighborhood breeze, passing vehicles, and 42nd-floor air.',
                    ],
                    [
                      'uiVolume',
                      isVi ? 'Âm thanh giao diện (UI)' : 'UI Sound Volume',
                      isVi ? 'Nút bấm menu, mở bảng quản lý, lưu game và tin nhắn nhóm.' : 'Menu clicks, panel transitions, save chimes, and company chat.',
                    ],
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
                    <span>{isVi ? 'Thử âm UI' : 'Test UI'}</span>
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
                    <span>{isVi ? 'Thử âm SFX' : 'Test SFX'}</span>
                  </button>
                </div>
              </div>
            )}

            {tab === 'language' && (
              <div className="settings-section">
                <div className="settings-row">
                  <div>
                    <div className="settings-row-title">{isVi ? 'Ngôn ngữ hiển thị' : 'Interface Language'}</div>
                    <div className="settings-row-desc">
                      {isVi
                        ? 'Cập nhật ngay toàn bộ menu chính, giao diện trong game và học viện.'
                        : 'Updates the Main Menu, gameplay HUD, and Academy immediately.'}
                    </div>
                  </div>
                  <div className="menu-segmented">
                    <button
                      type="button"
                      className={draft.locale === 'vi' ? 'active' : ''}
                      onClick={() => setDraft((d) => ({ ...d, locale: 'vi' }))}
                    >
                      Tiếng Việt
                    </button>
                    <button
                      type="button"
                      className={draft.locale === 'en' ? 'active' : ''}
                      onClick={() => setDraft((d) => ({ ...d, locale: 'en' }))}
                    >
                      English
                    </button>
                  </div>
                </div>
              </div>
            )}

            {tab === 'controls' && (
              <div className="settings-section">
                <div className="controls-table">
                  {(
                    [
                      ['Esc', isVi ? 'Mở / Đóng Menu Tạm Dừng (hoặc đóng hộp thoại hiện tại)' : 'Open / Close Pause Menu (or close active modal)'],
                      [isVi ? 'Kéo chuột trái / giữa' : 'Left / Middle Drag', isVi ? 'Di chuyển góc nhìn bản đồ 2.5D' : 'Pan the 2.5D studio camera'],
                      [isVi ? 'Cuộn chuột' : 'Mouse Wheel', isVi ? 'Phóng to / Thu nhỏ bản đồ' : 'Zoom camera in and out'],
                      ['R', isVi ? 'Xoay nội thất trong chế độ Xây dựng' : 'Rotate furniture item in Build Mode'],
                      ['Ctrl + Z / Ctrl + Y', isVi ? 'Hoàn tác / Làm lại bố cục văn phòng ảo' : 'Undo / Redo Virtual Studio layout changes'],
                      [isVi ? 'Nhấp vùng nội thất' : 'Click Room Zones', isVi ? 'Mở bàn làm việc, học viện, sản phẩm hoặc nghỉ ngơi' : 'Open Workstation, Academy, Products, or Sleep'],
                    ] as Array<[string, string]>
                  ).map(([key, action]) => (
                    <div className="controls-row" key={key}>
                      <kbd className="controls-key mono">{key}</kbd>
                      <span>{action}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {tab === 'gameplay' && (
              <div className="settings-section">
                <div className="settings-row">
                  <div>
                    <div className="settings-row-title">{isVi ? 'Độ nhạy kéo camera' : 'Camera Pan Sensitivity'}</div>
                    <div className="settings-row-desc">
                      {isVi ? 'Tốc độ di chuyển bản đồ khi kéo chuột.' : 'Controls pan responsiveness when dragging the 2.5D map.'}
                    </div>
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
                    <div className="settings-row-title">{isVi ? 'Tốc độ mô phỏng mặc định' : 'Default Simulation Speed'}</div>
                    <div className="settings-row-desc">
                      {isVi ? 'Áp dụng khi khởi tạo trò chơi mới.' : 'Applied automatically when starting a New Game.'}
                    </div>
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
                    <div className="settings-row-title">{isVi ? 'Chu kỳ tự động lưu' : 'Autosave Interval'}</div>
                    <div className="settings-row-desc">
                      {isVi ? 'Tự động sao lưu an toàn vào ô Tự động lưu.' : 'Periodically stores safe progress into the Autosave slot.'}
                    </div>
                  </div>
                  <div className="menu-segmented">
                    {(
                      [
                        [0, isVi ? 'Tắt' : 'Off'],
                        [60, isVi ? '1 phút' : '1 min'],
                        [180, isVi ? '3 phút' : '3 min'],
                        [300, isVi ? '5 phút' : '5 min'],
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
                    <div className="settings-row-title">{isVi ? 'Chữ độ tương phản cao' : 'High-Readability Text'}</div>
                    <div className="settings-row-desc">
                      {isVi ? 'Tăng độ đậm và tương phản cho văn bản trong bảng quản lý.' : 'Boosts text contrast and weight across menus and panels.'}
                    </div>
                  </div>
                  <button
                    type="button"
                    className={`menu-toggle-btn ${draft.highReadabilityText ? 'on' : ''}`}
                    onClick={() =>
                      setDraft((d) => ({ ...d, highReadabilityText: !d.highReadabilityText }))
                    }
                  >
                    {draft.highReadabilityText ? (isVi ? 'Bật' : 'On') : isVi ? 'Tắt' : 'Off'}
                  </button>
                </div>

                <div className="settings-row">
                  <div>
                    <div className="settings-row-title">{isVi ? 'Giảm chuyển động (Reduced Motion)' : 'Reduced Motion'}</div>
                    <div className="settings-row-desc">
                      {isVi ? 'Giảm hiệu ứng rung lắc camera và chuyển cảnh động.' : 'Reduces ambient camera motion and interface transitions.'}
                    </div>
                  </div>
                  <button
                    type="button"
                    className={`menu-toggle-btn ${draft.reducedMotion ? 'on' : ''}`}
                    onClick={() => setDraft((d) => ({ ...d, reducedMotion: !d.reducedMotion }))}
                  >
                    {draft.reducedMotion ? (isVi ? 'Bật' : 'On') : isVi ? 'Tắt' : 'Off'}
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
            <span>{isVi ? 'Khôi phục mặc định' : 'Restore Defaults'}</span>
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {isDirty && (
              <span style={{ fontSize: 12, color: 'var(--amber-dark)', fontWeight: 600 }}>
                {isVi ? 'Có thay đổi chưa áp dụng' : 'Unsaved changes'}
              </span>
            )}
            <button type="button" className="menu-btn-secondary" onClick={handleRequestClose}>
              {isVi ? 'Hủy' : 'Cancel'}
            </button>
            <button
              type="button"
              className="menu-btn-primary"
              data-testid="settings-apply-btn"
              disabled={!isDirty}
              onClick={handleApply}
            >
              {isVi ? 'Áp dụng' : 'Apply'}
            </button>
          </div>
        </footer>
      </div>

      {/* Unsaved Changes Guard */}
      {confirmDiscardOpen && (
        <div className="menu-subconfirm-backdrop">
          <div className="menu-subconfirm-card">
            <h3 style={{ margin: 0, fontSize: 16 }}>
              {isVi ? 'Bỏ các thay đổi chưa lưu?' : 'Discard unsaved changes?'}
            </h3>
            <p style={{ margin: '8px 0 16px', fontSize: 13, color: 'var(--ink-secondary)' }}>
              {isVi
                ? 'Bạn đã chỉnh sửa một số mục cài đặt nhưng chưa nhấn Áp dụng.'
                : 'You have modified settings that have not been applied yet.'}
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button
                type="button"
                className="menu-btn-secondary"
                onClick={() => setConfirmDiscardOpen(false)}
              >
                {isVi ? 'Quay lại' : 'Keep Editing'}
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
                {isVi ? 'Bỏ thay đổi' : 'Discard'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reversible 10-Second Display Confirmation */}
      {displayConfirm && (
        <div className="menu-subconfirm-backdrop">
          <div className="menu-subconfirm-card">
            <h3 style={{ margin: 0, fontSize: 16 }}>
              {isVi ? 'Giữ thiết lập hiển thị mới?' : 'Keep new display settings?'}
            </h3>
            <p style={{ margin: '8px 0 16px', fontSize: 13, color: 'var(--ink-secondary)' }}>
              {isVi
                ? `Tự động hoàn tác về thiết lập cũ sau ${displayConfirm.secondsLeft} giây nếu bạn không xác nhận.`
                : `Reverting automatically to previous display settings in ${displayConfirm.secondsLeft}s.`}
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
                {isVi ? 'Hoàn tác ngay' : 'Revert Now'}
              </button>
              <button
                type="button"
                className="menu-btn-primary"
                onClick={() => setDisplayConfirm(null)}
              >
                {isVi ? 'Giữ thay đổi' : 'Keep Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
