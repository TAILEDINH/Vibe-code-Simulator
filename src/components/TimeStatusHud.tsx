import { memo } from 'react';
import {
  Calendar,
  Clock,
  FastForward,
  Moon,
  Pause,
  Play,
} from 'lucide-react';
import {
  simClockToCalendarView,
  type TimeLapseSession,
} from '../core/clock';
import { getDict, getUi } from '../i18n';
import {
  formatGameDate,
  formatHoursShort,
  formatSignedCurrency,
  formatWeekday,
} from '../i18n/format';
import { getTimeLapseCopy } from '../i18n/timeLapseCopy';
import { GameState, SimSpeed } from '../types/game';
import {
  formatComboForDisplay,
  getEffectivePrimaryCombo,
  shortcutManager,
} from '../core/shortcuts';

interface TimeStatusHudProps {
  state: GameState;
  dailyNetEst: number;
  simSpeed: SimSpeed;
  timeLapseSession?: TimeLapseSession | null;
  onChangeSpeed: (speed: SimSpeed) => void;
  onFastForward: (simMinutes: number) => void;
  onCancelTimeLapse?: () => void;
  onEndDay: () => void;
  onZoomIn?: () => void;
  onZoomOut?: () => void;
  onResetCamera?: () => void;
}

export const TimeStatusHud = memo(function TimeStatusHud({
  state,
  dailyNetEst,
  simSpeed,
  timeLapseSession = null,
  onChangeSpeed,
  onFastForward,
  onCancelTimeLapse,
  onEndDay,
}: TimeStatusHudProps) {
  const d = getDict(state.locale);
  const th = getUi(state.locale).timeHud;
  const tlCopy = getTimeLapseCopy(state.locale);
  const simEpochMs = state.gameClock?.simEpochMs ?? Date.UTC(2026, 5, 1, 8, 0);
  const view = simClockToCalendarView(simEpochMs);
  const dateStr = formatGameDate(simEpochMs, state.locale);
  const weekday = formatWeekday(view.dayOfWeek, state.locale);
  const clock24 = view.formattedClock24;
  const periodLabel =
    view.hourOfDay >= 5 && view.hourOfDay < 12
      ? th.morning
      : view.hourOfDay >= 12 && view.hourOfDay < 14
      ? th.noon
      : view.hourOfDay >= 14 && view.hourOfDay < 18
      ? th.afternoon
      : th.evening;
  const activeTasks =
    state.gameClock?.scheduledActivities.filter((a) => a.status === 'in_progress') ?? [];
  const totalProducts =
    (state.productRegistry?.length ?? 0) + state.publishedProducts.length;

  const isTimeLapseActive = timeLapseSession !== null;
  const activeKind = timeLapseSession?.kind ?? null;

  const shortcutOverrides = shortcutManager.getOverrides();
  const withHint = (label: string, actionId: Parameters<typeof getEffectivePrimaryCombo>[0]) => {
    const combo = getEffectivePrimaryCombo(actionId, shortcutOverrides);
    return combo ? `${label} (${formatComboForDisplay(combo)})` : label;
  };

  const handleQuickSkipClick = (kind: 'plus_1h' | 'plus_2h' | 'plus_5h', minutes: number) => {
    if (isTimeLapseActive) {
      if (activeKind === kind) {
        onCancelTimeLapse?.();
      }
      return;
    }
    onFastForward(minutes);
  };

  const handleSleepButtonClick = () => {
    if (isTimeLapseActive) {
      if (activeKind === 'sleep') {
        onCancelTimeLapse?.();
      }
      return;
    }
    onEndDay();
  };

  return (
    <div className="hud-bottom-right">
      {/* Existing Game Clock & Speed Cluster — clock itself runs rapidly during Fast Forward / Sleep */}
      <div
        className={`hud-time-cluster hud-glass${isTimeLapseActive ? ' timelapse-active' : ''}`}
        data-testid="hud-time-cluster"
        data-accelerating={isTimeLapseActive ? activeKind ?? 'custom' : 'false'}
      >
        <div
          className="speed-group"
          role="group"
          aria-label={`${simSpeed}x`}
        >
          <button
            type="button"
            data-testid="speed-btn-pause"
            className={`speed-btn ${!isTimeLapseActive && simSpeed === 0 ? 'active' : ''}`}
            onClick={() => onChangeSpeed(0)}
            title={withHint(d.hud.speedPause, 'clock.toggle_pause')}
            aria-label={d.hud.speedPause}
          >
            <Pause size={12} />
          </button>
          <button
            type="button"
            data-testid="speed-btn-0.5x"
            className={`speed-btn ${!isTimeLapseActive && (simSpeed === 0.5 || simSpeed === 0.25) ? 'active' : ''}`}
            onClick={() => onChangeSpeed(0.5)}
            title={withHint(th.speedSlow, 'clock.speed_slow')}
            aria-label={th.speedSlow}
            style={{ fontSize: 10.5, fontWeight: 800, padding: '0 5px' }}
          >
            0.5x
          </button>
          <button
            type="button"
            data-testid="speed-btn-1x"
            className={`speed-btn ${!isTimeLapseActive && simSpeed === 1 ? 'active' : ''}`}
            onClick={() => onChangeSpeed(1)}
            title={withHint(th.speedStandard, 'clock.speed_1x')}
            aria-label={th.speedStandard}
            style={{ fontSize: 10.5, fontWeight: 800, padding: '0 5px' }}
          >
            <Play size={10} /> 1x
          </button>
          <button
            type="button"
            data-testid="speed-btn-2x"
            className={`speed-btn ${!isTimeLapseActive && simSpeed === 2 ? 'active' : ''}`}
            onClick={() => onChangeSpeed(2)}
            title={withHint(th.speedFast, 'clock.speed_2x')}
            aria-label={th.speedFast}
            style={{ fontSize: 10.5, fontWeight: 800, padding: '0 5px' }}
          >
            2x
          </button>
          <button
            type="button"
            data-testid="speed-btn-4x"
            className={`speed-btn ${!isTimeLapseActive && simSpeed === 4 ? 'active' : ''}`}
            onClick={() => onChangeSpeed(4)}
            title={withHint(th.speedUltra, 'clock.speed_4x')}
            aria-label={th.speedUltra}
            style={{ fontSize: 10.5, fontWeight: 800, padding: '0 5px' }}
          >
            <FastForward size={10} /> 4x
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 7, whiteSpace: 'nowrap' }}>
          <Calendar size={14} color="var(--teal-dark)" />
          <div>
            <div className="resource-label" data-testid="hud-clock-date">
              {dateStr} • {weekday} • {periodLabel}
              {!isTimeLapseActive && simSpeed === 0 && (
                <span style={{ color: 'var(--amber-dark)', marginLeft: 5 }}>
                  ({d.hud.pausedLabel})
                </span>
              )}
              {activeTasks.length > 0 && (
                <span
                  style={{
                    color: 'var(--teal-dark)',
                    marginLeft: 6,
                    fontWeight: 700,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 3,
                  }}
                >
                  <Clock size={10} />
                  {activeTasks.length} {th.activeTasksUnit} (
                  {Math.round(activeTasks[0].progress * 100)}%)
                </span>
              )}
            </div>
            <div className="resource-value mono" style={{ fontVariantNumeric: 'tabular-nums' }}>
              <span
                data-testid="hud-clock-time"
                className={isTimeLapseActive ? 'hud-clock-fast' : undefined}
              >
                {clock24}
              </span>{' '}
              ({d.hud.hoursLeft}{' '}
              {formatHoursShort(state.calendar.hoursRemaining, state.locale)})
              {totalProducts > 0 && (
                <span
                  className={dailyNetEst >= 0 ? 'positive' : 'negative'}
                  style={{ marginLeft: 6, fontSize: 11.5 }}
                >
                  {formatSignedCurrency(dailyNetEst, state.locale)}
                  {d.hud.perDay}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Fast Forward Actions (+1h, +2h, +5h) — clicking active action cancels cleanly */}
        <div
          className="timelapse-quick-group"
          role="group"
          aria-label={tlCopy.modeLabel}
        >
          <button
            type="button"
            data-testid="hud-ff-1h"
            className={`timelapse-quick-btn${activeKind === 'plus_1h' ? ' active' : ''}`}
            onClick={() => handleQuickSkipClick('plus_1h', 60)}
            disabled={isTimeLapseActive && activeKind !== 'plus_1h'}
            aria-pressed={activeKind === 'plus_1h'}
            title={activeKind === 'plus_1h' ? tlCopy.cancelTitle : tlCopy.plus1hTitle}
          >
            +{formatHoursShort(1, state.locale)}
          </button>
          <button
            type="button"
            data-testid="hud-ff-2h"
            className={`timelapse-quick-btn${activeKind === 'plus_2h' ? ' active' : ''}`}
            onClick={() => handleQuickSkipClick('plus_2h', 120)}
            disabled={isTimeLapseActive && activeKind !== 'plus_2h'}
            aria-pressed={activeKind === 'plus_2h'}
            title={activeKind === 'plus_2h' ? tlCopy.cancelTitle : tlCopy.plus2hTitle}
          >
            +{formatHoursShort(2, state.locale)}
          </button>
          <button
            type="button"
            data-testid="hud-ff-5h"
            className={`timelapse-quick-btn${activeKind === 'plus_5h' ? ' active' : ''}`}
            onClick={() => handleQuickSkipClick('plus_5h', 300)}
            disabled={isTimeLapseActive && activeKind !== 'plus_5h'}
            aria-pressed={activeKind === 'plus_5h'}
            title={activeKind === 'plus_5h' ? tlCopy.cancelTitle : tlCopy.plus5hTitle}
          >
            +{formatHoursShort(5, state.locale)}
          </button>
        </div>

        <button
          type="button"
          data-testid="hud-sleep-btn"
          className={`btn btn-secondary btn-sm${activeKind === 'sleep' ? ' hud-sleep-active' : ''}`}
          onClick={handleSleepButtonClick}
          disabled={isTimeLapseActive && activeKind !== 'sleep'}
          aria-pressed={activeKind === 'sleep'}
          title={activeKind === 'sleep' ? tlCopy.cancelTitle : th.sleepTooltip}
          style={{ whiteSpace: 'nowrap' }}
        >
          <Moon size={13} />
          <span>{th.goToSleep}</span>
        </button>
      </div>
    </div>
  );
});
