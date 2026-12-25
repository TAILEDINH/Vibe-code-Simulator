import type { Locale } from '../../i18n/types';
import { isVietnameseLocale } from '../../i18n/locales';
export interface Clock {
  now(): number;
}

export const SYSTEM_CLOCK: Clock = {
  now: () => Date.now(),
};

export class FakeClock implements Clock {
  private currentMs: number;

  constructor(initialMs: number) {
    this.currentMs = initialMs;
  }

  public now(): number {
    return this.currentMs;
  }

  public setNow(ms: number): void {
    this.currentMs = ms;
  }

  public advanceMs(ms: number): void {
    this.currentMs += ms;
  }

  public advanceSeconds(seconds: number): void {
    this.currentMs += seconds * 1_000;
  }

  public advanceHours(hours: number): void {
    this.currentMs += hours * 3_600_000;
  }

  public advanceDays(days: number): void {
    this.currentMs += days * 86_400_000;
  }
}

export interface LocalDateTimeParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  /** ISO weekday: 1 = Monday .. 7 = Sunday */
  weekday: number;
}

const WEEKDAY_MAP: Record<string, number> = {
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
  Sun: 7,
};

export const GAME_CLOCK_TIMEZONE = 'UTC';

export function resolveTimeZone(candidate?: string | null): string {
  const tz = candidate && typeof candidate === 'string' ? candidate.trim() : '';
  if (tz) {
    try {
      new Intl.DateTimeFormat('en-US', { timeZone: tz }).format(0);
      return tz;
    } catch {
      // Invalid IANA timezone string falls back safely
    }
  }
  return GAME_CLOCK_TIMEZONE;
}

export function getLocalDateTimeParts(
  utcMs: number,
  timeZone: string
): LocalDateTimeParts {
  const validTz = resolveTimeZone(timeZone);
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone: validTz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    weekday: 'short',
    hour12: false,
  });

  const parts = fmt.formatToParts(new Date(utcMs));
  const lookup: Record<string, string> = {};
  for (const p of parts) {
    lookup[p.type] = p.value;
  }

  const rawHour = Number(lookup.hour);
  return {
    year: Number(lookup.year),
    month: Number(lookup.month),
    day: Number(lookup.day),
    hour: rawHour === 24 ? 0 : rawHour,
    minute: Number(lookup.minute),
    second: Number(lookup.second),
    weekday: WEEKDAY_MAP[lookup.weekday] ?? 1,
  };
}

/**
 * Converts a local calendar midnight (YYYY-MM-DD 00:00:00.000) in `timeZone`
 * into the exact UTC epoch milliseconds, accurately tracking DST offsets.
 */
export function localMidnightToUtcMs(
  year: number,
  month: number,
  day: number,
  timeZone: string
): number {
  const validTz = resolveTimeZone(timeZone);
  const targetUtcApprox = Date.UTC(year, month - 1, day, 0, 0, 0, 0);
  let guess = targetUtcApprox;

  for (let i = 0; i < 4; i += 1) {
    const p = getLocalDateTimeParts(guess, validTz);
    const seenAsUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second, 0);
    const diff = targetUtcApprox - seenAsUtc;
    if (diff === 0) break;
    guess += diff;
  }

  return guess;
}

/**
 * Computes the Monday 00:00:00.000 local-timezone boundaries containing `nowMs`.
 * Guarantees `weekStartedAt <= nowMs < nextResetAt`.
 */
