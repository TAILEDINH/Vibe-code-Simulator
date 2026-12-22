import { isVietnameseLocale } from '../i18n/locales';
import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  CheckCircle2,
  MinusCircle,
  RefreshCw,
  Sparkles,
  X,
} from 'lucide-react';
import {
  getAccountDisplayName,
  getActiveSubscriptions,
  getProviderDisplayName,
  getSelectableModelsForSubscription,
} from '../core/ai';
import {
  type SuggestedResolutionAction,
  resolvePlayerFacingError,
} from '../core/errors';
import {
  type ProductRecord,
  UPGRADE_CATEGORY_LABELS,
  type UpgradeImprovementCategory,
} from '../core/products';
import {
  type ProductUpgradeLaunchOptions,
  evaluateProductUpgradeEligibility,
} from '../engine/simulation';
import { formatCompactTokens, formatCurrency } from '../i18n/format';
import type { GameState } from '../types/game';

interface UpgradeProductModalProps {
  state: GameState;
  product: ProductRecord;
  initialCategories?: UpgradeImprovementCategory[];
  initialDescription?: string;
  onClose: () => void;
  onLaunchUpgrade: (
    productId: string,
    options: ProductUpgradeLaunchOptions
  ) => boolean | void;
  onGoToAiAgents?: () => void;
  onGoToAcademy?: () => void;
  onOpenAcademyConcept?: (conceptId: string) => void;
  onGoToDevelopment?: () => void;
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
  onGoToAiAgents,
  onGoToAcademy,
  onOpenAcademyConcept,
  onGoToDevelopment,
}: UpgradeProductModalProps) {
  const isVi = isVietnameseLocale(state.locale);
  const activeSubs = useMemo(() => getActiveSubscriptions(state.aiCore), [state.aiCore]);

  const initialCats: UpgradeImprovementCategory[] =
    initialCategories && initialCategories.length > 0
      ? initialCategories
      : product.knownIssues.length > 0
      ? ['bug_fixes']
      : ['bug_fixes'];
  const [selectedCategories, setSelectedCategories] =
    useState<UpgradeImprovementCategory[]>(initialCats);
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
    initialCats.length === 1 && initialCats[0] === 'bug_fixes'
      ? Math.min(82, Math.max(75, product.qualityScore + 4))
      : Math.min(98, Math.max(82, product.qualityScore + 6))
  );
  const [deadlineDays, setDeadlineDays] = useState(5);
  const [selectedSubId, setSelectedSubId] = useState(activeSubs[0]?.id ?? '');
  const [useExplicitDevBudgetCap, setUseExplicitDevBudgetCap] = useState(false);
  const [devBudgetCapUsd, setDevBudgetCapUsd] = useState<number>(25);

  const currentSub = activeSubs.find((s) => s.id === selectedSubId) ?? activeSubs[0];
  const modelsForSub = useMemo(
    () => (currentSub ? getSelectableModelsForSubscription(state.aiCore, currentSub.id) : []),
    [currentSub, state.aiCore]
  );
  const [selectedModelId, setSelectedModelId] = useState(
    currentSub?.selectedModelId ?? modelsForSub[0]?.id ?? 'openai/gpt-4.1-mini'
  );
  const resolvedModelId = modelsForSub.some((m) => m.id === selectedModelId)
    ? selectedModelId
    : currentSub?.selectedModelId ?? modelsForSub[0]?.id;

  const toggleCat = (cat: UpgradeImprovementCategory) => {
    setSelectedCategories((prev) => {
      if (prev.includes(cat)) {
        return prev.length > 1 ? prev.filter((c) => c !== cat) : prev;
      }
      return [...prev, cat];
    });
  };

  const launchOptions: ProductUpgradeLaunchOptions = useMemo(() => {
    const cleanedDesc =
      description.trim() ||
      selectedCategories
        .map((c) => UPGRADE_CATEGORY_LABELS[c][isVi ? 'vi' : 'en'])
        .join(', ');
    const extraFeatures = newFeaturesInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    return {
      improvementCategories: selectedCategories,
      improvementDescription: cleanedDesc,
      scope,
      priority,
      qualityTarget,
      deadlineDays,
      budgetUsd: useExplicitDevBudgetCap ? Math.max(0, devBudgetCapUsd) : 0,
      accountId: currentSub?.accountId,
      subscriptionInstanceId: currentSub?.id,
      mainModelId: resolvedModelId,
      newFeaturesToAdd: extraFeatures.length > 0 ? extraFeatures : undefined,
    };
  }, [
    description,
    selectedCategories,
    isVi,
    newFeaturesInput,
    scope,
    priority,
    qualityTarget,
    deadlineDays,
    useExplicitDevBudgetCap,
    devBudgetCapUsd,
    currentSub?.accountId,
    currentSub?.id,
    resolvedModelId,
  ]);

  const eligibility = useMemo(
    () => evaluateProductUpgradeEligibility(state, product.productId, launchOptions),
    [state, product.productId, launchOptions]
  );

  const estimate = eligibility.estimate ?? {
    targetVersion: product.version,
    workflowStages: [],
    estimatedTokensMin: 0,
    estimatedTokensMax: 0,
    estimatedCostUsd: 0,
    estimatedSimHours: 0,
    isPaygAccount: false,
    availablePrepaidCreditUsd: null,
  };

  const formattedIssues = useMemo(
    () => eligibility.issues.map((issue) => resolvePlayerFacingError(issue, state.locale)),
    [eligibility.issues, state.locale]
  );

  const handleResolutionAction = (
    action: SuggestedResolutionAction,
    issueParams?: Record<string, string | number | boolean>
  ) => {
    if (
      action === 'open_ai_billing' ||
      action === 'switch_ai_account' ||
      action === 'wait_quota_reset'
    ) {
      onClose();
      onGoToAiAgents?.();
    } else if (action === 'open_academy') {
      const conceptId =
        typeof issueParams?.conceptId === 'string' && issueParams.conceptId.length > 0
          ? issueParams.conceptId
          : null;
      onClose();
      if (conceptId && onOpenAcademyConcept) {
        onOpenAcademyConcept(conceptId);
      } else {
        onGoToAcademy?.();
      }
    } else if (action === 'open_development' || action === 'review_team_assignments') {
      onClose();
      onGoToDevelopment?.();
    } else if (action === 'adjust_development_budget') {
      const targetCap = Math.max(
        Math.ceil((estimate.estimatedCostUsd + 1) * 100) / 100,
        devBudgetCapUsd
      );
      setUseExplicitDevBudgetCap(true);
      setDevBudgetCapUsd(targetCap);
    } else if (action === 'review_upgrade_scope') {
      setScope('mvp');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!eligibility.eligible) {
      // Preserve form state so player can inspect blockers and adjust without losing selections
      return;
    }
    const launched = onLaunchUpgrade(product.productId, launchOptions);
    if (launched !== false) {
      onClose();
    }
  };

  const modalNode = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isVi ? 'Cấu hình Nâng cấp Sản phẩm' : 'Configure Product Upgrade'}
      data-testid="upgrade-product-modal"
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1200,
        background: 'var(--bg-overlay)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        style={{
          width: 'min(720px, 96vw)',
          maxHeight: '92vh',
          display: 'flex',
          flexDirection: 'column',
          borderRadius: 16,
          background: 'var(--surface-panel)',
          border: '1px solid var(--border-default)',
          color: 'var(--text-primary)',
          boxShadow: 'var(--shadow-modal)',
          overflow: 'hidden',
        }}
      >
        {/* Fixed Header */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
            padding: '14px 18px',
            background: 'var(--surface-secondary)',
            borderBottom: '1px solid var(--border-subtle)',
            flexShrink: 0,
          }}
        >
          <div>
            <h3 style={{ margin: 0, fontSize: 16.5, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 7, color: 'var(--text-primary)' }}>
              <RefreshCw size={16} color="var(--primary)" />
              {isVi ? 'Nâng cấp Phiên bản Sản phẩm' : 'Upgrade Product Version'}
            </h3>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 3 }}>
              <strong style={{ color: 'var(--text-primary)' }}>{product.title}</strong> •{' '}
              <span className="mono">{product.version}</span> →{' '}
              <strong className="mono" style={{ color: 'var(--status-success-text)' }}>
                {estimate.targetVersion}
              </strong>{' '}
              • {(product.relatedArtifacts ?? []).length}{' '}
              {isVi ? 'tệp mã nguồn gốc được giữ lại' : 'existing artifacts preserved'}
            </div>
          </div>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={onClose}
            aria-label={isVi ? 'Đóng' : 'Close'}
          >
            <X size={15} />
          </button>
        </div>

        {/* Scrollable Body */}
        <div
          style={{
            flex: 1,
            minHeight: 0,
            overflowY: 'auto',
            padding: '14px 18px',
            display: 'flex',
            flexDirection: 'column',
            gap: 13,
          }}
        >
          {/* Selectable Improvement Categories */}
          <div>
            <div style={{ fontSize: 12.5, fontWeight: 800, color: 'var(--text-primary)', marginBottom: 7 }}>
              {isVi ? '1. Chọn Hạng mục Cải tiến (có thể chọn nhiều)' : '1. Select Improvement Categories'}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(185px, 1fr))', gap: 7 }}>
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
                      padding: '8px 10px',
                      borderRadius: 10,
                      cursor: 'pointer',
                      border: `1.5px solid ${active ? 'var(--primary-accent)' : 'var(--border-default)'}`,
                      background: active ? 'var(--status-success-bg)' : 'var(--surface-secondary)',
                      color: 'var(--text-primary)',
                      transition: 'border-color 120ms ease, background 120ms ease',
                    }}
                  >
                    <div
                      style={{
                        fontSize: 12,
                        fontWeight: 800,
                        color: active ? 'var(--status-success-text)' : 'var(--text-primary)',
                      }}
                    >
                      {active ? '☑ ' : '☐ '}
                      {isVi ? meta.vi : meta.en}
                    </div>
                    <div style={{ fontSize: 11, color: active ? 'var(--text-primary)' : 'var(--text-secondary)', marginTop: 3, lineHeight: 1.35 }}>
                      {isVi ? meta.hintVi : meta.hintEn}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Specific Objective Input */}
          <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12, color: 'var(--text-primary)' }}>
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
                borderRadius: 9,
                border: '1px solid var(--border-default)',
                background: 'var(--surface-input)',
                color: 'var(--text-primary)',
                fontFamily: 'inherit',
                fontSize: 12.5,
              }}
            />
          </label>

          {selectedCategories.includes('new_features') && (
            <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12, color: 'var(--text-primary)' }}>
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
                style={{
                  padding: '7px 10px',
                  borderRadius: 9,
                  border: '1px solid var(--border-default)',
                  background: 'var(--surface-input)',
                  color: 'var(--text-primary)',
                }}
              />
            </label>
          )}

          {/* Scope, Priority, Target Quality & Deadline */}
          <div className="grid-2" style={{ gap: 10 }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 11.5, color: 'var(--text-secondary)' }}>
              <strong style={{ color: 'var(--text-primary)' }}>{isVi ? 'Quy mô Bản cập nhật (Version Bump)' : 'Upgrade Scope (Version Bump)'}</strong>
              <select
                value={scope}
                onChange={(e) => setScope(e.target.value as 'mvp' | 'standard' | 'ambitious')}
                style={{ padding: '7px 9px', borderRadius: 8, border: '1px solid var(--border-default)', background: 'var(--surface-input)', color: 'var(--text-primary)' }}
              >
                <option value="mvp">{isVi ? 'Patch / Nhanh (Sửa lỗi & tinh gọn)' : 'Scoped Patch (Targeted fix/polish)'}</option>
                <option value="standard">{isVi ? 'Minor / Chuẩn (Tính năng & UX mới)' : 'Minor Release (Feature & UX expansion)'}</option>
                <option value="ambitious">{isVi ? 'Major / Đột phá (Nâng cấp lớn v2.0)' : 'Major Upgrade (Large architectural jump)'}</option>
              </select>
            </label>

            <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 11.5, color: 'var(--text-secondary)' }}>
              <strong style={{ color: 'var(--text-primary)' }}>{isVi ? 'Ưu tiên Thực thi' : 'Execution Priority'}</strong>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as 'speed' | 'balanced' | 'quality')}
                style={{ padding: '7px 9px', borderRadius: 8, border: '1px solid var(--border-default)', background: 'var(--surface-input)', color: 'var(--text-primary)' }}
              >
                <option value="speed">{isVi ? 'Tốc độ' : 'Speed'}</option>
                <option value="balanced">{isVi ? 'Cân bằng' : 'Balanced'}</option>
                <option value="quality">{isVi ? 'Chất lượng cao' : 'Quality Focused'}</option>
              </select>
            </label>

            <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 11.5, color: 'var(--text-secondary)' }}>
              <strong style={{ color: 'var(--text-primary)' }}>{isVi ? `Mục tiêu Chất lượng (${qualityTarget}/100)` : `Target Quality (${qualityTarget}/100)`}</strong>
              <input
                type="range"
                min={72}
                max={98}
                value={qualityTarget}
                onChange={(e) => setQualityTarget(Number(e.target.value))}
              />
            </label>

            <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 11.5, color: 'var(--text-secondary)' }}>
              <strong style={{ color: 'var(--text-primary)' }}>{isVi ? 'Hạn hoàn thành (ngày)' : 'Deadline (days)'}</strong>
              <input
                type="number"
                min={2}
                max={20}
                value={deadlineDays}
                onChange={(e) => setDeadlineDays(Math.max(2, Number(e.target.value) || 4))}
                style={{ padding: '7px 9px', borderRadius: 8, border: '1px solid var(--border-default)', background: 'var(--surface-input)', color: 'var(--text-primary)' }}
              />
            </label>
          </div>

          {currentSub && (
            <div className="grid-2" style={{ gap: 10 }}>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 11.5, color: 'var(--text-secondary)' }}>
                <strong style={{ color: 'var(--text-primary)' }}>{isVi ? 'Tài khoản AI thực thi' : 'AI Provider Account'}</strong>
                <select
                  value={currentSub.id}
                  onChange={(e) => {
                    const next = activeSubs.find((s) => s.id === e.target.value);
                    setSelectedSubId(e.target.value);
                    if (next?.selectedModelId) setSelectedModelId(next.selectedModelId);
                  }}
                  style={{ padding: '7px 9px', borderRadius: 8, border: '1px solid var(--border-default)', background: 'var(--surface-input)', color: 'var(--text-primary)' }}
                >
                  {activeSubs.map((s) => {
                    const acct = state.aiCore.accounts[s.accountId];
                    const isPaygOpt = acct?.budget.billingModel === 'pay_as_you_go_api';
                    const creditTag = isPaygOpt
                      ? ` • Credit ${formatCurrency(acct?.budget.prepaidCreditBalanceUsd ?? 0, state.locale, { preserveCents: true })}`
                      : '';
                    return (
                      <option key={s.id} value={s.id}>
                        {getProviderDisplayName(s.providerId)} • {getAccountDisplayName(s.accountId, state.aiCore.accounts)}
                        {creditTag}
                      </option>
                    );
                  })}
                </select>
              </label>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 11.5, color: 'var(--text-secondary)' }}>
                <strong style={{ color: 'var(--text-primary)' }}>Model</strong>
                <select
                  value={resolvedModelId ?? ''}
                  onChange={(e) => setSelectedModelId(e.target.value)}
                  style={{ padding: '7px 9px', borderRadius: 8, border: '1px solid var(--border-default)', background: 'var(--surface-input)', color: 'var(--text-primary)' }}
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

          {/* Optional Explicit Development Project Budget Cap (strictly separate from Marketing & Operating budgets) */}
          {estimate.isPaygAccount && (
            <div
              style={{
                padding: '9px 12px',
                borderRadius: 10,
                background: 'var(--surface-secondary)',
                border: '1px solid var(--border-subtle)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
                flexWrap: 'wrap',
                fontSize: 11.5,
              }}
            >
              <label style={{ display: 'flex', alignItems: 'center', gap: 7, cursor: 'pointer', color: 'var(--text-primary)' }}>
                <input
                  type="checkbox"
                  checked={useExplicitDevBudgetCap}
                  onChange={(e) => setUseExplicitDevBudgetCap(e.target.checked)}
                />
                <span>
                  <strong>
                    {isVi
                      ? 'Đặt trần Ngân sách Dự án Phát triển (tùy chọn)'
                      : 'Set optional Development Project Budget cap'}
                  </strong>
                  <span style={{ color: 'var(--text-muted)', marginLeft: 6 }}>
                    {isVi
                      ? '(Mặc định dùng trực tiếp số dư API Prepaid Credit)'
                      : '(Unchecked = uses verified API Prepaid Credit directly)'}
                  </span>
                </span>
              </label>
              {useExplicitDevBudgetCap && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ color: 'var(--text-secondary)' }}>$</span>
                  <input
                    type="number"
                    min={0}
                    step={1}
                    value={devBudgetCapUsd}
                    onChange={(e) => setDevBudgetCapUsd(Math.max(0, Number(e.target.value) || 0))}
                    style={{
                      width: 88,
                      padding: '4px 8px',
                      borderRadius: 7,
                      border: '1px solid var(--border-default)',
                      background: 'var(--surface-input)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>
              )}
            </div>
          )}

          {/* Informational Resource Estimates (separate from mandatory requirements) */}
          <div
            style={{
              padding: '11px 13px',
              borderRadius: 11,
              background: 'var(--status-success-bg)',
              border: '1px solid var(--status-success-border)',
              fontSize: 12,
              display: 'flex',
              flexDirection: 'column',
              gap: 5,
              color: 'var(--text-primary)',
            }}
          >
            <div>
              <strong style={{ color: 'var(--status-success-text)' }}>
                {isVi ? 'Lộ trình rút gọn:' : 'Scoped Workflow:'}
              </strong>{' '}
              <span className="mono" style={{ color: 'var(--text-primary)' }}>
                {estimate.workflowStages.join(' → ')}
              </span>
            </div>
            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', color: 'var(--text-secondary)' }}>
              <span>
                {isVi ? 'Ước tính Token:' : 'Est. Tokens:'}{' '}
                <strong className="mono" style={{ color: 'var(--text-primary)' }}>
                  {formatCompactTokens(estimate.estimatedTokensMin, state.locale)}–
                  {formatCompactTokens(estimate.estimatedTokensMax, state.locale)}
                </strong>
              </span>
              <span>
                {isVi ? 'Ước tính chi phí API:' : 'Est. API Cost:'}{' '}
                <strong className="mono" style={{ color: 'var(--text-primary)' }}>
                  {estimate.isPaygAccount
                    ? `~${formatCurrency(estimate.estimatedCostUsd, state.locale)}`
                    : isVi
                    ? 'Trong gói đăng ký'
                    : 'Included in plan'}
                </strong>
              </span>
              <span>
                {isVi ? 'Thời gian:' : 'Est. Time:'}{' '}
                <strong className="mono" style={{ color: 'var(--text-primary)' }}>
                  ~{estimate.estimatedSimHours}h
                </strong>
              </span>
              <span>
                {isVi ? 'Phiên bản mới:' : 'Target Version:'}{' '}
                <strong className="mono" style={{ color: 'var(--status-success-text)' }}>
                  {estimate.targetVersion}
                </strong>
              </span>
            </div>
          </div>

          {/* Explicit Pre-Launch Upgrade Readiness Checklist */}
          <div
            style={{
              padding: '11px 13px',
              borderRadius: 11,
              background: 'var(--surface-recessed)',
              border: '1px solid var(--border-subtle)',
              display: 'flex',
              flexDirection: 'column',
              gap: 7,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong style={{ fontSize: 12.5, color: 'var(--text-primary)' }}>
                {isVi ? '3. Kiểm tra Điều kiện Nâng cấp' : '3. Upgrade Eligibility Requirements'}
              </strong>
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  color: eligibility.eligible ? 'var(--status-success-text)' : 'var(--status-warning-text)',
                }}
              >
                {eligibility.eligible
                  ? isVi
                    ? 'Sẵn sàng khởi chạy'
                    : 'Ready to launch'
                  : isVi
                  ? `${formattedIssues.length} điều kiện cần xử lý`
                  : `${formattedIssues.length} requirement(s) need attention`}
              </span>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
              {eligibility.checks.map((chk) => {
                const isBlocked = chk.status === 'blocked';
                const isNotReq = chk.status === 'not_required';
                const statusBadge = isBlocked
                  ? isVi
                    ? 'Chưa đáp ứng'
                    : 'Needs attention'
                  : isNotReq
                  ? isVi
                    ? 'Không yêu cầu'
                    : 'Not required'
                  : isVi
                  ? 'Đạt'
                  : 'Verified';
                const statusColor = isBlocked
                  ? 'var(--status-danger-text)'
                  : isNotReq
                  ? 'var(--text-muted)'
                  : 'var(--status-success-text)';

                return (
                  <div
                    key={chk.id}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      justifyContent: 'space-between',
                      gap: 10,
                      padding: '6px 9px',
                      borderRadius: 8,
                      background: isBlocked
                        ? 'var(--status-danger-bg)'
                        : 'var(--surface-panel)',
                      border: `1px solid ${
                        isBlocked ? 'var(--status-danger-border)' : 'var(--border-subtle)'
                      }`,
                      fontSize: 11.5,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 7, minWidth: 0 }}>
                      {isBlocked ? (
                        <AlertTriangle size={14} color="var(--status-danger-text)" style={{ flexShrink: 0, marginTop: 1 }} />
                      ) : isNotReq ? (
                        <MinusCircle size={14} color="var(--text-muted)" style={{ flexShrink: 0, marginTop: 1 }} />
                      ) : (
                        <CheckCircle2 size={14} color="var(--status-success-text)" style={{ flexShrink: 0, marginTop: 1 }} />
                      )}
                      <div>
                        <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                          {isVi ? chk.labelVi : chk.labelEn}
                        </div>
                        <div style={{ fontSize: 11, color: isBlocked ? 'var(--status-danger-text)' : 'var(--text-secondary)', marginTop: 1, lineHeight: 1.35 }}>
                          {isVi ? chk.detailVi : chk.detailEn}
                        </div>
                      </div>
                    </div>
                    <span
                      style={{
                        fontSize: 10.5,
                        fontWeight: 800,
                        color: statusColor,
                        whiteSpace: 'nowrap',
                        flexShrink: 0,
                      }}
                    >
                      {statusBadge}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Actionable Blocker Guidance Banner */}
          {formattedIssues.length > 0 && (
            <div
              data-testid="upgrade-blocker-banner"
              style={{
                padding: '11px 13px',
                borderRadius: 11,
                background: 'var(--status-warning-bg)',
                border: '1px solid var(--status-warning-border)',
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              {formattedIssues.map((err, idx) => (
                <div
                  key={`${err.code}_${idx}`}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: 10,
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ flex: 1, minWidth: 220 }}>
                    <div style={{ fontWeight: 800, fontSize: 12.5, color: 'var(--status-warning-text)' }}>
                      {err.title}
                    </div>
                    <div style={{ fontSize: 11.8, color: 'var(--text-primary)', marginTop: 2, lineHeight: 1.4 }}>
                      {err.reason}
                    </div>
                    <div style={{ fontSize: 11.2, color: 'var(--text-secondary)', marginTop: 3, lineHeight: 1.35 }}>
                      {err.resolution}
                    </div>
                  </div>
                  {err.actionLabel && err.suggestedAction !== 'none' && (
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() =>
                        handleResolutionAction(err.suggestedAction, eligibility.issues[idx]?.params)
                      }
                      style={{ flexShrink: 0, borderColor: 'var(--status-warning-border)', color: 'var(--status-warning-text)' }}
                    >
                      {err.actionLabel}
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Fixed Footer */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'flex-end',
            gap: 8,
            padding: '12px 18px',
            background: 'var(--surface-secondary)',
            borderTop: '1px solid var(--border-subtle)',
            flexShrink: 0,
          }}
        >
          <button type="button" className="btn btn-outline btn-sm" onClick={onClose}>
            {isVi ? 'Hủy' : 'Cancel'}
          </button>
          <button
            type="submit"
            className="btn-dev-primary btn-sm"
            disabled={!eligibility.eligible}
          >
            <Sparkles size={14} />
            {isVi
              ? `Khởi chạy Nâng cấp ${estimate.targetVersion}`
              : `Launch Upgrade ${estimate.targetVersion}`}
          </button>
        </div>
      </form>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalNode, document.body) : modalNode;
}
