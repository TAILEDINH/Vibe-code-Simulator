import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { EN_DICT } from '../en';
import { VI_DICT } from '../vi';
import {
  STUDIO_IDEA_CATALOG,
  computePreflightTokenRanges,
  getLocalizedHumanGate,
  getLocalizedIdeaTemplate,
  makeGateForType,
  type HumanGateType,
  type StudioProject,
} from '../../core/projects';
import {
  CLIENT_CONTRACTS,
  getLocalizedClientContract,
} from '../../core/agents/delegationEngine';
import { OFFICE_ITEM_CATALOG } from '../../core/office/officeCatalog';
import { getSpriteThumbnailMeta, getSpriteThumbnailUrl } from '../../office25d/assetManifest';

const VIETNAMESE_DIACRITIC_REGEX =
  /[ăâđêôơưĂÂĐÊÔƠƯáàảãạấầẩẫậắằẳẵặéèẻẽẹếềểễệíìỉĩịóòỏõọốồổỗộớờởỡợúùủũụứừửữựýỳỷỹỵÁÀẢÃẠẤẦẨẪẬẮẰẲẴẶÉÈẺẼẸẾỀỂỄỆÍÌỈĨỊÓÒỎÕỌỐỒỔỖỘỚỜỞỠỢÚÙỦŨỤỨỪỬỮỰÝỲỶỸỴ]/;

function hasUnintendedVietnamese(text: string): boolean {
  // Permit standard English loanword "Café"
  return VIETNAMESE_DIACRITIC_REGEX.test(text.replace(/Caf[ée]/gi, 'Cafe'));
}

function flattenObject(obj: Record<string, unknown>, prefix = ''): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, val] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (val && typeof val === 'object' && !Array.isArray(val)) {
      Object.assign(out, flattenObject(val as Record<string, unknown>, fullKey));
    } else {
      out[fullKey] = String(val);
    }
  }
  return out;
}

describe('Complete English Localization Audit', () => {
  it('maintains 100% key parity between EN_DICT and VI_DICT with zero Vietnamese leaks in EN_DICT', () => {
    const enFlat = flattenObject(EN_DICT as unknown as Record<string, unknown>);
    const viFlat = flattenObject(VI_DICT as unknown as Record<string, unknown>);

    const missingInEn = Object.keys(viFlat).filter((k) => !(k in enFlat));
    const missingInVi = Object.keys(enFlat).filter((k) => !(k in viFlat));
    expect(missingInEn).toEqual([]);
    expect(missingInVi).toEqual([]);

    const leaks = Object.entries(enFlat).filter(([, value]) =>
      hasUnintendedVietnamese(value)
    );
    expect(leaks).toEqual([]);
  });

  it('localizes all Product Development idea templates and design directions cleanly into English without leaks', () => {
    expect(STUDIO_IDEA_CATALOG.length).toBeGreaterThanOrEqual(10);

    for (const tpl of STUDIO_IDEA_CATALOG) {
      const enTpl = getLocalizedIdeaTemplate(tpl, 'en');
      const viTpl = getLocalizedIdeaTemplate(tpl, 'vi');

      expect(hasUnintendedVietnamese(enTpl.title)).toBe(false);
      expect(hasUnintendedVietnamese(enTpl.concept)).toBe(false);
      expect(hasUnintendedVietnamese(enTpl.targetAudience)).toBe(false);
      expect(hasUnintendedVietnamese(enTpl.mainProblem)).toBe(false);
      expect(enTpl.title).not.toBe(viTpl.title);

      for (const feat of enTpl.defaultFeatures) {
        expect(hasUnintendedVietnamese(feat)).toBe(false);
      }

      expect(enTpl.designDirections.length).toBeGreaterThanOrEqual(3);
      for (const dir of enTpl.designDirections) {
        expect(hasUnintendedVietnamese(dir.label)).toBe(false);
        expect(hasUnintendedVietnamese(dir.summary)).toBe(false);
      }
    }
  });

  it('localizes all 6 Human Approval Gates dynamically on VI <-> EN switch while preserving player-created product names', () => {
    const userCustomTitle = 'Tiệm Bánh Mì AI';
    const mockProject = {
      id: 'proj_test_loc',
      ideaId: STUDIO_IDEA_CATALOG[0].id,
      title: userCustomTitle,
      scope: 'standard',
      coreFeatures: ['Booking Flow', 'Payment Links'],
      qualityScore: 86,
      openDefects: 2,
      estimatedRewardMoney: 540,
    } as unknown as StudioProject;

    const gateTypes: HumanGateType[] = [
      'requirements_review',
      'design_approval',
      'architecture_review',
      'milestone_review',
      'qa_review',
      'final_review',
    ];

    for (const gateType of gateTypes) {
      // Simulate a gate originally created while playing in Vietnamese
      const gateCreatedInVi = makeGateForType(mockProject, gateType, 'vi');
      // Dynamically switch player locale to English
      const switchedToEn = getLocalizedHumanGate(gateCreatedInVi, 'en');

      // Remove the player-authored custom title before checking for system Vietnamese leaks
      const systemSummaryWithoutUserTitle = switchedToEn.summary.replace(
        userCustomTitle,
        'USER_PRODUCT'
      );

      expect(hasUnintendedVietnamese(switchedToEn.title)).toBe(false);
      expect(hasUnintendedVietnamese(systemSummaryWithoutUserTitle)).toBe(false);
      if (gateType === 'requirements_review' || gateType === 'design_approval' || gateType === 'final_review') {
        expect(switchedToEn.summary).toContain(userCustomTitle);
      }

      for (const opt of switchedToEn.options) {
        expect(hasUnintendedVietnamese(opt.label)).toBe(false);
        expect(hasUnintendedVietnamese(opt.impactSummary)).toBe(false);
      }

      // Switch back to Vietnamese dynamically
      const switchedBackToVi = getLocalizedHumanGate(gateCreatedInVi, 'vi');
      expect(switchedBackToVi.title).toBe(gateCreatedInVi.titleVi);
    }
  });

  it('localizes preflight token risk factors and client contracts cleanly in English mode', () => {
    const scenarios = [
      { scope: 'mvp' as const, teamRolesCount: 4, technicalDebtScore: 0 },
      { scope: 'ambitious' as const, teamRolesCount: 7, technicalDebtScore: 55 },
    ];

    for (const sc of scenarios) {
      const rangeEn = computePreflightTokenRanges({
        ...sc,
        category: 'web_app',
        locale: 'en',
      });
      expect(rangeEn.riskFactors.length).toBeGreaterThan(0);
      expect(rangeEn.riskFactorsEn.length).toBe(rangeEn.riskFactorsVi.length);
      for (const factor of rangeEn.riskFactors) {
        expect(hasUnintendedVietnamese(factor)).toBe(false);
      }
      for (const factor of rangeEn.riskFactorsEn) {
        expect(hasUnintendedVietnamese(factor)).toBe(false);
      }
    }

    for (const contract of CLIENT_CONTRACTS) {
      const locEn = getLocalizedClientContract(contract, 'en');
      expect(hasUnintendedVietnamese(locEn.title)).toBe(false);
      expect(hasUnintendedVietnamese(locEn.description)).toBe(false);
    }
  });
});

