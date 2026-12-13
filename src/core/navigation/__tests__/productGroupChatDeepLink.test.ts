import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';
import { createInitialState, openCompanyChatAction, openProductStudioAction } from '../../../engine/simulation';
import { getChatGroupIdForProduct } from '../../chat';
import type { ProductRecord } from '../../products';
import type { GameState } from '../../../types/game';
import {
  createActiveProductRoute,
  resolveBackFromBusinessReport,
  resolveBackFromProductOverview,
  resolveProductDeepLink,
} from '../productDeepLink';

function makeStudioProduct(overrides: {
  productId: string;
  title: string;
  version?: string;
  dailyRevenue?: number;
  mrrUsd?: number;
  withBusinessMetrics?: boolean;
}): ProductRecord {
  const now = Date.UTC(2026, 5, 10, 10, 0, 0);
  const withMetrics = overrides.withBusinessMetrics !== false;
  return {
    productId: overrides.productId,
    title: overrides.title,
    productType: 'website',
    sourceProjectId: `proj_${overrides.productId}`,
    version: overrides.version ?? 'v1.0.0',
    deliveryDate: now,
    updatedAt: now,
    qualityScore: 91,
    technicalQualityScore: 91,
    publicUserRating: 4.7,
    totalReviewCount: 14,
    reviews: [],
    featureSummary: ['Core Workflow', 'Analytics Dashboard'],
    knownIssues: [],
    totalTokenUsage: 12_500_000,
    totalEstimatedCostUsd: 42,
    deliverablesCount: 18,
    visualDirection: 'Modern Minimalist',
    technologyStack: ['React', 'TypeScript'],
    currentStatus: 'delivered',
    versions: [],
    businessMetrics: withMetrics
      ? {
          monetizationModel: 'subscription',
          monetizationModels: ['subscription'],
          pricingUsd: 19,
          activeUsers: 240,
          dailyVisitors: 310,
          dailySignups: 22,
          payingCustomers: 18,
          conversionRatePct: 3.1,
          churnRatePct: 2.2,
          dailyRevenue: overrides.dailyRevenue ?? 34.2,
          dailyHostingCost: 3.5,
          dailyInfraCost: 1.5,
          dailyMaintenanceCost: 1.0,
          dailyMarketingSpent: 4.0,
          dailyNetProfit: (overrides.dailyRevenue ?? 34.2) - 10,
          lifetimeRevenue: 410,
          lifetimeOperatingCost: 85,
          lifetimeMarketingSpent: 60,
          mrrUsd: overrides.mrrUsd ?? 342,
          dailyRecognizedRevenueUsd: (overrides.mrrUsd ?? 342) / 30,
          cashCollectedTodayUsd: overrides.dailyRevenue ?? 34.2,
          daysLive: 12,
          dailyHistory: [],
        }
      : undefined,
  } as unknown as ProductRecord;
}

function buildMultiProductState(): {
  state: GameState;
  prodA: ProductRecord;
  prodB: ProductRecord;
  prodNoMetrics: ProductRecord;
} {
  const base = createInitialState();
  const prodA = makeStudioProduct({
    productId: 'prod_alpha_001',
    title: 'King Content',
    version: 'v3.0.0',
    dailyRevenue: 35.46,
    mrrUsd: 480,
  });
  const prodB = makeStudioProduct({
    productId: 'prod_beta_002',
    title: 'PulseFlow CRM',
    version: 'v1.4.0',
    dailyRevenue: 92.15,
    mrrUsd: 1240,
  });
  const prodNoMetrics = makeStudioProduct({
    productId: 'prod_prelaunch_003',
    title: 'Draft Prototype',
    version: 'v0.9.0',
    withBusinessMetrics: false,
  });

  let state: GameState = {
    ...base,
    productRegistry: [prodA, prodB, prodNoMetrics],
  };
  // Initialize separate Group Chats for Product A and Product B
  state = openProductStudioAction(state, {
    productId: prodA.productId,
    sourceType: 'product',
    category: prodA.productType,
  });
  state = openCompanyChatAction(state, prodA.productId);
  state = openCompanyChatAction(state, prodB.productId);

  return { state, prodA, prodB, prodNoMetrics };
}

