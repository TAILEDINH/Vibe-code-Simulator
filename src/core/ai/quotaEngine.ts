import {
  getDailyRateWindowBounds,
  getEffectiveAccountRateLimits,
  getProviderBillingProfile,
  isUsageBasedApiAccount,
  refillTokenBucket,
  resolveAccountRateLimitStrategy,
  resolveUsageTierForAccount,
} from './billingProfiles';
import { getWeekWindowBounds, resolveTimeZone } from './clock';
import {
  AiAccountState,
  AiCoreState,
  FiveHourSessionPool,
  QuotaPoolStatus,
  RateLimitStrategy,
  RateWindowEvent,
  WeeklyQuotaPool,
} from './types';

export const FIVE_HOURS_MS = 5 * 3_600_000;
export const ONE_MINUTE_MS = 60_000;

/**
 * Resolves the authoritative simulation timestamp for all quota calculations.
 * GameClock (`simEpochMs`) is the sole time system across the entire simulation.
 */
export function getEffectiveQuotaClockMs(
  _core: Pick<AiCoreState, 'quotaClockMode'>,
  simEpochMs: number,
  _realNowMs?: number
): number {
  return simEpochMs;
}

export function derivePoolStatus(
  limitTokens: number,
  remainingTokens: number,
  isInactiveSession = false
): QuotaPoolStatus {
  if (limitTokens <= 0 || remainingTokens <= 0) return 'exhausted';
  if (isInactiveSession) return 'inactive';
  if (remainingTokens / limitTokens <= 0.15) return 'low';
  return 'available';
}

function normalizePoolValues(raw: {
  limitTokens?: number;
  maxTokens?: number;
  usedTokens?: number;
  reservedTokens?: number;
  remainingTokens?: number;
}): {
  limitTokens: number;
  usedTokens: number;
  reservedTokens: number;
  remainingTokens: number;
} {
  const limitTokens = Math.max(
    0,
    Math.round(raw.limitTokens ?? raw.maxTokens ?? 0)
  );
  const reservedTokens = Math.max(0, Math.round(raw.reservedTokens ?? 0));

  const hasExplicitUsed = typeof raw.usedTokens === 'number' && Number.isFinite(raw.usedTokens);
  const inferredUsed = hasExplicitUsed
    ? Math.max(0, Math.round(raw.usedTokens!))
    : Math.max(
        0,
        limitTokens - Math.max(0, Math.round(raw.remainingTokens ?? limitTokens)) - reservedTokens
      );

  const usedTokens = Math.min(limitTokens, inferredUsed);
  const remainingTokens = Math.max(0, limitTokens - usedTokens - reservedTokens);

  return {
    limitTokens,
    usedTokens,
    reservedTokens,
    remainingTokens,
  };
}

function withSessionFields(
  pool: FiveHourSessionPool,
  limitTokens: number,
  usedTokens: number,
  reservedTokens: number,
  remainingTokens: number,
  sessionStartedAt: number | null,
  sessionResetAt: number | null,
  windowDurationMs: number,
  isInactiveSession: boolean,
  lastResetProcessedAt: number | null = pool.lastResetProcessedAt ?? null
): FiveHourSessionPool {
  return {
    ...pool,
    quotaPoolId: pool.quotaPoolId ?? pool.id,
    limitTokens,
    maxTokens: limitTokens,
    usedTokens,
    reservedTokens,
    remainingTokens,
    quotaTotal: limitTokens,
    quotaUsed: usedTokens,
    quotaRemaining: remainingTokens,
    resetAt: sessionResetAt,
    quotaWindowType: 'five_hour',
    status: derivePoolStatus(limitTokens, remainingTokens, isInactiveSession),
    windowDurationMs,
    sessionStartedAt,
    sessionResetAt,
    lastResetProcessedAt,
  };
}

function withWeeklyFields(
  pool: WeeklyQuotaPool,
  limitTokens: number,
  usedTokens: number,
  reservedTokens: number,
  remainingTokens: number,
  timeZone: string,
  weekStartedAt: number,
  nextResetAt: number,
  lastResetProcessedAt: number | null = pool.lastResetProcessedAt ?? null
): WeeklyQuotaPool {
  return {
    ...pool,
    quotaPoolId: pool.quotaPoolId ?? pool.id,
    timeZone,
    limitTokens,
    maxTokens: limitTokens,
    usedTokens,
    reservedTokens,
    remainingTokens,
    quotaTotal: limitTokens,
    quotaUsed: usedTokens,
    quotaRemaining: remainingTokens,
    resetAt: nextResetAt,
    quotaWindowType: 'weekly',
    status: derivePoolStatus(limitTokens, remainingTokens),
    weekStartedAt,
    nextResetAt,
    lastResetProcessedAt,
  };
}

