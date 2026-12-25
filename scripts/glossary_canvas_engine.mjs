#!/usr/bin/env node
/**
 * 24fps Virtual-Camera HTML5 Canvas Cinematic Video Engine for Vibe Code Simulator.
 *
 * Mirrors the exact visual identity, world-space coordinate system (1920x1080 -> 1280x720),
 * virtual camera pan/zoom keyframes, 8-frame (0.33s) crossfade transitions, palette, and
 * typography of `scripts/cinematic_engine.py`, using headless Chromium Canvas 2D for
 * anti-aliased vector animations and piping raw RGBA frames straight into FFmpeg.
 */

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_W = 1280;
const OUT_H = 720;
const FPS = 24;
const TRANSITION_FRAMES = 8; // ~0.33s smooth crossfade matching cinematic_engine.py

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    if (k.startsWith('--')) {
      args[k.slice(2)] = argv[i + 1];
      i++;
    }
  }
  return args;
}

function findChromeBinary() {
  const candidates = [
    process.env.CHROME_BIN,
    '/ms-playwright/chromium_headless_shell-1247/chrome-headless-shell-linux64/chrome-headless-shell',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/google-chrome',
  ].filter(Boolean);

  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }

  const pwRoot = '/ms-playwright';
  if (fs.existsSync(pwRoot)) {
    for (const entry of fs.readdirSync(pwRoot)) {
      if (entry.startsWith('chromium')) {
        const sub1 = path.join(pwRoot, entry, 'chrome-headless-shell-linux64', 'chrome-headless-shell');
        if (fs.existsSync(sub1)) return sub1;
        const sub2 = path.join(pwRoot, entry, 'chrome-linux', 'chrome');
        if (fs.existsSync(sub2)) return sub2;
      }
    }
  }
  throw new Error('Headless Chromium binary not found. Set CHROME_BIN or install Playwright Chromium.');
}

