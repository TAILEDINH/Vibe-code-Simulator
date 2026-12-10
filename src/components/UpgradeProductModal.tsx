import { useMemo, useState } from 'react';
import { RefreshCw, Sparkles, X } from 'lucide-react';
import {
  getActiveSubscriptions,
  getSelectableModelsForSubscription,
} from '../core/ai';
import { computeAcademyGameplayModifiers } from '../core/academy';
import {
  type ProductRecord,
  UPGRADE_CATEGORY_LABELS,
  type UpgradeImprovementCategory,
} from '../core/products';
import { computeUpgradeEstimatePreview } from '../core/projects';
import type { ProductUpgradeLaunchOptions } from '../engine/simulation';
import { formatCompactTokens } from '../i18n/format';
import type { GameState } from '../types/game';

interface UpgradeProductModalProps {
  state: GameState;
  product: ProductRecord;
  initialCategories?: UpgradeImprovementCategory[];
  initialDescription?: string;
  onClose: () => void;
  onLaunchUpgrade: (productId: string, options: ProductUpgradeLaunchOptions) => void;
}

const CATEGORY_ORDER: UpgradeImprovementCategory[] = [
  'bug_fixes',
  'new_features',
  'ui_ux',
  'performance',
  'security_reliability',
  'content_business',
  'refactoring',
];

