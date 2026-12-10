import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  OFFICE_SPRITE_MANIFEST,
  CHARACTER_SPRITE_MANIFEST,
} from '../../../office25d/assetManifest';
import {
  FLAGSHIP_STARTER_STUDIO_ID,
  computeFactoryPortfolioSummary,
  deriveVirtualOfficeWorkforce,
  normalizeAiFactoryHierarchy,
  promoteProjectStudioToProduct,
} from '../index';
import {
  assignProductToIndustryAction,
  createFreeformRoomAction,
  createIndustryDivisionAction,
  createInitialState,
  expandBuildablePlotAction,
  openIndustryDivisionAction,
  openProductStudioAction,
  renameIndustryDivisionAction,
  setAiFactoryViewAction,
} from '../../../engine/simulation';
import { parseAndApplyOffline } from '../../../engine/storage';
import { createInitialBusinessMetrics } from '../../products/businessEconomy';
import type { ProductRecord } from '../../products/productRegistry';

const ROOT_DIR = path.resolve(__dirname, '../../../..');

function collectTsFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...collectTsFiles(full));
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

describe('Complete 2.5D Asset Integrity, Zero-Three.js & Scalable AI Factory Hierarchy', () => {
  it('verifies zero Three.js or legacy 3D scene/ imports remain anywhere under src/', () => {
    const srcFiles = collectTsFiles(path.join(ROOT_DIR, 'src'));
    expect(srcFiles.length).toBeGreaterThan(20);

    const offenders: string[] = [];
    for (const file of srcFiles) {
      if (file.endsWith('factoryHierarchyAndAssets.test.ts')) continue;
      const content = fs.readFileSync(file, 'utf-8');
      if (
        /from\s+['"]three['"]/.test(content) ||
        /from\s+['"][^'"]*scene\/(StudioDiorama|studioFurniture|characters|palette|maps)/.test(content)
      ) {
        offenders.push(path.relative(ROOT_DIR, file));
      }
    }
    expect(offenders).toEqual([]);
    expect(fs.existsSync(path.join(ROOT_DIR, 'src/scene'))).toBe(false);
  });

  it('verifies every sprite PNG path in OFFICE_SPRITE_MANIFEST and CHARACTER_SPRITE_MANIFEST exists on disk and is non-empty', () => {
    const spritesBase = path.join(ROOT_DIR, 'public/assets/office25d/sprites');
    expect(fs.existsSync(spritesBase)).toBe(true);

    const itemEntries = Object.entries(OFFICE_SPRITE_MANIFEST);
    expect(itemEntries.length).toBeGreaterThanOrEqual(50);

    for (const [, entry] of itemEntries) {
      for (const dirKey of ['0', '90', '180', '270'] as const) {
        const rel = entry.dirs[dirKey].path;
        const abs = path.join(spritesBase, rel);
        expect(fs.existsSync(abs), `Missing sprite: ${rel}`).toBe(true);
        expect(fs.statSync(abs).size).toBeGreaterThan(50);
      }
    }

    const charEntries = Object.entries(CHARACTER_SPRITE_MANIFEST);
    expect(charEntries.length).toBeGreaterThanOrEqual(10);
    for (const [, cEntry] of charEntries) {
      const abs = path.join(spritesBase, cEntry.path);
      expect(fs.existsSync(abs), `Missing character sprite: ${cEntry.path}`).toBe(true);
      expect(fs.statSync(abs).size).toBeGreaterThan(50);
    }
  });

  it('implements 3-level Root -> Industry -> Lazy Product Studio hierarchy and room edit isolation', () => {
    const t0 = Date.UTC(2026, 5, 1, 9, 0, 0);
    let state = createInitialState(t0, 'en');
    state = { ...state, money: 50_000 };

    const h0 = normalizeAiFactoryHierarchy(state.aiFactory, {
      simEpochMs: state.gameClock.simEpochMs,
      fallbackOffice: state.virtualOffice,
      productRegistry: state.productRegistry,
      studioProjects: state.studioProjects,
    });
    expect(Object.keys(h0.productStudios)).toEqual([FLAGSHIP_STARTER_STUDIO_ID]);

    // Level 1 -> Level 2 -> Level 3 lazy creation for prod_alpha
    state = setAiFactoryViewAction(state, 'root');
    expect(state.activeSpace).toBe('virtual');
    expect(state.aiFactory?.activeView).toBe('root');

    state = openIndustryDivisionAction(state, 'saas_tools');
    expect(state.aiFactory?.activeView).toBe('industry');
    expect(state.aiFactory?.activeIndustryId).toBe('saas_tools');

    state = openProductStudioAction(state, {
      productId: 'prod_alpha',
      sourceType: 'product',
      industryId: 'saas_tools',
      category: 'saas',
    });
    expect(state.aiFactory?.activeView).toBe('product_studio');
    expect(state.aiFactory?.activeProductId).toBe('prod_alpha');
    expect(state.aiFactory?.productStudios['prod_alpha']).toBeDefined();
    expect(state.aiFactory?.productStudios['prod_beta']).toBeUndefined();

    // Editing prod_alpha adds a room only to prod_alpha, leaving flagship intact
    const alphaRoomsBefore = state.aiFactory!.productStudios['prod_alpha']!.office.rooms.length;
    const flagshipRoomsBefore =
      state.aiFactory!.productStudios[FLAGSHIP_STARTER_STUDIO_ID]!.office.rooms.length;

    const addRoomRes = createFreeformRoomAction(
      expandBuildablePlotAction(state, 'north', t0).state,
      {
        x: 6,
        y: 2,
        width: 4,
        height: 4,
        departmentId: 'qa',
      },
      t0
    );
    expect(addRoomRes.error).toBeUndefined();
    state = addRoomRes.state;

    expect(state.aiFactory!.productStudios['prod_alpha']!.office.rooms.length).toBe(
      alphaRoomsBefore + 1
    );
    expect(
      state.aiFactory!.productStudios[FLAGSHIP_STARTER_STUDIO_ID]!.office.rooms.length
    ).toBe(flagshipRoomsBefore);

    // Custom industry division create, rename & reassign
    const createdInd = createIndustryDivisionAction(state, { nameEn: 'FinTech Studio' });
    expect(createdInd.error).toBeUndefined();
    state = createdInd.state;
    const customInd = state.aiFactory!.industries.find((i) => i.customCreated);
    expect(customInd).toBeDefined();

    state = renameIndustryDivisionAction(state, customInd!.id, 'WealthTech');
    expect(
      state.aiFactory!.industries.find((i) => i.id === customInd!.id)?.nameEn
    ).toBe('WealthTech');

    state = assignProductToIndustryAction(state, 'prod_alpha', customInd!.id);
    expect(state.aiFactory!.productIndustryMap['prod_alpha']).toBe(customInd!.id);
    expect(state.aiFactory!.productStudios['prod_alpha']!.industryId).toBe(customInd!.id);

    // Project studio promotion to canonical product preserves custom room layout
    const withProjStudio = openProductStudioAction(state, {
      productId: 'proj_tmp_1',
      sourceType: 'project',
      category: 'ai_assistant',
    });
    const promoted = promoteProjectStudioToProduct(
      withProjStudio.aiFactory,
      'proj_tmp_1',
      'prod_canonical_1',
      'ai_assistant'
    );
    expect(promoted?.productStudios['proj_tmp_1']).toBeUndefined();
    expect(promoted?.productStudios['prod_canonical_1']?.productId).toBe('prod_canonical_1');
  });

  it('maintains sub-50ms scalability at 1, 10, 50, and 100 products without instantiating 100 studio maps', () => {
    const t0 = Date.UTC(2026, 5, 1, 9, 0, 0);
    const baseState = createInitialState(t0, 'en');
    const categories: ProductRecord['category'][] = [
      'website',
      'automation_tool',
      'research_product',
      'game',
      'content_system',
    ];

    const makeProducts = (count: number): ProductRecord[] =>
      Array.from({ length: count }, (_, idx) => {
        const category = categories[idx % categories.length]!;
        return {
          productId: `prod_${idx + 1}`,
          sourceProjectId: `proj_${idx + 1}`,
          title: `Product ${idx + 1}`,
          description: 'Scalable AI Factory product',
          category,
          visualDirection: 'modern',
          productType: 'web_app',
          scope: 'standard',
          version: 'v1.0',
          currentVersionId: `ver_${idx + 1}`,
          currentStatus: 'delivered',
          creationDate: t0,
          deliveredAtSimMs: t0,
          lastUpdatedAtSimMs: t0,
          qualityScore: 84,
          bugsRemaining: 0,
          knownIssues: [],
          versions: [],
          reviewSummary: {
            averageRating: 4.5,
            totalReviews: 12,
            distribution: { 1: 0, 2: 0, 3: 1, 4: 4, 5: 7 },
            topHighlights: [],
            topComplaints: [],
            sentimentScore: 0.85,
          },
          reviews: [],
          publicUserRating: 4.5,
          ratingCount: 12,
          marketingStats: {
            activeUsers: 120 + idx * 10,
            dailyVisits: 45,
            totalRevenue: 400,
            dailyRevenue: 35,
            brandAwareness: 20,
            conversionRate: 0.08,
            retentionRate: 0.72,
          },
          businessMetrics: createInitialBusinessMetrics({
            category,
            qualityScore: 84,
            knownIssuesCount: 0,
            developmentAiCost: 1.5,
          }),
          monetizationModel: 'subscription',
          subscriptionPriceUsd: 19,
          usageBreakdown: {
            totalTokens: 10_000,
            totalCostUsd: 1.5,
            byStage: [],
            byRole: [],
            byProvider: [],
            history: [],
          },
          upgradeCount: 0,
        } as unknown as ProductRecord;
      });

    for (const count of [1, 10, 50, 100]) {
      const products = makeProducts(count);
      const hierarchy = normalizeAiFactoryHierarchy(baseState.aiFactory, {
        simEpochMs: t0,
        fallbackOffice: baseState.virtualOffice,
        productRegistry: products,
        studioProjects: [],
      });

      const start = performance.now();
      const summary = computeFactoryPortfolioSummary({
        hierarchy,
        productRegistry: products,
        studioProjects: [],
        productOperations: baseState.productOperations,
      });
      const elapsedMs = performance.now() - start;

      expect(summary.totalProducts).toBe(count);
      expect(summary.instantiatedStudiosCount).toBe(1); // Only starter studio created lazily!
      expect(elapsedMs).toBeLessThan(50);

      // Scoped workforce derives only agents for one product instead of all 100 products
      const scopedWorkforce = deriveVirtualOfficeWorkforce({
        office: hierarchy.productStudios[FLAGSHIP_STARTER_STUDIO_ID]!.office,
        studioProjects: [],
        scheduledActivities: [],
        productOperations: baseState.productOperations,
        scopeProductId: 'prod_1',
        locale: 'en',
      });
      expect(scopedWorkforce.employees.length).toBeLessThan(15);
    }
  });

  it('migrates legacy v11/v12 saves into v13 aiFactory hierarchy cleanly without losing rooms or money', () => {
    const t0 = Date.UTC(2026, 5, 1, 9, 0, 0);
    const v12 = createInitialState(t0, 'en');
    const legacy = {
      ...v12,
      version: 12,
      money: 4321,
      aiFactory: undefined,
    };
    const migrated = parseAndApplyOffline(JSON.stringify(legacy), t0 + 60_000);
    expect(migrated.state.version).toBeGreaterThanOrEqual(13);
    expect(migrated.state.money).toBeGreaterThanOrEqual(4321);
    expect(migrated.state.aiFactory).toBeDefined();
    expect(
      migrated.state.aiFactory!.productStudios[FLAGSHIP_STARTER_STUDIO_ID]?.office.rooms.length
    ).toBeGreaterThanOrEqual(1);
  });
});
