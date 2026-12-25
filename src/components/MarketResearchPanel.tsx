import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  Gamepad2,
  Info,
  Lock,
  RefreshCw,
  Search,
  ShieldAlert,
  TrendingUp,
  Users,
  XCircle,
} from 'lucide-react';
import {
  CUSTOMER_SEGMENT_CATALOG,
  DEFAULT_GAME_COMPLEXITY_FACTORS,
  GAME_AUDIENCES,
  GAME_FORMATS,
  GAME_MONETIZATIONS,
  GAME_PLATFORMS,
  MARKET_DATA_SOURCE_BY_ID,
  REAL_ESTATE_ACTIVITIES,
  REGION_CATALOG,
  assessGameProjectComplexity,
  calculateResearchCostAndDuration,
  evaluateHardModeGate,
  getCategoryResearchTemplate,
  getChildTaxonomyNodes,
  getCompatibleHybridTags,
  getDifficultyProfile,
  getRegionScaleSpec,
  getRootDomainsForCategory,
  getTaxonomyPath,
  makeMarketId,
  meetsResearchDepthRequirement,
  resolveMarketResearchWorkflowState,
  resolveTaxonomyMarketModifiers,
  searchTaxonomyNodesForCategory,
  validateResearchReportIntegrity,
} from '../core/economy';
import type {
  GameComplexityAssessment,
  GameComplexityFactors,
  MarketResearchDepth,
  MarketResearchReport,
  MarketTaxonomySelection,
} from '../core/economy/types';
import type { StudioIdeaCategory } from '../core/projects/ideaCatalog';
import { formatCompactNumber, formatCurrency } from '../i18n/format';
import { isVietnameseLocale } from '../i18n/locales';
import type { GameState } from '../types/game';
import { ResearchReportCharts } from './ResearchReportCharts';

interface MarketResearchPanelProps {
  state: GameState;
  productCategoryId: StudioIdeaCategory | null;
  onStartResearch: (params: {
    productCategoryId: StudioIdeaCategory;
    industryId: string;
    regionId: string;
    segmentId: string;
    depth: MarketResearchDepth;
    taxonomySelection?: MarketTaxonomySelection;
    gameComplexity?: GameComplexityAssessment;
  }) => void;
  onCancelResearch?: (reportId: string) => void;
  onConfirmProductName?: (reportId: string, productName: string) => void;
  onProceedToSetup?: () => void;
  onScopeChange?: (scope: {
    productCategoryId: StudioIdeaCategory;
    marketId: string;
    taxonomyScopedKey?: string;
  }) => void;
  onSelectCategory?: (cat: StudioIdeaCategory) => void;
  availableCategories?: Array<{
    id: StudioIdeaCategory;
    labelEn: string;
    labelVi: string;
    accent: string;
    locked?: boolean;
  }>;
}

function SectionSourceBadges({
  sourceIds,
  onOpenSources,
  isVi,
}: {
  sourceIds?: string[];
  onOpenSources: () => void;
  isVi: boolean;
}) {
  if (!sourceIds || sourceIds.length === 0) return null;
  const first = MARKET_DATA_SOURCE_BY_ID[sourceIds[0]];
  if (!first) return null;
  return (
    <button
      type="button"
      className="btn btn-ghost btn-xs"
      style={{ fontSize: 10, padding: '1px 6px', color: 'var(--text-muted)' }}
      title={`${first.name} (${first.dataYear}) — ${first.organization}`}
      onClick={onOpenSources}
    >
      {isVi ? 'Nguồn' : 'Source'}: {first.organization.split('(')[0].trim()}, {first.dataYear}
      {sourceIds.length > 1 ? ` +${sourceIds.length - 1}` : ''}
    </button>
  );
}

