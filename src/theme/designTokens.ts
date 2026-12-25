export type ThemeId = 'light' | 'dark';
export type ThemePrototypeId = ThemeId;
export type ThemeColorScheme = 'light' | 'dark';

export interface DesignThemeTokens {
  bgApp: string;
  surfaceRecessed: string;
  surfacePanel: string;
  surfacePanelGlass: string;
  surfaceSecondary: string;
  surfaceElevated: string;
  surfaceModal: string;
  surfaceInput: string;
  surfaceOverlay: string;
  surfaceBackdrop: string;
  scrimRgb: string;
  borderSubtle: string;
  borderDefault: string;
  borderStrong: string;
  borderGlass: string;
  borderSelected: string;
  textPrimary: string;
  textSecondary: string;
  textTertiary: string;
  textMuted: string;
  textDisabled: string;
  textInverse: string;
  primary: string;
  primaryEnd: string;
  primaryHover: string;
  primaryHoverEnd: string;
  primaryPressed: string;
  primaryBorder: string;
  primaryText: string;
  primarySoft: string;
  primaryRing: string;
  primaryGradient: string;
  primaryHoverGradient: string;
  secondaryBg: string;
  secondaryHover: string;
  secondaryText: string;
  accentBlue: string;
  accentTeal: string;
  accentPurple: string;
  accentAmber: string;
  successFg: string;
  successBg: string;
  successBorder: string;
  warningFg: string;
  warningBg: string;
  warningBorder: string;
  errorFg: string;
  errorBg: string;
  errorBorder: string;
  infoFg: string;
  infoBg: string;
  infoBorder: string;
  focusRing: string;
  glassBlurPx: number;
  panelOpacityPct: number;
  shadowHud: string;
  shadowCard: string;
  shadowHover: string;
  shadowModal: string;
  selectedGlow: string;
}

export interface DesignThemeSpec {
  id: ThemeId;
  colorScheme: ThemeColorScheme;
  name: string;
  nameVi: string;
  shortLabelEn: string;
  shortLabelVi: string;
  subtitle: string;
  subtitleVi: string;
  rationale: string;
  tokens: DesignThemeTokens;
}

export const AVAILABLE_THEME_IDS: readonly ThemeId[] = ['light', 'dark'];

/**
 * Centralized two-theme global design system for AI Factory Simulator:
 * 1) `light` — Warm Cream & Soft Beige Simulation UI (default, preserving the studio's warm friendly aesthetic)
 * 2) `dark`  — Soft Cyber Layers (stepped slate-navy, 90% glass opacity, blur(8px), zero glow, WCAG 2.2 AA)
 */