/**
 * Reconciles a 5-hour rolling session pool strictly against clock `nowMs`.
 * - Never touches weekly quota.
 * - Derives remainingTokens strictly from `max(0, limitTokens - usedTokens - reservedTokens)`.
 * - Recovers safely from corrupted or backward-shifted timestamps.
 */
export function reconcileSessionPool(
  pool: FiveHourSessionPool,
  nowMs: number
): FiveHourSessionPool {
  const windowDurationMs = Math.max(1_000, pool.windowDurationMs || FIVE_HOURS_MS);
  const safeNow = Number.isFinite(nowMs) ? nowMs : Date.now();
  const norm = normalizePoolValues(pool);

  const startedAt = pool.sessionStartedAt;
  const resetAt = pool.sessionResetAt;

  // Inactive session window
  if (startedAt === null && resetAt === null) {
    const remainingTokens = Math.max(
      0,
      norm.limitTokens - norm.usedTokens - norm.reservedTokens
    );
    if (
      pool.limitTokens === norm.limitTokens &&
      pool.usedTokens === norm.usedTokens &&
      pool.reservedTokens === norm.reservedTokens &&
      pool.remainingTokens === remainingTokens &&
      pool.quotaTotal === norm.limitTokens &&
      pool.windowDurationMs === windowDurationMs &&
      pool.status === derivePoolStatus(norm.limitTokens, remainingTokens, true)
    ) {
      return pool;
    }
    return withSessionFields(
      pool,
      norm.limitTokens,
      norm.usedTokens,
      norm.reservedTokens,
      remainingTokens,
      null,
      null,
      windowDurationMs,
      true
    );
  }

  // Corrupted timestamps or expiry boundary (`>=`) resets allowance cleanly
  const invalidTimestamps =
    startedAt === null ||
    resetAt === null ||
    !Number.isFinite(startedAt) ||
    !Number.isFinite(resetAt) ||
    resetAt <= startedAt ||
    startedAt > safeNow;

  if (invalidTimestamps || safeNow >= (resetAt ?? 0)) {
    const processedBoundary =
      resetAt !== null && Number.isFinite(resetAt) && safeNow >= resetAt
        ? resetAt
        : pool.lastResetProcessedAt ?? null;
    return withSessionFields(
      pool,
      norm.limitTokens,
      0,
      0,
      norm.limitTokens,
      null,
      null,
      windowDurationMs,
      true,
      processedBoundary
    );
  }

  if (
    pool.limitTokens === norm.limitTokens &&
    pool.usedTokens === norm.usedTokens &&
    pool.reservedTokens === norm.reservedTokens &&
    pool.remainingTokens === norm.remainingTokens &&
    pool.quotaTotal === norm.limitTokens &&
    pool.windowDurationMs === windowDurationMs
  ) {
    return pool;
  }

  return withSessionFields(
    pool,
    norm.limitTokens,
    norm.usedTokens,
    norm.reservedTokens,
    norm.remainingTokens,
    startedAt,
    resetAt,
    windowDurationMs,
    false
  );
}

export function reserveFromSessionPool(
  pool: FiveHourSessionPool,
  tokens: number,
  nowMs: number
): { ok: boolean; pool: FiveHourSessionPool } {
  const reconciled = reconcileSessionPool(pool, nowMs);
  const need = Math.max(0, Math.round(tokens));

  if (reconciled.remainingTokens < need) {
    return { ok: false, pool: reconciled };
  }

  const isStartingNewWindow = reconciled.sessionStartedAt === null;
  const sessionStartedAt = isStartingNewWindow ? nowMs : reconciled.sessionStartedAt;
  const sessionResetAt = isStartingNewWindow
    ? nowMs + reconciled.windowDurationMs
    : reconciled.sessionResetAt;

  const reservedTokens = reconciled.reservedTokens + need;
  const remainingTokens = Math.max(
    0,
    reconciled.limitTokens - reconciled.usedTokens - reservedTokens
  );

  return {
    ok: true,
    pool: withSessionFields(
      reconciled,
      reconciled.limitTokens,
      reconciled.usedTokens,
      reservedTokens,
      remainingTokens,
      sessionStartedAt,
      sessionResetAt,
      reconciled.windowDurationMs,
      false
    ),
  };
}