export function UpgradeProductModal({
  state,
  product,
  initialCategories,
  initialDescription,
  onClose,
  onLaunchUpgrade,
}: UpgradeProductModalProps) {
  const isVi = state.locale === 'vi';
  const activeSubs = useMemo(() => getActiveSubscriptions(state.aiCore), [state.aiCore]);

  const [selectedCategories, setSelectedCategories] = useState<UpgradeImprovementCategory[]>(
    initialCategories && initialCategories.length > 0
      ? initialCategories
      : product.knownIssues.length > 0
      ? ['bug_fixes']
      : ['ui_ux']
  );
  const [description, setDescription] = useState(
    initialDescription ??
      (product.knownIssues.length > 0
        ? product.knownIssues.map((d) => d.title).join('; ')
        : '')
  );
  const [newFeaturesInput, setNewFeaturesInput] = useState('');
  const [scope, setScope] = useState<'mvp' | 'standard' | 'ambitious'>('mvp');
  const [priority, setPriority] = useState<'speed' | 'balanced' | 'quality'>('balanced');
  const [qualityTarget, setQualityTarget] = useState(
    Math.min(98, Math.max(82, product.qualityScore + 6))
  );
  const [deadlineDays, setDeadlineDays] = useState(5);
  const [selectedSubId, setSelectedSubId] = useState(activeSubs[0]?.id ?? '');

  const currentSub = activeSubs.find((s) => s.id === selectedSubId) ?? activeSubs[0];
  const modelsForSub = useMemo(
    () => (currentSub ? getSelectableModelsForSubscription(state.aiCore, currentSub.id) : []),
    [currentSub, state.aiCore]
  );
  const [selectedModelId, setSelectedModelId] = useState(
    currentSub?.selectedModelId ?? modelsForSub[0]?.id ?? 'openai/gpt-4.1-mini'
  );

  const toggleCat = (cat: UpgradeImprovementCategory) => {
    setSelectedCategories((prev) => {
      if (prev.includes(cat)) {
        return prev.length > 1 ? prev.filter((c) => c !== cat) : prev;
      }
      return [...prev, cat];
    });
  };

  const estimate = useMemo(
    () =>
      computeUpgradeEstimatePreview({
        currentVersion: product.version,
        category: product.category,
        categories: selectedCategories,
        scope,
        teamRolesCount: 3,
        skills: state.skills,
        academy: computeAcademyGameplayModifiers(state.academy, state.skills),
      }),
    [product.version, product.category, selectedCategories, scope, state.skills, state.academy]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedDesc =
      description.trim() ||
      selectedCategories
        .map((c) => UPGRADE_CATEGORY_LABELS[c][isVi ? 'vi' : 'en'])
        .join(', ');
    const extraFeatures = newFeaturesInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    onLaunchUpgrade(product.productId, {
      improvementCategories: selectedCategories,
      improvementDescription: cleanedDesc,
      scope,
      priority,
      qualityTarget,
      deadlineDays,
      accountId: currentSub?.accountId,
      subscriptionInstanceId: currentSub?.id,
      mainModelId: modelsForSub.some((m) => m.id === selectedModelId)
        ? selectedModelId
        : currentSub?.selectedModelId ?? modelsForSub[0]?.id,
      newFeaturesToAdd: extraFeatures.length > 0 ? extraFeatures : undefined,
    });
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isVi ? 'Cấu hình Nâng cấp Sản phẩm' : 'Configure Product Upgrade'}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 90,
        background: 'rgba(18, 28, 38, 0.56)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
    >
      <form
        onSubmit={handleSubmit}
        className="card"
        style={{
          width: '100%',
          maxWidth: 640,
          maxHeight: '90vh',
          overflowY: 'auto',
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
          background: '#fcfaf5',
          boxShadow: '0 20px 50px rgba(0,0,0,0.28)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 16.5, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 6 }}>
              <RefreshCw size={16} color="var(--teal-dark)" />
              {isVi ? 'Nâng cấp Phiên bản Sản phẩm' : 'Upgrade Product Version'}
            </h3>
            <div style={{ fontSize: 12, color: 'var(--ink-secondary)', marginTop: 2 }}>
              <strong>{product.title}</strong> •{' '}
              <span className="mono">{product.version}</span> →{' '}
              <strong className="mono" style={{ color: 'var(--teal-dark)' }}>
                {estimate.targetVersion}
              </strong>{' '}
              • {product.relatedArtifacts.length} {isVi ? 'tệp mã nguồn gốc được giữ lại' : 'existing artifacts preserved'}
            </div>
          </div>
          <button type="button" className="btn btn-outline btn-sm" onClick={onClose}>
            <X size={14} />
          </button>
        </div>

        {/* Selectable Improvement Categories */}
        <div>
          <div style={{ fontSize: 12, fontWeight: 800, marginBottom: 6 }}>
            {isVi ? '1. Chọn Hạng mục Cải tiến (có thể chọn nhiều)' : '1. Select Improvement Categories'}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: 6 }}>
            {CATEGORY_ORDER.map((cat) => {
              const meta = UPGRADE_CATEGORY_LABELS[cat];
              const active = selectedCategories.includes(cat);
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => toggleCat(cat)}
                  style={{
                    textAlign: 'left',
                    padding: '7px 9px',
                    borderRadius: 9,
                    cursor: 'pointer',
                    border: `1.5px solid ${active ? 'var(--teal)' : 'var(--border-soft)'}`,
                    background: active ? 'var(--teal-soft)' : '#ffffff',
                  }}
                >
                  <div style={{ fontSize: 12, fontWeight: 800, color: active ? 'var(--teal-dark)' : 'var(--ink-primary)' }}>
                    {active ? '☑ ' : '☐ '}
                    {isVi ? meta.vi : meta.en}
                  </div>
                  <div style={{ fontSize: 10.5, color: 'var(--ink-secondary)', marginTop: 2 }}>
                    {isVi ? meta.hintVi : meta.hintEn}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Specific Objective Input */}
        <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12 }}>
          <strong>
            {isVi
              ? '2. Bạn muốn cải thiện cụ thể điều gì?'
              : '2. What specifically do you want to improve?'}
          </strong>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={
              isVi
                ? 'Ví dụ: Cải thiện thanh điều hướng trên mobile vì menu bị chồng lấn...'
                : 'Example: Improve the mobile navigation because the sidebar is difficult to use on small screens...'
            }
            style={{
              padding: '8px 10px',
              borderRadius: 8,
              border: '1px solid var(--border-soft)',
              fontFamily: 'inherit',
              fontSize: 12.5,
            }}
          />
        </label>

        {selectedCategories.includes('new_features') && (
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12 }}>
            <strong>
              {isVi ? 'Tính năng bổ sung (phân cách bằng dấu phẩy):' : 'New Features to Add (comma-separated):'}
            </strong>
            <input
              type="text"
              value={newFeaturesInput}
              onChange={(e) => setNewFeaturesInput(e.target.value)}
              placeholder={
                isVi ? 'Ví dụ: Quản lý gói thuê bao, Lịch sử hóa đơn' : 'e.g. Subscription management page, Billing history'
              }
              style={{ padding: '7px 10px', borderRadius: 8, border: '1px solid var(--border-soft)' }}
            />
          </label>
        )}

        {/* Scope, Priority, Target Quality & AI Account */}
        <div className="grid-2" style={{ gap: 8 }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 11.5 }}>
            <strong>{isVi ? 'Quy mô Bản cập nhật (Version Bump)' : 'Upgrade Scope (Version Bump)'}</strong>
            <select
              value={scope}
              onChange={(e) => setScope(e.target.value as 'mvp' | 'standard' | 'ambitious')}
              style={{ padding: '6px 8px', borderRadius: 8, border: '1px solid var(--border-soft)' }}
            >
              <option value="mvp">{isVi ? 'Patch / Nhanh (Sửa lỗi & tinh gọn)' : 'Scoped Patch (Targeted fix/polish)'}</option>
              <option value="standard">{isVi ? 'Minor / Chuẩn (Tính năng & UX mới)' : 'Minor Release (Feature & UX expansion)'}</option>
              <option value="ambitious">{isVi ? 'Major / Đột phá (Nâng cấp lớn v2.0)' : 'Major Upgrade (Large architectural jump)'}</option>
            </select>
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 11.5 }}>
            <strong>{isVi ? 'Ưu tiên Thực thi' : 'Execution Priority'}</strong>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as 'speed' | 'balanced' | 'quality')}
              style={{ padding: '6px 8px', borderRadius: 8, border: '1px solid var(--border-soft)' }}
            >
              <option value="speed">{isVi ? 'Tốc độ' : 'Speed'}</option>
              <option value="balanced">{isVi ? 'Cân bằng' : 'Balanced'}</option>
              <option value="quality">{isVi ? 'Chất lượng cao' : 'Quality Focused'}</option>
            </select>
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 11.5 }}>
            <strong>{isVi ? `Mục tiêu Chất lượng (${qualityTarget}/100)` : `Target Quality (${qualityTarget}/100)`}</strong>
            <input
              type="range"
              min={72}
              max={98}
              value={qualityTarget}
              onChange={(e) => setQualityTarget(Number(e.target.value))}
            />
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 11.5 }}>
            <strong>{isVi ? 'Hạn hoàn thành (ngày)' : 'Deadline (days)'}</strong>
            <input
              type="number"
              min={2}
              max={20}
              value={deadlineDays}
              onChange={(e) => setDeadlineDays(Math.max(2, Number(e.target.value) || 4))}
              style={{ padding: '6px 8px', borderRadius: 8, border: '1px solid var(--border-soft)' }}
            />
          </label>
        </div>

        {currentSub && (
          <div className="grid-2" style={{ gap: 8 }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 11.5 }}>
              <strong>{isVi ? 'Tài khoản AI thực thi' : 'AI Subscription Account'}</strong>
              <select
                value={currentSub.id}
                onChange={(e) => {
                  const next = activeSubs.find((s) => s.id === e.target.value);
                  setSelectedSubId(e.target.value);
                  if (next?.selectedModelId) setSelectedModelId(next.selectedModelId);
                }}
                style={{ padding: '6px 8px', borderRadius: 8, border: '1px solid var(--border-soft)' }}
              >
                {activeSubs.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.providerId.toUpperCase()} • {state.aiCore.accounts[s.accountId]?.displayName ?? s.accountId}
                  </option>
                ))}
              </select>
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 11.5 }}>
              <strong>Model</strong>
              <select
                value={selectedModelId}
                onChange={(e) => setSelectedModelId(e.target.value)}
                style={{ padding: '6px 8px', borderRadius: 8, border: '1px solid var(--border-soft)' }}
              >
                {modelsForSub.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.officialName}
                  </option>
                ))}
              </select>
            </label>
          </div>
        )}

        {/* Scoped Workflow & Estimate Summary */}
        <div className="inset-panel" style={{ background: '#f0faf9', fontSize: 11.5, display: 'flex', flexDirection: 'column', gap: 4 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
            <span>
              <strong>{isVi ? 'Lộ trình rút gọn:' : 'Scoped Workflow:'}</strong>{' '}
              <span className="mono">{estimate.workflowStages.join(' → ')}</span>
            </span>
          </div>
          <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', color: 'var(--ink-secondary)' }}>
            <span>
              {isVi ? 'Token dự kiến:' : 'Est. Tokens:'}{' '}
              <strong className="mono">
                {formatCompactTokens(estimate.estimatedTokensMin, state.locale)}–
                {formatCompactTokens(estimate.estimatedTokensMax, state.locale)}
              </strong>
            </span>
            <span>
              {isVi ? 'Thời gian:' : 'Est. Time:'}{' '}
              <strong className="mono">~{estimate.estimatedSimHours}h</strong>
            </span>
            <span>
              {isVi ? 'Phiên bản mới:' : 'Target Version:'}{' '}
              <strong className="mono">{estimate.targetVersion}</strong>
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
          <button type="button" className="btn btn-outline btn-sm" onClick={onClose}>
            {isVi ? 'Hủy' : 'Cancel'}
          </button>
          <button
            type="submit"
            className="btn btn-primary btn-sm"
            disabled={!currentSub}
          >
            <Sparkles size={13} />
            {isVi
              ? `Khởi chạy Nâng cấp ${estimate.targetVersion}`
              : `Launch Upgrade ${estimate.targetVersion}`}
          </button>
        </div>
      </form>
    </div>
  );
}
