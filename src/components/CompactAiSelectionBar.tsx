import { isVietnameseLocale } from '../i18n/locales';
import { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Info, Plus, X } from 'lucide-react';
import {
  PROVIDER_LIST,
  SUBSCRIPTION_PLAN_REGISTRY,
  getAccountCanonicalStatus,
  getAccountQuotaStatus,
  getSelectableModelsForSubscription,
  isUsageBasedApiAccount,
} from '../core/ai';
import { getUi } from '../i18n';
import { AiAccountState, AiCoreState, CoreModelSpec } from '../core/ai/types';
import {
  isDemoEdition,
  isDemoModelAllowed,
  isDemoProviderAllowed,
} from '../core/demo';
import { formatCompactTokens, formatCurrency } from '../i18n/format';
import { Locale } from '../i18n/types';
import { ProviderEmblem } from './visuals';

export function getShortModelLabel(model: Pick<CoreModelSpec, 'id' | 'officialName'>): string {
  const cleaned = model.officialName
    .replace(/^AetherMind\s+/i, '')
    .replace(/^Veridian\s+/i, '')
    .replace(/^Solstice\s+/i, '')
    .replace(/^Kestrel\s+/i, '')
    .replace(/^Valkyrie\s+/i, '')
    .replace(/^Boreal\s+/i, '')
    .replace(/^Cinder\s+/i, '')
    .replace(/^Nocturne\s+/i, '')
    .replace(/^JadeMatrix\s+/i, '')
    .replace(/^Polyrhythm\s+/i, '')
    .replace(/^OpenHerd\s+/i, '')
    .replace(/^Tessera\s+/i, '')
    .trim();
  if (cleaned.length <= 20) return cleaned;
  return `${cleaned.slice(0, 18)}…`;
}

export function getCompactModelTag(
  model: CoreModelSpec,
  locale: Locale = 'en'
): string {
  const caps = model.capabilities;
  const isVi = isVietnameseLocale(locale);
  if (!caps) return isVi ? 'Cân bằng' : 'Balanced';
  if (caps.reasoning >= 90 && caps.reasoning >= caps.coding) {
    return isVi ? 'Suy luận' : 'Reasoning';
  }
  if (caps.coding >= 88 && caps.coding >= caps.speed) {
    return 'Coding';
  }
  if (model.contextWindow >= 1_000_000) {
    return isVi ? 'Ngữ cảnh 1M+' : 'Long Ctx';
  }
  if (caps.speed >= 86) {
    return isVi ? 'Nhanh' : 'Fast';
  }
  return isVi ? 'Cân bằng' : 'Balanced';
}

export function getModelStrengthWeaknessSummary(
  model: CoreModelSpec,
  locale: Locale = 'en'
): {
  strengths: string[];
  weaknesses: string[];
  useCases: string;
} {
  const isVi = isVietnameseLocale(locale);
  const caps = model.capabilities ?? {
    speed: 75,
    coding: 75,
    reasoning: 75,
    writing: 75,
    research: 75,
    vision: false,
    audio: false,
    toolCalling: true,
    structuredOutput: true,
  };
  const strengths: string[] = [];
  const weaknesses: string[] = [];

  if (caps.coding >= 85) strengths.push(isVi ? 'Code & sửa lỗi chính xác' : 'Strong code generation & debugging');
  if (caps.reasoning >= 85) strengths.push(isVi ? 'Suy luận kiến trúc sâu' : 'Deep architecture & planning');
  if (caps.speed >= 85) strengths.push(isVi ? 'Tốc độ phản hồi rất nhanh' : 'Low latency & fast waves');
  if (model.contextWindow >= 500_000) strengths.push(isVi ? 'Cửa sổ ngữ cảnh cực lớn' : 'Large multi-file context window');
  if (strengths.length === 0) strengths.push(isVi ? 'Cân bằng tốt cho tác vụ phổ thông' : 'Balanced general development capability');

  const outRate = model.pricing.outputPerMillion ?? 0;
  if (outRate >= 10) weaknesses.push(isVi ? 'Đơn giá token cao nếu lạm dụng' : 'High token cost on routine chores');
  if (caps.speed <= 65) weaknesses.push(isVi ? 'Độ trễ cao hơn nhóm Fast/Mini' : 'Slower latency than Fast/Mini models');
  if (model.contextWindow <= 128_000) weaknesses.push(isVi ? 'Context vừa phải — cần lọc file gọn' : 'Moderate context — prune noisy files');
  if (weaknesses.length === 0) weaknesses.push(isVi ? 'Ít chuyên sâu hơn Flagship ở bài toán cực khó' : 'Less deep on extreme edge architecture than flagships');

  const useCases =
    caps.reasoning >= 88
      ? isVi
        ? 'Kiến trúc hệ thống, Planning, QA phức tạp'
        : 'Architecture, Specs & Complex Debugging'
      : caps.coding >= 86
      ? isVi
        ? 'Triển khai Code, Refactor, Tool Calling'
        : 'Implementation, Refactoring & Tool Loops'
      : isVi
      ? 'Nghiên cứu nhanh, Phân loại, Soạn thảo MVP'
      : 'Fast Research, Prototyping & Triage';

  return { strengths, weaknesses, useCases };
}