function buildRenderHtml(slug, renderPlan, scenesJsSource) {
  const planJson = JSON.stringify(renderPlan).replace(/</g, '\\u003c');
  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: #0F172A; overflow: hidden; }
</style>
</head>
<body>
<canvas id="out" width="${OUT_W}" height="${OUT_H}"></canvas>
<script>
const WORLD_W = 1920;
const WORLD_H = 1080;
const OUT_W = ${OUT_W};
const OUT_H = ${OUT_H};
const FPS = ${FPS};
const TRANSITION_FRAMES = ${TRANSITION_FRAMES};
const RENDER_SLUG = ${JSON.stringify(slug)};
const RENDER_PLAN = ${planJson};

const PAL = {
  BG_SLATE: '#0F172A',
  BG_NAVY: '#111827',
  CARD_DARK: '#1E293B',
  CARD_DARK_2: '#162032',
  CARD_DEEP: '#0B1324',
  CARD_LIGHT: '#FFFFFF',
  INK_DARK: '#0F172A',
  INK_MUTED: '#64748B',
  INK_LIGHT: '#F1F5F9',
  INK_SLATE: '#94A3B8',
  BORDER_DARK: '#334155',
  BORDER_SUBTLE: '#24324B',
  BLUE: '#3B82F6',
  BLUE_BG: '#172554',
  GREEN: '#22C55E',
  GREEN_BG: '#112A27',
  GREEN_SOFT: '#86EFAC',
  AMBER: '#F59E0B',
  AMBER_BG: '#3A2309',
  AMBER_SOFT: '#FDE68A',
  VIOLET: '#8B5CF6',
  VIOLET_BG: '#241848',
  VIOLET_SOFT: '#DDD6FE',
  TEAL: '#14B8A6',
  TEAL_BG: '#0F2E2F',
  TEAL_SOFT: '#99F6E4',
  RED: '#EF4444',
  RED_BG: '#34141B',
  RED_SOFT: '#FCA5A5',
  CYAN: '#38BDF8',
  CYAN_BG: '#0E2A3F',
};

const FONT_SANS = '"DejaVu Sans", "Liberation Sans", sans-serif';
const FONT_MONO = '"JetBrains Mono", "DejaVu Sans Mono", monospace';

const F = {
  H1: '700 62px ' + FONT_SANS,
  H2: '700 40px ' + FONT_SANS,
  H3: '700 30px ' + FONT_SANS,
  BODY_B: '700 25px ' + FONT_SANS,
  BODY: '400 24px ' + FONT_SANS,
  CAP_B: '700 21px ' + FONT_SANS,
  CAP: '400 21px ' + FONT_SANS,
  TINY_B: '700 17px ' + FONT_SANS,
  MONO_LG: '700 32px ' + FONT_MONO,
  MONO_B: '700 23px ' + FONT_MONO,
  MONO: '400 21px ' + FONT_MONO,
  MONO_SM: '700 18px ' + FONT_MONO,
};

const clamp = (v, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
const lerp = (a, b, t) => a + (b - a) * clamp(t);
const easeOutCubic = (t) => { const u = clamp(t); return 1 - Math.pow(1 - u, 3); };
const easeInOutCubic = (t) => { const u = clamp(t); return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; };
const easeOutBack = (t) => {
  const u = clamp(t);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2);
};

function sampleCamera(keyframes, tNorm) {
  if (!keyframes || keyframes.length === 0) return [WORLD_W / 2, WORLD_H / 2, 1.0];
  if (keyframes.length === 1 || tNorm <= keyframes[0].t) {
    const k = keyframes[0];
    return [k.cx, k.cy, k.zoom];
  }
  const last = keyframes[keyframes.length - 1];
  if (tNorm >= last.t) return [last.cx, last.cy, last.zoom];
  for (let i = 0; i < keyframes.length - 1; i++) {
    const k0 = keyframes[i];
    const k1 = keyframes[i + 1];
    if (k0.t <= tNorm && tNorm <= k1.t) {
      const span = Math.max(1e-6, k1.t - k0.t);
      const u = easeInOutCubic((tNorm - k0.t) / span);
      return [lerp(k0.cx, k1.cx, u), lerp(k0.cy, k1.cy, u), lerp(k0.zoom, k1.zoom, u)];
    }
  }
  return [last.cx, last.cy, last.zoom];
}

function hexToRgb(hex) {
  const h = hex.replace('#', '');
  return [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
  ];
}

function rgba(hex, a) {
  const [r, g, b] = hexToRgb(hex);
  return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')';
}

function isBright(hex) {
  const [r, g, b] = hexToRgb(hex);
  return (r * 0.299 + g * 0.587 + b * 0.114) > 158;
}

function drawStudioGridBg(ctx, accent = PAL.TEAL) {
  ctx.fillStyle = PAL.BG_SLATE;
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);

  const grad = ctx.createRadialGradient(WORLD_W * 0.5, 0, 60, WORLD_W * 0.5, 160, 1100);
  grad.addColorStop(0, rgba(accent, 0.10));
  grad.addColorStop(1, rgba(accent, 0.0));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);

  ctx.strokeStyle = '#18223A';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let gx = 0; gx <= WORLD_W; gx += 80) {
    ctx.moveTo(gx + 0.5, 0);
    ctx.lineTo(gx + 0.5, WORLD_H);
  }
  for (let gy = 0; gy <= WORLD_H; gy += 80) {
    ctx.moveTo(0, gy + 0.5);
    ctx.lineTo(WORLD_W, gy + 0.5);
  }
  ctx.stroke();

  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, WORLD_W, 8);
}

function rbox(ctx, x, y, w, h, opts = {}) {
  if (w <= 0 || h <= 0) return;
  const {
    fill = PAL.CARD_DARK,
    outline = null,
    lineWidth = 3,
    radius = 18,
    shadow = false,
    glow = null,
    alpha = 1,
  } = opts;

  ctx.save();
  if (alpha < 1) ctx.globalAlpha *= alpha;
  const r = Math.min(radius, w / 2, h / 2);

  if (shadow) {
    ctx.fillStyle = 'rgba(4, 9, 20, 0.65)';
    ctx.beginPath();
    ctx.roundRect(x + 7, y + 10, w, h, r);
    ctx.fill();
  }
  if (glow) {
    ctx.shadowColor = rgba(glow, 0.45);
    ctx.shadowBlur = 24;
  }

  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  ctx.shadowBlur = 0;

  if (outline) {
    ctx.strokeStyle = outline;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
  ctx.restore();
}

function pill(ctx, x, y, text, opts = {}) {
  const {
    bg = PAL.BLUE,
    fg = null,
    font = F.CAP_B,
    padX = 18,
    padY = 8,
    outline = null,
  } = opts;
  ctx.save();
  ctx.font = font;
  const m = ctx.measureText(text);
  const tw = m.width;
  const fontSize = parseInt(font.match(/(\\d+)px/)?.[1] || '22', 10);
  const h = fontSize + padY * 2;
  const w = tw + padX * 2;
  rbox(ctx, x, y, w, h, { fill: bg, outline, lineWidth: outline ? 2 : 0, radius: h / 2 });
  ctx.fillStyle = fg || (isBright(bg) ? PAL.INK_DARK : '#FFFFFF');
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + padX, y + h / 2 + 1);
  ctx.restore();
  return w;
}