export function settleSessionPoolReservation(
  pool: FiveHourSessionPool,
  reservedAmount: number,
  actualTokens: number,
  nowMs: number
): FiveHourSessionPool {
  const reconciled = reconcileSessionPool(pool, nowMs);
  const rel = Math.max(0, Math.round(reservedAmount));
  const actual = Math.max(0, Math.round(actualTokens));
  const reservedTokens = Math.max(0, reconciled.reservedTokens - rel);
  const usedTokens = Math.min(reconciled.limitTokens, reconciled.usedTokens + actual);
  const remainingTokens = Math.max(0, reconciled.limitTokens - usedTokens - reservedTokens);

  return withSessionFields(
    reconciled,
    reconciled.limitTokens,
    usedTokens,
    reservedTokens,
    remainingTokens,
    reconciled.sessionStartedAt,
    reconciled.sessionResetAt,
    reconciled.windowDurationMs,
    reconciled.sessionStartedAt === null
  );
}

export function releaseSessionPoolReservation(
  pool: FiveHourSessionPool,
  reservedAmount: number,
  nowMs: number
): FiveHourSessionPool {
  const reconciled = reconcileSessionPool(pool, nowMs);
  const rel = Math.max(0, Math.round(reservedAmount));
  const reservedTokens = Math.max(0, reconciled.reservedTokens - rel);
  const remainingTokens = Math.max(
    0,
    reconciled.limitTokens - reconciled.usedTokens - reservedTokens
  );

  return withSessionFields(
    reconciled,
    reconciled.limitTokens,
    reconciled.usedTokens,
    reservedTokens,
    remainingTokens,
    reconciled.sessionStartedAt,
    reconciled.sessionResetAt,
    reconciled.windowDurationMs,
    reconciled.sessionStartedAt === null
  );
}

export function consumeFromSessionPool(
  pool: FiveHourSessionPool,
  tokens: number,
  nowMs: number
): { ok: boolean; pool: FiveHourSessionPool } {
  const res = reserveFromSessionPool(pool, tokens, nowMs);
  if (!res.ok) return res;
  return {
    ok: true,
    pool: settleSessionPoolReservation(res.pool, tokens, tokens, nowMs),
  };
}

export function refundToSessionPool(
  pool: FiveHourSessionPool,
  tokens: number,
  nowMs: number
): FiveHourSessionPool {
  const reconciled = reconcileSessionPool(pool, nowMs);
  const sub = Math.max(0, Math.round(tokens));
  const usedTokens = Math.max(0, reconciled.usedTokens - sub);
  const remainingTokens = Math.max(
    0,
    reconciled.limitTokens - usedTokens - reconciled.reservedTokens
  );
  return {
    ...reconciled,
    usedTokens,
    remainingTokens,
    status: derivePoolStatus(
      reconciled.limitTokens,
      remainingTokens,
      reconciled.sessionStartedAt === null
    ),
  };
}

/**
 * Reconciles a Weekly Quota Pool independently against Monday 00:00 in `pool.timeZone`.
 * Never resets or modifies any 5-hour session pool.
 */
export function reconcileWeeklyPool(
  pool: WeeklyQuotaPool,
  nowMs: number
): WeeklyQuotaPool {
  const validTz = pool.timeZone === 'UTC' ? 'UTC' : resolveTimeZone(pool.timeZone);
  const safeNow = Number.isFinite(nowMs) ? nowMs : Date.now();
  const norm = normalizePoolValues(pool);

  const invalid =
    !Number.isFinite(pool.weekStartedAt) ||
    !Number.isFinite(pool.nextResetAt) ||
    pool.nextResetAt <= pool.weekStartedAt ||
    safeNow < pool.weekStartedAt;

  if (invalid || safeNow >= pool.nextResetAt) {
    const currentBounds = getWeekWindowBounds(safeNow, validTz);
    const processedWeekly =
      Number.isFinite(pool.nextResetAt) && safeNow >= pool.nextResetAt
        ? pool.nextResetAt
        : pool.lastResetProcessedAt ?? null;
    return withWeeklyFields(
      pool,
      norm.limitTokens,
      0,
      0,
      norm.limitTokens,
      validTz,
      currentBounds.weekStartedAt,
      currentBounds.nextResetAt,
      processedWeekly
    );
  }

  if (
    pool.timeZone === validTz &&
    pool.limitTokens === norm.limitTokens &&
    pool.usedTokens === norm.usedTokens &&
    pool.reservedTokens === norm.reservedTokens &&
    pool.remainingTokens === norm.remainingTokens &&
    pool.quotaTotal === norm.limitTokens
  ) {
    return pool;
  }

  return withWeeklyFields(
    pool,
    norm.limitTokens,
    norm.usedTokens,
    norm.reservedTokens,
    norm.remainingTokens,
    validTz,
    pool.weekStartedAt,
    pool.nextResetAt
  );
}