export const THEME_PROTOTYPES: Record<ThemeId, DesignThemeSpec> = {
  light: {
    id: 'light',
    colorScheme: 'light',
    name: 'Light',
    nameVi: 'Sáng (Mặc định)',
    shortLabelEn: 'Light',
    shortLabelVi: 'Sáng',
    subtitle: 'Warm cream & soft beige panels with friendly sage-green actions',
    subtitleVi: 'Tông kem ấm & be dịu nhẹ cùng nút xanh lá thân thiện',
    rationale:
      'Preserves the established warm cream (#FAF3E3) and soft beige (#F2E6CE) simulation studio identity with warm cocoa typography (#3A2B1D), soft tan borders (#CBB38B), subtle sepia shadows, and approachable sage-forest green primary actions (#3B7A57).',
    tokens: {
      bgApp: '#F3E9D4',
      surfaceRecessed: '#E8DAC0',
      surfacePanel: '#FAF3E3',
      surfacePanelGlass: 'rgba(250, 243, 227, 0.96)',
      surfaceSecondary: '#F2E6CE',
      surfaceElevated: '#FDF8EE',
      surfaceModal: '#FAF3E3',
      surfaceInput: '#F5EBD7',
      surfaceOverlay: 'rgba(58, 43, 29, 0.34)',
      surfaceBackdrop: 'rgba(243, 233, 212, 0.94)',
      scrimRgb: '243, 233, 212',
      borderSubtle: '#E3D2B2',
      borderDefault: '#CBB38B',
      borderStrong: '#8A704D',
      borderGlass: '#CBB38B',
      borderSelected: '#3B7A57',
      textPrimary: '#3A2B1D',
      textSecondary: '#624D38',
      textTertiary: '#78614A',
      textMuted: '#69543F',
      textDisabled: '#8B755E',
      textInverse: '#FFFDF8',
      primary: '#3B7A57',
      primaryEnd: '#3B7A57',
      primaryHover: '#306648',
      primaryHoverEnd: '#306648',
      primaryPressed: '#26533A',
      primaryBorder: '#2E6446',
      primaryText: '#FFFDF8',
      primarySoft: '#E1EFE6',
      primaryRing: 'rgba(59, 122, 87, 0.22)',
      primaryGradient: '#3B7A57',
      primaryHoverGradient: '#306648',
      secondaryBg: '#F0E3C8',
      secondaryHover: '#E6D5B4',
      secondaryText: '#3A2B1D',
      accentBlue: '#275E82',
      accentTeal: '#246B66',
      accentPurple: '#5F4B86',
      accentAmber: '#854E10',
      successFg: '#235E3D',
      successBg: '#DFF0E4',
      successBorder: '#A6CEB3',
      warningFg: '#7D4A0F',
      warningBg: '#F7E8C8',
      warningBorder: '#DFBD82',
      errorFg: '#9B2C24',
      errorBg: '#F7DFDC',
      errorBorder: '#E0ABA4',
      infoFg: '#235573',
      infoBg: '#DCEBF3',
      infoBorder: '#A5C6DA',
      focusRing: '#3B7A57',
      glassBlurPx: 10,
      panelOpacityPct: 96,
      shadowHud: '0 4px 14px rgba(82, 58, 32, 0.10), 0 1px 3px rgba(82, 58, 32, 0.06)',
      shadowCard: '0 1px 4px rgba(82, 58, 32, 0.07), 0 1px 2px rgba(82, 58, 32, 0.04)',
      shadowHover: '0 5px 14px rgba(82, 58, 32, 0.11), 0 1px 3px rgba(82, 58, 32, 0.05)',
      shadowModal: '0 16px 38px rgba(68, 48, 26, 0.18), 0 3px 10px rgba(68, 48, 26, 0.08)',
      selectedGlow: '0 0 0 2px rgba(59, 122, 87, 0.16)',
    },
  },
  dark: {
    id: 'dark',
    colorScheme: 'dark',
    name: 'Dark',
    nameVi: 'Tối (Soft Cyber Layers)',
    shortLabelEn: 'Dark',
    shortLabelVi: 'Tối',
    subtitle: 'Stepped slate-navy glass (90%, 8px blur), zero glow, calm contrast',
    subtitleVi: 'Lớp xanh-slate phân tầng (90%, blur 8px), không phát sáng, dịu mắt',
    rationale:
      'Approved B: Soft Cyber Layers specification — stepped slate-navy surfaces (#0D1524 -> #141F33 -> #1C2B45 -> #243758) at 90% glass opacity with 8px blur, zero glow, calm WCAG 2.2 AA contrast (15.1:1 primary text, 7.5:1 secondary text), and restrained teal-to-indigo gradient CTAs (5.81:1–6.40:1).',
    tokens: {
      bgApp: '#0D1524',
      surfaceRecessed: '#0F1829',
      surfacePanel: '#141F33',
      surfacePanelGlass: 'rgba(20, 31, 51, 0.90)',
      surfaceSecondary: '#1C2B45',
      surfaceElevated: '#243758',
      surfaceModal: '#152136',
      surfaceInput: '#101A2C',
      surfaceOverlay: 'rgba(6, 11, 22, 0.56)',
      surfaceBackdrop: 'rgba(13, 21, 36, 0.90)',
      scrimRgb: '13, 21, 36',
      borderSubtle: '#263854',
      borderDefault: '#364E72',
      borderStrong: '#6FA3D6',
      borderGlass: 'rgba(125, 168, 212, 0.28)',
      borderSelected: '#67B8E3',
      textPrimary: '#F1F5F9',
      textSecondary: '#9FB0C7',
      textTertiary: '#7E91AC',
      textMuted: '#93A6BF',
      textDisabled: '#6B7E99',
      textInverse: '#F8FAFC',
      primary: '#156B82',
      primaryEnd: '#4A51B5',
      primaryHover: '#115B6F',
      primaryHoverEnd: '#3F459E',
      primaryPressed: '#0E4C5E',
      primaryBorder: '#57A7C7',
      primaryText: '#F8FAFC',
      primarySoft: 'rgba(103, 184, 227, 0.14)',
      primaryRing: 'rgba(103, 184, 227, 0.24)',
      primaryGradient: 'linear-gradient(135deg, #156B82 0%, #4A51B5 100%)',
      primaryHoverGradient: 'linear-gradient(135deg, #115B6F 0%, #3F459E 100%)',
      secondaryBg: '#1D2C47',
      secondaryHover: '#26395B',
      secondaryText: '#E6EEF8',
      accentBlue: '#67B8E3',
      accentTeal: '#4FD1C5',
      accentPurple: '#B39DF3',
      accentAmber: '#F5C451',
      successFg: '#4ADEA8',
      successBg: '#112E2A',
      successBorder: '#235E53',
      warningFg: '#F5C451',
      warningBg: '#2F2511',
      warningBorder: '#695220',
      errorFg: '#F58585',
      errorBg: '#341A21',
      errorBorder: '#753341',
      infoFg: '#67B8E3',
      infoBg: '#132A40',
      infoBorder: '#2B567A',
      focusRing: '#67B8E3',
      glassBlurPx: 8,
      panelOpacityPct: 90,
      shadowHud: '0 6px 18px rgba(4, 10, 24, 0.36)',
      shadowCard: '0 2px 8px rgba(4, 10, 24, 0.24)',
      shadowHover: '0 6px 16px rgba(4, 10, 24, 0.34)',
      shadowModal: '0 14px 36px rgba(4, 10, 24, 0.48)',
      selectedGlow: 'none',
    },
  },
};

