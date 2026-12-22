import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
  MAX_FINANCIAL_DISTRESS_WARNING_DAYS,
  createInitialFinancialDistressState,
  dismissFinancialDistressWarningForToday,
  getDistressCalendarDayKey,
  normalizeFinancialDistressOnLoad,
  reconcileFinancialDistress,
  shouldAutoShowFinancialDistressWarning,
} from '../financialDistress';
import { recordCanonicalFinancialEvent } from '../accountingService';
import {
  advanceGameTime,
  createInitialState,
  dismissFinancialDistressWarningAction,
} from '../../../engine/simulation';
import { SUPPORTED_LOCALES } from '../../../i18n/locales';
import { getFinancialDistressCopy } from '../../../i18n/financialDistressCopy';
import { TopBar } from '../../../components/TopBar';
import { FinancialDistressModal } from '../../../components/FinancialDistressModal';
import { AcademyQuizPanel } from '../../../components/AcademyQuizPanel';
import { AcademyVideoPlayer } from '../../../components/AcademyVideoPlayer';
import { GLOSSARY_VIDEO_CATALOG } from '../../academy/glossaryVideoCatalog';

const DAY_MS = 24 * 60 * 60 * 1000;

describe('Priority 1 & 2 — Negative Balance, Financial Distress & Balance Indicator Anchoring', () => {
  it('allows mandatory expenses to create an exact negative balance ($75 - $160 = -$85) with ledger agreement', () => {
    const state = createInitialState(Date.now(), 'en-US');
    state.money = 75;

    const settled = recordCanonicalFinancialEvent({
      moneyUsd: state.money,
      ledger: state.financialLedger,
      timestampSimMs: state.gameClock.simEpochMs,
      dayKey: getDistressCalendarDayKey(state.gameClock.simEpochMs),
      type: 'expense',
      category: 'living_expense',
      amountUsd: 160,
      descriptionVi: 'Chi phí sinh hoạt tuần',
      descriptionEn: 'Weekly living expenses',
      allowOverdraft: true,
    });

    expect(settled.ok).toBe(true);
    expect(settled.applied).toBe(true);
    expect(settled.nextMoneyUsd).toBe(-85);
    expect(settled.transaction?.type).toBe('expense');
    expect(settled.transaction?.amountUsd).toBe(160);
    expect(settled.transaction?.balanceAfterUsd).toBe(-85);
    expect(settled.nextLedger.transactions[0]?.balanceAfterUsd).toBe(-85);
  });

  it('blocks optional discretionary spend when balance is insufficient unless allowOverdraft is explicit', () => {
    const state = createInitialState(Date.now(), 'en-US');
    state.money = -40;

    const blocked = recordCanonicalFinancialEvent({
      moneyUsd: state.money,
      ledger: state.financialLedger,
      timestampSimMs: state.gameClock.simEpochMs,
      dayKey: getDistressCalendarDayKey(state.gameClock.simEpochMs),
      type: 'expense',
      category: 'marketing',
      amountUsd: 50,
      descriptionVi: 'Chiến dịch quảng cáo',
      descriptionEn: 'Optional marketing campaign',
      allowOverdraft: false,
    });

    expect(blocked.ok).toBe(false);
    expect(blocked.applied).toBe(false);
    expect(blocked.error).toBe('insufficient_funds');
    expect(blocked.nextMoneyUsd).toBe(-40);
  });

  it('never clamps negative balance to zero during day rollover weekly billing or normal time ticks', () => {
    let state = createInitialState(Date.now(), 'en-US');
    // Put player right before weekly core bill rollover (Day 7 -> Day 8) with only $75
    state.calendar.day = 7;
    state.calendar.dayOfWeek = 7;
    state.money = 75;
    state.gameClock.simEpochMs = Date.UTC(2026, 5, 7, 23, 50, 0);

    // Advance 20 in-game minutes across midnight into Day 8 so weekly living expenses settle
    state = advanceGameTime(state, 20, 'fast_forward').state;

    expect(state.money).toBeLessThan(0);
    expect(state.financialDistress?.isInDistress).toBe(true);
    expect(state.financialDistress?.consecutiveNegativeDays).toBe(1);
    expect(state.financialDistress?.workOptionAvailable).toBe(true);
    const latestTx = state.financialLedger?.transactions?.[0];
    expect(latestTx?.balanceAfterUsd).toBe(state.money);

    // Advancing another 30 minutes keeps the exact negative balance (no silent zero-floor)
    const afterTick = advanceGameTime(state, 30, 'fast_forward').state;
    expect(afterTick.money).toBeLessThan(0);
    expect(afterTick.money).toBe(state.money);
  });

  it('tracks consecutive negative days via authoritative GameClock across Days 1..5, daily dismissal, partial income, recovery, and Day 6+', () => {
    const day1 = Date.UTC(2026, 0, 10, 9, 0, 0);
    const day1Later = Date.UTC(2026, 0, 10, 18, 30, 0);
    const day2 = day1 + DAY_MS;
    const day5 = day1 + 4 * DAY_MS;
    const day6 = day1 + 5 * DAY_MS;

    // Day 1: balance drops below 0
    let distress = reconcileFinancialDistress(createInitialFinancialDistressState(), -85, day1);
    expect(distress.isInDistress).toBe(true);
    expect(distress.firstNegativeDayKey).toBe(getDistressCalendarDayKey(day1));
    expect(distress.consecutiveNegativeDays).toBe(1);
    expect(distress.workOptionAvailable).toBe(true);
    expect(shouldAutoShowFinancialDistressWarning(distress, -85, day1)).toBe(true);

    // Dismissing on Day 1 prevents reopening during the same game day
    distress = dismissFinancialDistressWarningForToday(distress, day1);
    expect(distress.warningDismissedDayKey).toBe(getDistressCalendarDayKey(day1));
    expect(shouldAutoShowFinancialDistressWarning(distress, -85, day1Later)).toBe(false);

    // Day 2: still negative -> consecutive days increments to 2 and warning re-arms once for Day 2
    distress = reconcileFinancialDistress(distress, -85, day2);
    expect(distress.consecutiveNegativeDays).toBe(2);
    expect(shouldAutoShowFinancialDistressWarning(distress, -85, day2)).toBe(true);

    // Partial income (still negative: -$85 -> -$20) does NOT reset consecutive negative days
    const afterPartialIncome = reconcileFinancialDistress(distress, -20, day2 + 60_000);
    expect(afterPartialIncome.isInDistress).toBe(true);
    expect(afterPartialIncome.consecutiveNegativeDays).toBe(2);

    // Multi-day Fast Forward / Sleep directly to Day 5 counts full calendar days accurately
    distress = reconcileFinancialDistress(distress, -40, day5);
    expect(distress.consecutiveNegativeDays).toBe(MAX_FINANCIAL_DISTRESS_WARNING_DAYS);
    expect(distress.workOptionAvailable).toBe(true);
    expect(shouldAutoShowFinancialDistressWarning(distress, -40, day5)).toBe(true);

    // Day 6+: Find Work is disabled/hidden, automatic daily popup stops after 5 warning days
    const day6Distress = reconcileFinancialDistress(distress, -40, day6);
    expect(day6Distress.isInDistress).toBe(true);
    expect(day6Distress.consecutiveNegativeDays).toBe(6);
    expect(day6Distress.workOptionAvailable).toBe(false);
    expect(shouldAutoShowFinancialDistressWarning(day6Distress, -40, day6)).toBe(false);

    // Save/Load persistence keeps Day 6 state intact
    const hydrated = normalizeFinancialDistressOnLoad(day6Distress, -40, day6);
    expect(hydrated.isInDistress).toBe(true);
    expect(hydrated.consecutiveNegativeDays).toBe(6);
    expect(hydrated.workOptionAvailable).toBe(false);

    // Full recovery (balance >= 0) clears distress completely
    const recovered = reconcileFinancialDistress(day6Distress, 0, day6 + 3600_000);
    expect(recovered.isInDistress).toBe(false);
    expect(recovered.consecutiveNegativeDays).toBe(0);
    expect(recovered.firstNegativeDayKey).toBeNull();
  });

  it('dismissFinancialDistressWarningAction marks today dismissed in GameState', () => {
    let state = createInitialState(Date.now(), 'en-US');
    state.money = -50;
    state.financialDistress = reconcileFinancialDistress(
      state.financialDistress,
      state.money,
      state.gameClock.simEpochMs
    );
    expect(
      shouldAutoShowFinancialDistressWarning(
        state.financialDistress,
        state.money,
        state.gameClock.simEpochMs
      )
    ).toBe(true);

    state = dismissFinancialDistressWarningAction(state);
    expect(
      shouldAutoShowFinancialDistressWarning(
        state.financialDistress,
        state.money,
        state.gameClock.simEpochMs
      )
    ).toBe(false);
  });

  it('provides complete localized Financial Distress copy across all 15 supported locales', () => {
    expect(SUPPORTED_LOCALES.length).toBe(15);
    for (const locale of SUPPORTED_LOCALES) {
      const copy = getFinancialDistressCopy(locale);
      expect(copy.title.length).toBeGreaterThan(3);
      expect(copy.bankLoanTitle.length).toBeGreaterThan(2);
      expect(copy.bankLoanUnavailableBadge.length).toBeGreaterThan(4);
      expect(copy.findWorkTitle.length).toBeGreaterThan(2);
      expect(copy.bankruptcyTitle.length).toBeGreaterThan(2);
      expect(copy.confirmYes.length).toBeGreaterThan(2);
    }
  });

  it('renders FinancialDistressModal with disabled Bank Loan (UNAVAILABLE IN DEMO), Find Work on Days 1-5, hidden Find Work on Day 6+, and red Bankruptcy option', () => {
    const state = createInitialState(Date.now(), 'en-US');
    const day2 = Date.UTC(2026, 0, 12, 10, 0, 0);
    state.money = -85;
    state.financialDistress = reconcileFinancialDistress(
      createInitialFinancialDistressState(),
      -85,
      day2
    );

    const htmlDay2 = renderToStaticMarkup(
      React.createElement(FinancialDistressModal, {
        open: true,
        state,
        onDismissForToday: () => {},
        onOpenWork: () => {},
        onConfirmBankruptcy: () => {},
      })
    );

    expect(htmlDay2).toContain('distress-bank-loan-btn');
    expect(htmlDay2).toContain('disabled=""');
    expect(htmlDay2).toContain('UNAVAILABLE IN DEMO');
    expect(htmlDay2).toContain('distress-find-work-btn');
    expect(htmlDay2).toContain('distress-bankruptcy-btn');

    const stateDay6 = {
      ...state,
      money: -140,
      financialDistress: {
        ...state.financialDistress,
        consecutiveNegativeDays: 6,
        workOptionAvailable: false,
      },
    };
    const htmlDay6 = renderToStaticMarkup(
      React.createElement(FinancialDistressModal, {
        open: true,
        state: stateDay6,
        onDismissForToday: () => {},
        onOpenWork: () => {},
        onConfirmBankruptcy: () => {},
      })
    );

    expect(htmlDay6).not.toContain('distress-find-work-btn');
    expect(htmlDay6).toContain('distress-work-hidden-note');
    expect(htmlDay6).toContain('distress-bank-loan-btn');
    expect(htmlDay6).toContain('UNAVAILABLE IN DEMO');
    expect(htmlDay6).toContain('distress-bankruptcy-btn');
  });

  it('anchors balance feedback directly inside the balance amount wrapper across locales and negative balances (Priority 1)', () => {
    for (const locale of ['en-US', 'vi-VN', 'ja-JP', 'de-DE'] as const) {
      const state = createInitialState(Date.now(), locale);
      state.money = -85;
      state.financialDistress = reconcileFinancialDistress(
        state.financialDistress,
        -85,
        state.gameClock.simEpochMs
      );

      const html = renderToStaticMarkup(
        React.createElement(TopBar, {
          state,
          onOpenAiQuota: () => {},
          onOpenFinancialLedger: () => {},
          onOpenFinancialDistress: () => {},
        })
      );

      expect(html).toContain('data-testid="hud-balance-anchor"');
      expect(html).toContain('data-testid="hud-balance-value-wrap"');
      expect(html).toContain('data-testid="hud-balance-value"');
      expect(html).toContain('resource-chip-danger');
      expect(html).toContain('resource-value-negative');
      expect(html).toContain('data-testid="hud-distress-alert-btn"');
    }
  });
});