export function reserveFromWeeklyPool(
  pool: WeeklyQuotaPool,
  tokens: number,
  nowMs: number
): { ok: boolean; pool: WeeklyQuotaPool } {
  const reconciled = reconcileWeeklyPool(pool, nowMs);
  const need = Math.max(0, Math.round(tokens));

  if (reconciled.remainingTokens < need) {
    return { ok: false, pool: reconciled };
  }

  const reservedTokens = reconciled.reservedTokens + need;
  const remainingTokens = Math.max(
    0,
    reconciled.limitTokens - reconciled.usedTokens - reservedTokens
  );

  return {
    ok: true,
    pool: withWeeklyFields(
      reconciled,
      reconciled.limitTokens,
      reconciled.usedTokens,
      reservedTokens,
      remainingTokens,
      reconciled.timeZone,
      reconciled.weekStartedAt,
      reconciled.nextResetAt
    ),
  };
}

export function settleWeeklyPoolReservation(
  pool: WeeklyQuotaPool,
  reservedAmount: number,
  actualTokens: number,
  nowMs: number
): WeeklyQuotaPool {
  const reconciled = reconcileWeeklyPool(pool, nowMs);
  const rel = Math.max(0, Math.round(reservedAmount));
  const actual = Math.max(0, Math.round(actualTokens));
  const reservedTokens = Math.max(0, reconciled.reservedTokens - rel);
  const usedTokens = Math.min(reconciled.limitTokens, reconciled.usedTokens + actual);
  const remainingTokens = Math.max(0, reconciled.limitTokens - usedTokens - reservedTokens);

  return withWeeklyFields(
    reconciled,
    reconciled.limitTokens,
    usedTokens,
    reservedTokens,
    remainingTokens,
    reconciled.timeZone,
    reconciled.weekStartedAt,
    reconciled.nextResetAt
  );
}

export function releaseWeeklyPoolReservation(
  pool: WeeklyQuotaPool,
  reservedAmount: number,
  nowMs: number
): WeeklyQuotaPool {
  const reconciled = reconcileWeeklyPool(pool, nowMs);
  const rel = Math.max(0, Math.round(reservedAmount));
  const reservedTokens = Math.max(0, reconciled.reservedTokens - rel);
  const remainingTokens = Math.max(
    0,
    reconciled.limitTokens - reconciled.usedTokens - reservedTokens
  );

  return withWeeklyFields(
    reconciled,
    reconciled.limitTokens,
    reconciled.usedTokens,
    reservedTokens,
    remainingTokens,
    reconciled.timeZone,
    reconciled.weekStartedAt,
    reconciled.nextResetAt
  );
}

export function consumeFromWeeklyPool(
  pool: WeeklyQuotaPool,
  tokens: number,
  nowMs: number
): { ok: boolean; pool: WeeklyQuotaPool } {
  const res = reserveFromWeeklyPool(pool, tokens, nowMs);
  if (!res.ok) return res;
  return {
    ok: true,
    pool: settleWeeklyPoolReservation(res.pool, tokens, tokens, nowMs),
  };
}

export function refundToWeeklyPool(
  pool: WeeklyQuotaPool,
  tokens: number,
  nowMs: number
): WeeklyQuotaPool {
  const reconciled = reconcileWeeklyPool(pool, nowMs);
  const sub = Math.max(0, Math.round(tokens));
  const usedTokens = Math.max(0, reconciled.usedTokens - sub);
  const remainingTokens = Math.max(
    0,
    reconciled.limitTokens - usedTokens - reconciled.reservedTokens
  );
  return {
    ...reconciled,
    usedTokens,
    remainingTokens,
    status: derivePoolStatus(reconciled.limitTokens, remainingTokens),
  };
}

