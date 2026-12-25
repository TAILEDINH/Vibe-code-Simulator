/**
 * Declarative JSON Mod Data Validator for Vibe Code Simulator.
 * Strictly validates structure, schema version, ID uniqueness, cross-references,
 * and economic value bounds WITHOUT executing any untrusted code or scripts.
 */

export const SUPPORTED_MOD_SCHEMA_VERSION = 1;

export interface ModValidationIssue {
  severity: 'error' | 'warning';
  section: string;
  id?: string;
  field?: string;
  message: string;
}

export interface ModValidationResult {
  valid: boolean;
  schemaVersion: number | null;
  issues: ModValidationIssue[];
}

export interface ModDataBundleInput {
  schemaVersion?: number;
  allowOverrides?: boolean;
  industries?: Array<Record<string, unknown>>;
  regions?: Array<Record<string, unknown>>;
  segments?: Array<Record<string, unknown>>;
  markets?: Array<Record<string, unknown>>;
  competitors?: Array<Record<string, unknown>>;
  newsTemplates?: Array<Record<string, unknown>>;
  banks?: Array<Record<string, unknown>>;
  jurisdictions?: Array<Record<string, unknown>>;
  models?: Array<Record<string, unknown>>;
  baseIds?: {
    industryIds?: Set<string>;
    regionIds?: Set<string>;
    segmentIds?: Set<string>;
    competitorIds?: Set<string>;
  };
}

function isNonEmptyString(v: unknown): v is string {
  return typeof v === 'string' && v.trim().length > 0;
}

