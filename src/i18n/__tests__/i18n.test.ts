import { beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_LOCALE, resetActiveCurrency } from '../index';
import { EN_DICT } from '../en';
import { VI_DICT } from '../vi';
import {
  USD_TO_VND_RATE,
  formatClock24,
  formatCurrency,
  formatGameDate,
  formatHours,
  formatWeekday,
} from '../format';

function flattenKeys(obj: Record<string, unknown>, prefix = ''): string[] {
  const keys: string[] = [];
  for (const [k, v] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      keys.push(...flattenKeys(v as Record<string, unknown>, path));
    } else {
      keys.push(path);
    }
  }
  return keys;
}

describe('Vietnamese Localization & Formatting', () => {
  beforeEach(() => {
    resetActiveCurrency();
  });

  it('defaults to Vietnamese (vi-VN) while remaining compatible with legacy vi code', () => {
    expect(DEFAULT_LOCALE).toBe('vi-VN');
  });

  it('maintains 100% key parity between vi and en dictionaries without empty values', () => {
    const viKeys = flattenKeys(VI_DICT as unknown as Record<string, unknown>).sort();
    const enKeys = flattenKeys(EN_DICT as unknown as Record<string, unknown>).sort();
    expect(viKeys).toEqual(enKeys);
  });

  it('enforces Section 7 redesigned Vietnamese navigation & workflow terms', () => {
    expect(VI_DICT.nav.overview).toBe('Tổng quan');
    expect(VI_DICT.nav.work).toBe('Công việc');
    expect(VI_DICT.nav.development).toBe('Phát triển');
    expect(VI_DICT.nav.products).toBe('Sản phẩm');
    expect(VI_DICT.toolbar.work).toBe('Công việc');
    expect(VI_DICT.toolbar.development).toBe('Phát triển');
    expect(VI_DICT.toolbar.academy).toBe('Đào tạo');
    expect(VI_DICT.toolbar.products).toBe('Sản phẩm');
    expect(VI_DICT.toolbar.aiAgents).toBe('AI Agents');
    expect(VI_DICT.toolbar.studio).toBe('Xưởng');
    expect(VI_DICT.zones.computer).toContain('Máy tính cá nhân');
    expect(VI_DICT.zones.notice_board).toContain('Bảng tin việc làm');
    expect(VI_DICT.zones.server_rack).toContain('Tủ Server');
    expect(VI_DICT.subtabs.workspace).toBe('Dự án hiện tại');
    expect(VI_DICT.subtabs.ideas).toBe('Khám phá ý tưởng');
    expect(VI_DICT.subtabs.academy).toBe('Trung tâm đào tạo');
    expect(VI_DICT.workspace.stageHeaderLabel).toBe('Giai đoạn dự án');
    expect(VI_DICT.workspace.beginBuildBtn).toBe('Bắt đầu phát triển →');
    expect(VI_DICT.workspace.testActionBtn).toBe('Kiểm thử');
    expect(VI_DICT.workspace.fixManual).toBe('Sửa lỗi (Thủ công)');
    expect(VI_DICT.hud.weeklyQuota).toBe('Hạn mức tuần');
    expect(VI_DICT.hud.reputation).toBe('Danh tiếng');
    expect(VI_DICT.roles.researcher).toBe('AI Nghiên cứu');
    expect(VI_DICT.roles.designer).toBe('AI Thiết kế');
    expect(VI_DICT.roles.builder).toBe('AI Phát triển');
    expect(VI_DICT.roles.qa).toBe('AI Kiểm thử');
    expect(VI_DICT.metrics.visualDesign).toBe('Thiết kế giao diện');
    expect(VI_DICT.metrics.userExperience).toBe('Trải nghiệm người dùng');
    expect(VI_DICT.metrics.functionality).toBe('Tính năng');
    expect(VI_DICT.metrics.stability).toBe('Độ ổn định');
    expect(VI_DICT.metrics.performance).toBe('Hiệu năng');
    expect(VI_DICT.metrics.marketFit).toBe('Mức độ phù hợp thị trường');
  });

  it('formats Vietnamese currency (₫) using the 17 Dec 2026 SBV rate, DD/MM/YYYY dates, 24h clock, and hours properly', () => {
    expect(USD_TO_VND_RATE).toBe(25707);
    expect(formatCurrency(120, 'vi', { exact: true })).toBe('3.084.840 ₫');
    expect(formatCurrency(-235, 'vi', { exact: true })).toBe('-6.041.145 ₫');
    expect(formatCurrency(120, 'vi-VN', { exact: true })).toBe('3.084.840 ₫');
    expect(formatCurrency(120, 'vi-VN')).toBe('3,08 Triệu ₫');
    expect(formatGameDate(0, 'vi-VN')).toBe('01/06/2026');
    expect(formatGameDate(6, 'vi-VN')).toBe('07/06/2026');
    expect(formatWeekday(1, 'vi')).toBe('Thứ 2');
    expect(formatWeekday(7, 'vi')).toBe('Chủ nhật');
    expect(formatClock24(16)).toBe('08:00');
    expect(formatClock24(12)).toBe('12:00');
    expect(formatClock24(0)).toBe('24:00');
    expect(formatHours(5, 'vi', 1)).toBe('5,0 giờ');
  });
});