describe('Priority 5 & 6 — Academy Entry Point & Video Audio Controls', () => {
  it('renders ONLY Open Academy on Learning Hub track cards (no external Start button)', () => {
    const state = createInitialState(Date.now(), 'en-US');
    const html = renderToStaticMarkup(
      React.createElement(AcademyQuizPanel, {
        state,
        onSubmitAnswer: () => undefined,
        onDismissRecommendation: () => {},
      })
    );

    expect(html).toContain('data-testid="learning-hub"');
    expect(html).toContain('data-testid="academy-open-track-design"');
    expect(html).toContain('Open Academy');
    // Ensure every track card on the Learning Hub renders ONLY Open Academy (no external Start/Continue button)
    const trackCardMatch = html.match(/data-testid="academy-track-design"[\s\S]*?data-testid="academy-track-technical"/);
    expect(trackCardMatch).not.toBeNull();
    expect(trackCardMatch?.[0]).toContain('Open Academy');
    expect(trackCardMatch?.[0]).not.toContain('>Start<');
    expect(trackCardMatch?.[0]).not.toContain('>Continue<');
  });

  it('renders AcademyVideoPlayer unmuted by default with mute toggle and volume slider', () => {
    const glossaryEntry = GLOSSARY_VIDEO_CATALOG.provider_vs_model;
    const html = renderToStaticMarkup(
      React.createElement(AcademyVideoPlayer, {
        videoAsset: glossaryEntry.videoAsset,
        locale: 'en-US',
      })
    );

    expect(html).toContain('data-testid="lesson-video-element"');
    expect(html).toContain('data-testid="video-mute-toggle"');
    expect(html).toContain('data-testid="video-volume-slider"');
    expect(html).not.toContain(' muted=""');
  });
});