export function reconcileAllPools(core: AiCoreState, nowMs: number): AiCoreState {
  let changed = false;

  const nextSessionPools: Record<string, FiveHourSessionPool> = {};
  for (const [id, pool] of Object.entries(core.sessionPools)) {
    const rec = reconcileSessionPool(pool, nowMs);
    nextSessionPools[id] = rec;
    if (rec !== pool) changed = true;
  }

  const nextWeeklyPools: Record<string, WeeklyQuotaPool> = {};
  for (const [id, pool] of Object.entries(core.weeklyPools)) {
    const rec = reconcileWeeklyPool(pool, nowMs);
    nextWeeklyPools[id] = rec;
    if (rec !== pool) changed = true;
  }

  const nextRateEvents: Record<string, RateWindowEvent[]> = {};
  const cutoff = nowMs - ONE_MINUTE_MS;
  for (const [accountId, events] of Object.entries(core.rateEvents)) {
    const filtered = events.filter(
      (ev) => ev.timestamp > cutoff && ev.timestamp <= nowMs + 1_000
    );
    if (filtered.length !== events.length) {
      nextRateEvents[accountId] = filtered;
      changed = true;
    } else {
      nextRateEvents[accountId] = events;
    }
  }

  const nextAccounts: Record<string, AiAccountState> = {};
  for (const [id, acct] of Object.entries(core.accounts)) {
    let updatedAcct = acct;
    const cooled = Boolean(updatedAcct.cooldownUntilMs && nowMs >= updatedAcct.cooldownUntilMs);
    if (cooled) {
      updatedAcct = {
        ...updatedAcct,
        cooldownUntilMs: null,
        status: updatedAcct.subscriptionActive ? 'active' : updatedAcct.status,
      };
    }

    if (
      updatedAcct.providerOverloadUntilSimMs &&
      nowMs >= updatedAcct.providerOverloadUntilSimMs
    ) {
      updatedAcct = {
        ...updatedAcct,
        providerOverloadUntilSimMs: null,
      };
    }

    const profile = getProviderBillingProfile(updatedAcct.providerId);
    const dailyBounds = getDailyRateWindowBounds(nowMs, profile.dailyResetUtcHour);
    if (
      updatedAcct.dailyRequestWindowKey &&
      updatedAcct.dailyRequestWindowKey !== dailyBounds.windowKey
    ) {
      updatedAcct = {
        ...updatedAcct,
        dailyRequestCount: 0,
        dailyRequestWindowKey: dailyBounds.windowKey,
        dailyRequestResetAtSimMs: dailyBounds.nextResetSimMs,
      };
    }

    if (isUsageBasedApiAccount(updatedAcct)) {
      const { currentTier } = resolveUsageTierForAccount(updatedAcct, nowMs);
      if (
        updatedAcct.usageTierId !== currentTier.id ||
        updatedAcct.usageTierLevel !== currentTier.level ||
        updatedAcct.maxConcurrency < currentTier.concurrencyLimit
      ) {
        updatedAcct = {
          ...updatedAcct,
          usageTierId: currentTier.id,
          usageTierLevel: currentTier.level,
          maxConcurrency: Math.max(updatedAcct.maxConcurrency, currentTier.concurrencyLimit),
        };
      }

      const strategy = resolveAccountRateLimitStrategy(updatedAcct);
      if (strategy === 'token_bucket') {
        const limits = getEffectiveAccountRateLimits(core, updatedAcct, null, nowMs);
        const prevBucket = updatedAcct.tokenBucket;
        if (!prevBucket || nowMs > prevBucket.lastRefillSimMs) {
          const refilled = refillTokenBucket(prevBucket, limits, nowMs);
          if (
            !prevBucket ||
            refilled.availableRequests !== prevBucket.availableRequests ||
            refilled.availableInputTokens !== prevBucket.availableInputTokens ||
            refilled.availableOutputTokens !== prevBucket.availableOutputTokens ||
            refilled.capacityInputTokens !== prevBucket.capacityInputTokens
          ) {
            updatedAcct = {
              ...updatedAcct,
              tokenBucket: refilled,
            };
          }
        }
      }
    }

    if (updatedAcct !== acct) {
      changed = true;
    }
    nextAccounts[id] = updatedAcct;
  }

  if (!changed) return core;

  return {
    ...core,
    accounts: nextAccounts,
    sessionPools: nextSessionPools,
    weeklyPools: nextWeeklyPools,
    rateEvents: nextRateEvents,
  };
}

export function setAiCoreTimeZone(
  core: AiCoreState,
  timeZone: string,
  nowMs: number
): AiCoreState {
  const validTz = resolveTimeZone(timeZone);
  const reconciled = reconcileAllPools(core, nowMs);
  const bounds = getWeekWindowBounds(nowMs, validTz);

  const nextWeeklyPools: Record<string, WeeklyQuotaPool> = {};
  for (const [id, pool] of Object.entries(reconciled.weeklyPools)) {
    nextWeeklyPools[id] = {
      ...pool,
      timeZone: validTz,
      weekStartedAt: bounds.weekStartedAt,
      nextResetAt: bounds.nextResetAt,
    };
  }

  return {
    ...reconciled,
    timeZone: validTz,
    weeklyPools: nextWeeklyPools,
  };
}