function drawText(ctx, text, x, y, opts = {}) {
  const {
    font = F.BODY,
    fill = PAL.INK_LIGHT,
    align = 'left',
    baseline = 'top',
    maxWidth = null,
    lineHeight = null,
  } = opts;
  ctx.save();
  ctx.font = font;
  ctx.fillStyle = fill;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  const lines = String(text).split('\\n');
  const fs = parseInt(font.match(/(\\d+)px/)?.[1] || '26', 10);
  const lh = lineHeight || Math.round(fs * 1.32);
  lines.forEach((ln, idx) => {
    if (maxWidth) ctx.fillText(ln, x, y + idx * lh, maxWidth);
    else ctx.fillText(ln, x, y + idx * lh);
  });
  ctx.restore();
}

function sceneBadge(ctx, badge, heading, accent = PAL.CYAN, alphaT = 1.0) {
  const u = easeOutCubic(clamp(alphaT));
  const dy = (1 - u) * -22;
  ctx.save();
  ctx.globalAlpha *= clamp(u * 1.2);
  const w = pill(ctx, 84, 42 + dy, badge.toUpperCase(), { bg: accent, font: F.CAP_B, padX: 20, padY: 8 });
  const headingX = 84 + w + 24;
  const maxW = Math.max(400, WORLD_W - headingX - 84);
  drawText(ctx, heading, headingX, 41 + dy, { font: F.H2, fill: PAL.INK_LIGHT, maxWidth: maxW });
  ctx.restore();
}

function drawProgressBar(ctx, x, y, w, h, ratio, opts = {}) {
  const {
    fill = PAL.GREEN,
    bg = PAL.BG_SLATE,
    outline = PAL.BORDER_DARK,
    radius = 8,
  } = opts;
  const r = clamp(ratio);
  rbox(ctx, x, y, w, h, { fill: bg, outline, lineWidth: 2, radius });
  const fw = Math.round(w * r);
  if (fw > 4) {
    rbox(ctx, x, y, fw, h, { fill, radius });
  }
}