export function MarketResearchPanel({
  state,
  productCategoryId,
  onStartResearch,
  onCancelResearch,
  onConfirmProductName,
  onProceedToSetup,
  onScopeChange,
  onSelectCategory,
  availableCategories = [],
}: MarketResearchPanelProps) {
  const isVi = isVietnameseLocale(state.locale);
  const diff = state.difficulty ?? 'normal';
  const profile = getDifficultyProfile(diff);
  const econ = state.economy;

  const activeCategory: StudioIdeaCategory = productCategoryId ?? 'website';
  const catTpl = getCategoryResearchTemplate(activeCategory);
  const isGame = activeCategory === 'game';

  const rootDomains = useMemo(() => getRootDomainsForCategory(activeCategory), [activeCategory]);
  const [domainId, setDomainId] = useState<string>(rootDomains[0]?.id ?? '');
  const verticalNodes = useMemo(
    () => (domainId ? getChildTaxonomyNodes(domainId, activeCategory) : []),
    [domainId, activeCategory]
  );
  const [verticalId, setVerticalId] = useState<string>('');
  const nicheNodes = useMemo(
    () => (verticalId ? getChildTaxonomyNodes(verticalId, activeCategory) : []),
    [verticalId, activeCategory]
  );
  const [nicheId, setNicheId] = useState<string>('');
  const [taxonomySearch, setTaxonomySearch] = useState('');

  // Game-specific orthogonal dimensions
  const [secondaryTagId, setSecondaryTagId] = useState<string>('');
  const [platformId, setPlatformId] = useState<string>('pc');
  const [formatId, setFormatId] = useState<string>('single_player');
  const [monetizationId, setMonetizationId] = useState<string>('premium');
  const [audienceId, setAudienceId] = useState<string>('midcore_players');
  const [complexityFactors, setComplexityFactors] = useState<GameComplexityFactors>(
    DEFAULT_GAME_COMPLEXITY_FACTORS
  );

  // Real Estate orthogonal business activity
  const [activityId, setActivityId] = useState<string>('re_act_property_mgmt');

  const [regionId, setRegionId] = useState(
    REGION_CATALOG.find((r) => r.id === 'international')?.id ??
      REGION_CATALOG[0]?.id ??
      'local_area'
  );
  const [segmentId, setSegmentId] = useState(
    CUSTOMER_SEGMENT_CATALOG.find((s) => s.id === 'small_businesses')?.id ??
      CUSTOMER_SEGMENT_CATALOG[0]?.id ??
      'small_businesses'
  );
  const [depth, setDepth] = useState<MarketResearchDepth>(profile.minResearchDepth);
  const [nameDraft, setNameDraft] = useState('');
  const [researchError, setResearchError] = useState<string | null>(null);
  const [showSources, setShowSources] = useState(false);

  // Hydrate taxonomy/region/segment from any persisted completed or in-progress report on category change
  // so reopening tabs or reloading the game NEVER hides a completed report!
  useEffect(() => {
    const catReports = (state.economy?.researchReports ?? []).filter(
      (r) => !r.productCategoryId || r.productCategoryId === activeCategory
    );
    const saved =
      catReports.find((r) => r.status === 'in_progress') ??
      catReports.find((r) => r.status === 'completed' && !r.needsReclassification) ??
      null;

    if (saved) {
      if (saved.taxonomySelection?.domainId) {
        setDomainId(saved.taxonomySelection.domainId);
        setVerticalId(saved.taxonomySelection.verticalId ?? '');
        setNicheId(saved.taxonomySelection.nicheId ?? '');
        if (saved.taxonomySelection.secondaryTagId) setSecondaryTagId(saved.taxonomySelection.secondaryTagId);
        if (saved.taxonomySelection.platformId) setPlatformId(saved.taxonomySelection.platformId);
        if (saved.taxonomySelection.formatId) setFormatId(saved.taxonomySelection.formatId);
        if (saved.taxonomySelection.monetizationId) setMonetizationId(saved.taxonomySelection.monetizationId);
        if (saved.taxonomySelection.audienceId) setAudienceId(saved.taxonomySelection.audienceId);
        if (saved.taxonomySelection.activityId) setActivityId(saved.taxonomySelection.activityId);
      } else {
        const nextRoots = getRootDomainsForCategory(activeCategory);
        const firstRoot = nextRoots[0]?.id ?? '';
        setDomainId(firstRoot);
        const nextVerts = firstRoot ? getChildTaxonomyNodes(firstRoot, activeCategory) : [];
        const firstVert = nextVerts[0]?.id ?? '';
        setVerticalId(firstVert);
        const nextNiches = firstVert ? getChildTaxonomyNodes(firstVert, activeCategory) : [];
        setNicheId(nextNiches[0]?.id ?? '');
      }
      setRegionId(saved.regionId);
      setSegmentId(saved.segmentId);
      setDepth(saved.depth);
      setResearchError(null);
      return;
    }

    const nextRoots = getRootDomainsForCategory(activeCategory);
    const firstRoot = nextRoots[0]?.id ?? '';
    setDomainId(firstRoot);
    const nextVerts = firstRoot ? getChildTaxonomyNodes(firstRoot, activeCategory) : [];
    const firstVert = nextVerts[0]?.id ?? '';
    setVerticalId(firstVert);
    const nextNiches = firstVert ? getChildTaxonomyNodes(firstVert, activeCategory) : [];
    setNicheId(nextNiches[0]?.id ?? '');
    setSecondaryTagId('');
    setTaxonomySearch('');
    setDepth(profile.minResearchDepth);
    setResearchError(null);
    if (activeCategory === 'game') {
      setSegmentId('individuals');
    }
  }, [activeCategory, profile.minResearchDepth]);

  const hybridTags = useMemo(
    () => (isGame ? getCompatibleHybridTags(domainId) : []),
    [isGame, domainId]
  );

  const searchMatches = useMemo(
    () => (taxonomySearch.trim() ? searchTaxonomyNodesForCategory(activeCategory, taxonomySearch).slice(0, 6) : []),
    [activeCategory, taxonomySearch]
  );

  const isRealEstate = domainId === 'dom_real_estate';

  const taxonomySelection: MarketTaxonomySelection = useMemo(
    () => ({
      domainId: domainId || undefined,
      verticalId: verticalId || undefined,
      nicheId: nicheId || undefined,
      ...(isGame
        ? {
            secondaryTagId: secondaryTagId || undefined,
            platformId,
            formatId,
            monetizationId,
            audienceId,
          }
        : {}),
      ...(isRealEstate ? { activityId } : {}),
    }),
    [
      domainId,
      verticalId,
      nicheId,
      isGame,
      secondaryTagId,
      platformId,
      formatId,
      monetizationId,
      audienceId,
      isRealEstate,
      activityId,
    ]
  );

  const taxMods = useMemo(
    () => resolveTaxonomyMarketModifiers(activeCategory, taxonomySelection),
    [activeCategory, taxonomySelection]
  );
  const industryId = taxMods.baseIndustryId;
  const gameComplexity = useMemo(
    () => (isGame ? assessGameProjectComplexity(complexityFactors) : undefined),
    [isGame, complexityFactors]
  );

  const marketId = makeMarketId(industryId, regionId, segmentId);

  useEffect(() => {
    if (productCategoryId && onScopeChange) {
      onScopeChange({
        productCategoryId,
        marketId,
        taxonomyScopedKey: taxMods.scopedKey,
      });
    }
  }, [productCategoryId, marketId, taxMods.scopedKey]);

  if (!productCategoryId) {
    return (
      <div
        className="card"
        data-testid="market-research-empty-category"
        data-workflow-state="category_selection"
        style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}
      >
        <div style={{ textAlign: 'center' }}>
          <Search size={24} color="var(--action-primary)" style={{ marginBottom: 6 }} />
          <div style={{ fontWeight: 800, fontSize: 15 }}>
            {isVi
              ? 'Chọn danh mục sản phẩm để bắt đầu Nghiên cứu Thị trường'
              : 'Select a product category to start Market Research'}
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
            {isVi
              ? 'Mỗi danh mục mở đúng hệ phân loại ngành, ngách và mô hình tài chính tương ứng.'
              : 'Each category loads its own verified market taxonomy, niches, and financial model.'}
          </div>
        </div>
        {availableCategories.length > 0 && onSelectCategory && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))',
              gap: 8,
            }}
          >
            {availableCategories.map((c) => (
              <button
                key={c.id}
                type="button"
                disabled={c.locked}
                data-testid={`research-quick-cat-${c.id}`}
                className="btn btn-outline btn-sm"
                style={{
                  borderLeft: `3px solid ${c.accent}`,
                  justifyContent: 'flex-start',
                  fontSize: 12,
                  padding: '8px 10px',
                  opacity: c.locked ? 0.5 : 1,
                }}
                onClick={() => onSelectCategory(c.id)}
              >
                {isVi ? c.labelVi : c.labelEn}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  const savedCategoryReports = (econ?.researchReports ?? []).filter(
    (r) =>
      r.status === 'completed' &&
      (!r.productCategoryId || r.productCategoryId === productCategoryId)
  );

  const loadSavedReport = (rep: MarketResearchReport) => {
    if (rep.taxonomySelection?.domainId) {
      setDomainId(rep.taxonomySelection.domainId);
      setVerticalId(rep.taxonomySelection.verticalId ?? '');
      setNicheId(rep.taxonomySelection.nicheId ?? '');
      if (rep.taxonomySelection.secondaryTagId !== undefined) setSecondaryTagId(rep.taxonomySelection.secondaryTagId ?? '');
      if (rep.taxonomySelection.platformId) setPlatformId(rep.taxonomySelection.platformId);
      if (rep.taxonomySelection.formatId) setFormatId(rep.taxonomySelection.formatId);
      if (rep.taxonomySelection.monetizationId) setMonetizationId(rep.taxonomySelection.monetizationId);
      if (rep.taxonomySelection.audienceId) setAudienceId(rep.taxonomySelection.audienceId);
      if (rep.taxonomySelection.activityId) setActivityId(rep.taxonomySelection.activityId);
    }
    setRegionId(rep.regionId);
    setSegmentId(rep.segmentId);
    setDepth(rep.depth);
  };

  const regScale = getRegionScaleSpec(regionId);
  const quote = calculateResearchCostAndDuration({
    industryId,
    regionId,
    segmentId,
    depth,
    difficulty: diff,
    economy: econ,
  });

  const matchingReports = (econ?.researchReports ?? []).filter(
    (r) =>
      r.marketId === marketId &&
      (!r.productCategoryId || r.productCategoryId === productCategoryId) &&
      (!r.taxonomyScopedKey || r.taxonomyScopedKey === taxMods.scopedKey)
  );
  const inProgress = matchingReports.find((r) => r.status === 'in_progress') ?? null;
  const failedReport = matchingReports.find((r) => r.status === 'failed') ?? null;
  const latestCompleted = matchingReports.find((r) => r.status === 'completed') ?? null;
  const completedValidation = latestCompleted
    ? validateResearchReportIntegrity(latestCompleted, diff, {
        productCategoryId,
        marketId,
        taxonomyScopedKey: taxMods.scopedKey,
      })
    : null;
  const scopeMismatch = Boolean(!inProgress && !latestCompleted && savedCategoryReports.length > 0);
  const latestCancelled =
    !inProgress && !latestCompleted && !failedReport
      ? matchingReports.find((r) => r.status === 'cancelled') ?? null
      : null;

  const meetsMin = latestCompleted
    ? meetsResearchDepthRequirement(latestCompleted.depth, diff)
    : false;
  const hardGate =
    diff === 'hard'
      ? evaluateHardModeGate(diff, state.academy, 'deep_research_interpretation')
      : null;
  const hardBlocked = Boolean(hardGate && !hardGate.allowed);
  const canAfford = state.money >= quote.costUsd;

  const activeClockTask = inProgress
    ? state.gameClock.scheduledActivities.find(
        (a) => a.type === 'research' && String(a.payload?.reportId ?? '') === inProgress.id
      )
    : null;
  const progressPct = activeClockTask ? Math.round(activeClockTask.progress * 100) : 12;

  const workflowState = resolveMarketResearchWorkflowState({
    productCategoryId,
    inProgressReport: inProgress,
    completedReport: latestCompleted,
    difficulty: diff,
    hasError: Boolean(researchError),
  });

  const stepIdx =
    workflowState === 'project_setup'
      ? 5
      : workflowState === 'product_naming'
      ? 4
      : workflowState === 'research_report'
      ? 3
      : workflowState === 'research_in_progress'
      ? 2
      : 1;

  const fo = latestCompleted?.financialOpportunity;
  const yrSuffix = isVi ? '/năm' : '/yr';
  const totalSpend = fo?.totalAnnualMarketSpendingUsd ?? latestCompleted?.tamAnnualValueUsd ?? 0;
  const serviceableSpend =
    fo?.serviceableAnnualSpendingUsd ?? latestCompleted?.samAnnualValueUsd ?? 0;
  const obtainableRev =
    fo?.obtainableAnnualRevenueUsd ?? latestCompleted?.somAnnualValueUsd ?? 0;
  const threeYearRev = fo?.threeYearObtainableRevenueUsd ?? obtainableRev * 3;
  const unservedSpend = latestCompleted
    ? Math.max(
        0,
        totalSpend -
          latestCompleted.competitorSummary.reduce(
            (s, c) => s + (c.estimatedAnnualRevenueUsd ?? 0),
            0
          )
      )
    : 0;

  return (
    <div
      className="card"
      data-testid="market-research-panel"
      data-workflow-state={workflowState}
      style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: 16 }}
    >
      {/* Workflow Step Strip */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', fontSize: 10 }}>
          {[
            { idx: 1, label: isVi ? '1. Phân loại' : '1. Scope' },
            { idx: 2, label: isVi ? '2. Đang chạy' : '2. Running' },
            { idx: 3, label: isVi ? '3. Báo cáo' : '3. Report' },
            { idx: 4, label: isVi ? '4. Đặt tên' : '4. Name' },
            { idx: 5, label: isVi ? '5. Mở khóa Setup' : '5. Unlocked' },
          ].map((s) => (
            <span
              key={s.idx}
              className={`pill ${s.idx === stepIdx ? 'pill-teal' : ''}`}
              style={{
                fontSize: 10,
                padding: '2px 8px',
                fontWeight: 700,
                opacity: s.idx <= stepIdx ? 1 : 0.5,
                background: s.idx < stepIdx ? 'var(--status-success-bg)' : undefined,
                color: s.idx < stepIdx ? 'var(--status-success-text)' : undefined,
              }}
            >
              {s.label}
            </span>
          ))}
        </div>

        {latestCompleted?.confirmedProductName ? (
          <span className="pill pill-teal" style={{ fontSize: 11, gap: 4 }}>
            <CheckCircle2 size={12} />
            {isVi ? 'Đã mở khóa Thiết lập Dự án' : 'Project Setup Unlocked'}
          </span>
        ) : meetsMin ? (
          <span className="pill pill-amber" style={{ fontSize: 11, gap: 4 }}>
            {isVi ? 'Đặt tên sản phẩm để mở khóa' : 'Name product to unlock Setup'}
          </span>
        ) : null}
      </div>

      {/* Category Header & Breadcrumb Path */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 800, fontSize: 15 }}>
            {isGame ? <Gamepad2 size={16} color="var(--action-primary)" /> : <Search size={15} color="var(--action-primary)" />}
            <span>{isVi ? catTpl.titleVi : catTpl.titleEn}</span>
            <span className="pill mono" style={{ fontSize: 10 }}>
              {isVi ? `Tối thiểu: ${profile.minResearchDepth}` : `Min: ${profile.minResearchDepth}`}
            </span>
          </div>
          <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
            {isVi ? regScale.scopeDescriptionVi : regScale.scopeDescriptionEn}
          </span>
        </div>

        {(taxMods.pathEn || taxMods.pathVi) && (
          <div
            data-testid="taxonomy-breadcrumb"
            style={{
              fontSize: 11,
              color: 'var(--text-secondary)',
              background: 'var(--surface-subtle)',
              padding: '5px 10px',
              borderRadius: 8,
              border: '1px solid var(--border-default)',
            }}
          >
            <strong>{isVi ? 'Phân loại:' : 'Path:'}</strong>{' '}
            {isVi ? taxMods.pathVi : taxMods.pathEn}
          </div>
        )}

        {/* Quick Taxonomy Search */}
        <div style={{ position: 'relative' }}>
          <input
            type="text"
            className="menu-text-input"
            data-testid="taxonomy-search-input"
            style={{ width: '100%', padding: '5px 9px', fontSize: 11.5 }}
            placeholder={
              isGame
                ? isVi
                  ? 'Tìm thể loại / tiểu thể loại game (VD: Tycoon, Extraction, RPG...)'
                  : 'Search game genres / subgenres (e.g. Tycoon, Extraction, RPG...)'
                : isVi
                ? 'Tìm ngành, phân khúc hoặc ngách hợp lệ...'
                : 'Search valid industry, vertical, or niche...'
            }
            value={taxonomySearch}
            onChange={(e) => setTaxonomySearch(e.target.value)}
          />
          {searchMatches.length > 0 && (
            <div
              className="inset-panel"
              style={{
                display: 'flex',
                gap: 5,
                flexWrap: 'wrap',
                marginTop: 4,
                padding: 6,
              }}
            >
              {searchMatches.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className="btn btn-outline btn-xs"
                  onClick={() => {
                    const chain = getTaxonomyPath(m.id);
                    const d = chain[0]?.id ?? '';
                    const v = chain[1]?.id ?? '';
                    const n = chain[2]?.id ?? '';
                    setDomainId(d);
                    setVerticalId(v);
                    setNicheId(n);
                    setTaxonomySearch('');
                  }}
                >
                  {isVi ? m.labelVi : m.labelEn}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Progressive Hierarchical Taxonomy Selectors */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))',
            gap: 8,
          }}
        >
          <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 11, color: 'var(--text-muted)' }}>
            <span>{isGame ? (isVi ? 'Thể loại chính (Primary Genre)' : 'Primary Genre') : (isVi ? 'Lĩnh vực / Ngành chính' : 'Market Domain / Industry')}</span>
            <select
              data-testid="taxonomy-domain-select"
              value={domainId}
              onChange={(e) => {
                const nextDomain = e.target.value;
                setDomainId(nextDomain);
                const nextVerts = getChildTaxonomyNodes(nextDomain, activeCategory);
                const firstVert = nextVerts[0]?.id ?? '';
                setVerticalId(firstVert);
                const nextNiches = firstVert ? getChildTaxonomyNodes(firstVert, activeCategory) : [];
                setNicheId(nextNiches[0]?.id ?? '');
                setSecondaryTagId('');
              }}
              className="menu-text-input"
              style={{ padding: '7px 9px', fontSize: 12 }}
            >
              {rootDomains.map((d) => (
                <option key={d.id} value={d.id}>
                  {isVi ? d.labelVi : d.labelEn}
                </option>
              ))}
            </select>
          </label>

          {verticalNodes.length > 0 && (
            <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 11, color: 'var(--text-muted)' }}>
              <span>
                {isGame
                  ? isVi ? 'Tiểu thể loại (Subgenre)' : 'Subgenre'
                  : isRealEstate
                  ? isVi ? 'Loại tài sản (Property Type)' : 'Property Type'
                  : isVi ? 'Nhánh dọc (Vertical)' : 'Vertical'}
              </span>
              <select
                data-testid="taxonomy-vertical-select"
                value={verticalId}
                onChange={(e) => {
                  const nextVert = e.target.value;
                  setVerticalId(nextVert);
                  const nextNiches = getChildTaxonomyNodes(nextVert, activeCategory);
                  setNicheId(nextNiches[0]?.id ?? '');
                }}
                className="menu-text-input"
                style={{ padding: '7px 9px', fontSize: 12 }}
              >
                {verticalNodes.map((v) => (
                  <option key={v.id} value={v.id}>
                    {isVi ? v.labelVi : v.labelEn}
                  </option>
                ))}
              </select>
            </label>
          )}

          {nicheNodes.length > 0 && (
            <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 11, color: 'var(--text-muted)' }}>
              <span>
                {isRealEstate
                  ? isVi ? 'Phân khúc tài sản (Submarket)' : 'Property Submarket'
                  : isVi ? 'Ngách thị trường (Niche)' : 'Market Niche'}
              </span>
              <select
                data-testid="taxonomy-niche-select"
                value={nicheId}
                onChange={(e) => setNicheId(e.target.value)}
                className="menu-text-input"
                style={{ padding: '7px 9px', fontSize: 12 }}
              >
                <option value="">{isVi ? '— Toàn bộ nhánh —' : '— Entire branch —'}</option>
                {nicheNodes.map((n) => (
                  <option key={n.id} value={n.id}>
                    {isVi ? n.labelVi : n.labelEn}
                  </option>
                ))}
              </select>
            </label>
          )}

          {isRealEstate && (
            <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 11, color: 'var(--text-muted)' }}>
              <span>{isVi ? 'Hoạt động kinh doanh BĐS' : 'Real Estate Activity'}</span>
              <select
                data-testid="re-activity-select"
                value={activityId}
                onChange={(e) => setActivityId(e.target.value)}
                className="menu-text-input"
                style={{ padding: '7px 9px', fontSize: 12 }}
              >
                {REAL_ESTATE_ACTIVITIES.map((a) => (
                  <option key={a.id} value={a.id}>
                    {isVi ? a.labelVi : a.labelEn}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>

        {/* Game Orthogonal Dimensions (Genre != Platform != Format != Monetization != Complexity) */}
        {isGame && (
          <div
            className="inset-panel"
            data-testid="game-dimensions-panel"
            style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 8 }}
          >
            {hybridTags.length > 0 && (
              <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 10.5, color: 'var(--text-muted)' }}>
                <span>{isVi ? 'Cơ chế lai (Hybrid Tag)' : 'Secondary / Hybrid'}</span>
                <select
                  data-testid="game-hybrid-select"
                  value={secondaryTagId}
                  onChange={(e) => setSecondaryTagId(e.target.value)}
                  className="menu-text-input"
                  style={{ padding: '5px 8px', fontSize: 11.5 }}
                >
                  <option value="">{isVi ? '— Không —' : '— None —'}</option>
                  {hybridTags.map((h) => (
                    <option key={h.id} value={h.id}>
                      {isVi ? h.labelVi : h.labelEn}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 10.5, color: 'var(--text-muted)' }}>
              <span>{isVi ? 'Nền tảng (Platform)' : 'Platform'}</span>
              <select
                data-testid="game-platform-select"
                value={platformId}
                onChange={(e) => setPlatformId(e.target.value)}
                className="menu-text-input"
                style={{ padding: '5px 8px', fontSize: 11.5 }}
              >
                {GAME_PLATFORMS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {isVi ? p.labelVi : p.labelEn}
                  </option>
                ))}
              </select>
            </label>

            <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 10.5, color: 'var(--text-muted)' }}>
              <span>{isVi ? 'Hình thức chơi (Format)' : 'Game Format'}</span>
              <select
                data-testid="game-format-select"
                value={formatId}
                onChange={(e) => setFormatId(e.target.value)}
                className="menu-text-input"
                style={{ padding: '5px 8px', fontSize: 11.5 }}
              >
                {GAME_FORMATS.map((f) => (
                  <option key={f.id} value={f.id}>
                    {isVi ? f.labelVi : f.labelEn}
                  </option>
                ))}
              </select>
            </label>

            <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 10.5, color: 'var(--text-muted)' }}>
              <span>{isVi ? 'Mô hình kiếm tiền' : 'Monetization'}</span>
              <select
                data-testid="game-monetization-select"
                value={monetizationId}
                onChange={(e) => setMonetizationId(e.target.value)}
                className="menu-text-input"
                style={{ padding: '5px 8px', fontSize: 11.5 }}
              >
                {GAME_MONETIZATIONS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {isVi ? m.labelVi : m.labelEn}
                  </option>
                ))}
              </select>
            </label>

            <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 10.5, color: 'var(--text-muted)' }}>
              <span>{isVi ? 'Đối tượng người chơi' : 'Target Audience'}</span>
              <select
                data-testid="game-audience-select"
                value={audienceId}
                onChange={(e) => setAudienceId(e.target.value)}
                className="menu-text-input"
                style={{ padding: '5px 8px', fontSize: 11.5 }}
              >
                {GAME_AUDIENCES.map((a) => (
                  <option key={a.id} value={a.id}>
                    {isVi ? a.labelVi : a.labelEn}
                  </option>
                ))}
              </select>
            </label>
          </div>
        )}

        {/* Independent Game Project Complexity Assessment */}
        {isGame && gameComplexity && (
          <div className="inset-panel" data-testid="game-complexity-panel" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
              <strong style={{ fontSize: 12 }}>
                {isVi ? 'Đánh giá Độ phức tạp Dự án Game' : 'Game Project Complexity Assessment'}{' '}
                <span className="pill pill-amber mono" style={{ fontSize: 10, marginLeft: 4 }}>
                  {isVi ? gameComplexity.labelVi : gameComplexity.labelEn} ({gameComplexity.score}/100)
                </span>
              </strong>
              <span style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
                {isVi
                  ? 'Chỉ ảnh hưởng chi phí & rủi ro sản xuất, KHÔNG làm tăng ảo quy mô thị trường.'
                  : 'Affects dev cost, time & risk ONLY — never inflates market size.'}
              </span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(125px, 1fr))', gap: 6 }}>
              <select
                className="menu-text-input"
                style={{ padding: '4px 7px', fontSize: 11 }}
                value={complexityFactors.visualDimension}
                onChange={(e) =>
                  setComplexityFactors((p) => ({
                    ...p,
                    visualDimension: e.target.value as GameComplexityFactors['visualDimension'],
                  }))
                }
              >
                <option value="2d">2D</option>
                <option value="2_5d">2.5D</option>
                <option value="3d">3D</option>
              </select>
              <select
                className="menu-text-input"
                style={{ padding: '4px 7px', fontSize: 11 }}
                value={complexityFactors.artScope}
                onChange={(e) =>
                  setComplexityFactors((p) => ({
                    ...p,
                    artScope: e.target.value as GameComplexityFactors['artScope'],
                  }))
                }
              >
                <option value="minimal">{isVi ? 'Đồ họa tối giản' : 'Minimal Art'}</option>
                <option value="stylized">{isVi ? 'Đồ họa Stylized' : 'Stylized Art'}</option>
                <option value="realistic">{isVi ? 'Đồ họa Thực tế (AAA)' : 'Realistic Art'}</option>
              </select>
              <select
                className="menu-text-input"
                style={{ padding: '4px 7px', fontSize: 11 }}
                value={complexityFactors.worldScale}
                onChange={(e) =>
                  setComplexityFactors((p) => ({
                    ...p,
                    worldScale: e.target.value as GameComplexityFactors['worldScale'],
                  }))
                }
              >
                <option value="small">{isVi ? 'Quy mô Nhỏ' : 'Small World'}</option>
                <option value="medium">{isVi ? 'Quy mô Vừa' : 'Medium World'}</option>
                <option value="large">{isVi ? 'Quy mô Lớn' : 'Large World'}</option>
                <option value="open_world">{isVi ? 'Thế giới mở' : 'Open World'}</option>
              </select>
              <select
                className="menu-text-input"
                style={{ padding: '4px 7px', fontSize: 11 }}
                value={complexityFactors.networking}
                onChange={(e) =>
                  setComplexityFactors((p) => ({
                    ...p,
                    networking: e.target.value as GameComplexityFactors['networking'],
                  }))
                }
              >
                <option value="offline">{isVi ? 'Ngoại tuyến' : 'Offline'}</option>
                <option value="coop">Co-op</option>
                <option value="realtime_mp">{isVi ? 'Multiplayer Thời gian thực' : 'Realtime MP'}</option>
                <option value="mmo">MMO</option>
              </select>
            </div>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', fontSize: 11, color: 'var(--text-secondary)' }}>
              <span>{isVi ? 'Thời gian dự kiến:' : 'Est. Time:'} <strong className="mono">{gameComplexity.estimatedDevWeeks}w</strong></span>
              <span>{isVi ? 'Chi phí SX:' : 'Est. Cost:'} <strong className="mono">{formatCurrency(gameComplexity.estimatedDevCostUsd, state.locale)}</strong></span>
              <span>{isVi ? 'Đội ngũ:' : 'Team:'} <strong className="mono">{gameComplexity.recommendedTeamSize}</strong></span>
              <span>{isVi ? 'Hạ tầng/tháng:' : 'Infra/mo:'} <strong className="mono">{formatCurrency(gameComplexity.infraMonthlyUsd, state.locale)}</strong></span>
              <span>{isVi ? 'Chuẩn chất lượng:' : 'Quality Bar:'} <strong className="mono">{gameComplexity.qualityBarRequired}/100</strong></span>
            </div>
          </div>
        )}

        {/* Region & Customer Segment */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 8 }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 11, color: 'var(--text-muted)' }}>
            <span>{isVi ? 'Khu vực địa lý' : 'Region / Geography'}</span>
            <select
              data-testid="research-region-select"
              value={regionId}
              onChange={(e) => setRegionId(e.target.value)}
              className="menu-text-input"
              style={{ padding: '7px 9px', fontSize: 12 }}
            >
              {REGION_CATALOG.map((reg) => (
                <option key={reg.id} value={reg.id}>
                  {isVi ? reg.nameVi : reg.nameEn}
                </option>
              ))}
            </select>
          </label>

          {!isGame && (
            <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 11, color: 'var(--text-muted)' }}>
              <span>{isVi ? 'Phân khúc khách hàng mục tiêu' : 'Target Customer Segment'}</span>
              <select
                data-testid="research-segment-select"
                value={segmentId}
                onChange={(e) => setSegmentId(e.target.value)}
                className="menu-text-input"
                style={{ padding: '7px 9px', fontSize: 12 }}
              >
                {CUSTOMER_SEGMENT_CATALOG.map((seg) => (
                  <option key={seg.id} value={seg.id}>
                    {isVi ? seg.nameVi : seg.nameEn}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>

        {/* Depth Selector + Run CTA */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{isVi ? 'Độ sâu:' : 'Depth:'}</span>
            {(['quick', 'standard', 'deep'] as const).map((d) => (
              <button
                key={d}
                type="button"
                data-testid={`research-depth-${d}`}
                className={`btn btn-xs ${depth === d ? 'btn-dev-primary' : 'btn-outline'}`}
                onClick={() => setDepth(d)}
              >
                {d === 'quick' ? (isVi ? 'Nhanh' : 'Quick') : d === 'standard' ? (isVi ? 'Chuẩn' : 'Standard') : isVi ? 'Sâu' : 'Deep'}
              </button>
            ))}
          </div>

          <button
            type="button"
            data-testid="start-market-research-btn"
            className="btn btn-primary btn-sm"
            disabled={Boolean(inProgress) || !canAfford || hardBlocked}
            onClick={() => {
              try {
                setResearchError(null);
                onStartResearch({
                  productCategoryId,
                  industryId,
                  regionId,
                  segmentId,
                  depth,
                  taxonomySelection,
                  gameComplexity,
                });
              } catch (err) {
                setResearchError(err instanceof Error ? err.message : String(err));
              }
            }}
          >
            <Search size={13} />
            <span>
              {latestCompleted ? (isVi ? 'Nghiên cứu lại' : 'Re-run Research') : isVi ? 'Chạy Nghiên cứu Thị trường' : 'Run Market Research'} ·{' '}
              {formatCurrency(quote.costUsd, state.locale)} · {quote.durationSimMinutes}m
            </span>
          </button>
        </div>
      </div>

      {/* Recoverable Error / Warnings */}
      {researchError && (
        <div className="inset-panel" data-testid="research-error-banner" style={{ fontSize: 12, color: 'var(--status-danger-text)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><AlertTriangle size={14} />{researchError}</span>
          <button type="button" className="btn btn-outline btn-xs" onClick={() => setResearchError(null)}>{isVi ? 'Đóng' : 'Dismiss'}</button>
        </div>
      )}
      {hardBlocked && (
        <div className="inset-panel" data-testid="research-hard-gate-warning" style={{ fontSize: 12, color: 'var(--status-danger-text)', display: 'flex', alignItems: 'center', gap: 6 }}>
          <Lock size={14} />
          <span>{isVi ? hardGate!.reasonVi : hardGate!.reasonEn}</span>
        </div>
      )}
      {!canAfford && !inProgress && (
        <div className="inset-panel" data-testid="research-insufficient-funds" style={{ fontSize: 12, color: 'var(--status-warning-text)', display: 'flex', alignItems: 'center', gap: 6 }}>
          <AlertTriangle size={14} />
          <span>{isVi ? `Không đủ ngân sách (cần ${formatCurrency(quote.costUsd, state.locale)}).` : `Insufficient funds (${formatCurrency(quote.costUsd, state.locale)} required).`}</span>
        </div>
      )}

      {/* In Progress */}
      {inProgress && (
        <div className="inset-panel" data-testid="research-in-progress" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 700 }}>
              <Clock size={13} />
              {isVi ? 'Đang thu thập dữ liệu thị trường theo GameClock...' : 'Gathering market data (GameClock)...'}
            </span>
            <span className="mono" style={{ fontWeight: 800 }}>{progressPct}%</span>
          </div>
          <div className="research-bar-track">
            <div className="research-bar-fill" style={{ width: `${progressPct}%`, background: 'var(--action-primary)' }} />
          </div>
          {onCancelResearch && (
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button type="button" className="btn btn-outline btn-xs" data-testid="cancel-market-research-btn" onClick={() => onCancelResearch(inProgress.id)}>
                <XCircle size={12} /> <span>{isVi ? 'Hủy nghiên cứu' : 'Cancel'}</span>
              </button>
            </div>
          )}
        </div>
      )}

      {latestCancelled && (
        <div className="inset-panel" data-testid="research-cancelled-notice" style={{ fontSize: 12, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
          <RefreshCw size={13} />
          <span>{isVi ? 'Nghiên cứu trước đã hủy. Bạn có thể chạy lại.' : 'Previous research was cancelled. You can re-run anytime.'}</span>
        </div>
      )}

      {/* Saved Reports Bar — Reopen persisted reports anytime without rerunning */}
      {savedCategoryReports.length > 0 && (
        <div className="saved-reports-bar" data-testid="saved-reports-bar">
          <span style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-muted)' }}>
            {isVi ? 'Báo cáo đã lưu:' : 'Saved Reports:'}
          </span>
          {savedCategoryReports.slice(0, 5).map((rep) => {
            const isCurrent = latestCompleted?.id === rep.id;
            const validCheck = validateResearchReportIntegrity(rep, diff);
            return (
              <button
                key={rep.id}
                type="button"
                className={`btn btn-xs ${isCurrent ? 'btn-dev-primary' : 'btn-outline'}`}
                style={{ fontSize: 10.5 }}
                onClick={() => loadSavedReport(rep)}
              >
                {rep.confirmedProductName || (isVi ? rep.taxonomyPathVi : rep.taxonomyPathEn) || rep.regionId}
                {validCheck.valid ? ' ✓' : ''}
              </button>
            );
          })}
        </div>
      )}

      {/* Scope Mismatch Notice */}
      {scopeMismatch && (
        <div
          className="inset-panel"
          data-testid="research-scope-mismatch"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 8,
            flexWrap: 'wrap',
            fontSize: 11.5,
            borderColor: 'var(--status-warning)',
            color: 'var(--status-warning-text)',
          }}
        >
          <span>
            {isVi
              ? 'Phạm vi thị trường vừa thay đổi — Thiết lập Dự án đang khóa cho đến khi hoàn thành nghiên cứu phạm vi mới.'
              : 'Market scope changed — Project Setup is locked until you research this scope or return to a saved report.'}
          </span>
          <button
            type="button"
            className="btn btn-outline btn-xs"
            onClick={() => loadSavedReport(savedCategoryReports[0])}
          >
            {isVi ? 'Mở lại báo cáo đã lưu' : 'Return to Saved Report'}
          </button>
        </div>
      )}

      {/* Failed Research Banner */}
      {(failedReport || (latestCompleted && completedValidation && !completedValidation.valid && !meetsMin)) && (
        <div
          className="inset-panel"
          data-testid="research-failed-banner"
          style={{
            fontSize: 11.5,
            color: 'var(--status-danger-text)',
            borderColor: 'var(--status-danger-border)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 8,
            flexWrap: 'wrap',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <AlertTriangle size={13} />
            {failedReport
              ? isVi ? failedReport.failureReasonVi : failedReport.failureReasonEn
              : isVi
              ? `Báo cáo chưa đạt yêu cầu độ sâu (${profile.minResearchDepth}) hoặc thiếu dữ liệu xác thực.`
              : `Report does not meet validation requirements (${profile.minResearchDepth} depth required).`}
          </span>
        </div>
      )}

      {/* Completed Report */}
      {latestCompleted && (
        <div data-testid="research-report-view" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {latestCompleted.needsReclassification && (
            <div className="inset-panel" style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--status-warning-text)', fontSize: 11.5 }}>
              <AlertTriangle size={13} />
              <span>
                {isVi
                  ? 'Báo cáo cũ dùng phân loại ngành chưa chính xác — hãy bấm "Nghiên cứu lại" để cập nhật theo hệ phân loại mới.'
                  : 'Legacy report uses an outdated classification — click "Re-run Research" to classify with the new taxonomy.'}
              </span>
            </div>
          )}
          {latestCompleted.stale && (
            <div className="inset-panel" style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--status-warning-text)', fontSize: 11.5 }}>
              <AlertTriangle size={13} />
              <span>{isVi ? latestCompleted.staleReasonVi : latestCompleted.staleReasonEn}</span>
            </div>
          )}

          {/* SECTION 1 — FINANCIAL OPPORTUNITY OVERVIEW */}
          <section style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <strong style={{ fontSize: 13.5, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <TrendingUp size={14} color="var(--action-primary)" />
                {isVi ? '1. Cơ hội Tài chính Thị trường' : '1. Financial Market Opportunity'}
                <SectionSourceBadges
                  sourceIds={latestCompleted.sectionCitations?.financial}
                  onOpenSources={() => setShowSources(true)}
                  isVi={isVi}
                />
              </strong>
              <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                {isVi
                  ? `Năm ${latestCompleted.referenceYear ?? 2025} · Tin cậy ${latestCompleted.confidencePct}% (±${latestCompleted.uncertaintyMarginPct ?? 8}%)`
                  : `Ref ${latestCompleted.referenceYear ?? 2025} · Confidence ${latestCompleted.confidencePct}% (±${latestCompleted.uncertaintyMarginPct ?? 8}%)`}
              </span>
            </div>

            <div className="research-hero-grid">
              <div className="research-hero-card" title="Conventional term: TAM (Total Addressable Market)">
                <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600 }}>
                  {isVi ? 'Tổng Chi tiêu Thị trường Hàng năm' : 'Total Annual Market Spending'}
                </span>
                <span className="mono" style={{ fontSize: 20, fontWeight: 800, color: 'var(--text-primary)' }}>
                  {formatCurrency(totalSpend, state.locale)}{yrSuffix}
                </span>
                <span style={{ fontSize: 10.5, color: 'var(--text-secondary)' }}>
                  {isVi ? `Đơn vị: ${latestCompleted.pricingUnitVi ?? 'gói'}` : `Unit: ${latestCompleted.pricingUnitEn ?? 'plan'}`}
                </span>
              </div>

              <div className="research-hero-card" title="Conventional term: SAM (Serviceable Addressable Market)">
                <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600 }}>
                  {isVi ? 'Chi tiêu Ngách Sản phẩm Phục vụ' : 'Annual Spending This Niche Can Serve'}
                </span>
                <span className="mono" style={{ fontSize: 20, fontWeight: 800, color: 'var(--accent-teal)' }}>
                  {formatCurrency(serviceableSpend, state.locale)}{yrSuffix}
                </span>
                <span style={{ fontSize: 10.5, color: 'var(--text-secondary)' }}>
                  {totalSpend > 0 ? `${Math.round((serviceableSpend / totalSpend) * 1000) / 10}%` : '0%'}{' '}
                  {isVi ? 'tổng chi tiêu' : 'of total market'}
                </span>
              </div>

              <div className="research-hero-card primary" title="Conventional term: SOM (estimate only, not guaranteed)">
                <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600 }}>
                  {isVi ? 'Doanh thu Hàng năm Ước tính' : 'Estimated Obtainable Revenue'}
                </span>
                <span className="mono" style={{ fontSize: 20, fontWeight: 800, color: 'var(--action-primary)' }}>
                  {formatCurrency(obtainableRev, state.locale)}{yrSuffix}
                </span>
                <span style={{ fontSize: 10.5, color: 'var(--text-secondary)' }}>
                  {isVi
                    ? `Tiềm năng 3 năm: ${formatCurrency(threeYearRev, state.locale)} (ước tính)`
                    : `3-year potential: ${formatCurrency(threeYearRev, state.locale)} (estimate)`}
                </span>
              </div>
            </div>

            {latestCompleted.industryEconomicOutputUsd && latestCompleted.industryEconomicOutputUsd > 0 && (
              <div style={{ fontSize: 11, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 5 }}>
                <Info size={12} />
                <span>
                  {isVi
                    ? `Bối cảnh toàn ngành: ~${formatCurrency(latestCompleted.industryEconomicOutputUsd, state.locale)}/năm — tách biệt với thị trường phần mềm ${formatCurrency(totalSpend, state.locale)}/năm.`
                    : `Context: Total industry economic output is ~${formatCurrency(latestCompleted.industryEconomicOutputUsd, state.locale)}/yr — distinct from the ${formatCurrency(totalSpend, state.locale)}/yr market above.`}
                </span>
              </div>
            )}
          </section>

          {/* 4-LAYER MARKET ECONOMICS & SANITY CHECK STRIP */}
          {latestCompleted.fourLayerEconomics && (
            <section
              data-testid="market-four-layers-strip"
              className="inset-panel"
              style={{ display: 'flex', flexDirection: 'column', gap: 8 }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                <strong style={{ fontSize: 12.5 }}>
                  {isVi ? '4 Lớp Kinh tế Thị trường (Phân khúc đã chọn)' : 'Four Economic Layers (Selected Segment)'}
                </strong>
                {latestCompleted.sanityDiagnostics && (
                  <span
                    className="pill"
                    style={{
                      fontSize: 10,
                      color: latestCompleted.sanityDiagnostics.valid ? '#10b981' : '#f59e0b',
                      background: latestCompleted.sanityDiagnostics.valid ? 'rgba(16,185,129,0.14)' : 'rgba(245,158,11,0.14)',
                    }}
                  >
                    {latestCompleted.sanityDiagnostics.valid
                      ? (isVi ? '✓ Kiểm định đơn vị hợp lệ' : '✓ Unit & Spend Validated')
                      : (isVi ? '⚠ Cần kiểm tra giả định' : '⚠ Check Assumptions')}
                  </span>
                )}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 8 }}>
                <div>
                  <div style={{ fontSize: 10, color: 'var(--ink-muted)' }}>{isVi ? '1. Tập người mua hợp lệ' : '1. Eligible Buyer Pool'}</div>
                  <div className="mono" style={{ fontSize: 14, fontWeight: 800 }}>
                    {formatCompactNumber(latestCompleted.fourLayerEconomics.eligibleBuyers, state.locale)}
                  </div>
                  <div style={{ fontSize: 9.5, color: 'var(--text-muted)' }}>
                    {isVi ? latestCompleted.fourLayerEconomics.buyerUnitLabelVi : latestCompleted.fourLayerEconomics.buyerUnitLabelEn}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: 10, color: 'var(--ink-muted)' }}>{isVi ? '2. Năng lực chi tiêu' : '2. Addressable Capacity'}</div>
                  <div className="mono" style={{ fontSize: 14, fontWeight: 800, color: '#06b6d4' }}>
                    {formatCurrency(latestCompleted.fourLayerEconomics.addressableSpendingCapacityAnnualUsd, state.locale)}{yrSuffix}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: 10, color: 'var(--ink-muted)' }}>{isVi ? '3. Chi tiêu thực tế' : '3. Actual Market Spending'}</div>
                  <div className="mono" style={{ fontSize: 14, fontWeight: 800, color: '#10b981' }}>
                    {formatCurrency(latestCompleted.fourLayerEconomics.actualMarketSpendingAnnualUsd, state.locale)}{yrSuffix}
                  </div>
                  <div style={{ fontSize: 9.5, color: 'var(--text-muted)' }}>
                    {isVi ? 'Thâm nhập:' : 'Penetration:'} {latestCompleted.fourLayerEconomics.marketPenetrationPct}%
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: 10, color: 'var(--ink-muted)' }}>{isVi ? '4. Dư địa còn lại' : '4. Remaining Capacity'}</div>
                  <div className="mono" style={{ fontSize: 14, fontWeight: 800, color: '#f59e0b' }}>
                    {formatCurrency(latestCompleted.fourLayerEconomics.remainingAddressableSpendingAnnualUsd, state.locale)}{yrSuffix}
                  </div>
                </div>
              </div>
              {latestCompleted.sanityDiagnostics && latestCompleted.sanityDiagnostics.flags.length > 0 && (
                <div style={{ fontSize: 10.5, color: '#f59e0b' }}>
                  {latestCompleted.sanityDiagnostics.flags.map((f, i) => (
                    <div key={i}>• {isVi ? f.messageVi : f.messageEn}</div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* SECTION 2 — MULTI-COHORT TABLE */}
          {latestCompleted.cohortBreakdowns && latestCompleted.cohortBreakdowns.length > 0 && (
            <section style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <strong style={{ fontSize: 13.5, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Users size={14} color="var(--accent-blue)" />
                {isVi ? '2. Ai đang chi tiền? (Theo Quy mô)' : '2. Who Spends the Money? (Cohorts)'}
                <SectionSourceBadges
                  sourceIds={latestCompleted.sectionCitations?.cohorts}
                  onOpenSources={() => setShowSources(true)}
                  isVi={isVi}
                />
              </strong>
              <div className="inset-panel" style={{ padding: 0, overflowX: 'auto' }}>
                <table className="research-cohort-table" data-testid="research-cohort-table">
                  <thead>
                    <tr>
                      <th>{isVi ? 'Nhóm khách hàng' : 'Customer Segment'}</th>
                      <th className="num">{isVi ? 'Người mua' : 'Buyers'}</th>
                      <th>{isVi ? 'Đơn vị mua' : 'Unit'}</th>
                      <th className="num">{isVi ? 'Người dùng / Ghế' : 'Users / Seats'}</th>
                      <th className="num">{isVi ? 'TB / năm' : 'Avg / Yr'}</th>
                      <th className="num">{isVi ? 'Tổng Chi tiêu / năm' : 'Annual Spend'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {latestCompleted.cohortBreakdowns.map((c) => {
                      const buyerCount = c.buyerOrganizations + c.individualBuyers;
                      const buyerUnit = c.individualBuyers > 0 ? (isVi ? 'cá nhân' : 'indiv.') : (isVi ? 'tổ chức' : 'orgs');
                      return (
                        <tr key={c.cohortId} className={c.isSelectedSegment ? 'selected-cohort' : ''}>
                          <td>
                            <strong>{isVi ? c.labelVi : c.labelEn}</strong>{' '}
                            <span style={{ color: 'var(--text-muted)', fontSize: 10 }}>({c.staffRange})</span>
                          </td>
                          <td className="num mono">{formatCompactNumber(buyerCount, state.locale)} {buyerUnit}</td>
                          <td style={{ color: 'var(--text-secondary)' }}>{isVi ? c.purchasingUnitVi : c.purchasingUnitEn}</td>
                          <td className="num mono">{formatCompactNumber(c.eligibleUsers, state.locale)} / {formatCompactNumber(c.expectedPaidSeats, state.locale)}</td>
                          <td className="num mono">{formatCurrency(c.avgAnnualSpendPerBuyerUsd, state.locale)}</td>
                          <td className="num mono" style={{ fontWeight: 800 }}>{formatCurrency(c.annualMarketSpendingUsd, state.locale)} ({c.shareOfSpendingPct}%)</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* SECTION 3 — DEMAND & GROWTH */}
          {fo && (
            <section className="inset-panel" style={{ fontSize: 12, lineHeight: 1.45 }}>
              <strong className="mono">{formatCompactNumber(fo.activeIntentBuyerCount, state.locale)}</strong>{' '}
              {isVi ? fo.activeIntentBuyerUnitVi : fo.activeIntentBuyerUnitEn}.{' '}
              {isVi ? 'Ngân sách:' : 'Budget:'}{' '}
              <strong className="mono">{formatCurrency(fo.activeDemandAnnualSpendingUsd, state.locale)}{yrSuffix}</strong> ·{' '}
              {isVi ? 'Tăng trưởng:' : 'Growth:'}{' '}
              <strong className="mono" style={{ color: 'var(--status-success-text)' }}>+{fo.annualGrowthRatePct}%{yrSuffix}</strong>
            </section>
          )}

          {/* SECTION 4 — COMPETITION */}
          <section style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <strong style={{ fontSize: 13.5, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <BarChart3 size={14} color="var(--status-error)" />
              {isVi ? '4. Đối thủ & Thị phần Chưa phục vụ' : '4. Competition & Unserved Market'}
              <SectionSourceBadges
                sourceIds={latestCompleted.sectionCitations?.competition}
                onOpenSources={() => setShowSources(true)}
                isVi={isVi}
              />
            </strong>
            <div className="inset-panel" style={{ padding: 0, overflowX: 'auto' }}>
              <table className="research-cohort-table" data-testid="research-competitor-table">
                <thead>
                  <tr>
                    <th>{isVi ? 'Đối thủ' : 'Competitor'}</th>
                    <th className="num">{isVi ? 'Khách (%)' : 'Customers (%)'}</th>
                    <th className="num">{isVi ? 'Doanh thu/năm (%)' : 'Est. Rev/yr (%)'}</th>
                    <th className="num">{isVi ? 'Giá' : 'Price'}</th>
                    <th className="num">{isVi ? 'CL' : 'Q'}</th>
                  </tr>
                </thead>
                <tbody>
                  {latestCompleted.competitorSummary.map((comp) => (
                    <tr key={comp.competitorId}>
                      <td><strong>{comp.name}</strong></td>
                      <td className="num mono">{formatCompactNumber(comp.customers, state.locale)} ({Math.round(comp.customerShare * 100)}%)</td>
                      <td className="num mono" style={{ fontWeight: 700 }}>{formatCurrency(comp.estimatedAnnualRevenueUsd ?? 0, state.locale)} ({Math.round(comp.revenueShare * 100)}%)</td>
                      <td className="num mono">{formatCurrency(comp.pricingUsd, state.locale)}</td>
                      <td className="num mono">{comp.productQuality}/100</td>
                    </tr>
                  ))}
                  <tr className="selected-cohort">
                    <td><strong>{isVi ? 'Chưa phục vụ' : 'Unserved Pool'}</strong></td>
                    <td className="num mono">{formatCompactNumber(latestCompleted.unservedCustomers ?? 0, state.locale)}</td>
                    <td className="num mono" style={{ fontWeight: 800, color: 'var(--action-primary)' }}>{formatCurrency(unservedSpend, state.locale)}{yrSuffix}</td>
                    <td className="num">—</td>
                    <td className="num">—</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <ResearchReportCharts report={latestCompleted} locale={state.locale} isVi={isVi} />

          {/* SOURCES & METHODOLOGY */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
            <div className="inset-panel" style={{ fontSize: 11.5 }}>
              <div style={{ fontWeight: 800, marginBottom: 4, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <ShieldAlert size={13} color="var(--status-warning-text)" />
                {isVi ? 'Rào cản & Yêu cầu' : 'Barriers & Requirements'}
              </div>
              <ul style={{ margin: 0, paddingLeft: 16, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                {(isVi ? latestCompleted.barriersVi : latestCompleted.barriersEn).slice(0, 3).map((b, i) => <li key={i}>{b}</li>)}
              </ul>
            </div>
            {fo && (
              <div className="inset-panel" style={{ fontSize: 11.5 }}>
                <div style={{ fontWeight: 800, marginBottom: 4 }}>{isVi ? 'Giả định & Phương pháp' : 'Assumptions'}</div>
                <p style={{ margin: 0, color: 'var(--text-secondary)', lineHeight: 1.45 }}>{isVi ? fo.assumptionsVi : fo.assumptionsEn}</p>
              </div>
            )}
          </div>

          {latestCompleted.dataSources && latestCompleted.dataSources.length > 0 && (
            <div className="inset-panel" style={{ fontSize: 11 }}>
              <button
                type="button"
                className="btn btn-ghost btn-xs"
                style={{ width: '100%', justifyContent: 'space-between', padding: '2px 0' }}
                onClick={() => setShowSources((v) => !v)}
              >
                <span style={{ fontWeight: 700 }}>
                  {isVi
                    ? `Nguồn Dữ liệu & Trích dẫn (${latestCompleted.dataSources.length})`
                    : `Data Sources & Citations (${latestCompleted.dataSources.length})`}
                </span>
                {showSources ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
              </button>
              {showSources && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 8 }}>
                  {latestCompleted.dataSources.map((src) => (
                    <div key={src.id} style={{ borderTop: '1px solid var(--border-default)', paddingTop: 6, display: 'flex', flexDirection: 'column', gap: 2 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                        <strong>{src.name} ({src.dataYear})</strong>
                        <span className="pill" style={{ fontSize: 9.5 }}>
                          {src.dataType === 'official_statistics' ? (isVi ? 'Thống kê chính thức' : 'Official Stats') : src.dataType === 'industry_report' ? (isVi ? 'Báo cáo ngành' : 'Industry Report') : isVi ? 'Ước tính tham khảo' : 'Documented Proxy'}
                        </span>
                      </div>
                      <span style={{ color: 'var(--text-secondary)' }}>{src.organization} · {src.geography} · {src.methodology}</span>
                      <a href={src.url} target="_blank" rel="noreferrer" style={{ color: 'var(--action-primary)', display: 'inline-flex', alignItems: 'center', gap: 3, fontSize: 10.5 }}>
                        {src.url} <ExternalLink size={10} />
                      </a>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Product Naming */}
          {meetsMin && onConfirmProductName && (
            <div className="inset-panel" data-testid="research-product-naming" style={{ display: 'flex', flexDirection: 'column', gap: 8, borderColor: 'var(--action-primary)' }}>
              <strong style={{ fontSize: 13 }}>
                {latestCompleted.confirmedProductName
                  ? isVi ? `Tên sản phẩm: ${latestCompleted.confirmedProductName}` : `Confirmed Product Name: ${latestCompleted.confirmedProductName}`
                  : isVi ? 'Đặt tên sản phẩm để mở khóa tab Thiết lập Dự án' : 'Name your product to unlock Project Setup'}
              </strong>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <input
                  type="text"
                  data-testid="research-product-name-input"
                  className="menu-text-input"
                  style={{ flex: 1, minWidth: 200, padding: '7px 10px', fontSize: 12.5 }}
                  placeholder={isVi ? 'VD: NovaTycoon Studio...' : 'e.g. NovaTycoon Studio...'}
                  value={nameDraft || latestCompleted.confirmedProductName || ''}
                  onChange={(e) => setNameDraft(e.target.value)}
                />
                <button
                  type="button"
                  data-testid="confirm-research-product-name-btn"
                  className="btn btn-primary btn-sm"
                  disabled={!(nameDraft.trim() || latestCompleted.confirmedProductName?.trim())}
                  onClick={() => {
                    const finalName = nameDraft.trim() || latestCompleted.confirmedProductName?.trim() || '';
                    if (finalName) onConfirmProductName(latestCompleted.id, finalName);
                  }}
                >
                  {isVi ? 'Xác nhận tên' : 'Confirm Name'}
                </button>
                {latestCompleted.confirmedProductName && onProceedToSetup && (
                  <button type="button" data-testid="proceed-to-project-setup-btn" className="btn btn-dev-primary btn-sm" onClick={onProceedToSetup}>
                    <span>{isVi ? 'Sang Thiết lập Dự án' : 'Continue to Project Setup'}</span>
                    <ArrowRight size={13} />
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
