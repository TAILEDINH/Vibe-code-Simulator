import { memo } from 'react';
import {
  Calendar,
  Clock,
  FastForward,
  Maximize2,
  Moon,
  Pause,
  Play,
  SkipForward,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { simClockToCalendarView } from '../core/clock';
import { getDict } from '../i18n';
import {
  formatHoursShort,
  formatSignedCurrency,
  formatWeekday,
} from '../i18n/format';
import { GameState, SimSpeed } from '../types/game';

interface TimeStatusHudProps {
  state: GameState;
  dailyNetEst: number;
  simSpeed: SimSpeed;
  onChangeSpeed: (speed: SimSpeed) => void;
  onFastForward: (simMinutes: number) => void;
  onEndDay: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetCamera: () => void;
}

export const TimeStatusHud = memo(function TimeStatusHud({
  state,
  dailyNetEst,
  simSpeed,
  onChangeSpeed,
  onFastForward,
  onEndDay,
  onZoomIn,
  onZoomOut,
  onResetCamera,
}: TimeStatusHudProps) {
  const d = getDict(state.locale);
  const view = simClockToCalendarView(state.gameClock?.simEpochMs ?? Date.UTC(2026, 5, 1, 8, 0));
  const dateStr = view.formattedDateDdMmYyyy;
  const weekday = formatWeekday(view.dayOfWeek, state.locale);
  const clock24 = view.formattedClock24;
  const isVi = state.locale === 'vi';
  const periodLabel =
    view.hourOfDay >= 5 && view.hourOfDay < 12
      ? isVi
        ? 'Sáng'
        : 'Morning'
      : view.hourOfDay >= 12 && view.hourOfDay < 14
      ? isVi
        ? 'Trưa'
        : 'Noon'
      : view.hourOfDay >= 14 && view.hourOfDay < 18
      ? isVi
        ? 'Chiều'
        : 'Afternoon'
      : isVi
      ? 'Tối'
      : 'Evening';
  const activeTasks =
    state.gameClock?.scheduledActivities.filter((a) => a.status === 'in_progress') ?? [];
  const totalProducts =
    (state.productRegistry?.length ?? 0) + state.publishedProducts.length;

  return (
    <div className="hud-bottom-right">
      {/* Compact Camera Controls */}
      <div className="hud-camera-pill hud-glass" role="group" aria-label={d.hud.resetCamera}>
        <button
          type="button"
          className="speed-btn"
          onClick={onZoomOut}
          aria-label={d.hud.zoomOut}
          title={d.hud.zoomOut}
        >
          <ZoomOut size={13} />
        </button>
        <button
          type="button"
          className="speed-btn"
          onClick={onResetCamera}
          aria-label={d.hud.resetCamera}
          title={d.hud.resetCamera}
        >
          <Maximize2 size={13} />
        </button>
        <button
          type="button"
          className="speed-btn"
          onClick={onZoomIn}
          aria-label={d.hud.zoomIn}
          title={d.hud.zoomIn}
        >
          <ZoomIn size={13} />
        </button>
      </div>

      {/* Time, Speed & Day Control Cluster */}
      <div className="hud-time-cluster hud-glass">
        <div
          className="speed-group"
          role="group"
          aria-label={isVi ? `Tốc độ ${simSpeed}×` : `Speed ${simSpeed}x`}
        >
          <button
            type="button"
            className={`speed-btn ${simSpeed === 0 ? 'active' : ''}`}
            onClick={() => onChangeSpeed(0)}
            title={d.hud.speedPause}
            aria-label={d.hud.speedPause}
          >
            <Pause size={12} />
          </button>
          <button
            type="button"
            className={`speed-btn ${simSpeed === 0.25 ? 'active' : ''}`}
            onClick={() => onChangeSpeed(0.25)}
            title={isVi ? '0.25x Siêu chậm+' : '0.25x Very Slow+'}
            aria-label="0.25x Very Slow+"
            style={{ fontSize: 10, fontWeight: 800, padding: '0 4px' }}
          >
            0.25x
          </button>
          <button
            type="button"
            className={`speed-btn ${simSpeed === 0.5 ? 'active' : ''}`}
            onClick={() => onChangeSpeed(0.5)}
            title={isVi ? '0.5x Rất chậm' : '0.5x Very Slow'}
            aria-label="0.5x Very Slow"
            style={{ fontSize: 10, fontWeight: 800, padding: '0 4px' }}
          >
            0.5x
          </button>
          <button
            type="button"
            className={`speed-btn ${simSpeed === 1 ? 'active' : ''}`}
            onClick={() => onChangeSpeed(1)}
            title={isVi ? '1x Chậm (Mặc định)' : '1x Slow (Default)'}
            aria-label="1x Slow"
            style={{ fontSize: 10.5, fontWeight: 800, padding: '0 4px' }}
          >
            <Play size={10} /> 1x
          </button>
          <button
            type="button"
            className={`speed-btn ${simSpeed === 2 ? 'active' : ''}`}
            onClick={() => onChangeSpeed(2)}
            title={isVi ? '2x Bình thường' : '2x Normal'}
            aria-label="2x Normal"
            style={{ fontSize: 10.5, fontWeight: 800, padding: '0 4px' }}
          >
            2x
          </button>
          <button
            type="button"
            className={`speed-btn ${simSpeed === 4 ? 'active' : ''}`}
            onClick={() => onChangeSpeed(4)}
            title={isVi ? '4x Nhanh' : '4x Fast'}
            aria-label="4x Fast"
            style={{ fontSize: 10.5, fontWeight: 800, padding: '0 4px' }}
          >
            <FastForward size={10} /> 4x
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 7, whiteSpace: 'nowrap' }}>
          <Calendar size={14} color="var(--teal-dark)" />
          <div>
            <div className="resource-label">
              {dateStr} • {weekday} • {periodLabel}
              {simSpeed === 0 && (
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
                  {activeTasks.length} {isVi ? 'tác vụ' : 'active'} (
                  {Math.round(activeTasks[0].progress * 100)}%)
                </span>
              )}
            </div>
            <div className="resource-value mono">
              <span data-testid="hud-clock-time">{clock24}</span> ({d.hud.hoursLeft}{' '}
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

        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={() => onFastForward(120)}
          title={
            state.locale === 'vi'
              ? 'Tua nhanh +2 giờ mô phỏng (xử lý toàn bộ sự kiện theo thứ tự)'
              : 'Fast-forward +2 simulated hours (chronological event processing)'
          }
          style={{ whiteSpace: 'nowrap' }}
        >
          <SkipForward size={13} />
          <span>{state.locale === 'vi' ? '+2g' : '+2h'}</span>
        </button>

        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={onEndDay}
          title={d.hud.endDayTooltip}
          style={{ whiteSpace: 'nowrap' }}
        >
          <Moon size={13} />
          <span>{d.hud.endDay}</span>
        </button>
      </div>
    </div>
  );
});