function drawStatusDot(ctx, x, y, color, pulsePhase = null, r = 8) {
  ctx.save();
  if (pulsePhase !== null) {
    const p = (Math.sin(pulsePhase * Math.PI * 2) + 1) * 0.5;
    ctx.beginPath();
    ctx.arc(x, y, r + 4 + p * 6, 0, Math.PI * 2);
    ctx.fillStyle = rgba(color, 0.25 * (1 - p * 0.4));
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function flowArrow(ctx, x1, y1, x2, y2, opts = {}) {
  const {
    color = PAL.CYAN,
    width = 5,
    progress = 1.0,
    pulsePhase = null,
    dashed = false,
    curveY = 0,
    label = null,
    labelBg = PAL.CARD_DEEP,
  } = opts;
  const p = clamp(progress);
  if (p <= 0.02) return;

  const mx = (x1 + x2) * 0.5;
  const my = (y1 + y2) * 0.5 + curveY;

  const ptAt = (u) => {
    const inv = 1 - u;
    return [
      inv * inv * x1 + 2 * inv * u * mx + u * u * x2,
      inv * inv * y1 + 2 * inv * u * my + u * u * y2,
    ];
  };

  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  if (dashed) ctx.setLineDash([12, 10]);

  const steps = Math.max(8, Math.round(32 * p));
  ctx.beginPath();
  const [sx, sy] = ptAt(0);
  ctx.moveTo(sx, sy);
  for (let i = 1; i <= steps; i++) {
    const [px, py] = ptAt((i / steps) * p);
    ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.setLineDash([]);

  if (p > 0.22) {
    const [ex, ey] = ptAt(p);
    const [bx, by] = ptAt(Math.max(0, p - 0.06));
    const ang = Math.atan2(ey - by, ex - bx);
    const head = 18;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(ex, ey);
    ctx.lineTo(ex + Math.cos(ang + 2.58) * head, ey + Math.sin(ang + 2.58) * head);
    ctx.lineTo(ex + Math.cos(ang - 2.58) * head, ey + Math.sin(ang - 2.58) * head);
    ctx.closePath();
    ctx.fill();
  }

  if (pulsePhase !== null && p > 0.55) {
    const t = ((pulsePhase % 1) + 1) % 1;
    const [px, py] = ptAt(t * p);
    ctx.beginPath();
    ctx.arc(px, py, 16, 0, Math.PI * 2);
    ctx.fillStyle = rgba(color, 0.28);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px, py, 10, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();
  }

  if (label && p > 0.5) {
    const [lx, ly] = ptAt(0.5);
    ctx.font = F.MONO_SM;
    const tw = ctx.measureText(label).width;
    rbox(ctx, lx - tw / 2 - 12, ly - 38, tw + 24, 30, { fill: labelBg, outline: color, lineWidth: 2, radius: 8 });
    drawText(ctx, label, lx, ly - 32, { font: F.MONO_SM, fill: color, align: 'center' });
  }
  ctx.restore();
}

function drawCursor(ctx, x, y, opts = {}) {
  const { clicking = false, clickT = 0 } = opts;
  ctx.save();
  if (clicking) {
    const u = easeOutCubic(clickT);
    const r = 12 + 34 * u;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.strokeStyle = rgba(PAL.AMBER, 1 - u * 0.85);
    ctx.lineWidth = 4;
    ctx.stroke();
  }
  const pts = [
    [0, 0], [0, 38], [10, 29], [19, 44], [26, 40], [17, 25], [30, 25]
  ];
  ctx.beginPath();
  pts.forEach(([px, py], i) => {
    if (i === 0) ctx.moveTo(x + px + 4, y + py + 5);
    else ctx.lineTo(x + px + 4, y + py + 5);
  });
  ctx.closePath();
  ctx.fillStyle = 'rgba(5, 10, 22, 0.6)';
  ctx.fill();

  ctx.beginPath();
  pts.forEach(([px, py], i) => {
    if (i === 0) ctx.moveTo(x + px, y + py);
    else ctx.lineTo(x + px, y + py);
  });
  ctx.closePath();
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = PAL.INK_DARK;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();
}

function drawIcon(ctx, type, cx, cy, size = 28, color = PAL.CYAN) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const s = size * 0.5;

  if (type === 'check') {
    ctx.beginPath();
    ctx.moveTo(cx - s * 0.7, cy + s * 0.05);
    ctx.lineTo(cx - s * 0.15, cy + s * 0.6);
    ctx.lineTo(cx + s * 0.75, cy - s * 0.55);
    ctx.stroke();
  } else if (type === 'x') {
    ctx.beginPath();
    ctx.moveTo(cx - s * 0.6, cy - s * 0.6);
    ctx.lineTo(cx + s * 0.6, cy + s * 0.6);
    ctx.moveTo(cx + s * 0.6, cy - s * 0.6);
    ctx.lineTo(cx - s * 0.6, cy + s * 0.6);
    ctx.stroke();
  } else if (type === 'lock') {
    ctx.beginPath();
    ctx.arc(cx, cy - s * 0.25, s * 0.42, Math.PI, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(cx - s * 0.65, cy - s * 0.15, s * 1.3, s * 0.95, 5);
    ctx.fillStyle = rgba(color, 0.22);
    ctx.fill();
    ctx.stroke();
  } else if (type === 'unlock') {
    ctx.beginPath();
    ctx.arc(cx + s * 0.15, cy - s * 0.35, s * 0.4, Math.PI * 1.1, Math.PI * 1.95);
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(cx - s * 0.65, cy - s * 0.1, s * 1.3, s * 0.9, 5);
    ctx.fillStyle = rgba(color, 0.22);
    ctx.fill();
    ctx.stroke();
  } else if (type === 'shield') {
    ctx.beginPath();
    ctx.moveTo(cx, cy - s);
    ctx.lineTo(cx + s * 0.85, cy - s * 0.55);
    ctx.lineTo(cx + s * 0.7, cy + s * 0.35);
    ctx.quadraticCurveTo(cx, cy + s * 1.0, cx, cy + s * 1.0);
    ctx.quadraticCurveTo(cx, cy + s * 1.0, cx - s * 0.7, cy + s * 0.35);
    ctx.lineTo(cx - s * 0.85, cy - s * 0.55);
    ctx.closePath();
    ctx.fillStyle = rgba(color, 0.18);
    ctx.fill();
    ctx.stroke();
  } else if (type === 'chip') {
    ctx.beginPath();
    ctx.roundRect(cx - s * 0.55, cy - s * 0.55, s * 1.1, s * 1.1, 4);
    ctx.fillStyle = rgba(color, 0.2);
    ctx.fill();
    ctx.stroke();
    for (const d of [-0.28, 0.28]) {
      ctx.beginPath();
      ctx.moveTo(cx + d * s, cy - s * 0.95); ctx.lineTo(cx + d * s, cy - s * 0.55);
      ctx.moveTo(cx + d * s, cy + s * 0.55); ctx.lineTo(cx + d * s, cy + s * 0.95);
      ctx.moveTo(cx - s * 0.95, cy + d * s); ctx.lineTo(cx - s * 0.55, cy + d * s);
      ctx.moveTo(cx + s * 0.55, cy + d * s); ctx.lineTo(cx + s * 0.95, cy + d * s);
      ctx.stroke();
    }
  } else if (type === 'cloud') {
    ctx.beginPath();
    ctx.arc(cx - s * 0.35, cy + s * 0.1, s * 0.42, Math.PI * 0.5, Math.PI * 1.5);
    ctx.arc(cx + s * 0.02, cy - s * 0.2, s * 0.5, Math.PI * 1.0, Math.PI * 1.9);
    ctx.arc(cx + s * 0.48, cy + s * 0.1, s * 0.38, Math.PI * 1.5, Math.PI * 0.5);
    ctx.closePath();
    ctx.fillStyle = rgba(color, 0.2);
    ctx.fill();
    ctx.stroke();
  } else if (type === 'clock') {
    ctx.beginPath();
    ctx.arc(cx, cy, s * 0.85, 0, Math.PI * 2);
    ctx.fillStyle = rgba(color, 0.14);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx, cy - s * 0.48);
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + s * 0.38, cy + s * 0.18);
    ctx.stroke();
  } else if (type === 'user') {
    ctx.beginPath();
    ctx.arc(cx, cy - s * 0.35, s * 0.36, 0, Math.PI * 2);
    ctx.fillStyle = rgba(color, 0.22);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy + s * 0.85, s * 0.68, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  } else if (type === 'bug') {
    ctx.beginPath();
    ctx.ellipse(cx, cy + s * 0.1, s * 0.45, s * 0.55, 0, 0, Math.PI * 2);
    ctx.fillStyle = rgba(color, 0.22);
    ctx.fill();
    ctx.stroke();
    for (const dy of [-0.2, 0.12, 0.44]) {
      ctx.beginPath();
      ctx.moveTo(cx - s * 0.85, cy + dy * s); ctx.lineTo(cx - s * 0.45, cy + dy * s);
      ctx.moveTo(cx + s * 0.45, cy + dy * s); ctx.lineTo(cx + s * 0.85, cy + dy * s);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawCheckRow(ctx, x, y, w, h, label, state, detail = '', pulsePhase = null) {
  const styles = {
    waiting: { fill: PAL.CARD_DEEP, border: PAL.BORDER_DARK, badge: PAL.BORDER_DARK, txt: PAL.INK_SLATE, icon: null },
    running: { fill: '#172540', border: PAL.CYAN, badge: PAL.CYAN, txt: PAL.INK_LIGHT, icon: null },
    pass: { fill: PAL.GREEN_BG, border: PAL.GREEN, badge: PAL.GREEN, txt: PAL.GREEN_SOFT, icon: 'check' },
    fail: { fill: PAL.RED_BG, border: PAL.RED, badge: PAL.RED, txt: PAL.RED_SOFT, icon: 'x' },
  };
  const st = styles[state] || styles.waiting;
  rbox(ctx, x, y, w, h, { fill: st.fill, outline: st.border, lineWidth: 2.5, radius: 12 });
  if (st.icon) {
    drawIcon(ctx, st.icon, x + 28, y + h / 2, 22, st.badge);
  } else {
    drawStatusDot(ctx, x + 28, y + h / 2, st.badge, state === 'running' ? pulsePhase : null, 7);
  }
  drawText(ctx, label, x + 54, y + h / 2, { font: F.BODY_B, fill: PAL.INK_LIGHT, baseline: 'middle', maxWidth: w - 210 });
  if (detail) {
    drawText(ctx, detail, x + w - 20, y + h / 2, { font: F.MONO_SM, fill: st.txt, align: 'right', baseline: 'middle' });
  }
}

${scenesJsSource}

(async () => {
  try {
    const spec = window.GLOSSARY_SCENES[RENDER_SLUG];
    if (!spec) throw new Error('No canvas scenes defined for ' + RENDER_SLUG);

    const outCanvas = document.getElementById('out');
    const outCtx = outCanvas.getContext('2d', { willReadFrequently: true });

    const worldA = document.createElement('canvas');
    worldA.width = WORLD_W;
    worldA.height = WORLD_H;
    const ctxA = worldA.getContext('2d');

    const worldB = document.createElement('canvas');
    worldB.width = WORLD_W;
    worldB.height = WORLD_H;
    const ctxB = worldB.getContext('2d');

    function renderSceneToViewport(targetCtx, worldCanvas, worldCtx, sceneDef, fIdx, nf, globalT) {
      const tNorm = clamp(fIdx / Math.max(1, nf - 1));
      worldCtx.clearRect(0, 0, WORLD_W, WORLD_H);
      sceneDef.render(worldCtx, tNorm, globalT);
      const [cx, cy, zoom] = sampleCamera(sceneDef.cameras, tNorm);
      const z = Math.max(1.0, Math.min(2.4, zoom));
      const cw = WORLD_W / z;
      const ch = WORLD_H / z;
      const x0 = Math.max(0, Math.min(WORLD_W - cw, cx - cw / 2));
      const y0 = Math.max(0, Math.min(WORLD_H - ch, cy - ch / 2));
      targetCtx.drawImage(worldCanvas, x0, y0, cw, ch, 0, 0, OUT_W, OUT_H);
    }

    const auxCanvas = document.createElement('canvas');
    auxCanvas.width = OUT_W;
    auxCanvas.height = OUT_H;
    const auxCtx = auxCanvas.getContext('2d');

    const scenePlans = RENDER_PLAN.scenes;
    if (scenePlans.length !== spec.scenes.length) {
      throw new Error('Scene count mismatch: plan=' + scenePlans.length + ' vs defs=' + spec.scenes.length);
    }

    let globalFrame = 0;

    for (let sIdx = 0; sIdx < scenePlans.length; sIdx++) {
      const nf = scenePlans[sIdx].frames;
      const scDef = spec.scenes[sIdx];
      const hasNext = sIdx + 1 < scenePlans.length;
      const nextDef = hasNext ? spec.scenes[sIdx + 1] : null;
      const nextNf = hasNext ? scenePlans[sIdx + 1].frames : 1;

      for (let fIdx = 0; fIdx < nf; fIdx++) {
        const globalT = globalFrame / FPS;
        outCtx.globalAlpha = 1.0;
        renderSceneToViewport(outCtx, worldA, ctxA, scDef, fIdx, nf, globalT);

        // Smooth 8-frame crossfade matching cinematic_engine.py
        if (hasNext && nextDef && fIdx >= nf - TRANSITION_FRAMES) {
          const xfIdx = fIdx - (nf - TRANSITION_FRAMES);
          const alpha = (xfIdx + 1) / (TRANSITION_FRAMES + 1);
          renderSceneToViewport(auxCtx, worldB, ctxB, nextDef, 0, nextNf, globalT);
          outCtx.save();
          outCtx.globalAlpha = alpha;
          outCtx.drawImage(auxCanvas, 0, 0);
          outCtx.restore();
        }

        // Stream 1 frame at a time (3.68 MB) to keep heap tiny and avoid OOM
        const frameBytes = new Uint8Array(outCtx.getImageData(0, 0, OUT_W, OUT_H).data.buffer);
        const res = await fetch('/frames', { method: 'POST', body: frameBytes });
        if (!res.ok) throw new Error('Frame upload failed: ' + res.status);
        globalFrame++;
      }
    }

    await fetch('/done', { method: 'POST', body: JSON.stringify({ frames: globalFrame }) });
  } catch (err) {
    await fetch('/error', { method: 'POST', body: String(err && err.stack ? err.stack : err) });
  }
})();
</script>
</body>
</html>`;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const slug = args.slug;
  const planPath = args.plan;
  const audioPath = args.audio;
  const outMp4 = args.out;

  if (!slug || !planPath || !audioPath || !outMp4) {
    console.error('Usage: node glossary_canvas_engine.mjs --slug <slug> --plan <plan.json> --audio <narration.wav> --out <out.mp4>');
    process.exit(1);
  }

  const renderPlan = JSON.parse(fs.readFileSync(planPath, 'utf8'));
  const sceneFiles = [
    'glossary_scenes_browser.js',
    'glossary_scenes_part2.js',
    'glossary_scenes_part3.js',
  ];
  const scenesJsSource = sceneFiles
    .map((f) => path.join(__dirname, f))
    .filter((p) => fs.existsSync(p))
    .map((p) => fs.readFileSync(p, 'utf8'))
    .join('\n\n');
  const html = buildRenderHtml(slug, renderPlan, scenesJsSource);
  const chromeBin = findChromeBinary();

  const ffmpegArgs = [
    '-y',
    '-loglevel', 'error',
    '-f', 'rawvideo',
    '-vcodec', 'rawvideo',
    '-pix_fmt', 'rgba',
    '-s', `${OUT_W}x${OUT_H}`,
    '-r', String(FPS),
    '-i', '-',
    '-i', audioPath,
    '-map', '0:v:0',
    '-map', '1:a:0',
    '-c:v', 'libx264',
    '-preset', 'fast',
    '-crf', '21',
    '-pix_fmt', 'yuv420p',
    '-movflags', '+faststart',
    '-c:a', 'aac',
    '-ar', '48000',
    '-ac', '2',
    '-b:a', '128k',
    '-shortest',
    outMp4,
  ];

  const ffmpeg = spawn('ffmpeg', ffmpegArgs, { stdio: ['pipe', 'ignore', 'pipe'] });
  let ffmpegErr = '';
  ffmpeg.stderr.on('data', (d) => { ffmpegErr += d.toString(); });

  const ffmpegDone = new Promise((resolve, reject) => {
    ffmpeg.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`FFmpeg failed (code ${code}): ${ffmpegErr}`));
    });
    ffmpeg.on('error', reject);
  });

  let chrome;
  let totalBytesWritten = 0;

  await new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      if (req.url === '/') {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(html);
        return;
      }
      if (req.url === '/frames') {
        const chunks = [];
        req.on('data', (c) => chunks.push(c));
        req.on('end', () => {
          const buf = Buffer.concat(chunks);
          totalBytesWritten += buf.length;
          const ok = ffmpeg.stdin.write(buf);
          if (ok) {
            res.writeHead(200);
            res.end('ok');
          } else {
            ffmpeg.stdin.once('drain', () => {
              res.writeHead(200);
              res.end('ok');
            });
          }
        });
        return;
      }
      if (req.url === '/done') {
        res.writeHead(200);
        res.end('done');
        ffmpeg.stdin.end();
        if (chrome) chrome.kill();
        server.close();
        resolve();
        return;
      }
      if (req.url === '/error') {
        const chunks = [];
        req.on('data', (c) => chunks.push(c));
        req.on('end', () => {
          const msg = Buffer.concat(chunks).toString('utf8');
          res.writeHead(200);
          res.end('err');
          ffmpeg.stdin.end();
          if (chrome) chrome.kill();
          server.close();
          reject(new Error(`Canvas renderer error (${slug}): ${msg}`));
        });
        return;
      }
      res.writeHead(404);
      res.end();
    });

    server.listen(0, '127.0.0.1', () => {
      const port = server.address().port;
      chrome = spawn(chromeBin, [
        '--headless=new',
        '--no-sandbox',
        '--disable-gpu',
        '--disable-gpu-sandbox',
        '--disable-dev-shm-usage',
        '--window-size=1280,720',
        `http://127.0.0.1:${port}/`,
      ], { stdio: ['ignore', 'ignore', 'pipe'] });
      let chromeErr = '';
      chrome.stderr.on('data', (d) => { chromeErr += d.toString(); });
      chrome.on('exit', (code) => {
        if (totalBytesWritten === 0 && code && code !== 0) {
          server.close();
          reject(new Error(`Chromium exited early (${code}): ${chromeErr.slice(-500)}`));
        }
      });
    });
  });

  await ffmpegDone;
  const framesWritten = Math.round(totalBytesWritten / (OUT_W * OUT_H * 4));
  console.log(`CANVAS_ENGINE_OK: ${slug} | frames=${framesWritten} | out=${outMp4}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