export function getRateWindowUsage(
  events: RateWindowEvent[] | undefined,
  nowMs: number,
  strategy: RateLimitStrategy = 'rolling_window'
): { rpmUsed: number; tpmUsed: number; activeEvents: RateWindowEvent[]; earliestExpiryMs: number | null } {
  const cutoff =
    strategy === 'fixed_window'
      ? Math.floor(nowMs / ONE_MINUTE_MS) * ONE_MINUTE_MS
      : nowMs - ONE_MINUTE_MS;
  const activeEvents = (events ?? []).filter((e) =>
    strategy === 'fixed_window'
      ? e.timestamp >= cutoff && e.timestamp <= nowMs + 1_000
      : e.timestamp > cutoff && e.timestamp <= nowMs + 1_000
  );
  const rpmUsed = activeEvents.length;
  const tpmUsed = activeEvents.reduce((sum, e) => sum + e.tokens, 0);
  const earliestExpiryMs =
    activeEvents.length === 0
      ? null
      : strategy === 'fixed_window'
      ? cutoff + ONE_MINUTE_MS
      : Math.min(...activeEvents.map((e) => e.timestamp)) + ONE_MINUTE_MS;
  return { rpmUsed, tpmUsed, activeEvents, earliestExpiryMs };
}

export function getAccountPools(
  core: AiCoreState,
  account: AiAccountState
): {
  sessionPool: FiveHourSessionPool | undefined;
  weeklyPool: WeeklyQuotaPool | undefined;
} {
  return {
    sessionPool: core.sessionPools[account.sessionPoolId],
    weeklyPool: core.weeklyPools[account.weeklyPoolId],
  };
}

export interface AggregatePoolMetrics {
  limitTokens: number;
  usedTokens: number;
  reservedTokens: number;
  remainingTokens: number;
  unconsumedTokens: number;
  status: QuotaPoolStatus;
  uniquePoolCount: number;
  nextResetAt: number | null;
}

export interface AggregateQuotaSummary {
  activeAccountCount: number;
  session: AggregatePoolMetrics;
  weekly: AggregatePoolMetrics;
}

/**
 * Single authoritative quota aggregator for UI AND router awareness.
 * Deduplicates shared quota pools by `pool.id` so a shared organization/team pool
 * across multiple accounts is NEVER double-counted!
 */
export function getAggregateQuotaSummary(
  rawCore: AiCoreState,
  nowMs = Date.now(),
  includeDisabledForDisplay = false
): AggregateQuotaSummary {
  const core = reconcileAllPools(rawCore, nowMs);
  const seenSessionIds = new Set<string>();
  const seenWeeklyIds = new Set<string>();

  const sessionAgg: AggregatePoolMetrics = {
    limitTokens: 0,
    usedTokens: 0,
    reservedTokens: 0,
    remainingTokens: 0,
    unconsumedTokens: 0,
    status: 'exhausted',
    uniquePoolCount: 0,
    nextResetAt: null,
  };
  const weeklyAgg: AggregatePoolMetrics = {
    limitTokens: 0,
    usedTokens: 0,
    reservedTokens: 0,
    remainingTokens: 0,
    unconsumedTokens: 0,
    status: 'exhausted',
    uniquePoolCount: 0,
    nextResetAt: null,
  };

  let activeAccountCount = 0;

  for (const acct of Object.values(core.accounts)) {
    const isUsable =
      acct.subscriptionActive &&
      acct.status === 'active' &&
      (includeDisabledForDisplay || acct.routingEnabled !== false);
    if (!isUsable) continue;
    activeAccountCount += 1;

    // Usage-based API accounts do not consume 5h/weekly subscription token pools
    if (isUsageBasedApiAccount(acct)) continue;

    const sess = core.sessionPools[acct.sessionPoolId];
    if (sess && !seenSessionIds.has(sess.id)) {
      seenSessionIds.add(sess.id);
      sessionAgg.uniquePoolCount += 1;
      sessionAgg.limitTokens += sess.limitTokens;
      sessionAgg.usedTokens += sess.usedTokens;
      sessionAgg.reservedTokens += sess.reservedTokens;
      sessionAgg.remainingTokens += sess.remainingTokens;
      if (
        sess.sessionResetAt !== null &&
        (sessionAgg.nextResetAt === null || sess.sessionResetAt < sessionAgg.nextResetAt)
      ) {
        sessionAgg.nextResetAt = sess.sessionResetAt;
      }
    }

    const week = core.weeklyPools[acct.weeklyPoolId];
    if (week && !seenWeeklyIds.has(week.id)) {
      seenWeeklyIds.add(week.id);
      weeklyAgg.uniquePoolCount += 1;
      weeklyAgg.limitTokens += week.limitTokens;
      weeklyAgg.usedTokens += week.usedTokens;
      weeklyAgg.reservedTokens += week.reservedTokens;
      weeklyAgg.remainingTokens += week.remainingTokens;
      if (
        weeklyAgg.nextResetAt === null ||
        week.nextResetAt < weeklyAgg.nextResetAt
      ) {
        weeklyAgg.nextResetAt = week.nextResetAt;
      }
    }
  }

  sessionAgg.unconsumedTokens = Math.max(0, sessionAgg.limitTokens - sessionAgg.usedTokens);
  weeklyAgg.unconsumedTokens = Math.max(0, weeklyAgg.limitTokens - weeklyAgg.usedTokens);
  sessionAgg.status = derivePoolStatus(
    sessionAgg.limitTokens,
    sessionAgg.remainingTokens,
    sessionAgg.nextResetAt === null && sessionAgg.limitTokens > 0
  );
  weeklyAgg.status = derivePoolStatus(weeklyAgg.limitTokens, weeklyAgg.remainingTokens);

  return {
    activeAccountCount,
    session: sessionAgg,
    weekly: weeklyAgg,
  };
}