describe('Product Group Chat Deep-Link Navigation (Scenarios A–F)', () => {
  it('Scenario A: Product A Group Chat -> Business Report resolves directly to Product A Business Report', () => {
    const { state, prodA } = buildMultiProductState();
    const groupIdA = getChatGroupIdForProduct(prodA.productId);

    const resolved = resolveProductDeepLink(state, {
      destination: 'business_report',
      productId: prodA.productId,
      origin: {
        source: 'group_chat',
        groupChatId: groupIdA,
        originProductId: prodA.productId,
      },
    });

    expect(resolved.ok).toBe(true);
    expect(resolved.destination).toBe('business_report');
    expect(resolved.canonicalProductId).toBe(prodA.productId);
    expect(resolved.productTitle).toBe('King Content');
    expect(resolved.productKind).toBe('studio_registry');
    expect(resolved.hasBusinessMetrics).toBe(true);

    const route = createActiveProductRoute(resolved, 0);
    expect(route).toEqual({
      productId: prodA.productId,
      productKind: 'studio_registry',
      destination: 'business_report',
      origin: {
        source: 'group_chat',
        groupChatId: groupIdA,
        originProductId: prodA.productId,
      },
      nonce: 1,
    });
  });

  it('Scenario B: Product B Group Chat -> Product Overview resolves directly to Product B Overview', () => {
    const { state, prodB } = buildMultiProductState();
    const groupIdB = getChatGroupIdForProduct(prodB.productId);

    const resolved = resolveProductDeepLink(state, {
      destination: 'product_overview',
      productId: prodB.productId,
      origin: {
        source: 'group_chat',
        groupChatId: groupIdB,
        originProductId: prodB.productId,
      },
    });

    expect(resolved.ok).toBe(true);
    expect(resolved.destination).toBe('product_overview');
    expect(resolved.canonicalProductId).toBe(prodB.productId);
    expect(resolved.productTitle).toBe('PulseFlow CRM');
    expect(resolved.productKind).toBe('studio_registry');
  });

  it('Scenario C: Global Product A studio is active, yet Product B Group Chat -> Business Report opens Product B (never Product A)', () => {
    const { state, prodA, prodB } = buildMultiProductState();
    // Confirm Product A is the currently active studio globally
    expect(state.aiFactory?.activeProductId).toBe(prodA.productId);

    const resolved = resolveProductDeepLink(state, {
      destination: 'business_report',
      productId: prodB.productId,
      origin: {
        source: 'group_chat',
        groupChatId: getChatGroupIdForProduct(prodB.productId),
        originProductId: prodB.productId,
      },
    });

    expect(resolved.ok).toBe(true);
    expect(resolved.canonicalProductId).toBe(prodB.productId);
    expect(resolved.canonicalProductId).not.toBe(prodA.productId);
    expect(resolved.productTitle).toBe('PulseFlow CRM');
  });

  it('Scenario D: Switching studios A -> B -> A preserves canonical Product A Overview resolution with distinct route nonce', () => {
    const { state: initialState, prodA, prodB } = buildMultiProductState();
    // Switch to Product B studio
    let state = openProductStudioAction(initialState, {
      productId: prodB.productId,
      sourceType: 'product',
      category: prodB.productType,
    });
    expect(state.aiFactory?.activeProductId).toBe(prodB.productId);

    const routeB = createActiveProductRoute(
      resolveProductDeepLink(state, {
        destination: 'business_report',
        productId: prodB.productId,
        origin: {
          source: 'group_chat',
          groupChatId: getChatGroupIdForProduct(prodB.productId),
          originProductId: prodB.productId,
        },
      }),
      0
    );
    expect(routeB?.productId).toBe(prodB.productId);

    // Reopen Product A studio & Group Chat -> click Product Overview
    state = openProductStudioAction(state, {
      productId: prodA.productId,
      sourceType: 'product',
      category: prodA.productType,
    });
    state = openCompanyChatAction(state, prodA.productId);

    const routeA = createActiveProductRoute(
      resolveProductDeepLink(state, {
        destination: 'product_overview',
        productId: prodA.productId,
        origin: {
          source: 'group_chat',
          groupChatId: getChatGroupIdForProduct(prodA.productId),
          originProductId: prodA.productId,
        },
      }),
      routeB?.nonce ?? 0
    );

    expect(routeA?.productId).toBe(prodA.productId);
    expect(routeA?.destination).toBe('product_overview');
    expect(routeA?.nonce).toBeGreaterThan(routeB?.nonce ?? 0);
  });

  it('Scenario E: Back navigation from Business Report and Product Overview restores the originating Product Group Chat without loops', () => {
    const { state, prodA, prodB } = buildMultiProductState();

    // Direct Business Report from Product B Group Chat -> Back restores Product B Group Chat
    const directReportRoute = createActiveProductRoute(
      resolveProductDeepLink(state, {
        destination: 'business_report',
        productId: prodB.productId,
        origin: {
          source: 'group_chat',
          groupChatId: getChatGroupIdForProduct(prodB.productId),
          originProductId: prodB.productId,
        },
      }),
      0
    );
    const backFromDirectReport = resolveBackFromBusinessReport(directReportRoute);
    expect(backFromDirectReport).toEqual({
      action: 'return_to_group_chat',
      productId: prodB.productId,
      groupChatId: getChatGroupIdForProduct(prodB.productId),
    });

    // Product Overview from Product A Group Chat -> Back restores Product A Group Chat
    const overviewFromChatRoute = createActiveProductRoute(
      resolveProductDeepLink(state, {
        destination: 'product_overview',
        productId: prodA.productId,
        origin: {
          source: 'group_chat',
          groupChatId: getChatGroupIdForProduct(prodA.productId),
          originProductId: prodA.productId,
        },
      }),
      1
    );
    // Opening Business Report manually from Overview then closing stays on Overview (no skip/loop)
    expect(resolveBackFromBusinessReport(overviewFromChatRoute)).toEqual({
      action: 'close_report_stay_on_overview',
      productId: prodA.productId,
    });
    // Clicking Back on Overview restores Product A Group Chat
    expect(resolveBackFromProductOverview(overviewFromChatRoute)).toEqual({
      action: 'return_to_group_chat',
      productId: prodA.productId,
      groupChatId: getChatGroupIdForProduct(prodA.productId),
    });

    // Normal global navigation (no Group Chat origin) returns to Products list
    expect(resolveBackFromProductOverview(null)).toEqual({
      action: 'return_to_products_list',
    });
  });

  it('Scenario F: Invalid, missing, or pre-launch Product records return clear errors and NEVER silently open another Product', () => {
    const { state, prodNoMetrics } = buildMultiProductState();

    // Missing / deleted product ID
    const missing = resolveProductDeepLink(state, {
      destination: 'business_report',
      productId: 'prod_deleted_999',
      origin: { source: 'group_chat', originProductId: 'prod_deleted_999' },
    });
    expect(missing.ok).toBe(false);
    expect(missing.canonicalProductId).toBeNull();
    expect(missing.errorCode).toBe('product_not_found');
    expect(missing.errorMessageEn).toBeTruthy();
    expect(missing.errorMessageVi).toBeTruthy();
    expect(createActiveProductRoute(missing, 0)).toBeNull();

    // Empty product ID
    const empty = resolveProductDeepLink(state, {
      destination: 'product_overview',
      productId: '   ',
    });
    expect(empty.ok).toBe(false);
    expect(empty.errorCode).toBe('invalid_product_id');

    // Product without live businessMetrics requesting Business Report
    const noReport = resolveProductDeepLink(state, {
      destination: 'business_report',
      productId: prodNoMetrics.productId,
    });
    expect(noReport.ok).toBe(false);
    expect(noReport.errorCode).toBe('business_report_unavailable');
    expect(createActiveProductRoute(noReport, 0)).toBeNull();

    // Same product CAN still open Product Overview
    const overviewOk = resolveProductDeepLink(state, {
      destination: 'product_overview',
      productId: prodNoMetrics.productId,
    });
    expect(overviewOk.ok).toBe(true);
    expect(overviewOk.canonicalProductId).toBe(prodNoMetrics.productId);
  });

  it('verifies App.tsx routes Business Report and Product Overview to distinct destinations (never the same generic openWindow)', () => {
    const appSource = fs.readFileSync(
      path.resolve(process.cwd(), 'src/App.tsx'),
      'utf8'
    );
    expect(appSource).toContain("navigateToProductFromChat('business_report', pid)");
    expect(appSource).toContain("navigateToProductFromChat('product_overview', pid)");
    expect(appSource).toContain('productRoute={activeProductRoute}');
    expect(appSource).toContain('onReturnToGroupChat={returnToOriginGroupChat}');
  });
});
