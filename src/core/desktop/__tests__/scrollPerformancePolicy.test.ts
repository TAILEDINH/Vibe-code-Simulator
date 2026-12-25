import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const POLICY_PATH = path.resolve(__dirname, '../desktopInteractionPolicy.ts');
const INDEX_CSS_PATH = path.resolve(__dirname, '../../../index.css');
const PHYSICAL_CANVAS_PATH = path.resolve(__dirname, '../../../office25d/PhysicalSpaceCanvas25D.tsx');
const VIRTUAL_CANVAS_PATH = path.resolve(__dirname, '../../../office25d/VirtualOfficeCanvas25D.tsx');

function extractCssBlock(css: string, selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`${escaped}\\s*\\{([^}]*)\\}`);
  const match = re.exec(css);
  return match ? match[1] : '';
}

describe('Global Smooth Scroll Performance Policy', () => {
  const policySrc = fs.readFileSync(POLICY_PATH, 'utf8');
  const cssSrc = fs.readFileSync(INDEX_CSS_PATH, 'utf8');
  const physicalSrc = fs.readFileSync(PHYSICAL_CANVAS_PATH, 'utf8');
  const virtualSrc = fs.readFileSync(VIRTUAL_CANVAS_PATH, 'utf8');

  it('dynamically attaches the non-passive wheel listener only while Ctrl/Meta is held', () => {
    expect(policySrc).toContain('syncCtrlMetaWheelListener');
    expect(policySrc).toContain("window.addEventListener('keyup', onKeyUp, true)");
    expect(policySrc).toContain("window.addEventListener('blur', onWindowBlur)");
    // Must not permanently attach a non-passive wheel listener unconditionally outside syncCtrlMetaWheelListener
    const matches = policySrc.match(/window\.addEventListener\('wheel'/g) ?? [];
    expect(matches).toHaveLength(1);
    expect(policySrc).toContain('if (shouldAttach && !ctrlMetaWheelAttached)');
  });

  it('configures compositor-friendly containment on .game-window-body and .scroll-region', () => {
    const body = extractCssBlock(cssSrc, '.game-window-body');
    expect(body).toContain('flex: 1 1 auto');
    expect(body).toContain('min-height: 0');
    expect(body).toContain('overflow-y: auto');
    expect(body).toContain('overflow-x: hidden');
    expect(body).toContain('overscroll-behavior: contain');
    expect(body).toContain('scrollbar-gutter: stable');
    expect(body).toContain('contain: layout style');

    const region = extractCssBlock(cssSrc, '.scroll-region');
    expect(region).toContain('min-height: 0');
    expect(region).toContain('overflow-y: auto');
    expect(region).toContain('overscroll-behavior: contain');
  });

  it('declares pan-x pan-y touch-action on root and eliminates transition: all rules', () => {
    expect(cssSrc).toContain('touch-action: pan-x pan-y;');
    expect(cssSrc).not.toMatch(/transition:\s*all\b/);
  });

  it('keeps 2.5D canvas wheel zoom listeners strictly scoped to the canvas element', () => {
    expect(physicalSrc).toContain("canvas.addEventListener('wheel', onNativeWheel, { passive: false })");
    expect(physicalSrc).not.toContain("window.addEventListener('wheel'");
    expect(virtualSrc).toContain("canvas.addEventListener('wheel', onNativeWheel, { passive: false })");
    expect(virtualSrc).not.toContain("window.addEventListener('wheel'");
  });
});
