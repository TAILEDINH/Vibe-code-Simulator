import { useState } from 'react';
import { Building2, CheckCircle2, Cpu, Home, Lock, Server, Sparkles, Wrench } from 'lucide-react';
import {
  PROVIDER_REGISTRY,
  SUBSCRIPTION_PLAN_REGISTRY,
  getActiveSubscriptions,
  getAggregateQuotaSummary,
  getEffectiveQuotaClockMs,
} from '../core/ai';
import {
  DEMO_UNAVAILABLE_LABEL,
  isDemoEdition,
  isDemoWorldStageAllowed,
} from '../core/demo';
import { UPGRADES } from '../data/upgrades';
import {
  VIRTUAL_STUDIO_STAGES,
  WORLD_STAGES,
  evaluateVirtualStageUnlock,
  evaluateWorldStageUnlock,
  getNextVirtualStage,
  getNextWorldStage,
  getVirtualStageSpec,
  getWorldGameplayBonuses,
  getWorldStageSpec,
} from '../data/worldProgression';
import { computeWeeklyLivingExpenses } from '../engine/formulas';
import { getDict } from '../i18n';
import {
  formatCompactTokens,
  formatCurrency,
} from '../i18n/format';
import {
  ActiveSpaceMode,
  GameState,
  SkillId,
  UpgradeId,
  VirtualStudioStageId,
  WorldStageId,
} from '../types/game';
import { UpgradePreviewIllustration } from './visuals';

interface StudioInfraPanelProps {
  state: GameState;
  onBuyUpgrade: (id: UpgradeId) => void;
  onUpgradeWorldStage?: (stageId: WorldStageId) => void;
  onUpgradeVirtualStage?: (stageId: VirtualStudioStageId) => void;
  onSwitchSpace?: (space: ActiveSpaceMode) => void;
  onOpenAiPlans: () => void;
  onOpenProducts: () => void;
}

type UpgradeCategoryFilter = 'all' | 'equipment' | 'infrastructure' | 'department' | 'research';

