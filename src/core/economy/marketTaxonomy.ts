import taxonomyRaw from '../../../game-data/markets/taxonomy.json';
import type { StudioIdeaCategory } from '../projects/ideaCatalog';
import type { MarketTaxonomySelection } from './types';

export interface TaxonomyNode {
  id: string;
  parentId: string | null;
  level: number;
  nodeType: 'genre' | 'subgenre' | 'domain' | 'vertical' | 'niche';
  labelEn: string;
  labelVi: string;
  compatibleCategories: StudioIdeaCategory[];
  baseIndustryId: string;
  marketShareWeight: number;
  aggregationMode: 'exclusive' | 'overlapping';
  pricingMultiplier: number;
  growthRateDelta: number;
  qualityExpectationDelta: number;
  sourceIds: string[];
}

export interface GameHybridTag {
  id: string;
  labelEn: string;
  labelVi: string;
  compatiblePrimaryGenres: string[];
  overlapFactor: number;
}

export interface GamePlatformSpec {
  id: string;
  labelEn: string;
  labelVi: string;
  revenueShare: number;
  storeFeePct: number;
  pricingMultiplier: number;
}

export interface GameFormatSpec {
  id: string;
  labelEn: string;
  labelVi: string;
  demandMult: number;
}

export interface GameMonetizationSpec {
  id: string;
  labelEn: string;
  labelVi: string;
  priceMult: number;
}

export interface GameAudienceSpec {
  id: string;
  labelEn: string;
  labelVi: string;
  shareWeight: number;
}

export interface RealEstateActivitySpec {
  id: string;
  labelEn: string;
  labelVi: string;
  priceMult: number;
  demandMult: number;
}

interface TaxonomyBundle {
  schemaVersion: number;
  taxonomyVersion: string;
  nodes: TaxonomyNode[];
  gameHybridTags: GameHybridTag[];
  gamePlatforms: GamePlatformSpec[];
  gameFormats: GameFormatSpec[];
  gameMonetizations: GameMonetizationSpec[];
  gameAudiences: GameAudienceSpec[];
  realEstateActivities: RealEstateActivitySpec[];
}

const TAXONOMY = taxonomyRaw as unknown as TaxonomyBundle;

export const MARKET_TAXONOMY_VERSION = TAXONOMY.taxonomyVersion;
export const TAXONOMY_NODES: readonly TaxonomyNode[] = TAXONOMY.nodes;
export const TAXONOMY_NODE_BY_ID: Record<string, TaxonomyNode> = Object.fromEntries(
  TAXONOMY.nodes.map((n) => [n.id, n])
);

export const GAME_HYBRID_TAGS: readonly GameHybridTag[] = TAXONOMY.gameHybridTags;
export const GAME_PLATFORMS: readonly GamePlatformSpec[] = TAXONOMY.gamePlatforms;
export const GAME_FORMATS: readonly GameFormatSpec[] = TAXONOMY.gameFormats;
export const GAME_MONETIZATIONS: readonly GameMonetizationSpec[] = TAXONOMY.gameMonetizations;
export const GAME_AUDIENCES: readonly GameAudienceSpec[] = TAXONOMY.gameAudiences;
export const REAL_ESTATE_ACTIVITIES: readonly RealEstateActivitySpec[] =
  TAXONOMY.realEstateActivities;

export function getTaxonomyNodeById(id: string | undefined): TaxonomyNode | null {
  if (!id) return null;
  return TAXONOMY_NODE_BY_ID[id] ?? null;
}

export function getRootDomainsForCategory(categoryId: StudioIdeaCategory): TaxonomyNode[] {
  return TAXONOMY.nodes.filter(
    (n) => n.parentId === null && n.compatibleCategories.includes(categoryId)
  );
}

export function getChildTaxonomyNodes(
  parentId: string | null,
  categoryId: StudioIdeaCategory
): TaxonomyNode[] {
  return TAXONOMY.nodes.filter(
    (n) => n.parentId === parentId && n.compatibleCategories.includes(categoryId)
  );
}

export function getTaxonomyPath(nodeId: string | undefined): TaxonomyNode[] {
  const path: TaxonomyNode[] = [];
  let cur = getTaxonomyNodeById(nodeId);
  const guard = new Set<string>();
  while (cur && !guard.has(cur.id)) {
    guard.add(cur.id);
    path.unshift(cur);
    cur = cur.parentId ? getTaxonomyNodeById(cur.parentId) : null;
  }
  return path;
}

export function getCompatibleHybridTags(primaryGenreId: string | undefined): GameHybridTag[] {
  if (!primaryGenreId) return [];
  return TAXONOMY.gameHybridTags.filter((t) =>
    t.compatiblePrimaryGenres.includes(primaryGenreId)
  );
}

export function searchTaxonomyNodesForCategory(
  categoryId: StudioIdeaCategory,
  query: string
): TaxonomyNode[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return TAXONOMY.nodes.filter(
    (n) =>
      n.compatibleCategories.includes(categoryId) &&
      (n.labelEn.toLowerCase().includes(q) || n.labelVi.toLowerCase().includes(q))
  );
}

export function validateTaxonomySelection(
  categoryId: StudioIdeaCategory,
  selection: MarketTaxonomySelection | undefined
): { valid: boolean; reason?: string } {
  if (!selection) return { valid: true };
  for (const id of [selection.domainId, selection.verticalId, selection.nicheId]) {
    if (!id) continue;
    const node = getTaxonomyNodeById(id);
    if (!node) return { valid: false, reason: `Unknown taxonomy node: ${id}` };
    if (!node.compatibleCategories.includes(categoryId)) {
      return {
        valid: false,
        reason: `Taxonomy node ${id} is incompatible with category ${categoryId}`,
      };
    }
  }
  return { valid: true };
}