export interface NormalizedAccountQuotaSnapshot {
  quotaTotal: number;
  quotaUsed: number;
  quotaReserved: number;
  quotaRemaining: number;
  quotaUnconsumed: number;
  windowStartAt: number | null;
  resetAt: number | null;
  resetIntervalMs: number;
  lastResetProcessedAt: number | null;
  quotaWindowType: 'five_hour' | 'weekly';
  status: QuotaPoolStatus;
}

export interface AccountQuotaStatusView {
  accountId: string;
  subscriptionId: string | null;
  providerId: string;
  planId: string;
  available: boolean;
  exhausted: boolean;
  fiveHour: NormalizedAccountQuotaSnapshot;
  weekly: NormalizedAccountQuotaSnapshot;
  activeConcurrency: number;
  maxConcurrency: number;
  availableConcurrency: number;
  earliestResetAt: number | null;
}

/**
 * Authoritative single-source account quota snapshot derived from the reconciled pools.
 * Strictly keeps total, consumed (`usedTokens`), reserved (`reservedTokens`), and available (`remainingTokens`) distinct.
 */
export function getAccountQuotaStatus(
  rawCore: AiCoreState,
  accountId: string,
  nowMs: number
): AccountQuotaStatusView | null {
  const core = reconcileAllPools(rawCore, nowMs);
  const acct = core.accounts[accountId];
  if (!acct || acct.removedAt) return null;
  const sub = acct.subscriptionInstanceId
    ? core.subscriptions?.[acct.subscriptionInstanceId]
    : undefined;
  const sess = core.sessionPools[acct.sessionPoolId];
  const wk = core.weeklyPools[acct.weeklyPoolId];

  const fiveHour: NormalizedAccountQuotaSnapshot = {
    quotaTotal: sess?.limitTokens ?? 0,
    quotaUsed: sess?.usedTokens ?? 0,
    quotaReserved: sess?.reservedTokens ?? 0,
    quotaRemaining: sess?.remainingTokens ?? 0,
    quotaUnconsumed: Math.max(0, (sess?.limitTokens ?? 0) - (sess?.usedTokens ?? 0)),
    windowStartAt: sess?.sessionStartedAt ?? null,
    resetAt: sess?.sessionResetAt ?? null,
    resetIntervalMs: sess?.windowDurationMs ?? FIVE_HOURS_MS,
    lastResetProcessedAt: sess?.lastResetProcessedAt ?? null,
    quotaWindowType: 'five_hour',
    status: sess?.status ?? 'exhausted',
  };
  const weekly: NormalizedAccountQuotaSnapshot = {
    quotaTotal: wk?.limitTokens ?? 0,
    quotaUsed: wk?.usedTokens ?? 0,
    quotaReserved: wk?.reservedTokens ?? 0,
    quotaRemaining: wk?.remainingTokens ?? 0,
    quotaUnconsumed: Math.max(0, (wk?.limitTokens ?? 0) - (wk?.usedTokens ?? 0)),
    windowStartAt: wk?.weekStartedAt ?? null,
    resetAt: wk?.nextResetAt ?? null,
    resetIntervalMs: 7 * 86_400_000,
    lastResetProcessedAt: wk?.lastResetProcessedAt ?? null,
    quotaWindowType: 'weekly',
    status: wk?.status ?? 'exhausted',
  };

  const isApiPayg = isUsageBasedApiAccount(acct);
  const limits = getEffectiveAccountRateLimits(core, acct, null, nowMs);
  const profile = getProviderBillingProfile(acct.providerId);
  const dailyBounds = getDailyRateWindowBounds(nowMs, profile.dailyResetUtcHour);
  const dailyUsed =
    acct.dailyRequestWindowKey === dailyBounds.windowKey
      ? acct.dailyRequestCount ?? 0
      : 0;
  const rpdExhausted = limits.rpdLimit !== null && dailyUsed >= limits.rpdLimit;
  const overloaded = Boolean(
    acct.providerOverloadUntilSimMs && nowMs < acct.providerOverloadUntilSimMs
  );

  const prepaidBalance = acct.budget.prepaidCreditBalanceUsd ?? 0;
  const effectiveMonthlyCap =
    acct.budget.monthlyBudgetUsd !== null && limits.tierMonthlySpendCeilingUsd !== null
      ? Math.min(acct.budget.monthlyBudgetUsd, limits.tierMonthlySpendCeilingUsd)
      : acct.budget.monthlyBudgetUsd ?? limits.tierMonthlySpendCeilingUsd;
  const capReached =
    effectiveMonthlyCap !== null &&
    acct.budget.spentThisPeriodUsd + 1e-9 >= effectiveMonthlyCap;
  const isExhausted = isApiPayg
    ? prepaidBalance <= 0.0001 || capReached || rpdExhausted || overloaded
    : fiveHour.quotaRemaining <= 0 || weekly.quotaRemaining <= 0 || overloaded;
  const subStatus = sub ? sub.subscriptionStatus ?? sub.status : 'active';
  const subValid =
    acct.subscriptionActive &&
    acct.status === 'active' &&
    (!sub || (sub.status === 'active' && subStatus === 'active'));
  const availableConcurrency = Math.max(0, limits.concurrencyLimit - acct.activeConcurrency);

  const nextResetCandidates = isApiPayg
    ? [
        rpdExhausted ? dailyBounds.nextResetSimMs : null,
        overloaded ? acct.providerOverloadUntilSimMs ?? null : null,
      ].filter((t): t is number => typeof t === 'number' && Number.isFinite(t) && t > nowMs)
    : [fiveHour.resetAt, weekly.resetAt].filter(
        (t): t is number => typeof t === 'number' && Number.isFinite(t) && t > nowMs
      );
  const earliestResetAt =
    nextResetCandidates.length > 0 ? Math.min(...nextResetCandidates) : null;

  return {
    accountId: acct.id,
    subscriptionId: sub?.id ?? acct.subscriptionInstanceId ?? null,
    providerId: acct.providerId,
    planId: sub?.planId ?? acct.planKey ?? acct.planId,
    available: subValid && !isExhausted && availableConcurrency > 0,
    exhausted: isExhausted,
    fiveHour,
    weekly,
    activeConcurrency: acct.activeConcurrency,
    maxConcurrency: limits.concurrencyLimit,
    availableConcurrency,
    earliestResetAt,
  };
}

