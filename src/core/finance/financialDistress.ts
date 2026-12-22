import type { FinancialDistressState } from '../../types/game';

export const MAX_FINANCIAL_DISTRESS_WARNING_DAYS = 5;
const MS_PER_DAY = 86_400_000;

/**
 * Authoritative UTC YYYY-MM-DD calendar day key derived strictly from GameClock simEpochMs.
 */
export function getDistressCalendarDayKey(simEpochMs: number): string {
  const safeMs = Number.isFinite(simEpochMs) ? simEpochMs : Date.UTC(2026, 5, 1, 8, 0);
  const dt = new Date(safeMs);
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(
    dt.getUTCDate()
  ).padStart(2, '0')}`;
}

function parseDayKeyUtcMs(dayKey: string | null | undefined): number | null {
  if (!dayKey || typeof dayKey !== 'string') return null;
  const parts = dayKey.split('-');
  if (parts.length !== 3) return null;
  const y = Number(parts[0]);
  const m = Number(parts[1]);
  const d = Number(parts[2]);
  if (!Number.isInteger(y) || !Number.isInteger(m) || !Number.isInteger(d)) return null;
  return Date.UTC(y, m - 1, d);
}

/**
 * Computes whole calendar days elapsed from `fromDayKey` to `toDayKey`.
 */
export function diffDistressCalendarDays(fromDayKey: string, toDayKey: string): number {
  const fromMs = parseDayKeyUtcMs(fromDayKey);
  const toMs = parseDayKeyUtcMs(toDayKey);
  if (fromMs === null || toMs === null) return 0;
  return Math.round((toMs - fromMs) / MS_PER_DAY);
}

export function createInitialFinancialDistressState(): FinancialDistressState {
  return {
    isInDistress: false,
    firstNegativeDayKey: null,
    firstNegativeSimMs: null,
    consecutiveNegativeDays: 0,
    lastTrackedDayKey: null,
    lastWarningShownDayKey: null,
    warningDismissedDayKey: null,
    workOptionAvailable: true,
    warningDaysShownCount: 0,
  };
}

/**
 * Reconciles persistent financial distress state against the current USD balance
 * and the authoritative GameClock calendar date.
 *
 * Rules:
 * - Balance >= 0 immediately clears financial distress and resets all counters.
 * - Balance < 0 enters distress on Day 1 (`consecutiveNegativeDays = 1`) and
 *   increments consecutive days as the GameClock calendar advances.
 * - Daily warnings are eligible once per in-game day for Days 1..5.
 * - Starting on Day 6+, `workOptionAvailable` becomes false and daily auto-warnings stop.
 */
export function reconcileFinancialDistress(
  prev: FinancialDistressState | null | undefined,
  currentBalanceUsd: number,
  simEpochMs: number
): FinancialDistressState {
  const roundedBalance = Math.round(currentBalanceUsd * 100) / 100;
  if (roundedBalance >= 0) {
    if (prev && !prev.isInDistress && prev.consecutiveNegativeDays === 0 && prev.workOptionAvailable) {
      return prev;
    }
    return createInitialFinancialDistressState();
  }

  const currentDayKey = getDistressCalendarDayKey(simEpochMs);

  // Entering financial distress for the first time
  if (!prev || !prev.isInDistress || !prev.firstNegativeDayKey) {
    return {
      isInDistress: true,
      firstNegativeDayKey: currentDayKey,
      firstNegativeSimMs: simEpochMs,
      consecutiveNegativeDays: 1,
      lastTrackedDayKey: currentDayKey,
      lastWarningShownDayKey: currentDayKey,
      warningDismissedDayKey: null,
      workOptionAvailable: true,
      warningDaysShownCount: 1,
    };
  }

  // Already in financial distress: compute consecutive calendar days from GameClock
  const daysFromFirst = Math.max(0, diffDistressCalendarDays(prev.firstNegativeDayKey, currentDayKey));
  const daysFromLastTracked = prev.lastTrackedDayKey
    ? Math.max(0, diffDistressCalendarDays(prev.lastTrackedDayKey, currentDayKey))
    : 0;

  const consecutiveNegativeDays = Math.max(
    1,
    daysFromFirst + 1,
    prev.consecutiveNegativeDays + daysFromLastTracked
  );

  const workOptionAvailable = consecutiveNegativeDays <= MAX_FINANCIAL_DISTRESS_WARNING_DAYS;

  let lastWarningShownDayKey = prev.lastWarningShownDayKey;
  let warningDaysShownCount = Math.max(0, Math.min(MAX_FINANCIAL_DISTRESS_WARNING_DAYS, prev.warningDaysShownCount));

  if (
    consecutiveNegativeDays <= MAX_FINANCIAL_DISTRESS_WARNING_DAYS &&
    lastWarningShownDayKey !== currentDayKey
  ) {
    lastWarningShownDayKey = currentDayKey;
    warningDaysShownCount = Math.min(
      MAX_FINANCIAL_DISTRESS_WARNING_DAYS,
      Math.max(warningDaysShownCount + 1, consecutiveNegativeDays)
    );
  }

  if (
    prev.isInDistress &&
    prev.consecutiveNegativeDays === consecutiveNegativeDays &&
    prev.lastTrackedDayKey === currentDayKey &&
    prev.lastWarningShownDayKey === lastWarningShownDayKey &&
    prev.workOptionAvailable === workOptionAvailable &&
    prev.warningDaysShownCount === warningDaysShownCount
  ) {
    return prev;
  }

  return {
    isInDistress: true,
    firstNegativeDayKey: prev.firstNegativeDayKey,
    firstNegativeSimMs: prev.firstNegativeSimMs ?? simEpochMs,
    consecutiveNegativeDays,
    lastTrackedDayKey: currentDayKey,
    lastWarningShownDayKey,
    warningDismissedDayKey: prev.warningDismissedDayKey,
    workOptionAvailable,
    warningDaysShownCount,
  };
}

/**
 * Safely hydrates/normalizes financial distress state when loading a save file.
 * Preserves existing consecutive day counts and dismissal flags without resetting them.
 */
export function normalizeFinancialDistressOnLoad(
  raw: Partial<FinancialDistressState> | null | undefined,
  currentBalanceUsd: number,
  simEpochMs: number
): FinancialDistressState {
  if (!raw || typeof raw !== 'object') {
    return reconcileFinancialDistress(null, currentBalanceUsd, simEpochMs);
  }
  const base: FinancialDistressState = {
    isInDistress: Boolean(raw.isInDistress),
    firstNegativeDayKey:
      typeof raw.firstNegativeDayKey === 'string' ? raw.firstNegativeDayKey : null,
    firstNegativeSimMs:
      typeof raw.firstNegativeSimMs === 'number' && Number.isFinite(raw.firstNegativeSimMs)
        ? raw.firstNegativeSimMs
        : null,
    consecutiveNegativeDays:
      typeof raw.consecutiveNegativeDays === 'number' &&
      Number.isFinite(raw.consecutiveNegativeDays) &&
      raw.consecutiveNegativeDays > 0
        ? Math.floor(raw.consecutiveNegativeDays)
        : 0,
    lastTrackedDayKey:
      typeof raw.lastTrackedDayKey === 'string' ? raw.lastTrackedDayKey : null,
    lastWarningShownDayKey:
      typeof raw.lastWarningShownDayKey === 'string' ? raw.lastWarningShownDayKey : null,
    warningDismissedDayKey:
      typeof raw.warningDismissedDayKey === 'string' ? raw.warningDismissedDayKey : null,
    workOptionAvailable:
      typeof raw.workOptionAvailable === 'boolean' ? raw.workOptionAvailable : true,
    warningDaysShownCount:
      typeof raw.warningDaysShownCount === 'number' &&
      Number.isFinite(raw.warningDaysShownCount) &&
      raw.warningDaysShownCount >= 0
        ? Math.min(MAX_FINANCIAL_DISTRESS_WARNING_DAYS, Math.floor(raw.warningDaysShownCount))
        : 0,
  };
  return reconcileFinancialDistress(base, currentBalanceUsd, simEpochMs);
}

/**
 * Returns true if the daily financial warning panel should automatically open right now.
 * - Only while balance < 0 and in distress
 * - Only during Days 1..5 (maximum of 5 warning days)
 * - Never reopens on the same calendar day once dismissed
 */
export function shouldAutoShowFinancialDistressWarning(
  distress: FinancialDistressState | null | undefined,
  currentBalanceUsd: number,
  simEpochMs: number
): boolean {
  if (Math.round(currentBalanceUsd * 100) / 100 >= 0) return false;
  if (!distress || !distress.isInDistress) return false;
  if (
    distress.consecutiveNegativeDays < 1 ||
    distress.consecutiveNegativeDays > MAX_FINANCIAL_DISTRESS_WARNING_DAYS
  ) {
    return false;
  }
  const currentDayKey = getDistressCalendarDayKey(simEpochMs);
  return distress.warningDismissedDayKey !== currentDayKey;
}

/**
 * Marks today's financial warning as dismissed so it will not reopen during the same in-game day.
 */
export function dismissFinancialDistressWarningForToday(
  prev: FinancialDistressState | null | undefined,
  simEpochMs: number
): FinancialDistressState {
  const currentDayKey = getDistressCalendarDayKey(simEpochMs);
  if (!prev || !prev.isInDistress) {
    return prev ?? createInitialFinancialDistressState();
  }
  return {
    ...prev,
    lastWarningShownDayKey: currentDayKey,
    warningDismissedDayKey: currentDayKey,
  };
}