describe('Build Studio Visual Object Thumbnails', () => {
  it('resolves 100% of OFFICE_ITEM_CATALOG objects to verified isometric PNG sprites on disk across all 4 rotations', () => {
    const publicDir = path.resolve(process.cwd(), 'public');
    const rotations: Array<0 | 90 | 180 | 270> = [0, 90, 180, 270];

    expect(OFFICE_ITEM_CATALOG.length).toBeGreaterThan(40);

    for (const item of OFFICE_ITEM_CATALOG) {
      for (const rot of rotations) {
        const meta = getSpriteThumbnailMeta(item.id, rot);
        const url = getSpriteThumbnailUrl(item.id, rot);

        expect(meta, `Missing sprite thumbnail meta for ${item.id} @ ${rot}deg`).not.toBeNull();
        expect(url).toBe(meta?.url);
        // Must use relative ./assets/... path for both Vite web and packaged Electron file:// compatibility
        expect(meta?.url.startsWith('./assets/office25d/sprites/')).toBe(true);
        expect(meta?.url.endsWith('.png')).toBe(true);

        const diskPath = path.join(publicDir, meta!.url.replace(/^\.\//, ''));
        expect(fs.existsSync(diskPath), `Missing PNG on disk: ${diskPath}`).toBe(true);
        const stat = fs.statSync(diskPath);
        expect(stat.size).toBeGreaterThan(100);
      }
    }
  });

  it('uses real image rendering in BuildItemThumbnail without generic Lucide furniture placeholder icons', () => {
    const thumbSource = fs.readFileSync(
      path.resolve(process.cwd(), 'src/components/build/BuildItemThumbnail.tsx'),
      'utf8'
    );
    expect(thumbSource).toContain('getSpriteThumbnailMeta');
    expect(thumbSource).toContain('<img');
    expect(thumbSource).not.toContain('lucide-react');
    expect(thumbSource).not.toContain('<Package');
    expect(thumbSource).not.toContain('<Table2');
    expect(thumbSource).not.toContain('<Armchair');
  });
});
