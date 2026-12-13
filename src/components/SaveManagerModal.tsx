import { useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronUp,
  Download,
  Edit3,
  FolderOpen,
  RotateCcw,
  Save,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  AUTOSAVE_SLOT_ID,
  commitImportedSave,
  deleteSaveSlot,
  exportSaveSlotToFile,
  formatPlaytime,
  listSaveSlots,
  loadFromSlot,
  recoverSlotFromBackup,
  renameSaveSlot,
  saveToSlot,
  validateImportedSaveJson,
  type ImportValidationResult,
  type SaveLoadResult,
  type SaveSlotMetadata,
} from '../engine/saveManager';
import { formatCurrency } from '../i18n/format';
import { audioManager } from '../core/audio/audioManager';
import type { Locale } from '../i18n/types';
import type { GameState } from '../types/game';

interface SaveManagerModalProps {
  open: boolean;
  mode: 'load' | 'save';
  locale: Locale;
  activeSlotId: string | null;
  currentState?: GameState;
  currentPlaytimeSec?: number;
  onClose: () => void;
  onLoaded: (result: SaveLoadResult) => void;
  onSaved?: (slot: SaveSlotMetadata) => void;
  onSlotsChanged?: () => void;
}

export function SaveManagerModal({
  open,
  mode,
  locale,
  activeSlotId,
  currentState,
  currentPlaytimeSec = 0,
  onClose,
  onLoaded,
  onSaved,
  onSlotsChanged,
}: SaveManagerModalProps) {
  const isVi = locale === 'vi';
  const [slots, setSlots] = useState<SaveSlotMetadata[]>(() => listSaveSlots());
  const [newSaveName, setNewSaveName] = useState(
    () => currentState?.studioName || (isVi ? 'Bản lưu Studio' : 'Studio Save')
  );
  const [expandedSlotId, setExpandedSlotId] = useState<string | null>(null);
  const [renamingSlotId, setRenamingSlotId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmOverwriteId, setConfirmOverwriteId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    tone: 'ok' | 'err';
    text: string;
  } | null>(null);

  // Import state
  const [pendingImport, setPendingImport] = useState<{
    validated: ImportValidationResult;
    customName: string;
    targetMode: 'new' | 'replace';
    replaceSlotId: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!open) return null;

  const refreshSlots = () => {
    const latest = listSaveSlots();
    setSlots(latest);
    onSlotsChanged?.();
  };

  const formatTimestamp = (ts: number) => {
    try {
      return new Intl.DateTimeFormat(isVi ? 'vi-VN' : 'en-US', {
        year: 'numeric',
        month: 'short',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(ts));
    } catch {
      return new Date(ts).toLocaleString();
    }
  };

  const kindLabel = (kind: SaveSlotMetadata['kind']) => {
    if (kind === 'autosave') return isVi ? 'Tự động lưu' : 'Autosave';
    if (kind === 'imported') return isVi ? 'Đã nhập' : 'Imported';
    return isVi ? 'Thủ công' : 'Manual';
  };

  const compatText = (slot: SaveSlotMetadata) => {
    if (slot.compatibility === 'compatible') {
      return isVi ? `Tương thích (v${slot.saveVersion})` : `Compatible (v${slot.saveVersion})`;
    }
    if (slot.compatibility === 'migratable') {
      return isVi
        ? `Tự nâng cấp v${slot.saveVersion}`
        : `Auto-migrates v${slot.saveVersion}`;
    }
    if (slot.compatibility === 'incompatible') {
      return isVi ? `Phiên bản mới hơn v${slot.saveVersion}` : `Newer build v${slot.saveVersion}`;
    }
    return isVi ? 'Dữ liệu lỗi' : 'Corrupted';
  };

  const handleCreateManualSave = () => {
    if (!currentState) return;
    const trimmed = newSaveName.trim() || (isVi ? 'Bản lưu mới' : 'New Save');
    const saved = saveToSlot(currentState, {
      name: trimmed,
      kind: 'manual',
      playtimeSec: currentPlaytimeSec,
    });
    refreshSlots();
    audioManager.playUi('ui_success');
    setFeedback({
      tone: 'ok',
      text: isVi ? `Đã lưu thành công: "${saved.name}"` : `Saved successfully: "${saved.name}"`,
    });
    onSaved?.(saved);
  };

  const handleOverwriteSlot = (slot: SaveSlotMetadata) => {
    if (!currentState) return;
    const saved = saveToSlot(currentState, {
      slotId: slot.id,
      name: slot.name,
      kind: slot.id === AUTOSAVE_SLOT_ID ? 'autosave' : 'manual',
      playtimeSec: currentPlaytimeSec,
    });
    setConfirmOverwriteId(null);
    refreshSlots();
    audioManager.playUi('ui_success');
    setFeedback({
      tone: 'ok',
      text: isVi ? `Đã ghi đè "${saved.name}"` : `Overwrote "${saved.name}"`,
    });
    onSaved?.(saved);
  };

  const handleLoadSlot = (slot: SaveSlotMetadata) => {
    const res = loadFromSlot(slot.id);
    if (!res.ok) {
      audioManager.playUi('ui_error');
      setFeedback({
        tone: 'err',
        text: res.error || (isVi ? 'Không thể tải bản lưu này.' : 'Unable to load this save.'),
      });
      refreshSlots();
      return;
    }
    audioManager.playUi('ui_confirm');
    onLoaded(res);
  };

  const handleRenameCommit = (slotId: string) => {
    const updated = renameSaveSlot(slotId, renameDraft);
    setRenamingSlotId(null);
    if (updated) {
      refreshSlots();
      audioManager.playUi('ui_confirm');
      setFeedback({
        tone: 'ok',
        text: isVi ? `Đã đổi tên thành "${updated.name}"` : `Renamed to "${updated.name}"`,
      });
    }
  };

  const handleDeleteCommit = (slotId: string) => {
    deleteSaveSlot(slotId);
    setConfirmDeleteId(null);
    refreshSlots();
    audioManager.playUi('ui_cancel');
    setFeedback({
      tone: 'ok',
      text: isVi ? 'Đã xóa bản lưu đã chọn.' : 'Deleted selected save slot.',
    });
  };

  const handleRecoverBackup = (slotId: string) => {
    const ok = recoverSlotFromBackup(slotId);
    refreshSlots();
    audioManager.playUi(ok ? 'ui_success' : 'ui_error');
    setFeedback(
      ok
        ? {
            tone: 'ok',
            text: isVi
              ? 'Đã khôi phục thành công từ bản sao lưu dự phòng.'
              : 'Successfully restored save from automatic backup.',
          }
        : {
            tone: 'err',
            text: isVi
              ? 'Không tìm thấy bản sao lưu dự phòng hợp lệ.'
              : 'No valid backup file was available for recovery.',
          }
    );
  };

  const handleExport = async (slot: SaveSlotMetadata) => {
    const res = await exportSaveSlotToFile(slot.id);
    if (res.canceled) return;
    if (res.ok) {
      audioManager.playUi('ui_success');
      setFeedback({
        tone: 'ok',
        text: isVi
          ? `Đã xuất tệp lưu: ${res.fileName ?? 'save.aifs.json'}`
          : `Exported save file: ${res.fileName ?? 'save.aifs.json'}`,
      });
    } else {
      audioManager.playUi('ui_error');
      setFeedback({
        tone: 'err',
        text: res.error || (isVi ? 'Xuất bản lưu thất bại.' : 'Save export failed.'),
      });
    }
  };

  const processImportedText = (rawText: string) => {
    const validated = validateImportedSaveJson(rawText);
    if (!validated.ok) {
      audioManager.playUi('ui_error');
      setFeedback({
        tone: 'err',
        text: validated.error || (isVi ? 'Tệp lưu không hợp lệ.' : 'Invalid save file.'),
      });
      return;
    }
    audioManager.playUi('ui_confirm');
    setFeedback(null);
    setPendingImport({
      validated,
      customName: validated.suggestedName || (isVi ? 'Bản lưu nhập' : 'Imported Studio'),
      targetMode: 'new',
      replaceSlotId: slots[0]?.id ?? '',
    });
  };

  const handleTriggerImport = async () => {
    setFeedback(null);
    if (typeof window !== 'undefined' && window.desktopSaveSlots?.importSaveDialog) {
      const res = await window.desktopSaveSlots.importSaveDialog();
      if (res.canceled) return;
      if (!res.ok || !res.content) {
        setFeedback({
          tone: 'err',
          text: res.error || (isVi ? 'Không đọc được tệp lưu.' : 'Could not read save file.'),
        });
        return;
      }
      processImportedText(res.content);
      return;
    }
    fileInputRef.current?.click();
  };

  const handleCommitImport = (loadImmediately: boolean) => {
    if (!pendingImport) return;
    const saved = commitImportedSave(pendingImport.validated, {
      targetSlotId:
        pendingImport.targetMode === 'replace' && pendingImport.replaceSlotId
          ? pendingImport.replaceSlotId
          : undefined,
      customName: pendingImport.customName,
    });
    setPendingImport(null);
    refreshSlots();
    if (!saved) {
      setFeedback({
        tone: 'err',
        text: isVi ? 'Không thể lưu dữ liệu đã nhập.' : 'Could not store imported save.',
      });
      return;
    }
    if (loadImmediately) {
      const loaded = loadFromSlot(saved.id);
      if (loaded.ok) {
        onLoaded(loaded);
        return;
      }
    }
    setFeedback({
      tone: 'ok',
      text: isVi
        ? `Đã nhập thành công: "${saved.name}"`
        : `Imported successfully: "${saved.name}"`,
    });
  };

  return (
    <div
      className="menu-overlay-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={mode === 'save' ? (isVi ? 'Lưu trò chơi' : 'Save Game') : (isVi ? 'Tải trò chơi' : 'Load Game')}
      data-testid="save-manager-modal"
    >
      <div className="menu-dialog-shell menu-dialog-wide">
        <header className="menu-dialog-header">
          <div>
            <h2 className="menu-dialog-title">
              {mode === 'save'
                ? isVi
                  ? 'Lưu Trò Chơi'
                  : 'Save Game'
                : isVi
                ? 'Tải & Quản Lý Bản Lưu'
                : 'Load & Manage Saves'}
            </h2>
            <p className="menu-dialog-subtitle">
              {isVi
                ? 'Quản lý nhiều bản lưu độc lập, xuất tệp dự phòng (.aifs.json) hoặc nhập tiến trình từ máy khác.'
                : 'Manage independent save slots, export portable backups (.aifs.json), or import saves safely.'}
            </p>
          </div>
          <div className="menu-dialog-header-actions">
            <button
              type="button"
              className="menu-btn-secondary"
              data-testid="save-import-btn"
              onClick={handleTriggerImport}
            >
              <Upload size={14} />
              <span>{isVi ? 'Nhập Bản Lưu' : 'Import Save'}</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,.aifs.json,application/json"
              style={{ display: 'none' }}
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (!file) return;
                const reader = new FileReader();
                reader.onload = () => {
                  processImportedText(String(reader.result ?? ''));
                };
                reader.onerror = () => {
                  setFeedback({
                    tone: 'err',
                    text: isVi ? 'Lỗi khi đọc tệp.' : 'Failed to read file.',
                  });
                };
                reader.readAsText(file);
              }}
            />
            <button
              type="button"
              className="menu-icon-close"
              onClick={onClose}
              aria-label={isVi ? 'Đóng' : 'Close'}
            >
              <X size={16} />
            </button>
          </div>
        </header>

        <div className="menu-dialog-body">
          {feedback && (
            <div
              className={`menu-inline-alert ${feedback.tone === 'err' ? 'error' : 'success'}`}
              role="status"
            >
              {feedback.tone === 'err' ? <AlertTriangle size={15} /> : <Check size={15} />}
              <span>{feedback.text}</span>
            </div>
          )}

          {/* New Manual Save Row (Save Mode Only) */}
          {mode === 'save' && currentState && (
            <div className="save-create-bar">
              <div style={{ flex: 1, minWidth: 200 }}>
                <label className="menu-field-label" htmlFor="new-save-slot-name">
                  {isVi ? 'Tạo bản lưu thủ công mới' : 'Create New Manual Save'}
                </label>
                <input
                  id="new-save-slot-name"
                  type="text"
                  className="menu-text-input"
                  maxLength={48}
                  value={newSaveName}
                  onChange={(e) => setNewSaveName(e.target.value)}
                  placeholder={isVi ? 'Ví dụ: Trước khi mở rộng tầng 2' : 'e.g. Before Studio Expansion'}
                />
              </div>
              <button
                type="button"
                className="menu-btn-primary"
                data-testid="save-create-new-btn"
                onClick={handleCreateManualSave}
              >
                <Save size={15} />
                <span>{isVi ? 'Lưu Mới' : 'Save New Slot'}</span>
              </button>
            </div>
          )}

          {/* Validated Import Review & Conflict Resolution */}
          {pendingImport && pendingImport.validated.gameState && (
            <div className="save-import-review" data-testid="save-import-review">
              <div className="save-import-review-head">
                <strong>
                  {isVi ? 'Xác nhận nhập bản lưu hợp lệ' : 'Confirm Validated Save Import'}
                </strong>
                <span className="mono" style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>
                  {isVi ? 'Ngày' : 'Day'}{' '}
                  {(pendingImport.validated.gameState.calendar?.totalDaysElapsed ?? 0) + 1} ·{' '}
                  {formatCurrency(pendingImport.validated.gameState.money, locale)} · v
                  {pendingImport.validated.saveVersion}
                </span>
              </div>

              <div className="save-import-grid">
                <div>
                  <label className="menu-field-label" htmlFor="import-slot-name">
                    {isVi ? 'Tên bản lưu sau khi nhập' : 'Imported Save Name'}
                  </label>
                  <input
                    id="import-slot-name"
                    type="text"
                    className="menu-text-input"
                    maxLength={48}
                    value={pendingImport.customName}
                    onChange={(e) =>
                      setPendingImport((p) => (p ? { ...p, customName: e.target.value } : null))
                    }
                  />
                </div>
                <div>
                  <label className="menu-field-label">
                    {isVi ? 'Cách lưu vào danh sách' : 'Import Destination'}
                  </label>
                  <div className="menu-segmented">
                    <button
                      type="button"
                      className={pendingImport.targetMode === 'new' ? 'active' : ''}
                      onClick={() =>
                        setPendingImport((p) => (p ? { ...p, targetMode: 'new' } : null))
                      }
                    >
                      {isVi ? 'Tạo ô lưu mới (An toàn)' : 'Create New Slot (Safe)'}
                    </button>
                    {slots.length > 0 && (
                      <button
                        type="button"
                        className={pendingImport.targetMode === 'replace' ? 'active' : ''}
                        onClick={() =>
                          setPendingImport((p) => (p ? { ...p, targetMode: 'replace' } : null))
                        }
                      >
                        {isVi ? 'Ghi đè ô có sẵn' : 'Overwrite Existing'}
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {pendingImport.targetMode === 'replace' && slots.length > 0 && (
                <div>
                  <label className="menu-field-label" htmlFor="import-replace-select">
                    {isVi ? 'Chọn ô lưu cần ghi đè' : 'Choose Slot to Overwrite'}
                  </label>
                  <select
                    id="import-replace-select"
                    className="menu-text-input"
                    value={pendingImport.replaceSlotId}
                    onChange={(e) =>
                      setPendingImport((p) => (p ? { ...p, replaceSlotId: e.target.value } : null))
                    }
                  >
                    {slots.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({isVi ? 'Ngày' : 'Day'} {s.gameDay})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="save-import-actions">
                <button
                  type="button"
                  className="menu-btn-ghost"
                  onClick={() => setPendingImport(null)}
                >
                  {isVi ? 'Hủy' : 'Cancel'}
                </button>
                <button
                  type="button"
                  className="menu-btn-secondary"
                  onClick={() => handleCommitImport(false)}
                >
                  {isVi ? 'Chỉ Nhập Vào Danh Sách' : 'Import to List'}
                </button>
                <button
                  type="button"
                  className="menu-btn-primary"
                  onClick={() => handleCommitImport(true)}
                >
                  <FolderOpen size={14} />
                  <span>{isVi ? 'Nhập & Chơi Ngay' : 'Import & Load'}</span>
                </button>
              </div>
            </div>
          )}

          {/* Save Slots List */}
          {slots.length === 0 ? (
            <div className="save-empty-state">
              <p style={{ margin: 0, fontWeight: 700, fontSize: 15 }}>
                {isVi ? 'Chưa có bản lưu nào.' : 'No saved games yet.'}
              </p>
              <p style={{ margin: '6px 0 0', fontSize: 13, color: 'var(--ink-secondary)' }}>
                {isVi
                  ? 'Bắt đầu trò chơi mới hoặc nhập tệp bản lưu (.aifs.json) từ thiết bị khác.'
                  : 'Start a New Game or import a portable save file (.aifs.json) from another device.'}
              </p>
            </div>
          ) : (
            <div className="save-slot-list">
              {slots.map((slot) => {
                const isActive = slot.id === activeSlotId;
                const isExpanded = expandedSlotId === slot.id;
                const isRenaming = renamingSlotId === slot.id;
                const isConfirmDelete = confirmDeleteId === slot.id;
                const isConfirmOverwrite = confirmOverwriteId === slot.id;
                const isLoadable =
                  slot.compatibility === 'compatible' || slot.compatibility === 'migratable';

                return (
                  <div
                    key={slot.id}
                    className={`save-slot-row ${isActive ? 'active-slot' : ''} ${
                      !isLoadable ? 'issue-slot' : ''
                    }`}
                    data-testid={`save-slot-${slot.id}`}
                  >
                    <div className="save-slot-main">
                      <div className="save-slot-info">
                        {isRenaming ? (
                          <div className="save-rename-inline">
                            <input
                              type="text"
                              className="menu-text-input"
                              maxLength={48}
                              value={renameDraft}
                              onChange={(e) => setRenameDraft(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') handleRenameCommit(slot.id);
                                if (e.key === 'Escape') setRenamingSlotId(null);
                              }}
                              autoFocus
                            />
                            <button
                              type="button"
                              className="menu-btn-primary menu-btn-compact"
                              onClick={() => handleRenameCommit(slot.id)}
                            >
                              {isVi ? 'Lưu tên' : 'Save'}
                            </button>
                            <button
                              type="button"
                              className="menu-btn-ghost menu-btn-compact"
                              onClick={() => setRenamingSlotId(null)}
                            >
                              {isVi ? 'Hủy' : 'Cancel'}
                            </button>
                          </div>
                        ) : (
                          <div className="save-slot-title-line">
                            <span className="save-slot-name">{slot.name}</span>
                            <span className="save-slot-meta-sep">·</span>
                            <span className="save-slot-kind">{kindLabel(slot.kind)}</span>
                            {isActive && (
                              <>
                                <span className="save-slot-meta-sep">·</span>
                                <span className="save-slot-active-label">
                                  {isVi ? 'Đang dùng' : 'Current'}
                                </span>
                              </>
                            )}
                          </div>
                        )}

                        <div className="save-slot-metrics mono">
                          <span>
                            {isVi ? 'Ngày' : 'Day'} {slot.gameDay} ({slot.formattedGameDate})
                          </span>
                          <span className="save-slot-meta-sep">·</span>
                          <span>{formatCurrency(slot.moneyUsd, locale)}</span>
                          <span className="save-slot-meta-sep">·</span>
                          <span>
                            {slot.productsCount} {isVi ? 'sản phẩm' : 'products'}
                          </span>
                          <span className="save-slot-meta-sep">·</span>
                          <span>{formatPlaytime(slot.playtimeSec, locale)}</span>
                        </div>

                        <div className="save-slot-sub">
                          <span>
                            {isVi ? 'Lưu lúc' : 'Saved'} {formatTimestamp(slot.savedAt)}
                          </span>
                          <span className="save-slot-meta-sep">·</span>
                          <span
                            className={
                              slot.compatibility === 'compatible'
                                ? 'compat-ok'
                                : slot.compatibility === 'migratable'
                                ? 'compat-warn'
                                : 'compat-err'
                            }
                          >
                            {compatText(slot)}
                          </span>
                        </div>
                      </div>

                      <div className="save-slot-actions">
                        {mode === 'load' ? (
                          isLoadable ? (
                            <button
                              type="button"
                              className="menu-btn-primary menu-btn-compact"
                              data-testid={`save-load-btn-${slot.id}`}
                              onClick={() => handleLoadSlot(slot)}
                            >
                              <FolderOpen size={14} />
                              <span>{isVi ? 'Tải' : 'Load'}</span>
                            </button>
                          ) : slot.compatibility === 'corrupted' ? (
                            <button
                              type="button"
                              className="menu-btn-secondary menu-btn-compact"
                              onClick={() => handleRecoverBackup(slot.id)}
                            >
                              <RotateCcw size={14} />
                              <span>{isVi ? 'Khôi phục' : 'Recover'}</span>
                            </button>
                          ) : null
                        ) : (
                          <button
                            type="button"
                            className="menu-btn-primary menu-btn-compact"
                            onClick={() => setConfirmOverwriteId(slot.id)}
                          >
                            <Save size={14} />
                            <span>{isVi ? 'Ghi đè' : 'Overwrite'}</span>
                          </button>
                        )}

                        <button
                          type="button"
                          className="menu-btn-icon-sm"
                          title={isVi ? 'Đổi tên' : 'Rename'}
                          aria-label={isVi ? 'Đổi tên' : 'Rename'}
                          onClick={() => {
                            setRenamingSlotId(slot.id);
                            setRenameDraft(slot.name);
                          }}
                        >
                          <Edit3 size={14} />
                        </button>

                        <button
                          type="button"
                          className="menu-btn-icon-sm"
                          title={isVi ? 'Xuất bản lưu (.aifs.json)' : 'Export save (.aifs.json)'}
                          aria-label={isVi ? 'Xuất bản lưu' : 'Export save'}
                          disabled={!isLoadable}
                          onClick={() => handleExport(slot)}
                        >
                          <Download size={14} />
                        </button>

                        <button
                          type="button"
                          className="menu-btn-icon-sm"
                          title={isVi ? 'Chi tiết' : 'Details'}
                          aria-label={isVi ? 'Chi tiết' : 'Details'}
                          onClick={() => setExpandedSlotId(isExpanded ? null : slot.id)}
                        >
                          {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                        </button>

                        <button
                          type="button"
                          className="menu-btn-icon-sm danger"
                          title={isVi ? 'Xóa bản lưu' : 'Delete save'}
                          aria-label={isVi ? 'Xóa bản lưu' : 'Delete save'}
                          onClick={() => setConfirmDeleteId(slot.id)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>

                    {isConfirmOverwrite && (
                      <div className="save-inline-confirm">
                        <span>
                          {isVi
                            ? `Ghi đè bản lưu "${slot.name}" bằng tiến trình hiện tại?`
                            : `Overwrite "${slot.name}" with your current progress?`}
                        </span>
                        <div className="save-inline-confirm-btns">
                          <button
                            type="button"
                            className="menu-btn-ghost menu-btn-compact"
                            onClick={() => setConfirmOverwriteId(null)}
                          >
                            {isVi ? 'Hủy' : 'Cancel'}
                          </button>
                          <button
                            type="button"
                            className="menu-btn-primary menu-btn-compact"
                            onClick={() => handleOverwriteSlot(slot)}
                          >
                            {isVi ? 'Xác nhận ghi đè' : 'Confirm Overwrite'}
                          </button>
                        </div>
                      </div>
                    )}

                    {isConfirmDelete && (
                      <div className="save-inline-confirm danger">
                        <span>
                          {isVi
                            ? `Xóa vĩnh viễn "${slot.name}"? Các bản lưu khác sẽ không bị ảnh hưởng.`
                            : `Permanently delete "${slot.name}"? Other save slots remain untouched.`}
                        </span>
                        <div className="save-inline-confirm-btns">
                          <button
                            type="button"
                            className="menu-btn-ghost menu-btn-compact"
                            onClick={() => setConfirmDeleteId(null)}
                          >
                            {isVi ? 'Hủy' : 'Cancel'}
                          </button>
                          <button
                            type="button"
                            className="menu-btn-danger menu-btn-compact"
                            onClick={() => handleDeleteCommit(slot.id)}
                          >
                            {isVi ? 'Xóa bản lưu' : 'Delete Save'}
                          </button>
                        </div>
                      </div>
                    )}

                    {isExpanded && (
                      <div className="save-slot-details">
                        <div>
                          <span className="detail-k">{isVi ? 'Khởi tạo' : 'Created'}:</span>{' '}
                          <span>{formatTimestamp(slot.createdAt)}</span>
                        </div>
                        <div>
                          <span className="detail-k">{isVi ? 'Uy tín' : 'Reputation'}:</span>{' '}
                          <span className="mono">{slot.reputation}</span>
                        </div>
                        <div>
                          <span className="detail-k">{isVi ? 'Giai đoạn' : 'Stage'}:</span>{' '}
                          <span>{slot.worldStage.replace(/_/g, ' ')}</span>
                        </div>
                        <div>
                          <span className="detail-k">{isVi ? 'Phiên bản ứng dụng' : 'App Build'}:</span>{' '}
                          <span className="mono">
                            v{slot.appVersion} (schema v{slot.saveVersion})
                          </span>
                        </div>
                        {slot.compatibilityDetail && (
                          <div style={{ gridColumn: '1 / -1', color: 'var(--amber-dark)' }}>
                            {slot.compatibilityDetail}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <footer className="menu-dialog-footer">
          <span style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>
            {isVi
              ? `${slots.length} bản lưu · Định dạng xuất di động .aifs.json có mã kiểm tra toàn vẹn`
              : `${slots.length} save slots · Portable .aifs.json exports include integrity checksums`}
          </span>
          <button type="button" className="menu-btn-secondary" onClick={onClose}>
            {isVi ? 'Đóng' : 'Close'}
          </button>
        </footer>
      </div>
    </div>
  );
}