/**
 * Returns the earliest upcoming quota or rate-limit reset timestamp (strictly > `afterMs`)
 * across active subscription pools, daily RPD resets, and overload cooldowns.
 */
export function getEarliestUpcomingQuotaResetMs(
  core: AiCoreState,
  afterMs: number
): number | null {
  let earliest: number | null = null;
  for (const pool of Object.values(core.sessionPools)) {
    if (pool.sessionResetAt !== null && pool.sessionResetAt > afterMs) {
      if (earliest === null || pool.sessionResetAt < earliest) {
        earliest = pool.sessionResetAt;
      }
    }
  }
  for (const pool of Object.values(core.weeklyPools)) {
    if (pool.nextResetAt > afterMs) {
      if (earliest === null || pool.nextResetAt < earliest) {
        earliest = pool.nextResetAt;
      }
    }
  }
  for (const acct of Object.values(core.accounts)) {
    if (acct.providerOverloadUntilSimMs && acct.providerOverloadUntilSimMs > afterMs) {
      if (earliest === null || acct.providerOverloadUntilSimMs < earliest) {
        earliest = acct.providerOverloadUntilSimMs;
      }
    }
    if (
      acct.dailyRequestResetAtSimMs &&
      acct.dailyRequestResetAtSimMs > afterMs &&
      (acct.dailyRequestCount ?? 0) > 0
    ) {
      const limits = getEffectiveAccountRateLimits(core, acct, null, afterMs);
      if (limits.rpdLimit !== null && (acct.dailyRequestCount ?? 0) >= limits.rpdLimit) {
        if (earliest === null || acct.dailyRequestResetAtSimMs < earliest) {
          earliest = acct.dailyRequestResetAtSimMs;
        }
      }
    }
  }
  return earliest;
}