/** Default theme for new players and existing saves is Light Mode. */
export const ACTIVE_THEME_ID: ThemeId = 'light';
export const ACTIVE_THEME: DesignThemeSpec = THEME_PROTOTYPES[ACTIVE_THEME_ID];

/**
 * Resolves any persisted or legacy theme ID cleanly to `'light'` or `'dark'`.
 */
export function resolveThemePrototypeId(raw: unknown): ThemeId {
  if (
    raw === 'dark' ||
    raw === 'cyber_soft_layers' ||
    raw === 'cyber_midnight_glass' ||
    raw === 'cyber_neon_minimal'
  ) {
    return 'dark';
  }
  return 'light';
}

/**
 * Applies either `'light'` or `'dark'` tokens to documentElement CSS variables.
 * Keeps `src/theme/designTokens.ts` as the single source of truth across all screens.
 */
export function applyThemePrototypeToDom(themeId: ThemeId = ACTIVE_THEME_ID): void {
  if (typeof document === 'undefined') return;
  const resolvedId = resolveThemePrototypeId(themeId);
  const spec = THEME_PROTOTYPES[resolvedId] ?? ACTIVE_THEME;
  const t = spec.tokens;
  const root = document.documentElement;
  root.setAttribute('data-theme', spec.id);
  root.setAttribute('data-color-scheme', spec.colorScheme);
  root.style.colorScheme = spec.colorScheme;

  root.style.setProperty('--surface-app', t.bgApp);
  root.style.setProperty('--surface-recessed', t.surfaceRecessed);
  root.style.setProperty('--surface-primary', t.surfacePanel);
  root.style.setProperty('--surface-panel', t.surfacePanel);
  root.style.setProperty('--surface-panel-glass', t.surfacePanelGlass);
  root.style.setProperty('--surface-secondary', t.surfaceSecondary);
  root.style.setProperty('--surface-elevated', t.surfaceElevated);
  root.style.setProperty('--surface-modal', t.surfaceModal);
  root.style.setProperty('--surface-input', t.surfaceInput);
  root.style.setProperty('--surface-overlay', t.surfaceOverlay);
  root.style.setProperty('--surface-backdrop', t.surfaceBackdrop);
  root.style.setProperty('--scrim-rgb', t.scrimRgb);

  root.style.setProperty('--border-subtle', t.borderSubtle);
  root.style.setProperty('--border-default', t.borderDefault);
  root.style.setProperty('--border-soft', t.borderSubtle);
  root.style.setProperty('--border-strong', t.borderStrong);
  root.style.setProperty('--border-glass', t.borderGlass);
  root.style.setProperty('--border-selected', t.borderSelected);

  root.style.setProperty('--text-primary', t.textPrimary);
  root.style.setProperty('--text-secondary', t.textSecondary);
  root.style.setProperty('--text-tertiary', t.textTertiary);
  root.style.setProperty('--text-muted', t.textMuted);
  root.style.setProperty('--text-disabled', t.textDisabled);
  root.style.setProperty('--text-inverse', t.textInverse);

  root.style.setProperty('--action-primary', t.primary);
  root.style.setProperty('--action-primary-end', t.primaryEnd);
  root.style.setProperty('--action-primary-hover', t.primaryHover);
  root.style.setProperty('--action-primary-pressed', t.primaryPressed);
  root.style.setProperty('--action-primary-lip', t.primaryPressed);
  root.style.setProperty('--action-primary-border', t.primaryBorder);
  root.style.setProperty('--action-primary-text', t.primaryText);
  root.style.setProperty('--action-primary-soft', t.primarySoft);
  root.style.setProperty('--action-primary-ring', t.primaryRing);
  root.style.setProperty('--action-primary-bg', t.primaryGradient);
  root.style.setProperty('--action-primary-hover-bg', t.primaryHoverGradient);

  root.style.setProperty('--secondary-bg', t.secondaryBg);
  root.style.setProperty('--secondary-hover', t.secondaryHover);
  root.style.setProperty('--secondary-text', t.secondaryText);

  root.style.setProperty('--accent-blue', t.accentBlue);
  root.style.setProperty('--accent-teal', t.accentTeal);
  root.style.setProperty('--accent-purple', t.accentPurple);
  root.style.setProperty('--accent-amber-deep', t.accentAmber);

  root.style.setProperty('--status-success', t.successFg);
  root.style.setProperty('--status-success-fg', t.successFg);
  root.style.setProperty('--status-success-text', t.successFg);
  root.style.setProperty('--status-success-bg', t.successBg);
  root.style.setProperty('--status-success-border', t.successBorder);

  root.style.setProperty('--status-warning', t.warningFg);
  root.style.setProperty('--status-warning-fg', t.warningFg);
  root.style.setProperty('--status-warning-text', t.warningFg);
  root.style.setProperty('--status-warning-bg', t.warningBg);
  root.style.setProperty('--status-warning-border', t.warningBorder);

  root.style.setProperty('--status-error', t.errorFg);
  root.style.setProperty('--status-error-fg', t.errorFg);
  root.style.setProperty('--status-danger-text', t.errorFg);
  root.style.setProperty('--status-error-bg', t.errorBg);
  root.style.setProperty('--status-danger-bg', t.errorBg);
  root.style.setProperty('--status-error-border', t.errorBorder);
  root.style.setProperty('--status-danger-border', t.errorBorder);

  root.style.setProperty('--status-info', t.infoFg);
  root.style.setProperty('--status-info-fg', t.infoFg);
  root.style.setProperty('--status-info-text', t.infoFg);
  root.style.setProperty('--status-info-bg', t.infoBg);
  root.style.setProperty('--status-info-border', t.infoBorder);

  root.style.setProperty('--focus-ring', t.focusRing);
  root.style.setProperty('--glass-blur', `${t.glassBlurPx}px`);
  root.style.setProperty('--shadow-hud', t.shadowHud);
  root.style.setProperty('--shadow-card', t.shadowCard);
  root.style.setProperty('--shadow-hover', t.shadowHover);
  root.style.setProperty('--shadow-modal', t.shadowModal);
  root.style.setProperty('--selected-glow', t.selectedGlow);
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.trim().replace(/^#/, '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((ch) => ch + ch)
          .join('')
      : clean;
  const num = parseInt(full, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((n) => n.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

export function interpolateHex(startHex: string, endHex: string, t: number): string {
  const a = hexToRgb(startHex);
  const b = hexToRgb(endHex);
  return rgbToHex(a.r + (b.r - a.r) * t, a.g + (b.g - a.g) * t, a.b + (b.b - a.b) * t);
}

export function getRelativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const toLin = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
}

/**
 * Computes exact WCAG 2.2 contrast ratio between two sRGB hex colors (range 1..21).
 */
export function getContrastRatio(fgHex: string, bgHex: string): number {
  const l1 = getRelativeLuminance(fgHex);
  const l2 = getRelativeLuminance(bgHex);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return Math.round(((lighter + 0.05) / (darker + 0.05)) * 100) / 100;
}

export interface GradientContrastReport {
  textHex: string;
  startHex: string;
  endHex: string;
  minRatio: number;
  maxRatio: number;
  passed: boolean;
  samples: Array<{ stopPct: number; bgHex: string; ratio: number; passed: boolean }>;
}

/**
 * Audits WCAG contrast across the full length of a linear gradient (0%, 25%, 50%, 75%, 100%).
 */
export function auditGradientContrast(
  textHex: string,
  startHex: string,
  endHex: string,
  minRequired = 4.5,
  sampleCount = 5
): GradientContrastReport {
  const count = Math.max(2, sampleCount);
  const samples = Array.from({ length: count }, (_, idx) => {
    const frac = idx / (count - 1);
    const bgHex = interpolateHex(startHex, endHex, frac);
    const ratio = getContrastRatio(textHex, bgHex);
    return {
      stopPct: Math.round(frac * 100),
      bgHex,
      ratio,
      passed: ratio >= minRequired,
    };
  });
  const ratios = samples.map((s) => s.ratio);
  return {
    textHex,
    startHex,
    endHex,
    minRatio: Math.min(...ratios),
    maxRatio: Math.max(...ratios),
    passed: samples.every((s) => s.passed),
    samples,
  };
}

export interface ContrastAuditItem {
  pairName: string;
  fg: string;
  bg: string;
  ratio: number;
  minRequired: number;
  passed: boolean;
}

export function auditThemeContrast(theme: DesignThemeSpec): {
  passed: boolean;
  items: ContrastAuditItem[];
  gradientReport: GradientContrastReport;
} {
  const t = theme.tokens;
  const gradientReport = auditGradientContrast(t.primaryText, t.primary, t.primaryEnd, 4.5, 5);
  const primaryMidHex = interpolateHex(t.primary, t.primaryEnd, 0.5);

  const checks: Array<[string, string, string, number]> = [
    ['Primary text on main panel', t.textPrimary, t.surfacePanel, 4.5],
    ['Primary text on elevated card', t.textPrimary, t.surfaceElevated, 4.5],
    ['Primary text on modal surface', t.textPrimary, t.surfaceModal, 4.5],
    ['Primary text on input field', t.textPrimary, t.surfaceInput, 4.5],
    ['Secondary text on main panel', t.textSecondary, t.surfacePanel, 4.5],
    ['Secondary text on secondary card', t.textSecondary, t.surfaceSecondary, 4.5],
    ['Muted text on main panel', t.textMuted, t.surfacePanel, 4.5],
    ['Muted text on elevated card', t.textMuted, t.surfaceElevated, 4.5],
    ['Muted text on recessed surface', t.textMuted, t.surfaceRecessed, 4.5],
    ['Primary button text on gradient start', t.primaryText, t.primary, 4.5],
    ['Primary button text on gradient midpoint', t.primaryText, primaryMidHex, 4.5],
    ['Primary button text on gradient end', t.primaryText, t.primaryEnd, 4.5],
    ['Primary button text on hover start', t.primaryText, t.primaryHover, 4.5],
    ['Primary button text on hover end', t.primaryText, t.primaryHoverEnd, 4.5],
    ['Secondary button text on secondary bg', t.secondaryText, t.secondaryBg, 4.5],
    ['Success badge text on success bg', t.successFg, t.successBg, 4.5],
    ['Warning badge text on warning bg', t.warningFg, t.warningBg, 4.5],
    ['Error badge text on error bg', t.errorFg, t.errorBg, 4.5],
    ['Info badge text on info bg', t.infoFg, t.infoBg, 4.5],
    ['Blue accent text on main panel', t.accentBlue, t.surfacePanel, 4.5],
    ['Teal accent text on main panel', t.accentTeal, t.surfacePanel, 4.5],
    ['Purple accent text on main panel', t.accentPurple, t.surfacePanel, 4.5],
    ['Amber accent text on main panel', t.accentAmber, t.surfacePanel, 4.5],
    ['Strong interactive border vs panel', t.borderStrong, t.surfacePanel, 3.0],
    ['Focus ring vs app background', t.focusRing, t.bgApp, 3.0],
  ];

  const items: ContrastAuditItem[] = checks.map(([pairName, fg, bg, minRequired]) => {
    const ratio = getContrastRatio(fg, bg);
    return {
      pairName,
      fg,
      bg,
      ratio,
      minRequired,
      passed: ratio >= minRequired,
    };
  });

  return {
    passed: items.every((i) => i.passed) && gradientReport.passed,
    items,
    gradientReport,
  };
}
