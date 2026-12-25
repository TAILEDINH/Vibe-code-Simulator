import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { SUPPORTED_LOCALES } from '../../i18n/locales';
import { getSimplifiedUi, SIMPLIFIED_UI_BY_LOCALE } from '../../i18n/simplifiedUiCopy';
import { createInitialState } from '../../engine/simulation';
import {
  buildIncomeExpenseSeries,
  buildSeparatedCategoryBreakdown,
} from '../finance/cashflowAnalytics';
import { resolveLocalizedSubtitleCue } from '../academy/subtitleTranslations';
import { ANCHOR_LESSON_VIDEOS } from '../academy/videoCatalog';
import type { VideoStoryboardManifest } from '../academy/types';
import { TopBar } from '../../components/TopBar';
import { FinancialLedgerModal } from '../../components/FinancialLedgerModal';
import { AcademyVideoPlayer } from '../../components/AcademyVideoPlayer';
import { AcademyQuizPanel } from '../../components/AcademyQuizPanel';
import type { FinancialTransaction } from '../../types/game';

const noop = () => undefined;

describe('Demo UI Simplification & Interaction Cleanup', () => {
  it('provides complete 15-locale simplified UI copy with concise Next labels', () => {
    for (const locale of SUPPORTED_LOCALES) {
      const copy = SIMPLIFIED_UI_BY_LOCALE[locale];
      expect(copy).toBeDefined();
      expect(copy.spaceNav.physicalOffice.trim().length).toBeGreaterThan(0);
      expect(copy.spaceNav.virtualStudio.trim().length).toBeGreaterThan(0);
      expect(copy.finance.currentBalance.trim().length).toBeGreaterThan(0);
      expect(copy.finance.totalIncome.trim().length).toBeGreaterThan(0);
      expect(copy.finance.totalExpenses.trim().length).toBeGreaterThan(0);
      expect(copy.finance.netCashFlow.trim().length).toBeGreaterThan(0);
      expect(copy.academy.nextBtn.trim().length).toBeGreaterThan(0);
      expect(copy.academy.nextBtn.length).toBeLessThanOrEqual(16);
      expect(copy.academy.finishLesson.trim().length).toBeGreaterThan(0);
    }
    expect(getSimplifiedUi('en-US').academy.nextBtn).toBe('Next');
  });

  it('computes accurate daily and weekly real-data cash flow series and separated breakdowns', () => {
    const emptySeries = buildIncomeExpenseSeries({
      transactions: [],
      dailySummaries: [],
      granularity: 'daily',
    });
    expect(emptySeries).toEqual([]);

    const txs: FinancialTransaction[] = [
      {
        id: 'tx_1',
        timestampSimMs: Date.UTC(2026, 5, 1, 9, 0),
        dayKey: '2026-06-01',
        type: 'income',
        accountingClass: 'actual',
        category: 'work_income',
        source: 'manual',
        amountUsd: 120,
        descriptionEn: 'Part-time shift',
        descriptionVi: 'Ca làm thêm',
        status: 'posted',
      },
      {
        id: 'tx_2',
        timestampSimMs: Date.UTC(2026, 5, 1, 12, 0),
        dayKey: '2026-06-01',
        type: 'expense',
        accountingClass: 'actual',
        category: 'ai_subscription',
        source: 'manual',
        amountUsd: 20,
        descriptionEn: 'AI plan renewal',
        descriptionVi: 'Gia hạn gói AI',
        status: 'posted',
      },
      {
        id: 'tx_3',
        timestampSimMs: Date.UTC(2026, 5, 9, 10, 0),
        dayKey: '2026-06-09',
        type: 'income',
        accountingClass: 'actual',
        category: 'product_revenue',
        source: 'system_auto',
        amountUsd: 250,
        descriptionEn: 'Product subscriptions',
        descriptionVi: 'Doanh thu sản phẩm',
        status: 'posted',
      },
      {
        id: 'tx_4_memo',
        timestampSimMs: Date.UTC(2026, 5, 9, 11, 0),
        dayKey: '2026-06-09',
        type: 'expense',
        accountingClass: 'memo_prepaid_usage',
        category: 'ai_usage_cost',
        source: 'system_auto',
        amountUsd: 5,
        descriptionEn: 'Prepaid credit burn',
        descriptionVi: 'Tiêu thụ tín dụng trả trước',
        status: 'posted',
      },
    ];

    const daily = buildIncomeExpenseSeries({
      transactions: txs,
      dailySummaries: [],
      granularity: 'daily',
    });
    expect(daily).toHaveLength(2);
    expect(daily[0]).toMatchObject({ incomeUsd: 120, expenseUsd: 20, netUsd: 100 });
    expect(daily[1]).toMatchObject({ incomeUsd: 250, expenseUsd: 0, netUsd: 250 });

    const weekly = buildIncomeExpenseSeries({
      transactions: txs,
      dailySummaries: [],
      granularity: 'weekly',
      weekPrefix: 'Wk',
    });
    expect(weekly).toHaveLength(2);
    expect(weekly[0].label).toBe('Wk 1');
    expect(weekly[0].incomeUsd).toBe(120);
    expect(weekly[0].expenseUsd).toBe(20);
    expect(weekly[1].label).toBe('Wk 2');
    expect(weekly[1].incomeUsd).toBe(250);

    const breakdown = buildSeparatedCategoryBreakdown(txs, 'en-US');
    expect(breakdown.totalIncomeUsd).toBe(370);
    expect(breakdown.totalExpenseUsd).toBe(20);
    expect(breakdown.incomeRows.map((r) => r.category)).toEqual([
      'product_revenue',
      'work_income',
    ]);
    expect(breakdown.expenseRows.map((r) => r.category)).toEqual(['ai_subscription']);
  });

  it('resolves localized dynamic subtitles across all 15 locales for all 22 video manifests', () => {
    const videosDir = path.resolve(process.cwd(), 'public/academy/videos');
    const files = fs
      .readdirSync(videosDir)
      .filter((f) => f.endsWith('.meta.json'))
      .sort();

    expect(files.length).toBeGreaterThanOrEqual(22);

    let totalSegments = 0;
    for (const file of files) {
      const slug = file.replace(/\.meta\.json$/, '');
      const manifest = JSON.parse(
        fs.readFileSync(path.join(videosDir, file), 'utf8')
      ) as VideoStoryboardManifest;
      expect(manifest.segments.length).toBeGreaterThan(0);

      for (const seg of manifest.segments) {
        totalSegments += 1;
        expect(seg.endSec).toBeGreaterThan(seg.startSec);

        for (const locale of SUPPORTED_LOCALES) {
          const cue = resolveLocalizedSubtitleCue(`vid_${slug}`, seg, locale);
          expect(cue.text.trim().length, `Missing subtitle ${slug}/${seg.id}/${locale}`).toBeGreaterThan(0);
          if (locale !== 'en-US') {
            expect(cue.text, `Untranslated English fallback for ${slug}/${seg.id}/${locale}`).not.toBe(
              seg.en.text
            );
          }
        }
      }
    }
    expect(totalSegments).toBeGreaterThanOrEqual(120);
  });

  it('keeps TopBar clean without persistent language or sound controls while preserving theme toggle', () => {
    const state = { ...createInitialState(1_780_000_000_000), locale: 'en-US' as const };
    const html = renderToString(
      React.createElement(TopBar, {
        state,
        selectedAccountId: state.aiSystem?.accounts?.[0]?.id ?? null,
        onSelectAccount: noop,
        onOpenAiQuota: noop,
        onOpenFinancialLedger: noop,
        onOpenPauseMenu: noop,
        onToggleTheme: noop,
      })
    );
    expect(html).not.toContain('hud-language-select');
    expect(html).not.toContain('Toggle Sound');
    expect(html).toContain('hud-theme-toggle-btn');
  });

  it('renders redesigned FinancialLedgerModal with Balance, Income, Expenses, Chart, and separated breakdowns', () => {
    const base = createInitialState(1_780_000_000_000);
    const state = {
      ...base,
      locale: 'en-US' as const,
      financialLedger: {
        openingCashUsd: base.money,
        dailySummaries: [],
        transactions: [
          {
            id: 'tx_test_income',
            timestampSimMs: base.gameClock.simEpochMs,
            dayKey: '2026-06-01',
            type: 'income' as const,
            accountingClass: 'actual' as const,
            category: 'work_income' as const,
            source: 'manual' as const,
            amountUsd: 80,
            descriptionEn: 'Shift payout',
            descriptionVi: 'Tiền ca làm',
            status: 'posted' as const,
          },
        ],
      },
    };

    const html = renderToString(
      React.createElement(FinancialLedgerModal, {
        open: true,
        state,
        onClose: noop,
      })
    );
    expect(html).toContain('finance-kpi-balance');
    expect(html).toContain('finance-kpi-income');
    expect(html).toContain('finance-kpi-expenses');
    expect(html).toContain('finance-kpi-net');
    expect(html).toContain('finance-income-expense-chart');
    expect(html).toContain('finance-income-breakdown');
    expect(html).toContain('finance-expense-breakdown');
    expect(html).not.toContain('ledger-guide-btn');
  });

  it('renders simplified AcademyVideoPlayer with non-overlapping subtitle bar and Next CTA', () => {
    const html = renderToString(
      React.createElement(AcademyVideoPlayer, {
        videoAsset: ANCHOR_LESSON_VIDEOS.lesson_ai_l1_foundations,
        locale: 'ja-JP',
        lessonTitle: 'What Is AI?',
        onContinueToExercise: noop,
      })
    );
    expect(html).toContain('academy-subtitle-bar');
    expect(html).toContain('data-sub-locale="ja-JP"');
    expect(html).toContain('video-play-toggle');
    expect(html).toContain('video-seek-slider');
    expect(html).toContain('video-subtitles-toggle');
    expect(html).toContain('video-continue-exercise-btn');
    expect(html).toContain('次へ');
    expect(html).not.toContain('EN Voice');
    expect(html).not.toContain('video-speed-btn');
    expect(html).not.toContain('video-theater-toggle');
    expect(html).not.toContain('video-fullscreen-toggle');
    expect(html).not.toContain('Scenes:');
  });

  it('uses theme-aware Dark/Light certificate styling with zero hardcoded white/light backgrounds in AcademyQuizPanel', () => {
    const source = fs.readFileSync(
      path.resolve(process.cwd(), 'src/components/AcademyQuizPanel.tsx'),
      'utf8'
    );
    expect(source).not.toContain('#ECFDF3');
    expect(source).not.toContain('#FFFBEB');
    expect(source).not.toContain('#FAF5FF');
    expect(source).toContain('academy-certificate-card');
    expect(source).toContain('academy-primary-action-row');

    const state = { ...createInitialState(1_780_000_000_000), locale: 'en-US' as const };
    const html = renderToString(
      React.createElement(AcademyQuizPanel, {
        state,
        onSubmitAnswer: () => undefined,
        onDismissRecommendation: noop,
      })
    );
    expect(html).toContain('learning-hub');
    expect(html).not.toContain('Direct Per-Lesson Skill Rewards');
  });
});