function isFiniteNumber(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

function checkUniqueIds(
  section: string,
  items: Array<Record<string, unknown>> | undefined,
  issues: ModValidationIssue[],
  baseIds?: Set<string>,
  allowOverrides?: boolean
): Set<string> {
  const seen = new Set<string>();
  if (!items) return seen;
  for (const item of items) {
    if (!item || typeof item !== 'object') {
      issues.push({ severity: 'error', section, message: 'Entry must be a JSON object.' });
      continue;
    }
    const id = item.id;
    if (!isNonEmptyString(id)) {
      issues.push({ severity: 'error', section, field: 'id', message: 'Missing or invalid stable ID.' });
      continue;
    }
    if (seen.has(id)) {
      issues.push({ severity: 'error', section, id, field: 'id', message: `Duplicate ID "${id}".` });
      continue;
    }
    if (baseIds?.has(id) && !allowOverrides) {
      issues.push({
        severity: 'error',
        section,
        id,
        field: 'id',
        message: `Conflicting override for existing base ID "${id}" (allowOverrides is false).`,
      });
    }
    seen.add(id);
  }
  return seen;
}

export function validateModDataBundle(bundle: ModDataBundleInput): ModValidationResult {
  const issues: ModValidationIssue[] = [];

  if (!bundle || typeof bundle !== 'object') {
    return {
      valid: false,
      schemaVersion: null,
      issues: [{ severity: 'error', section: 'root', message: 'Mod bundle must be an object.' }],
    };
  }

  const schemaVersion = isFiniteNumber(bundle.schemaVersion) ? bundle.schemaVersion : null;
  if (schemaVersion !== SUPPORTED_MOD_SCHEMA_VERSION) {
    issues.push({
      severity: 'error',
      section: 'root',
      field: 'schemaVersion',
      message: `Unsupported schemaVersion "${String(bundle.schemaVersion)}". Expected ${SUPPORTED_MOD_SCHEMA_VERSION}.`,
    });
  }

  const industryIds = checkUniqueIds(
    'industries',
    bundle.industries,
    issues,
    bundle.baseIds?.industryIds,
    bundle.allowOverrides
  );
  const regionIds = checkUniqueIds(
    'regions',
    bundle.regions,
    issues,
    bundle.baseIds?.regionIds,
    bundle.allowOverrides
  );
  const segmentIds = checkUniqueIds(
    'segments',
    bundle.segments,
    issues,
    bundle.baseIds?.segmentIds,
    bundle.allowOverrides
  );
  const competitorIds = checkUniqueIds(
    'competitors',
    bundle.competitors,
    issues,
    bundle.baseIds?.competitorIds,
    bundle.allowOverrides
  );
  checkUniqueIds('newsTemplates', bundle.newsTemplates, issues);
  checkUniqueIds('banks', bundle.banks, issues);
  checkUniqueIds('jurisdictions', bundle.jurisdictions, issues);
  checkUniqueIds('models', bundle.models, issues);

  const allIndustryIds = new Set([...(bundle.baseIds?.industryIds ?? []), ...industryIds]);
  const allRegionIds = new Set([...(bundle.baseIds?.regionIds ?? []), ...regionIds]);
  const allSegmentIds = new Set([...(bundle.baseIds?.segmentIds ?? []), ...segmentIds]);
  const allCompetitorIds = new Set([...(bundle.baseIds?.competitorIds ?? []), ...competitorIds]);

  // Validate industries
  for (const ind of bundle.industries ?? []) {
    const id = isNonEmptyString(ind.id) ? ind.id : undefined;
    if (!isNonEmptyString(ind.nameEn)) {
      issues.push({ severity: 'error', section: 'industries', id, field: 'nameEn', message: 'Missing nameEn.' });
    }
    if (!isFiniteNumber(ind.baseWillingnessToPayUsd) || ind.baseWillingnessToPayUsd <= 0) {
      issues.push({
        severity: 'error',
        section: 'industries',
        id,
        field: 'baseWillingnessToPayUsd',
        message: 'Must be a positive finite number.',
      });
    }
    if (
      isFiniteNumber(ind.baseQualityExpectation) &&
      (ind.baseQualityExpectation < 0 || ind.baseQualityExpectation > 100)
    ) {
      issues.push({
        severity: 'error',
        section: 'industries',
        id,
        field: 'baseQualityExpectation',
        message: 'Must be between 0 and 100.',
      });
    }
  }

  // Validate regions
  for (const reg of bundle.regions ?? []) {
    const id = isNonEmptyString(reg.id) ? reg.id : undefined;
    if (!isFiniteNumber(reg.populationScale) || reg.populationScale <= 0) {
      issues.push({
        severity: 'error',
        section: 'regions',
        id,
        field: 'populationScale',
        message: 'populationScale must be > 0.',
      });
    }
    if (!isFiniteNumber(reg.purchasingPowerMult) || reg.purchasingPowerMult <= 0) {
      issues.push({
        severity: 'error',
        section: 'regions',
        id,
        field: 'purchasingPowerMult',
        message: 'purchasingPowerMult must be > 0.',
      });
    }
  }

  // Validate markets & cross-references
  const seenMarketKeys = new Set<string>();
  for (const m of bundle.markets ?? []) {
    const indId = m.industryId;
    const regId = m.regionId;
    const segId = m.segmentId;
    const key = `${String(indId)}::${String(regId)}::${String(segId)}`;
    if (seenMarketKeys.has(key)) {
      issues.push({ severity: 'error', section: 'markets', id: key, message: `Duplicate market cell "${key}".` });
    }
    seenMarketKeys.add(key);

    if (!isNonEmptyString(indId) || !allIndustryIds.has(indId)) {
      issues.push({ severity: 'error', section: 'markets', id: key, field: 'industryId', message: `Invalid industryId "${String(indId)}".` });
    }
    if (!isNonEmptyString(regId) || !allRegionIds.has(regId)) {
      issues.push({ severity: 'error', section: 'markets', id: key, field: 'regionId', message: `Invalid regionId "${String(regId)}".` });
    }
    if (!isNonEmptyString(segId) || !allSegmentIds.has(segId)) {
      issues.push({ severity: 'error', section: 'markets', id: key, field: 'segmentId', message: `Invalid segmentId "${String(segId)}".` });
    }
    if (!isFiniteNumber(m.totalPotentialCustomers) || m.totalPotentialCustomers <= 0) {
      issues.push({
        severity: 'error',
        section: 'markets',
        id: key,
        field: 'totalPotentialCustomers',
        message: 'totalPotentialCustomers must be > 0.',
      });
    }
    if (
      isFiniteNumber(m.maxCapacityBound) &&
      isFiniteNumber(m.totalPotentialCustomers) &&
      m.maxCapacityBound < m.totalPotentialCustomers
    ) {
      issues.push({
        severity: 'error',
        section: 'markets',
        id: key,
        field: 'maxCapacityBound',
        message: 'maxCapacityBound must be >= totalPotentialCustomers.',
      });
    }
    const shares = m.competitorInitialShares;
    if (shares && typeof shares === 'object') {
      let sum = 0;
      for (const [compId, share] of Object.entries(shares as Record<string, unknown>)) {
        if (!allCompetitorIds.has(compId)) {
          issues.push({
            severity: 'error',
            section: 'markets',
            id: key,
            field: 'competitorInitialShares',
            message: `Unknown competitorId "${compId}".`,
          });
        }
        if (!isFiniteNumber(share) || share < 0 || share > 1) {
          issues.push({
            severity: 'error',
            section: 'markets',
            id: key,
            field: 'competitorInitialShares',
            message: `Share for "${compId}" must be in [0, 1].`,
          });
        } else {
          sum += share;
        }
      }
      if (sum > 1) {
        issues.push({
          severity: 'error',
          section: 'markets',
          id: key,
          field: 'competitorInitialShares',
          message: `Combined competitor shares (${sum.toFixed(3)}) exceed 1.0.`,
        });
      }
    }
  }

  // Validate banks
  for (const b of bundle.banks ?? []) {
    const id = isNonEmptyString(b.id) ? b.id : undefined;
    if (!isFiniteNumber(b.lendingCapitalUsd) || b.lendingCapitalUsd <= 0) {
      issues.push({ severity: 'error', section: 'banks', id, field: 'lendingCapitalUsd', message: 'Must be > 0.' });
    }
    if (
      !isFiniteNumber(b.availablePoolUsd) ||
      b.availablePoolUsd < 0 ||
      (isFiniteNumber(b.lendingCapitalUsd) && b.availablePoolUsd > b.lendingCapitalUsd)
    ) {
      issues.push({
        severity: 'error',
        section: 'banks',
        id,
        field: 'availablePoolUsd',
        message: 'Must be in [0, lendingCapitalUsd].',
      });
    }
    if (!isFiniteNumber(b.maxLtvRatio) || b.maxLtvRatio <= 0 || b.maxLtvRatio > 0.95) {
      issues.push({
        severity: 'error',
        section: 'banks',
        id,
        field: 'maxLtvRatio',
        message: 'Must be in (0, 0.95].',
      });
    }
  }

  // Validate tax jurisdictions
  for (const j of bundle.jurisdictions ?? []) {
    const id = isNonEmptyString(j.id) ? j.id : undefined;
    const brackets = Array.isArray(j.brackets) ? (j.brackets as Array<Record<string, unknown>>) : [];
    if (brackets.length === 0) {
      issues.push({ severity: 'error', section: 'jurisdictions', id, field: 'brackets', message: 'At least one tax bracket is required.' });
    }
    let prevCap = -1;
    for (const br of brackets) {
      if (!isFiniteNumber(br.rate) || br.rate < 0 || br.rate > 0.9) {
        issues.push({ severity: 'error', section: 'jurisdictions', id, field: 'brackets.rate', message: 'Bracket rate must be in [0, 0.9].' });
      }
      if (br.upToUsd !== null) {
        if (!isFiniteNumber(br.upToUsd) || br.upToUsd <= prevCap) {
          issues.push({ severity: 'error', section: 'jurisdictions', id, field: 'brackets.upToUsd', message: 'Bracket thresholds must strictly increase.' });
        } else {
          prevCap = br.upToUsd;
        }
      }
    }
  }

  // Validate fictional models
  for (const mod of bundle.models ?? []) {
    const id = isNonEmptyString(mod.id) ? mod.id : undefined;
    if (!isNonEmptyString(mod.providerId)) {
      issues.push({ severity: 'error', section: 'models', id, field: 'providerId', message: 'Missing providerId.' });
    }
    if (!isFiniteNumber(mod.inputPricePer1M) || mod.inputPricePer1M < 0) {
      issues.push({ severity: 'error', section: 'models', id, field: 'inputPricePer1M', message: 'Must be >= 0.' });
    }
    if (!isFiniteNumber(mod.outputPricePer1M) || mod.outputPricePer1M < 0) {
      issues.push({ severity: 'error', section: 'models', id, field: 'outputPricePer1M', message: 'Must be >= 0.' });
    }
  }

  return {
    valid: !issues.some((i) => i.severity === 'error'),
    schemaVersion,
    issues,
  };
}
