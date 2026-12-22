import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const readSrc = (rel: string) =>
  readFileSync(join(process.cwd(), 'src', rel), 'utf8');

describe('visual density reduction & typography hierarchy cleanup', () => {
  it('defines separate --text-tertiary tokens for Light and Dark themes', () => {
    const tokens = readSrc('theme/designTokens.ts');
    const css = readSrc('index.css');
    expect(tokens).toContain("textTertiary: '#78614A'");
    expect(tokens).toContain("textTertiary: '#7E91AC'");
    expect(css).toContain('--text-tertiary: #78614A;');
    expect(css).toContain('--text-tertiary: #7E91AC;');
  });

  it('removes redundant academy activity bullet descriptions from SkillAcademy', () => {
    const src = readSrc('components/SkillAcademy.tsx');
    expect(src).not.toContain('PRIMARY_SKILL_ACTIVITIES');
    expect(src).not.toContain('Học viện Sản phẩm (8 bài học + chứng chỉ)');
    expect(src).not.toContain('Hoạt động Rèn luyện Chính');
    expect(src).toContain('skill-progress-row-');
    expect(src).toContain('progress-track');
  });

  it('removes verbose stage and upgrade descriptions from StudioInfraPanel', () => {
    const src = readSrc('components/StudioInfraPanel.tsx');
    expect(src).not.toContain('nextStage.descriptionVi');
    expect(src).not.toContain('stage.subtitleVi');
    expect(src).not.toContain('nextVirtualStage.descriptionVi');
    expect(src).not.toContain('vStage.subtitleVi');
    expect(src).not.toContain('locUpg.desc');
  });

  it('removes redundant Demo AI ecosystem banner and duplicate pills from AiAgentsPanel', () => {
    const src = readSrc('components/AiAgentsPanel.tsx');
    expect(src).not.toContain('Hệ sinh thái AI trong Bản Demo:');
    expect(src).not.toContain('cachedInputExemptHint');
    expect(src).not.toContain('DEMO LOCKED');
  });

  it('removes job description paragraphs from WorkScreen cards', () => {
    const src = readSrc('components/WorkScreen.tsx');
    expect(src).not.toContain('locJob?.desc ?? job.description');
  });

  it('removes riskFactors prose from StudioProjectsPanel Step 4 summary', () => {
    const src = readSrc('components/StudioProjectsPanel.tsx');
    expect(src).not.toContain('preflight.riskFactorsVi');
    expect(src).not.toContain('preflight.riskFactorsEn');
    expect(src).not.toContain('localizedRisks.join');
  });

  it('removes coaching summary, workingWell/needsImprovement prose, and row descriptions from ProductsScreen', () => {
    const src = readSrc('components/ProductsScreen.tsx');
    expect(src).not.toContain('coaching.summaryVi');
    expect(src).not.toContain('coaching.summaryEn');
    expect(src).not.toContain('diagnosis.workingWellVi');
    expect(src).not.toContain('diagnosis.needsImprovementVi');
    expect(src).not.toContain('opt.benefitVi');
    expect(src).not.toContain('opt.requirementVi');
  });
});
