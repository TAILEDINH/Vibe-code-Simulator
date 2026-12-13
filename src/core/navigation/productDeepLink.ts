import type { GameState } from '../../types/game';

export type ProductNavigationDestination = 'product_overview' | 'business_report';

export interface ProductDeepLinkOrigin {
  source: 'group_chat' | 'products_list' | 'global';
  groupChatId?: string | null;
  originProductId?: string | null;
}

export interface ProductNavigationRequest {
  destination: ProductNavigationDestination;
  productId: string;
  origin?: ProductDeepLinkOrigin;
}

export interface ResolvedProductDeepLink {
  ok: boolean;
  destination: ProductNavigationDestination;
  canonicalProductId: string | null;
  productKind: 'studio_registry' | 'published_legacy' | null;
  productTitle: string | null;
  hasBusinessMetrics: boolean;
  errorCode?: 'invalid_product_id' | 'product_not_found' | 'business_report_unavailable';
  errorMessageEn?: string;
  errorMessageVi?: string;
  origin: ProductDeepLinkOrigin;
}

export interface ActiveProductRoute {
  productId: string;
  productKind: 'studio_registry' | 'published_legacy';
  destination: ProductNavigationDestination;
  origin: ProductDeepLinkOrigin;
  nonce: number;
}

export type BackNavigationOutcome =
  | {
      action: 'return_to_group_chat';
      productId: string;
      groupChatId: string | null;
    }
  | {
      action: 'close_report_stay_on_overview';
      productId: string | null;
    }
  | {
      action: 'return_to_products_list';
    };

/**
 * Resolves a Product deep-link navigation request strictly by canonical Product ID.
 * Never falls back to a different product or an unrelated global selection.
 */
export function resolveProductDeepLink(
  state: GameState,
  request: ProductNavigationRequest
): ResolvedProductDeepLink {
  const origin: ProductDeepLinkOrigin = request.origin ?? { source: 'global' };
  const rawId = typeof request.productId === 'string' ? request.productId.trim() : '';

  if (!rawId) {
    return {
      ok: false,
      destination: request.destination,
      canonicalProductId: null,
      productKind: null,
      productTitle: null,
      hasBusinessMetrics: false,
      errorCode: 'invalid_product_id',
      errorMessageEn: 'No valid Product ID is associated with this view.',
      errorMessageVi: 'Không tìm thấy mã sản phẩm hợp lệ cho màn hình này.',
      origin,
    };
  }

  // 1. Canonical modern Studio Product Registry lookup (primary source of truth)
  const studioProduct = (state.productRegistry ?? []).find(
    (p) => p.productId === rawId
  );

  if (studioProduct) {
    const hasBusinessMetrics = Boolean(studioProduct.businessMetrics);
    if (request.destination === 'business_report' && !hasBusinessMetrics) {
      return {
        ok: false,
        destination: request.destination,
        canonicalProductId: studioProduct.productId,
        productKind: 'studio_registry',
        productTitle: studioProduct.title,
        hasBusinessMetrics: false,
        errorCode: 'business_report_unavailable',
        errorMessageEn: `Business Report is not yet available for "${studioProduct.title}". Deliver the product and generate live metrics first.`,
        errorMessageVi: `Báo cáo Kinh doanh chưa khả dụng cho "${studioProduct.title}". Hãy bàn giao sản phẩm và ghi nhận dữ liệu thực tế trước.`,
        origin,
      };
    }

    return {
      ok: true,
      destination: request.destination,
      canonicalProductId: studioProduct.productId,
      productKind: 'studio_registry',
      productTitle: studioProduct.title,
      hasBusinessMetrics,
      origin,
    };
  }

  // 2. Legacy published product fallback (strictly matching canonical id)
  const legacyProduct = (state.publishedProducts ?? []).find(
    (p) => p.id === rawId
  );

  if (legacyProduct) {
    if (request.destination === 'business_report') {
      return {
        ok: false,
        destination: request.destination,
        canonicalProductId: legacyProduct.id,
        productKind: 'published_legacy',
        productTitle: legacyProduct.name,
        hasBusinessMetrics: false,
        errorCode: 'business_report_unavailable',
        errorMessageEn: `Detailed Business Report is only available for delivered Studio Products ("${legacyProduct.name}" uses the legacy overview).`,
        errorMessageVi: `Báo cáo Kinh doanh chuyên sâu chỉ khả dụng cho Sản phẩm Studio đã bàn giao ("${legacyProduct.name}" sử dụng chế độ tổng quan cũ).`,
        origin,
      };
    }

    return {
      ok: true,
      destination: request.destination,
      canonicalProductId: legacyProduct.id,
      productKind: 'published_legacy',
      productTitle: legacyProduct.name,
      hasBusinessMetrics: false,
      origin,
    };
  }

  // 3. Not found — never fall back silently to a different product
  return {
    ok: false,
    destination: request.destination,
    canonicalProductId: null,
    productKind: null,
    productTitle: null,
    hasBusinessMetrics: false,
    errorCode: 'product_not_found',
    errorMessageEn:
      'This Product record is unavailable or has not been delivered to My Products yet.',
    errorMessageVi:
      'Hồ sơ sản phẩm này không tồn tại hoặc chưa được bàn giao vào danh mục Sản phẩm.',
    origin,
  };
}

export function createActiveProductRoute(
  resolved: ResolvedProductDeepLink,
  previousNonce = 0
): ActiveProductRoute | null {
  if (!resolved.ok || !resolved.canonicalProductId || !resolved.productKind) {
    return null;
  }
  return {
    productId: resolved.canonicalProductId,
    productKind: resolved.productKind,
    destination: resolved.destination,
    origin: resolved.origin,
    nonce: previousNonce + 1,
  };
}

export function resolveBackFromBusinessReport(
  route: ActiveProductRoute | null
): BackNavigationOutcome {
  if (
    route &&
    route.origin.source === 'group_chat' &&
    route.destination === 'business_report'
  ) {
    return {
      action: 'return_to_group_chat',
      productId: route.origin.originProductId ?? route.productId,
      groupChatId: route.origin.groupChatId ?? null,
    };
  }
  return {
    action: 'close_report_stay_on_overview',
    productId: route?.productId ?? null,
  };
}

export function resolveBackFromProductOverview(
  route: ActiveProductRoute | null
): BackNavigationOutcome {
  if (route && route.origin.source === 'group_chat') {
    return {
      action: 'return_to_group_chat',
      productId: route.origin.originProductId ?? route.productId,
      groupChatId: route.origin.groupChatId ?? null,
    };
  }
  return {
    action: 'return_to_products_list',
  };
}

/**
 * Developer-only navigation diagnostic trace (never rendered in player-facing UI).
 */
export function logProductNavigationTrace(payload: {
  groupChatId: string | null;
  associatedProductId: string;
  clickedAction: 'business_report' | 'product_overview';
  requestedDestination: ProductNavigationDestination;
  resolved: ResolvedProductDeepLink;
  openedPanel: string;
}): void {
  const isDev =
    typeof import.meta !== 'undefined' &&
    Boolean((import.meta as unknown as { env?: { DEV?: boolean } }).env?.DEV);
  if (!isDev) return;
  console.debug('[ProductDeepLink]', {
    groupChatId: payload.groupChatId,
    associatedProductId: payload.associatedProductId,
    clickedAction: payload.clickedAction,
    requestedDestination: payload.requestedDestination,
    ok: payload.resolved.ok,
    resolvedProductId: payload.resolved.canonicalProductId,
    errorCode: payload.resolved.errorCode ?? null,
    openedPanel: payload.openedPanel,
  });
}