export function getWeekWindowBounds(
  nowMs: number,
  timeZone: string
): { weekStartedAt: number; nextResetAt: number; timeZone: string } {
  const validTz = resolveTimeZone(timeZone);
  const safeNow = Number.isFinite(nowMs) ? nowMs : Date.now();
  const local = getLocalDateTimeParts(safeNow, validTz);
  const daysSinceMonday = local.weekday - 1;

  const monDate = new Date(
    Date.UTC(local.year, local.month - 1, local.day - daysSinceMonday)
  );
  const nextMonDate = new Date(
    Date.UTC(local.year, local.month - 1, local.day + (7 - daysSinceMonday))
  );

  const weekStartedAt = localMidnightToUtcMs(
    monDate.getUTCFullYear(),
    monDate.getUTCMonth() + 1,
    monDate.getUTCDate(),
    validTz
  );
  const nextResetAt = localMidnightToUtcMs(
    nextMonDate.getUTCFullYear(),
    nextMonDate.getUTCMonth() + 1,
    nextMonDate.getUTCDate(),
    validTz
  );

  return { weekStartedAt, nextResetAt, timeZone: validTz };
}

export function formatResetDateTime(
  utcMs: number,
  timeZone: string,
  locale: Locale
): string {
  const validTz = resolveTimeZone(timeZone);
  try {
    return new Intl.DateTimeFormat(isVietnameseLocale(locale) ? 'vi-VN' : 'en-US', {
      timeZone: validTz,
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date(utcMs));
  } catch {
    return new Date(utcMs).toISOString();
  }
}

const GAME_START_DAY_UTC_MS = Date.UTC(2026, 5, 1, 0, 0, 0, 0);

/**
 * Formats an exact GameClock timestamp into both human-readable day/clock (`Day 4, 14:00`)
 * and remaining countdown (`02h 15m`) strictly on the single GameClock UTC calendar.
 */
export function formatDurationUntilReset(
  targetSimMs: number,
  currentSimMs: number,
  locale: Locale
): string {
  const diffMs = Math.max(0, targetSimMs - currentSimMs);
  const totalMinutes = Math.ceil(diffMs / 60_000);
  const days = Math.floor(totalMinutes / (24 * 60));
  const hours = Math.floor((totalMinutes % (24 * 60)) / 60);
  const minutes = totalMinutes % 60;
  const hUnit = isVietnameseLocale(locale) ? 'g' : 'h';
  const mUnit = isVietnameseLocale(locale) ? 'p' : 'm';
  const dUnit = isVietnameseLocale(locale) ? 'ng' : 'd';

  if (days > 0) {
    return `${days}${dUnit} ${String(hours).padStart(2, '0')}${hUnit} ${String(minutes).padStart(2, '0')}${mUnit}`;
  }
  return `${String(hours).padStart(2, '0')}${hUnit} ${String(minutes).padStart(2, '0')}${mUnit}`;
}

export function formatSimDayAndTime(simMs: number, locale: Locale): string {
  const d = new Date(simMs);
  const dayNumber =
    Math.max(0, Math.floor((simMs - GAME_START_DAY_UTC_MS) / 86_400_000)) + 1;
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mm = String(d.getUTCMinutes()).padStart(2, '0');
  const dd = String(d.getUTCDate()).padStart(2, '0');
  const mo = String(d.getUTCMonth() + 1).padStart(2, '0');
  return isVietnameseLocale(locale)
    ? `Ngày ${dayNumber}, ${hh}:${mm} (${dd}/${mo})`
    : `Day ${dayNumber}, ${hh}:${mm} (${dd}/${mo})`;
}

export interface ResetDiagnosticDisplay {
  nextResetLabel: string;
  clockOnlyLabel: string;
  countdownLabel: string;
  remainingMs: number;
}

export function formatResetDiagnostics(
  resetAtMs: number,
  nowSimMs: number,
  locale: Locale
): ResetDiagnosticDisplay {
  const d = new Date(resetAtMs);
  const clockOnlyLabel = `${String(d.getUTCHours()).padStart(2, '0')}:${String(
    d.getUTCMinutes()
  ).padStart(2, '0')}`;
  return {
    nextResetLabel: formatSimDayAndTime(resetAtMs, locale),
    clockOnlyLabel,
    countdownLabel: formatDurationUntilReset(resetAtMs, nowSimMs, locale),
    remainingMs: Math.max(0, resetAtMs - nowSimMs),
  };
}
