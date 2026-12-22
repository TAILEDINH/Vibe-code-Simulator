import { useState } from 'react';
import {
  BatteryCharging,
  Bike,
  ClipboardList,
  Clock,
  Coffee,
  Home,
  Lock,
  Moon,
  Receipt,
} from 'lucide-react';
import { getEffectiveJobBasePay } from '../core/demo';
import { BALANCE } from '../config/balance';
import { JOBS } from '../data/jobs';
import { computeWeeklyLivingExpenses } from '../engine/formulas';
import { isWorkAcceptanceOpenAt } from '../engine/simulation';
import { getDict } from '../i18n';
import {
  formatCurrency,
  formatGameDate,
  formatHoursShort,
  formatWeekday,
} from '../i18n/format';
import { GameState, JobCategory, SkillId } from '../types/game';

interface WorkScreenProps {
  state: GameState;
  onDoJob: (jobId: string) => void;
  onRest: () => void;
  onEndDay: () => void;
}

export function WorkScreen({ state, onDoJob, onRest, onEndDay }: WorkScreenProps) {
  const [jobCategory, setJobCategory] = useState<JobCategory | 'all'>('all');
  const d = getDict(state.locale);
  const isVi = state.locale === 'vi';
  const workHours = isWorkAcceptanceOpenAt(state.gameClock.simEpochMs);
  const clockLabel = `${String(workHours.hour).padStart(2, '0')}:${String(workHours.minute).padStart(2, '0')}`;
  const activePlayerTask =
    state.gameClock?.scheduledActivities.find(
      (a) =>
        a.lane === 'player' &&
        a.status === 'in_progress' &&
        (a.type === 'work_shift' || a.type === 'rest')
    ) ?? null;

  const bills = computeWeeklyLivingExpenses(
    state.aiPlanId,
    state.publishedProducts
  );

  const filtered = JOBS.filter((j) =>
    jobCategory === 'all' ? true : j.category === jobCategory
  );

  const availableJobs = filtered.filter((job) => {
    const repOk =
      !job.requiredReputation || state.reputation >= job.requiredReputation;
    const skillsOk =
      !job.requiredSkills ||
      Object.entries(job.requiredSkills).every(
        ([sk, lv]) => state.skills[sk as SkillId].level >= (lv ?? 0)
      );
    return repOk && skillsOk;
  });

  const lockedJobs = filtered.filter((j) => !availableJobs.includes(j));

  const renderJobCard = (
    job: (typeof JOBS)[number],
    unlocked: boolean,
    isRecommendedStarter: boolean
  ) => {
    const repOk =
      !job.requiredReputation || state.reputation >= job.requiredReputation;
    const missingSkills = job.requiredSkills
      ? Object.entries(job.requiredSkills).filter(
          ([sk, lv]) => state.skills[sk as SkillId].level < (lv ?? 0)
        )
      : [];
    const hasTimeAndEnergy =
      state.calendar.hoursRemaining >= job.hoursCost &&
      state.calendar.energy >= job.energyCost;
    const locJob = d.catalogs.jobs[job.id as keyof typeof d.catalogs.jobs];
    const payStr = formatCurrency(getEffectiveJobBasePay(job.basePay), state.locale);
    const locMode = job.locationMode ?? 'home';
    const locationBadge =
      locMode === 'cafe'
        ? {
            icon: <Coffee size={11} />,
            label: isVi ? 'Quán Cà phê Góc phố' : 'Corner Café (Walk)',
            cls: 'pill-amber',
          }
        : locMode === 'delivery'
        ? {
            icon: <Bike size={11} />,
            label: isVi ? 'Giao hàng xe máy' : 'Scooter Delivery',
            cls: 'pill-teal',
          }
        : {
            icon: <Home size={11} />,
            label: isVi ? 'Làm tại nhà' : 'Home Workstation',
            cls: 'pill-sage',
          };

    return (
      <article
        key={job.id}
        className="card"
        data-testid={`job-card-${job.id}`}
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: 10,
          opacity: unlocked ? 1 : 0.82,
        }}
      >
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
              <span
                className={`pill ${
                  job.category === 'freelance'
                    ? 'pill-teal'
                    : job.category === 'online_gig'
                    ? 'pill-sage'
                    : 'pill-amber'
                }`}
              >
                {job.category === 'part_time'
                  ? d.life.partTime
                  : job.category === 'online_gig'
                  ? d.life.onlineGig
                  : d.life.freelance}
              </span>
              <span className={`pill ${locationBadge.cls}`} style={{ fontSize: 10.5 }}>
                {locationBadge.icon} {locationBadge.label}
              </span>
            </div>
            <span className="mono positive" style={{ fontWeight: 800, fontSize: 14 }}>
              +{payStr}
            </span>
          </div>
          <h3 style={{ margin: '7px 0 4px', fontSize: 14.5, fontWeight: 800 }}>
            {locJob?.title ?? job.title}
          </h3>
          <p style={{ margin: 0, fontSize: 12.5, color: 'var(--ink-secondary)', lineHeight: 1.45 }}>
            {locJob?.desc ?? job.description}
          </p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <span className="pill mono">
              <Clock size={11} /> {formatHoursShort(job.hoursCost, state.locale)}
            </span>
            <span className="pill mono">
              <BatteryCharging size={11} /> -{job.energyCost}
            </span>
            {Object.entries(job.xpGrants).map(([sk, xp]) => (
              <span key={sk} className="pill pill-sage mono">
                +{xp} {d.skills[sk as SkillId].shortName} XP
              </span>
            ))}
          </div>

          {!unlocked && (
            <div style={{ fontSize: 11.5, color: 'var(--amber-dark)', display: 'flex', alignItems: 'center', gap: 5 }}>
              <Lock size={12} />
              <span>
                {!repOk && `${d.life.requiresRep} ${job.requiredReputation}+ `}
                {missingSkills
                  .map(
                    ([sk, lv]) =>
                      `${d.skills[sk as SkillId].shortName} ${d.academy.levelPrefix}${lv}+`
                  )
                  .join(', ')}
              </span>
            </div>
          )}

          <button
            type="button"
            className={`btn btn-sm ${
              isRecommendedStarter && workHours.open ? 'btn-primary' : 'btn-outline'
            }`}
            disabled={!unlocked || !hasTimeAndEnergy || !workHours.open || Boolean(activePlayerTask)}
            onClick={() => onDoJob(job.id)}
          >
            {activePlayerTask
              ? isVi
                ? 'Đang làm ca khác...'
                : 'Shift running...'
              : !workHours.open
              ? isVi
                ? 'Đóng nhận việc (từ 22:00)'
                : 'Closed from 22:00'
              : !unlocked
              ? d.life.locked
              : state.calendar.hoursRemaining < job.hoursCost
              ? d.life.needMoreHours
              : state.calendar.energy < job.energyCost
              ? d.life.needMoreEnergy
              : `${d.life.workBtn} (${formatHoursShort(job.hoursCost, state.locale)})`}
          </button>
        </div>
      </article>
    );
  };

  return (
    <div className="two-col-screen">
      {/* Left: Available & Locked Jobs */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {/* Working Hours Policy Banner */}
        <div
          className="inset-panel"
          data-testid="work-hours-banner"
          style={{
            background: workHours.open
              ? 'var(--status-success-bg)'
              : 'var(--status-warning-bg)',
            borderColor: workHours.open
              ? 'var(--status-success-border)'
              : 'var(--status-warning-border)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
            flexWrap: 'wrap',
            fontSize: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--text-primary)' }}>
            {workHours.open ? (
              <Clock size={14} color="var(--accent-teal)" />
            ) : (
              <Moon size={14} color="var(--status-warning)" />
            )}
            <span>
              {workHours.open
                ? isVi
                  ? `Giờ nhận việc: 06:00 – 21:59 (Hiện tại ${clockLabel}). Ca nhận trước 22:00 vẫn chạy tới lúc hoàn tất.`
                  : `Working hours: 06:00 – 21:59 (Now ${clockLabel}). Shifts accepted before 22:00 finish normally.`
                : isVi
                ? `Đã quá 22:00 (${clockLabel}) — không thể nhận công việc mới. Hãy nghỉ ngơi và bắt đầu lại từ 06:00 sáng.`
                : `After 22:00 (${clockLabel}) — new jobs are closed until 06:00 AM. Sleep to start a fresh day.`}
            </span>
          </div>
          {!workHours.open && (
            <button type="button" className="btn btn-sm btn-primary" onClick={onEndDay}>
              <Moon size={12} />
              {isVi ? 'Đi ngủ ngay' : 'Sleep Now'}
            </button>
          )}
        </div>

        {activePlayerTask && (
          <div
            className="card"
            data-testid="active-work-shift-card"
            style={{
              background: 'var(--status-info-bg)',
              borderColor: 'var(--status-info-border)',
              color: 'var(--text-primary)',
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <strong style={{ fontSize: 13.5, display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text-primary)' }}>
                <Clock size={14} color="var(--accent-teal)" />
                {isVi ? 'Đang thực hiện theo Đồng hồ:' : 'Active Timed Shift:'} {activePlayerTask.title}
              </strong>
              <span className="pill pill-teal mono" style={{ fontSize: 11 }}>
                {Math.round(activePlayerTask.progress * 100)}%
              </span>
            </div>
            <div style={{ height: 7, background: 'var(--surface-recessed)', borderRadius: 999, overflow: 'hidden' }}>
              <div
                style={{
                  width: `${Math.min(100, Math.max(3, activePlayerTask.progress * 100))}%`,
                  height: '100%',
                  background: 'var(--accent-teal)',
                }}
              />
            </div>
            <div style={{ fontSize: 11.5, color: 'var(--text-secondary)' }}>
              {activePlayerTask.payload?.locationMode === 'cafe'
                ? isVi
                  ? 'Founder đang đi bộ & làm ca tại Quán Cà phê Góc phố trên bản đồ Khu phố. Thù lao sẽ tự động cộng khi hết ca.'
                  : 'Founder is walking & working at the Corner Café on the neighborhood map. Pay settles automatically upon completion.'
                : activePlayerTask.payload?.locationMode === 'delivery'
                ? isVi
                  ? 'Founder đang chạy xe máy giao hàng trên mạng đường khu phố. Thù lao sẽ tự động cộng khi hoàn tất tuyến giao.'
                  : 'Founder is riding the delivery scooter along neighborhood streets. Pay settles automatically upon completion.'
                : isVi
                ? 'Thù lao & kinh nghiệm sẽ tự động cộng khi hết ca trên GameClock.'
                : 'Wages & XP settle automatically on the GameClock when the shift finishes.'}
            </div>
          </div>
        )}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {(
              [
                ['all', d.life.allJobs],
                ['part_time', d.life.partTime],
                ['online_gig', d.life.onlineGig],
                ['freelance', d.life.freelance],
              ] as const
            ).map(([cat, label]) => (
              <button
                key={cat}
                type="button"
                className={`btn btn-sm ${
                  jobCategory === cat ? 'btn-secondary' : 'btn-outline'
                }`}
                onClick={() => setJobCategory(cat)}
              >
                {label}
              </button>
            ))}
          </div>
          <span className="pill mono">
            {state.totalJobsCompleted} {d.life.completedCount}
          </span>
        </div>

        {availableJobs.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="stat-chip-label">{d.life.availableNowTitle}</div>
            <div className="grid-2">
              {availableJobs.map((job, idx) =>
                renderJobCard(
                  job,
                  true,
                  state.totalJobsCompleted === 0 && idx === 0
                )
              )}
            </div>
          </div>
        )}

        {lockedJobs.length > 0 && (
          <details className="disclosure-details">
            <summary>
              {d.life.lockedJobsToggle} ({lockedJobs.length})
            </summary>
            <div className="grid-2" style={{ marginTop: 10 }}>
              {lockedJobs.map((job) => renderJobCard(job, false, false))}
            </div>
          </details>
        )}
      </div>

      {/* Right: Schedule, Recurring Bills & Income History */}
      <aside style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="stat-chip-label">{d.life.dayStatusTitle}</div>
          <div style={{ fontSize: 13.5, fontWeight: 800 }}>
            {d.hud.weekLabel} {state.calendar.week} •{' '}
            {formatWeekday(state.calendar.dayOfWeek, state.locale)} (
            {formatGameDate(state.calendar.totalDaysElapsed)})
          </div>

          <div className="inset-panel" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5 }}>
              <span>{d.life.hoursRemainingLabel}</span>
              <strong className="mono">
                {formatHoursShort(state.calendar.hoursRemaining, state.locale)} /{' '}
                {formatHoursShort(BALANCE.hoursPerDay, state.locale)}
              </strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5 }}>
              <span>{d.life.energyLabel}</span>
              <strong className="mono">{state.calendar.energy}/100</strong>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              style={{ flex: 1 }}
              disabled={
                Boolean(activePlayerTask) ||
                state.calendar.hoursRemaining < BALANCE.restHours ||
                state.calendar.energy >= BALANCE.maxEnergy
              }
              onClick={onRest}
            >
              <Coffee size={13} />
              {d.life.restBtn} ({formatHoursShort(BALANCE.restHours, state.locale)})
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              style={{ flex: 1 }}
              onClick={onEndDay}
            >
              <Moon size={13} />
              {d.hud.endDay}
            </button>
          </div>
        </div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 800, fontSize: 14 }}>
            <Receipt size={15} color="var(--sage-dark)" />
            <span>{d.life.weeklyBillsTitle}</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12.5 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>{d.life.rent}</span>
              <strong className="mono">{formatCurrency(bills.rent, state.locale)}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>{d.life.food}</span>
              <strong className="mono">{formatCurrency(bills.food, state.locale)}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>{d.life.internet}</span>
              <strong className="mono">{formatCurrency(bills.internet, state.locale)}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>{d.life.equipment}</span>
              <strong className="mono">{formatCurrency(bills.equipment, state.locale)}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>{d.life.aiSubscription}</span>
              <strong className="mono">{formatCurrency(bills.aiPlan, state.locale)}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>{d.life.channelHosting}</span>
              <strong className="mono">{formatCurrency(bills.channelHosting, state.locale)}</strong>
            </div>
          </div>
          <div
            style={{
              borderTop: '1px solid var(--border-soft)',
              paddingTop: 8,
              display: 'flex',
              justifyContent: 'space-between',
              fontWeight: 800,
              fontSize: 13.5,
            }}
          >
            <span>{d.life.totalWeeklyBills}</span>
            <span className="mono negative">
              -{formatCurrency(bills.total, state.locale)}
              {d.life.perWeek}
            </span>
          </div>
        </div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 800, fontSize: 14 }}>
            <ClipboardList size={15} />
            <span>{d.life.activityLogTitle}</span>
          </div>
          {state.activityLog.length === 0 ? (
            <div style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>
              {d.life.noIncomeHistory}
            </div>
          ) : (
            <div className="build-log">
              {state.activityLog.slice(0, 8).map((item, idx) => (
                <div key={`${item.id}_${idx}`}>• {item.text}</div>
              ))}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