interface CompactAiSelectionBarProps {
  aiCore: AiCoreState;
  locale: Locale;
  quotaNowMs: number;
  selectedProviderId: string;
  onSelectProvider: (providerId: string) => void;
  selectedAccountId: string;
  onSelectAccount: (accountId: string) => void;
  selectedModelId?: string;
  onSelectModel?: (modelId: string) => void;
  showModelRow?: boolean;
  onQuickAddAccount?: (providerId: string) => void;
  providerIdsOverride?: string[];
}

export function CompactAiSelectionBar({
  aiCore,
  locale,
  quotaNowMs,
  selectedProviderId,
  onSelectProvider,
  selectedAccountId,
  onSelectAccount,
  selectedModelId = '',
  onSelectModel,
  showModelRow = true,
  onQuickAddAccount,
  providerIdsOverride,
}: CompactAiSelectionBarProps) {
  const isVi = isVietnameseLocale(locale);
  const providerStripRef = useRef<HTMLDivElement | null>(null);
  const accountStripRef = useRef<HTMLDivElement | null>(null);
  const modelStripRef = useRef<HTMLDivElement | null>(null);
  const [detailModelId, setDetailModelId] = useState<string | null>(null);

  const scrollStrip = (ref: React.RefObject<HTMLDivElement | null>, dx: number) => {
    ref.current?.scrollBy({ left: dx, behavior: 'smooth' });
  };

  const ownedAccounts = Object.values(aiCore.accounts).filter(
    (a) => a.removedAt === null || a.removedAt === undefined
  );

  const accountsByProvider: Record<string, AiAccountState[]> = {};
  for (const acct of ownedAccounts) {
    if (!accountsByProvider[acct.providerId]) accountsByProvider[acct.providerId] = [];
    accountsByProvider[acct.providerId].push(acct);
  }

  const baseProviders = providerIdsOverride
    ? PROVIDER_LIST.filter((p) => providerIdsOverride.includes(p.id))
    : PROVIDER_LIST;
  const providersToShow = isDemoEdition()
    ? baseProviders.filter((p) => isDemoProviderAllowed(p.id))
    : baseProviders;

  const effectiveSelectedProviderId =
    providersToShow.some((p) => p.id === selectedProviderId)
      ? selectedProviderId
      : providersToShow[0]?.id ?? selectedProviderId;

  const providerAccounts = accountsByProvider[effectiveSelectedProviderId] ?? [];
  const activeAccount =
    providerAccounts.find((a) => a.id === selectedAccountId) ?? providerAccounts[0] ?? null;

  const activeSub = activeAccount?.subscriptionInstanceId
    ? aiCore.subscriptions?.[activeAccount.subscriptionInstanceId]
    : undefined;
  const activePlan = activeSub ? SUBSCRIPTION_PLAN_REGISTRY[activeSub.planId] : undefined;
  const rawAllowedModels: CoreModelSpec[] = activeSub
    ? getSelectableModelsForSubscription(aiCore, activeSub.id)
    : activeAccount
    ? activeAccount.allowedModelIds
        .map((id) => aiCore.models[id])
        .filter((m): m is CoreModelSpec => Boolean(m))
    : [];
  const rawSelectableModels = rawAllowedModels
    .filter((m) => {
      const lc = aiCore.modelLifecycle?.[m.id]?.state ?? m.catalogLifecycle ?? 'active';
      return lc !== 'archived';
    })
    .sort((a, b) => {
      const aDep = (aiCore.modelLifecycle?.[a.id]?.state ?? a.catalogLifecycle) === 'deprecated' ? 1 : 0;
      const bDep = (aiCore.modelLifecycle?.[b.id]?.state ?? b.catalogLifecycle) === 'deprecated' ? 1 : 0;
      return aDep - bDep;
    });
  const selectableModels: CoreModelSpec[] =
    isDemoEdition() && activeAccount
      ? rawSelectableModels.filter((m) =>
          isDemoModelAllowed(m.id, activeAccount.providerId)
        )
      : rawSelectableModels;

  const inspectedModel =
    detailModelId && aiCore.models[detailModelId] ? aiCore.models[detailModelId] : null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {/* ROW 1: HORIZONTAL PROVIDER STRIP */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
        <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--ink-secondary)', minWidth: 62, flexShrink: 0 }}>
          {isVi ? 'Provider:' : 'Provider:'}
        </span>
        <button
          type="button"
          className="btn btn-outline btn-sm"
          style={{ padding: '2px 5px', flexShrink: 0 }}
          aria-label="Scroll providers left"
          onClick={() => scrollStrip(providerStripRef, -180)}
        >
          <ChevronLeft size={12} />
        </button>
        <div
          ref={providerStripRef}
          role="tablist"
          aria-label={isVi ? 'Chọn Nhà cung cấp AI' : 'Select AI Provider'}
          data-testid="horizontal-provider-strip"
          style={{
            display: 'flex',
            flexWrap: 'nowrap',
            overflowX: 'auto',
            gap: 6,
            paddingBottom: 2,
            flex: 1,
            scrollbarWidth: 'thin',
          }}
        >
          {providersToShow.map((prov) => {
            const count = (accountsByProvider[prov.id] ?? []).length;
            const active = effectiveSelectedProviderId === prov.id;
            return (
              <button
                key={prov.id}
                type="button"
                role="tab"
                aria-selected={active}
                className={`btn btn-sm ${
                  active ? 'btn-primary' : count > 0 ? 'btn-secondary' : 'btn-outline'
                }`}
                style={{
                  flex: '0 0 auto',
                  whiteSpace: 'nowrap',
                  opacity: count > 0 || active ? 1 : 0.72,
                  padding: '4px 9px',
                }}
                onClick={() => onSelectProvider(prov.id)}
              >
                <ProviderEmblem providerId={prov.id} size={15} title={prov.name} />
                <span>{prov.name}</span>
                {count > 0 && (
                  <span className="mono" style={{ fontSize: 10.5, opacity: 0.9 }}>
                    ({count})
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <button
          type="button"
          className="btn btn-outline btn-sm"
          style={{ padding: '2px 5px', flexShrink: 0 }}
          aria-label="Scroll providers right"
          onClick={() => scrollStrip(providerStripRef, 180)}
        >
          <ChevronRight size={12} />
        </button>
      </div>

      {/* ROW 2: SINGLE-ROW HORIZONTAL ACCOUNT STRIP (3+ accounts NEVER drop to row 2) */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
        <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--ink-secondary)', minWidth: 62, flexShrink: 0 }}>
          {isVi ? 'Account:' : 'Account:'}
        </span>
        {providerAccounts.length > 5 && (
          <button
            type="button"
            className="btn btn-outline btn-sm"
            style={{ padding: '2px 5px', flexShrink: 0 }}
            aria-label="Scroll accounts left"
            onClick={() => scrollStrip(accountStripRef, -210)}
          >
            <ChevronLeft size={12} />
          </button>
        )}
        <div
          ref={accountStripRef}
          role="tablist"
          aria-label={isVi ? 'Chọn Tài khoản' : 'Select Account'}
          data-testid="horizontal-account-strip"
          style={
            providerAccounts.length <= 5
              ? {
                  display: 'grid',
                  gridTemplateColumns: onQuickAddAccount
                    ? `repeat(${Math.max(1, providerAccounts.length)}, minmax(0, 240px)) auto`
                    : `repeat(${Math.max(1, providerAccounts.length)}, minmax(0, 240px))`,
                  gap: 8,
                  paddingBottom: 2,
                  flex: 1,
                  minWidth: 0,
                  overflowX: 'visible',
                  alignItems: 'stretch',
                }
              : {
                  display: 'flex',
                  flexWrap: 'nowrap',
                  overflowX: 'auto',
                  gap: 8,
                  paddingBottom: 2,
                  flex: 1,
                  minWidth: 0,
                  alignItems: 'stretch',
                  scrollbarWidth: 'thin',
                }
          }
        >
          {providerAccounts.map((acct) => {
            const q = getAccountQuotaStatus(aiCore, acct.id, quotaNowMs);
            const canonical = getAccountCanonicalStatus(aiCore, acct.id, quotaNowMs);
            const sub = acct.subscriptionInstanceId
              ? aiCore.subscriptions?.[acct.subscriptionInstanceId]
              : undefined;
            const plan = sub ? SUBSCRIPTION_PLAN_REGISTRY[sub.planId] : undefined;
            const isPayg = isUsageBasedApiAccount(acct);
            const wkRem = q?.weekly.quotaRemaining ?? 0;
            const wkTot = q?.weekly.quotaTotal ?? 0;
            const chosen = activeAccount?.id === acct.id;
            const isEligible = canonical.eligible;
            const dotColor = isEligible
              ? canonical.severity === 'warning'
                ? '#d97706'
                : '#0d9488'
              : '#dc2626';
            const dotTitle = isVi ? canonical.statusBadgeVi : canonical.statusBadgeEn;

            return (
              <button
                key={acct.id}
                type="button"
                role="tab"
                aria-selected={chosen}
                data-testid={`account-chip-${acct.id}`}
                className={`selectable-card ${chosen ? 'selected' : ''}`}
                style={{
                  flex: providerAccounts.length <= 5 ? undefined : '0 0 auto',
                  minWidth: providerAccounts.length <= 5 ? 0 : 168,
                  maxWidth: providerAccounts.length <= 5 ? 'none' : 215,
                  width: '100%',
                  padding: '6px 9px',
                  textAlign: 'left',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 2,
                }}
                onClick={() => onSelectAccount(acct.id)}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 5 }}>
                  <strong
                    style={{
                      fontSize: 12,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {acct.displayName}
                  </strong>
                  <span
                    style={{
                      width: 7,
                      height: 7,
                      borderRadius: 999,
                      flexShrink: 0,
                      background: dotColor,
                    }}
                    title={dotTitle}
                  />
                </div>
                <div style={{ fontSize: 10.5, color: 'var(--ink-secondary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {isPayg ? (
                    <span className="mono">
                      API · {formatCurrency(acct.budget.prepaidCreditBalanceUsd ?? 0, locale)}
                      {canonical.billingProfile ? ` · T${canonical.billingProfile.usageTierLevel}` : ''}
                    </span>
                  ) : (
                    <span>
                      {plan?.tier?.toUpperCase() ?? 'SUB'} •{' '}
                      <span className="mono">
                        {formatCompactTokens(wkRem, locale)}/{formatCompactTokens(wkTot, locale)}
                      </span>
                    </span>
                  )}
                </div>
              </button>
            );
          })}

          {onQuickAddAccount && (
            <button
              type="button"
              className="btn btn-outline btn-sm"
              style={{ flex: '0 0 auto', whiteSpace: 'nowrap', alignSelf: 'center' }}
              title={isVi ? 'Mua thêm tài khoản cho Provider này' : 'Add account for this Provider'}
              onClick={() => onQuickAddAccount(selectedProviderId)}
            >
              <Plus size={13} />
              <span>{isVi ? 'Thêm' : 'Add'}</span>
            </button>
          )}
        </div>
        {providerAccounts.length > 5 && (
          <button
            type="button"
            className="btn btn-outline btn-sm"
            style={{ padding: '2px 5px', flexShrink: 0 }}
            aria-label="Scroll accounts right"
            onClick={() => scrollStrip(accountStripRef, 210)}
          >
            <ChevronRight size={12} />
          </button>
        )}
      </div>

      {/* ROW 3: COMPACT HORIZONTAL MODEL STRIP + EXPANDABLE DETAIL PANEL */}
      {showModelRow && activeAccount && selectableModels.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--ink-secondary)', minWidth: 62, flexShrink: 0 }}>
              {isVi ? 'Model:' : 'Model:'}
            </span>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              style={{ padding: '2px 5px', flexShrink: 0 }}
              aria-label="Scroll models left"
              onClick={() => scrollStrip(modelStripRef, -180)}
            >
              <ChevronLeft size={12} />
            </button>
            <div
              ref={modelStripRef}
              role="tablist"
              aria-label={isVi ? 'Chọn Mô hình AI' : 'Select AI Model'}
              data-testid="horizontal-model-strip"
              style={{
                display: 'flex',
                flexWrap: 'nowrap',
                overflowX: 'auto',
                gap: 6,
                paddingBottom: 2,
                flex: 1,
                scrollbarWidth: 'thin',
              }}
            >
              {selectableModels.map((model) => {
                const chosen = selectedModelId === model.id;
                const shortName = getShortModelLabel(model);
                const capTag = getCompactModelTag(model, locale);
                return (
                  <div
                    key={model.id}
                    data-testid={`compact-model-chip-${model.id}`}
                    className={`selectable-card ${chosen ? 'selected' : ''}`}
                    style={{
                      flex: '0 0 auto',
                      minWidth: 126,
                      maxWidth: 185,
                      padding: '5px 8px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 5,
                    }}
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={chosen}
                      onClick={() => onSelectModel?.(model.id)}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        padding: 0,
                        textAlign: 'left',
                        cursor: 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 1,
                        flex: 1,
                        minWidth: 0,
                      }}
                    >
                      <span
                        style={{
                          fontSize: 11.5,
                          fontWeight: 800,
                          color: 'var(--ink-primary)',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {shortName}
                      </span>
                      <span style={{ fontSize: 10, color: 'var(--teal-dark)', fontWeight: 700, whiteSpace: 'nowrap' }}>
                        ● {capTag}
                      </span>
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      style={{ padding: 2, flexShrink: 0 }}
                      aria-label={isVi ? `Chi tiết ${shortName}` : `Details for ${shortName}`}
                      onClick={() =>
                        setDetailModelId((cur) => (cur === model.id ? null : model.id))
                      }
                    >
                      <Info size={12} />
                    </button>
                  </div>
                );
              })}
            </div>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              style={{ padding: '2px 5px', flexShrink: 0 }}
              aria-label="Scroll models right"
              onClick={() => scrollStrip(modelStripRef, 180)}
            >
              <ChevronRight size={12} />
            </button>
          </div>

          {/* Expandable Model Detail Drawer (Hidden by default until user clicks info) */}
          {inspectedModel && (
            <div
              data-testid="model-detail-drawer"
              className="card"
              style={{
                padding: '9px 11px',
                background: 'var(--surface-secondary)',
                borderColor: 'var(--action-primary-border)',
                color: 'var(--text-primary)',
                fontSize: 11.5,
                display: 'flex',
                flexDirection: 'column',
                gap: 5,
              }}
            >
              {(() => {
                const summary = getModelStrengthWeaknessSummary(inspectedModel, locale);
                return (
                  <>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                      <strong>
                        {inspectedModel.officialName} <span className="mono">({inspectedModel.displaySlug ?? inspectedModel.family})</span>
                      </strong>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        style={{ padding: 2 }}
                        onClick={() => setDetailModelId(null)}
                      >
                        <X size={13} />
                      </button>
                    </div>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', color: 'var(--ink-secondary)' }} className="mono">
                      <span>Ctx: {formatCompactTokens(inspectedModel.contextWindow, locale)}</span>
                      <span>Out: {formatCompactTokens(inspectedModel.maxOutputTokens, locale)}</span>
                      <span>RPM: {inspectedModel.rpmLimit}</span>
                      <span>TPM: {formatCompactTokens(inspectedModel.tpmLimit, locale)}</span>
                      {inspectedModel.pricing.standardInputPerMillion !== null && (
                        <span>
                          API: ${inspectedModel.pricing.standardInputPerMillion}/${inspectedModel.pricing.outputPerMillion}/1M
                        </span>
                      )}
                    </div>
                    <div>
                      <strong>{isVi ? 'Điểm mạnh:' : 'Strengths:'}</strong> {summary.strengths.join(' • ')}
                    </div>
                    <div>
                      <strong>{isVi ? 'Lưu ý / Hạn chế:' : 'Tradeoffs:'}</strong> {summary.weaknesses.join(' • ')}
                    </div>
                    <div>
                      <strong>{isVi ? 'Phù hợp nhất:' : 'Recommended for:'}</strong> {summary.useCases} •{' '}
                      {activeAccount && isUsageBasedApiAccount(activeAccount)
                        ? getUi(locale).aiBilling.noSubscriptionQuotaNote
                        : isVi
                        ? `Nằm trong gói ${activePlan?.name ?? 'Subscription'} (dùng chung Pool 5h/Tuần)`
                        : `Included in ${activePlan?.name ?? 'Subscription'} (shared 5h/weekly pool)`}
                    </div>
                  </>
                );
              })()}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