export function StudioInfraPanel({
  state,
  onBuyUpgrade,
  onUpgradeWorldStage,
  onUpgradeVirtualStage,
  onSwitchSpace,
  onOpenAiPlans,
  onOpenProducts,
}: StudioInfraPanelProps) {
  const [tab, setTab] = useState<'expansion' | 'virtual' | 'upgrades' | 'infrastructure'>('expansion');
  const [upgCategory, setUpgCategory] = useState<UpgradeCategoryFilter>('all');
  const d = getDict(state.locale);
  const isVi = state.locale === 'vi';

  const currentStage = getWorldStageSpec(state.worldStage);
  const nextStage = getNextWorldStage(state.worldStage);
  const currentVirtualStage = getVirtualStageSpec(state.virtualStudioStage);
  const nextVirtualStage = getNextVirtualStage(state.virtualStudioStage);
  const worldBonuses = getWorldGameplayBonuses(state);

  const bills = computeWeeklyLivingExpenses(
    state.aiPlanId,
    state.publishedProducts,
    state.worldStage
  );
  const totalDailyServerMaint = state.publishedProducts.reduce(
    (sum, p) => sum + p.dailyServerCost + p.dailyMaintenanceCost,
    0
  );

  const quotaNowMs = getEffectiveQuotaClockMs(
    state.aiCore,
    state.gameClock.simEpochMs
  );
  const quotaAgg = getAggregateQuotaSummary(state.aiCore, quotaNowMs);
  const activeSubs = getActiveSubscriptions(state.aiCore);
  const primarySub = activeSubs[0];
  const primaryPlanName = primarySub
    ? SUBSCRIPTION_PLAN_REGISTRY[primarySub.planId]?.name ?? primarySub.planId
    : '';
  const aiPlanSummaryLabel = primarySub
    ? activeSubs.length > 1
      ? `${primaryPlanName} (+${activeSubs.length - 1})`
      : `${PROVIDER_REGISTRY[primarySub.providerId]?.name ?? primarySub.providerId} · ${primaryPlanName}`
    : d.catalogs.aiPlans[state.aiPlanId].name;

  const filteredUpgrades = UPGRADES.filter((u) =>
    upgCategory === 'all' ? true : (u.category ?? 'equipment') === upgCategory
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Top World Stage Status Summary */}
      <div
        className="card"
        style={{
          background: 'var(--surface-secondary)',
          borderColor: 'var(--border-soft)',
          padding: '11px 14px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 10,
          flexWrap: 'wrap',
        }}
      >
        <div>
          <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--status-info)' }}>
            {isVi ? 'QUY MÔ HIỆN TẠI' : 'CURRENT FACILITY STAGE'} • Stage {currentStage.index}/7
          </div>
          <strong style={{ fontSize: 15, color: 'var(--text-primary)' }}>
            {isVi ? currentStage.nameVi : currentStage.nameEn}
          </strong>
          <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 2 }}>
            {isVi ? currentStage.subtitleVi : currentStage.subtitleEn}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <span className="pill pill-teal mono">
            {isVi ? `Tối đa ${worldBonuses.maxConcurrentProjects} dự án` : `Max ${worldBonuses.maxConcurrentProjects} projects`}
          </span>
          <span className="pill mono">
            {isVi ? `Thuê $${bills.rent}/tuần` : `Rent $${bills.rent}/wk`}
          </span>
          <span className="pill pill-amber mono">
            {isVi ? `Doanh thu x${worldBonuses.revenueMultiplier}` : `Rev x${worldBonuses.revenueMultiplier}`}
          </span>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button
          type="button"
          className={`btn btn-sm ${tab === 'expansion' ? 'btn-primary' : 'btn-outline'}`}
          onClick={() => setTab('expansion')}
        >
          <Home size={13} />
          {isVi ? `Không gian Vật lý (${currentStage.index + 1}/8)` : `Physical Space (${currentStage.index + 1}/8)`}
        </button>
        <button
          type="button"
          className={`btn btn-sm ${tab === 'virtual' ? 'btn-primary' : 'btn-outline'}`}
          onClick={() => setTab('virtual')}
        >
          <Cpu size={13} />
          {isVi ? `Xưởng Ảo AI (${currentVirtualStage.index + 1}/4)` : `Virtual Studio (${currentVirtualStage.index + 1}/4)`}
        </button>
        <button
          type="button"
          className={`btn btn-sm ${tab === 'upgrades' ? 'btn-primary' : 'btn-outline'}`}
          onClick={() => setTab('upgrades')}
        >
          <Wrench size={13} />
          {d.windows.tabUpgrades} ({state.ownedUpgrades.length}/{UPGRADES.length})
        </button>
        <button
          type="button"
          className={`btn btn-sm ${tab === 'infrastructure' ? 'btn-primary' : 'btn-outline'}`}
          onClick={() => setTab('infrastructure')}
        >
          <Server size={13} />
          {d.windows.tabInfrastructure}
        </button>
      </div>

      {/* TAB 1: 8-STAGE WORLD & FACTORY PROGRESSION */}
      {tab === 'expansion' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {nextStage && (
            <div className="card" style={{ borderColor: 'var(--action-primary-border)', background: 'var(--surface-panel)' }}>
              {(() => {
                const check = evaluateWorldStageUnlock(state, nextStage.id);
                const unmet = isVi ? check.unmetReasonsVi : check.unmetReasonsEn;
                return (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <div>
                        <span className="pill pill-teal" style={{ fontSize: 10.5 }}>
                          {isVi ? 'MỤC TIÊU MỞ RỘNG KẾ TIẾP' : 'NEXT EXPANSION MILESTONE'}
                        </span>
                        <h4 style={{ margin: '4px 0 0', fontSize: 14.5, color: 'var(--text-primary)' }}>
                          {isVi ? nextStage.nameVi : nextStage.nameEn}
                        </h4>
                      </div>
                      <span className="pill mono" style={{ fontSize: 12, fontWeight: 800 }}>
                        {formatCurrency(nextStage.unlockCost, state.locale)}
                      </span>
                    </div>
                    <p style={{ margin: 0, fontSize: 12, color: 'var(--text-secondary)' }}>
                      {isVi ? nextStage.descriptionVi : nextStage.descriptionEn}
                    </p>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {(isVi ? nextStage.unlockedFeaturesVi : nextStage.unlockedFeaturesEn).map((feat) => (
                        <span key={feat} className="pill pill-sage" style={{ fontSize: 11 }}>
                          + {feat}
                        </span>
                      ))}
                    </div>
                    {unmet.length > 0 && (
                      <div
                        className="inset-panel"
                        style={{
                          padding: '7px 10px',
                          fontSize: 11.5,
                          background: 'var(--status-warning-bg)',
                          borderColor: 'var(--status-warning-border)',
                          color: 'var(--status-warning-text)',
                        }}
                      >
                        <strong>{isVi ? 'Điều kiện còn thiếu:' : 'Prerequisites remaining:'}</strong>{' '}
                        {unmet.join(' • ')}
                      </div>
                    )}
                    {(() => {
                      const stageDemoLocked =
                        isDemoEdition() && !isDemoWorldStageAllowed(nextStage.id);
                      return (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          disabled={stageDemoLocked || !check.canUnlock || !onUpgradeWorldStage}
                          style={stageDemoLocked ? { cursor: 'not-allowed', opacity: 0.65 } : undefined}
                          onClick={() => {
                            if (stageDemoLocked) return;
                            onUpgradeWorldStage?.(nextStage.id);
                          }}
                        >
                          <Sparkles size={13} />
                          {stageDemoLocked
                            ? DEMO_UNAVAILABLE_LABEL
                            : check.canUnlock
                            ? `${isVi ? 'Mở rộng lên Giai đoạn' : 'Expand to Stage'} ${nextStage.index} (${formatCurrency(nextStage.unlockCost, state.locale)})`
                            : isVi
                            ? 'Chưa đủ điều kiện mở rộng'
                            : 'Requirements not met yet'}
                        </button>
                      );
                    })()}
                  </div>
                );
              })()}
            </div>
          )}

          <div className="grid-2" style={{ gap: 10 }}>
            {WORLD_STAGES.map((stage) => {
              const isCurrent = stage.id === currentStage.id;
              const isUnlocked = stage.index <= currentStage.index;
              const check = evaluateWorldStageUnlock(state, stage.id);

              return (
                <div
                  key={stage.id}
                  data-testid={`world-stage-${stage.index}`}
                  className="card"
                  style={{
                    background: isCurrent
                      ? 'var(--action-primary-soft)'
                      : isUnlocked
                      ? 'var(--surface-elevated)'
                      : 'var(--surface-secondary)',
                    borderColor: isCurrent
                      ? 'var(--action-primary-border)'
                      : isUnlocked
                      ? 'var(--border-strong)'
                      : 'var(--border-soft)',
                    opacity: isUnlocked || stage.index === currentStage.index + 1 ? 1 : 0.85,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: 6,
                    padding: 11,
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                      <strong style={{ fontSize: 13 }}>
                        {isVi ? stage.nameVi : stage.nameEn}
                      </strong>
                      {isCurrent ? (
                        <span className="pill pill-teal" style={{ fontSize: 10 }}>
                          {isVi ? 'Hiện tại' : 'Current'}
                        </span>
                      ) : isUnlocked ? (
                        <span className="pill pill-sage" style={{ fontSize: 10 }}>
                          <CheckCircle2 size={10} /> {isVi ? 'Đã qua' : 'Completed'}
                        </span>
                      ) : (
                        <span className="pill mono" style={{ fontSize: 10 }}>
                          {formatCurrency(stage.unlockCost, state.locale)}
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--status-info-text)', marginTop: 2 }}>
                      {isVi ? stage.subtitleVi : stage.subtitleEn}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 4 }}>
                      {isVi
                        ? `Dự án song song: ${stage.maxConcurrentProjects} • +${stage.bonusAccountSlots} Slot AI • Thuê $${stage.weeklyRent}/tuần`
                        : `Concurrent: ${stage.maxConcurrentProjects} • +${stage.bonusAccountSlots} AI Slots • Rent $${stage.weeklyRent}/wk`}
                    </div>
                  </div>
                  {!isUnlocked && (() => {
                    const stageDemoLocked = isDemoEdition() && !isDemoWorldStageAllowed(stage.id);
                    return (
                    <div style={{ fontSize: 10.5, color: stageDemoLocked ? 'var(--status-warning-text)' : check.canUnlock ? 'var(--status-success-text)' : 'var(--status-warning-text)' }}>
                      {stageDemoLocked ? (
                        <span className="pill pill-amber mono" style={{ fontSize: 9.5, fontWeight: 800 }}>
                          {DEMO_UNAVAILABLE_LABEL}
                        </span>
                      ) : check.canUnlock ? (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          style={{ width: '100%' }}
                          onClick={() => onUpgradeWorldStage?.(stage.id)}
                        >
                          {isVi ? 'Mở rộng ngay' : 'Expand Now'}
                        </button>
                      ) : (
                        <>
                          <Lock size={10} style={{ verticalAlign: 'middle', marginRight: 3 }} />
                          {(isVi ? check.unmetReasonsVi : check.unmetReasonsEn)[0] ?? ''}
                        </>
                      )}
                    </div>
                    );
                  })()}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 1.5: VIRTUAL STUDIO PROGRESSION (4 ORGANIZATIONAL STAGES) */}
      {tab === 'virtual' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div
            className="card"
            style={{
              background: 'var(--surface-secondary)',
              borderColor: 'var(--border-strong)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 10,
              flexWrap: 'wrap',
            }}
          >
            <div>
              <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--status-info)' }}>
                {isVi
                  ? `TỔ CHỨC XƯỞNG ẢO AI • Virtual Stage ${currentVirtualStage.index}/3`
                  : `AI ORGANIZATION WORKSPACE • Virtual Stage ${currentVirtualStage.index}/3`}
              </div>
              <strong style={{ fontSize: 14.5, color: 'var(--text-primary)' }}>
                {isVi ? currentVirtualStage.nameVi : currentVirtualStage.nameEn}
              </strong>
              <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 2 }}>
                <strong>{isVi ? 'Hệ thống Chỉ huy:' : 'Hierarchy:'}</strong>{' '}
                {isVi ? currentVirtualStage.hierarchyLabelVi : currentVirtualStage.hierarchyLabelEn}
              </div>
            </div>
            {onSwitchSpace && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => onSwitchSpace('virtual')}
              >
                <Building2 size={13} />
                {isVi ? 'Xem Bản đồ Xưởng Ảo' : 'Inspect Virtual Map'}
              </button>
            )}
          </div>

          {nextVirtualStage && (
            <div className="card" style={{ borderColor: 'var(--action-primary-border)', background: 'var(--surface-panel)' }}>
              {(() => {
                const vCheck = evaluateVirtualStageUnlock(state, nextVirtualStage.id);
                const unmet = isVi ? vCheck.unmetReasonsVi : vCheck.unmetReasonsEn;
                return (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <div>
                        <span className="pill pill-indigo" style={{ fontSize: 10.5 }}>
                          {isVi ? 'MỞ RỘNG XƯỞNG ẢO KẾ TIẾP' : 'NEXT VIRTUAL STUDIO STAGE'}
                        </span>
                        <h4 style={{ margin: '4px 0 0', fontSize: 14.5, color: 'var(--text-primary)' }}>
                          {isVi ? nextVirtualStage.nameVi : nextVirtualStage.nameEn}
                        </h4>
                      </div>
                      <span className="pill mono" style={{ fontSize: 12, fontWeight: 800 }}>
                        {formatCurrency(nextVirtualStage.unlockCost, state.locale)}
                      </span>
                    </div>
                    <p style={{ margin: 0, fontSize: 12, color: 'var(--text-secondary)' }}>
                      {isVi ? nextVirtualStage.descriptionVi : nextVirtualStage.descriptionEn}
                    </p>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {nextVirtualStage.departments.map((dept) => (
                        <span
                          key={dept.id}
                          style={{
                            fontSize: 11,
                            fontWeight: 700,
                            padding: '3px 9px',
                            borderRadius: 6,
                            background: 'var(--surface-secondary)',
                            border: '1px solid var(--border-soft)',
                            borderLeft: `3px solid ${dept.accentHex}`,
                            color: 'var(--text-primary)',
                          }}
                        >
                          {isVi ? dept.nameVi : dept.nameEn}
                        </span>
                      ))}
                    </div>
                    {unmet.length > 0 && (
                      <div
                        className="inset-panel"
                        style={{
                          padding: '7px 10px',
                          fontSize: 11.5,
                          background: 'var(--status-warning-bg)',
                          borderColor: 'var(--status-warning-border)',
                          color: 'var(--status-warning-text)',
                        }}
                      >
                        <strong>{isVi ? 'Điều kiện còn thiếu:' : 'Prerequisites remaining:'}</strong>{' '}
                        {unmet.join(' • ')}
                      </div>
                    )}
                    <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={!vCheck.canUnlock}
                        onClick={() => onUpgradeVirtualStage?.(nextVirtualStage.id)}
                      >
                        {vCheck.canUnlock
                          ? isVi
                            ? `Mở khóa (${formatCurrency(nextVirtualStage.unlockCost, state.locale)})`
                            : `Unlock (${formatCurrency(nextVirtualStage.unlockCost, state.locale)})`
                          : isVi
                          ? 'Chưa đủ điều kiện'
                          : 'Prerequisites Locked'}
                      </button>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          <div className="grid-2">
            {VIRTUAL_STUDIO_STAGES.map((vStage) => {
              const isCurrent = vStage.id === currentVirtualStage.id;
              const isUnlocked = currentVirtualStage.index >= vStage.index;
              const vCheck = evaluateVirtualStageUnlock(state, vStage.id);
              return (
                <div
                  key={vStage.id}
                  data-testid={`virtual-stage-${vStage.index}`}
                  className="inset-panel"
                  style={{
                    borderColor: isCurrent
                      ? 'var(--action-primary-border)'
                      : isUnlocked
                      ? 'var(--border-strong)'
                      : 'var(--border-soft)',
                    background: isCurrent
                      ? 'var(--action-primary-soft)'
                      : isUnlocked
                      ? 'var(--surface-elevated)'
                      : 'var(--surface-secondary)',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: 8,
                    padding: 12,
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                      <strong style={{ fontSize: 13.5, color: 'var(--text-primary)' }}>
                        {isVi ? vStage.nameVi : vStage.nameEn}
                      </strong>
                      {isCurrent ? (
                        <span className="pill pill-teal" style={{ fontSize: 10 }}>
                          {isVi ? 'Hiện tại' : 'Current'}
                        </span>
                      ) : isUnlocked ? (
                        <span className="pill pill-sage" style={{ fontSize: 10 }}>
                          <CheckCircle2 size={10} /> {isVi ? 'Đã mở' : 'Unlocked'}
                        </span>
                      ) : (
                        <span className="pill mono" style={{ fontSize: 10 }}>
                          {formatCurrency(vStage.unlockCost, state.locale)}
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--status-info-text)', marginTop: 4 }}>
                      {isVi ? vStage.subtitleVi : vStage.subtitleEn}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 5, lineHeight: 1.45 }}>
                      {vStage.departments.map((dItem) => (isVi ? dItem.nameVi : dItem.nameEn)).join(' · ')}
                    </div>
                  </div>
                  {!isUnlocked && (
                    <div style={{ fontSize: 11, color: vCheck.canUnlock ? 'var(--status-success-text)' : 'var(--status-warning-text)' }}>
                      {vCheck.canUnlock ? (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          style={{ width: '100%' }}
                          onClick={() => onUpgradeVirtualStage?.(vStage.id)}
                        >
                          {isVi ? 'Mở khóa Xưởng Ảo' : 'Unlock Virtual Stage'}
                        </button>
                      ) : (
                        <>
                          <Lock size={11} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                          {(isVi ? vCheck.unmetReasonsVi : vCheck.unmetReasonsEn)[0] ?? ''}
                        </>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: EQUIPMENT, INFRASTRUCTURE, DEPARTMENTS & RESEARCH UPGRADES */}
      {tab === 'upgrades' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {(
              [
                { id: 'all', vi: 'Tất cả', en: 'All' },
                { id: 'equipment', vi: 'Thiết bị', en: 'Equipment' },
                { id: 'infrastructure', vi: 'Hạ tầng Server', en: 'Infrastructure' },
                { id: 'department', vi: 'Phòng ban', en: 'Departments' },
                { id: 'research', vi: 'Nghiên cứu AI', en: 'Research & Eval' },
              ] as const
            ).map((cat) => {
              const active = upgCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  className={`btn btn-sm ${active ? 'btn-primary' : 'btn-outline'}`}
                  onClick={() => setUpgCategory(cat.id)}
                >
                  {isVi ? cat.vi : cat.en}
                </button>
              );
            })}
          </div>

          <div className="grid-2">
            {filteredUpgrades.map((upg) => {
              const owned = state.ownedUpgrades.includes(upg.id);
              const reqStage = upg.stageRequired
                ? getWorldStageSpec(upg.stageRequired)
                : null;
              const stageMet = !reqStage || currentStage.index >= reqStage.index;
              const repMet =
                !upg.requiresReputation ||
                state.reputation >= upg.requiresReputation;
              const pubMet =
                !upg.requiresPublished ||
                state.publishedProducts.length >= upg.requiresPublished;
              const skillsMet =
                !upg.requiresSkills ||
                Object.entries(upg.requiresSkills).every(
                  ([sk, reqLv]) =>
                    (state.skills[sk as SkillId]?.level ?? 0) >= (reqLv ?? 0)
                );
              const unlocked = stageMet && repMet && pubMet && skillsMet;
              const affordable = state.money >= upg.cost;
              const locUpg = d.catalogs.upgrades[upg.id];

              return (
                <div
                  key={upg.id}
                  className="card"
                  style={{
                    background: owned ? 'var(--status-success-bg)' : 'var(--surface-panel)',
                    borderColor: owned ? 'var(--status-success-border)' : undefined,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: 9,
                  }}
                >
                  <div>
                    <UpgradePreviewIllustration upgradeId={upg.id} locale={state.locale} />
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 8,
                        marginTop: 10,
                      }}
                    >
                      <strong style={{ fontSize: 13.5, color: 'var(--text-primary)' }}>{locUpg.name}</strong>
                      {owned ? (
                        <span
                          className="pill pill-sage"
                          style={{
                            whiteSpace: 'nowrap',
                            flexShrink: 0,
                            background: 'var(--status-success-bg)',
                            color: 'var(--status-success-text)',
                            border: '1px solid var(--status-success-border)',
                          }}
                        >
                          <CheckCircle2 size={11} /> {d.life.owned}
                        </span>
                      ) : (
                        <span className="pill mono" style={{ whiteSpace: 'nowrap', flexShrink: 0 }}>
                          {formatCurrency(upg.cost, state.locale)}
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--status-success-text)', marginTop: 4 }}>
                      {locUpg.effect}
                    </div>
                    <p style={{ fontSize: 11.5, color: 'var(--text-secondary)', margin: '5px 0 0', lineHeight: 1.45 }}>
                      {locUpg.desc}
                    </p>
                  </div>

                  {!owned && (
                    <div>
                      {!unlocked && (
                        <div style={{ fontSize: 11, color: 'var(--status-warning-text)', marginBottom: 6 }}>
                          {!stageMet && reqStage
                            ? `${isVi ? 'Cần' : 'Needs'} ${isVi ? reqStage.nameVi : reqStage.nameEn}`
                            : `${d.life.upgradeReqPrefix} ${upg.requiresReputation ?? 0}${
                                upg.requiresPublished ? ` • ${d.life.andPublished} ${upg.requiresPublished}` : ''
                              }${
                                upg.requiresSkills
                                  ? ` • ${Object.entries(upg.requiresSkills)
                                      .map(([k, v]) => `${k.toUpperCase()} Lv.${v}`)
                                      .join(', ')}`
                                  : ''
                              }`}
                        </div>
                      )}
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        style={{ width: '100%' }}
                        disabled={!unlocked || !affordable}
                        onClick={() => onBuyUpgrade(upg.id)}
                      >
                        <Sparkles size={13} />
                        {!unlocked
                          ? d.life.locked
                          : affordable
                          ? `${d.life.purchase} (${formatCurrency(upg.cost, state.locale)})`
                          : d.life.needMoney}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: SERVER & FACILITY INFRASTRUCTURE SUMMARY */}
      {tab === 'infrastructure' && (
        <div className="grid-2">
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 800 }}>
              <Server size={16} color="var(--teal-dark)" />
              <span>{d.windows.infraServerSummary}</span>
            </div>
            <div className="inset-panel" style={{ display: 'flex', flexDirection: 'column', gap: 7, fontSize: 13 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>{d.windows.infraOwnedEquipment}</span>
                <strong className="mono">
                  {state.ownedUpgrades.length}/{UPGRADES.length}
                </strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>{isVi ? 'Giảm phí Hosting/Server' : 'Hosting Cost Factor'}</span>
                <strong className="mono">x{worldBonuses.hostingCostMultiplier}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>{d.windows.infraWeeklyHosting}</span>
                <strong className="mono negative">
                  {formatCurrency(bills.channelHosting, state.locale)}
                  {d.life.perWeek}
                </strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>{d.windows.infraDailyServerMaint}</span>
                <strong className="mono negative">
                  {formatCurrency(totalDailyServerMaint, state.locale)}
                  {d.hud.perDay}
                </strong>
              </div>
            </div>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={onOpenProducts}
            >
              {d.nav.products} ({state.publishedProducts.length})
            </button>
          </div>

          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 800 }}>
              <Cpu size={16} color="var(--amber-dark)" />
              <span>{d.windows.infraAiSummary}</span>
            </div>
            <div className="inset-panel" style={{ display: 'flex', flexDirection: 'column', gap: 7, fontSize: 13 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>{d.life.aiSubscription}</span>
                <strong>{aiPlanSummaryLabel}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>{d.hud.weeklyQuota}</span>
                <strong className="mono">
                  {formatCompactTokens(quotaAgg.weekly.remainingTokens, state.locale)} /{' '}
                  {formatCompactTokens(quotaAgg.weekly.limitTokens, state.locale)}
                </strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>{isVi ? currentStage.nameVi : currentStage.nameEn}</span>
                <strong className="mono">
                  {d.hud.reputation} {state.reputation}
                </strong>
              </div>
            </div>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={onOpenAiPlans}
            >
              {d.subtabs.aiModels}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