export interface TaxonomyMarketModifiers {
  baseIndustryId: string;
  nicheShareMultiplier: number;
  pricingMultiplier: number;
  growthRateDelta: number;
  qualityExpectationDelta: number;
  pathEn: string;
  pathVi: string;
  scopedKey: string;
  sourceIds: string[];
}

/**
 * Resolves strict, non-double-counting market modifiers for any valid taxonomy selection.
 * Hybrid tags apply an overlapFactor (<= 1.0) so hybrid games never double-count parent market size.
 */
export function resolveTaxonomyMarketModifiers(
  categoryId: StudioIdeaCategory,
  selection: MarketTaxonomySelection | undefined
): TaxonomyMarketModifiers {
  const leafNode =
    getTaxonomyNodeById(selection?.nicheId) ??
    getTaxonomyNodeById(selection?.verticalId) ??
    getTaxonomyNodeById(selection?.domainId);

  if (!leafNode || !leafNode.compatibleCategories.includes(categoryId)) {
    return {
      baseIndustryId: categoryId === 'game' ? 'game_industry' : 'website_dev_services',
      nicheShareMultiplier: 1.0,
      pricingMultiplier: 1.0,
      growthRateDelta: 0,
      qualityExpectationDelta: 0,
      pathEn: '',
      pathVi: '',
      scopedKey: categoryId,
      sourceIds: [],
    };
  }

  const chain = getTaxonomyPath(leafNode.id);
  // Use the most specific (leaf) node's calibrated share directly instead of multiplying
  // parent × child × grandchild weights (which crushed deep niches down to 0.0005).
  let nicheShare = Math.max(0.05, Math.min(1.0, leafNode.marketShareWeight));
  let pricingMult = 1.0;
  let growthDelta = 0;
  let qualityDelta = 0;
  const sourceIds = new Set<string>();

  for (const node of chain) {
    pricingMult *= node.pricingMultiplier;
    growthDelta += node.growthRateDelta;
    qualityDelta += node.qualityExpectationDelta;
    for (const sid of node.sourceIds) sourceIds.add(sid);
  }

  const pathPartsEn = chain.map((n) => n.labelEn);
  const pathPartsVi = chain.map((n) => n.labelVi);
  const keyParts: string[] = [leafNode.id];

  // Game-specific orthogonal modifiers
  if (categoryId === 'game') {
    if (selection?.secondaryTagId) {
      const hybrid = TAXONOMY.gameHybridTags.find((h) => h.id === selection.secondaryTagId);
      if (hybrid) {
        nicheShare *= hybrid.overlapFactor;
        pathPartsEn.push(`+${hybrid.labelEn}`);
        pathPartsVi.push(`+${hybrid.labelVi}`);
        keyParts.push(hybrid.id);
      }
    }
    if (selection?.platformId) {
      const plat = TAXONOMY.gamePlatforms.find((p) => p.id === selection.platformId);
      if (plat) {
        nicheShare *= plat.revenueShare;
        pricingMult *= plat.pricingMultiplier;
        pathPartsEn.push(plat.labelEn);
        pathPartsVi.push(plat.labelVi);
        keyParts.push(plat.id);
      }
    }
    if (selection?.formatId) {
      const fmt = TAXONOMY.gameFormats.find((f) => f.id === selection.formatId);
      if (fmt) {
        nicheShare *= Math.min(1.25, fmt.demandMult);
        pathPartsEn.push(fmt.labelEn);
        pathPartsVi.push(fmt.labelVi);
        keyParts.push(fmt.id);
      }
    }
    if (selection?.monetizationId) {
      const mon = TAXONOMY.gameMonetizations.find((m) => m.id === selection.monetizationId);
      if (mon) {
        pricingMult *= mon.priceMult;
        pathPartsEn.push(mon.labelEn);
        pathPartsVi.push(mon.labelVi);
        keyParts.push(mon.id);
      }
    }
    if (selection?.audienceId) {
      const aud = TAXONOMY.gameAudiences.find((a) => a.id === selection.audienceId);
      if (aud) {
        nicheShare *= Math.max(0.25, aud.shareWeight);
        pathPartsEn.push(aud.labelEn);
        pathPartsVi.push(aud.labelVi);
        keyParts.push(aud.id);
      }
    }
  }

  // Real Estate orthogonal business activity
  if (selection?.activityId) {
    const act = TAXONOMY.realEstateActivities.find((a) => a.id === selection.activityId);
    if (act) {
      nicheShare *= Math.max(0.45, Math.min(1.2, act.demandMult));
      pricingMult *= act.priceMult;
      pathPartsEn.push(act.labelEn);
      pathPartsVi.push(act.labelVi);
      keyParts.push(act.id);
    }
  }

  // Realistic floors prevent narrow high-ticket B2B verticals or game subgenres from collapsing to dust.
  const minFloor = categoryId === 'game' ? 0.015 : 0.12;

  return {
    baseIndustryId: leafNode.baseIndustryId,
    nicheShareMultiplier: Math.max(minFloor, Math.min(1.0, nicheShare)),
    pricingMultiplier: Math.max(0.25, Math.min(3.5, pricingMult)),
    growthRateDelta: Math.max(-0.04, Math.min(0.1, growthDelta)),
    qualityExpectationDelta: qualityDelta,
    pathEn: pathPartsEn.join(' → '),
    pathVi: pathPartsVi.join(' → '),
    scopedKey: keyParts.join('__'),
    sourceIds: Array.from(sourceIds),
  };
}
