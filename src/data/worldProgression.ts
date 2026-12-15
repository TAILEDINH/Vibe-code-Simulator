import { BALANCE } from '../config/balance';
import { computeVirtualOfficeBonuses } from '../core/office/officeBuilder';
import {
  ActiveSpaceMode,
  GameState,
  SkillId,
  StudioTier,
  VirtualStudioStageId,
  WorldStageId,
} from '../types/game';

export interface WorldStagePrerequisites {
  prevStage?: WorldStageId;
  minReputation: number;
  minShippedProducts: number;
  minDailyRevenue: number;
  minSkillsAtLevel?: { count: number; level: number };
  minTotalSkillLevels?: number;
}

export interface WorldStageSpec {
  id: WorldStageId;
  mapSceneId: string;
  index: number;
  nameVi: string;
  nameEn: string;
  subtitleVi: string;
  subtitleEn: string;
  descriptionVi: string;
  descriptionEn: string;
  unlockCost: number;
  weeklyRent: number;
  maxConcurrentProjects: number;
  bonusAccountSlots: number;
  hostingCostMultiplier: number;
  reworkReductionPct: number;
  revenueMultiplier: number;
  legacyStudioTier: StudioTier;
  unlockedFeaturesVi: string[];
  unlockedFeaturesEn: string[];
  limitationsVi: string[];
  limitationsEn: string[];
  prerequisites: WorldStagePrerequisites;
}

export const WORLD_STAGE_ORDER: WorldStageId[] = [
  'stage_0_rented_room',
  'stage_1_improved_workspace',
  'stage_2_small_shared_office',
  'stage_3_startup_studio',
  'stage_4_multi_department_office',
  'stage_5_ai_ops_facility',
  'stage_6_multi_floor_center',
  'stage_7_ai_factory_campus',
];

export const WORLD_STAGES: WorldStageSpec[] = [
  {
    id: 'stage_0_rented_room',
    mapSceneId: 'physical_stage_0_rented_room',
    index: 0,
    nameVi: 'Giai đoạn 0 — Phòng Trọ Nhỏ',
    nameEn: 'Stage 0 — Tiny Rented Room',
    subtitleVi: '1 bàn làm việc cũ • PC đơn • Không máy chủ & phòng ban',
    subtitleEn: 'Single modest desk • Old PC • No server room or departments',
    descriptionVi:
      'Bạn bắt đầu từ một căn phòng trọ chật hẹp chỉ đủ đặt 1 chiếc bàn gỗ, máy tính cũ, ghế đơn và vài thùng đồ cá nhân.',
    descriptionEn:
      'Start from nothing in a cramped rented bedroom with one basic desk, an old monitor, a simple chair, and limited storage.',
    unlockCost: 0,
    weeklyRent: BALANCE.weeklyExpenses.rent,
    maxConcurrentProjects: 2,
    bonusAccountSlots: 0,
    hostingCostMultiplier: 1.0,
    reworkReductionPct: 0,
    revenueMultiplier: 1.0,
    legacyStudioTier: 'struggling_indie',
    unlockedFeaturesVi: ['1 bàn làm việc đơn', 'Máy tính cơ bản', 'Góc tự học'],
    unlockedFeaturesEn: ['1 basic workstation', 'Entry PC', 'Personal study space'],
    limitationsVi: ['Không gian cực hẹp', 'Chưa có phòng ban', 'Chưa có máy chủ riêng'],
    limitationsEn: ['Cramped space', 'No dedicated departments', 'No local server infra'],
    prerequisites: {
      minReputation: 0,
      minShippedProducts: 0,
      minDailyRevenue: 0,
    },
  },
  {
    id: 'stage_1_improved_workspace',
    mapSceneId: 'physical_stage_1_improved_workspace',
    index: 1,
    nameVi: 'Giai đoạn 1 — Góc Làm Việc Cải Tiến',
    nameEn: 'Stage 1 — Improved Workspace',
    subtitleVi: 'Bàn rộng hơn • PC nâng cấp • Bảng ghi chú & Mạng ổn định',
    subtitleEn: 'Better workstation • Upgraded PC • Notice board & better internet',
    descriptionVi:
      'Sắp xếp lại phòng trọ gọn gàng với bàn rộng hơn, thiết bị mạng tốt hơn, giá để đồ và bảng ghim theo dõi công việc.',
    descriptionEn:
      'Upgrade your rented space with a larger desk, faster computer, structured storage, notice board, and reliable networking.',
    unlockCost: 450,
    weeklyRent: 80,
    maxConcurrentProjects: 3,
    bonusAccountSlots: 1,
    hostingCostMultiplier: 0.96,
    reworkReductionPct: 0.04,
    revenueMultiplier: 1.04,
    legacyStudioTier: 'freelance_dev',
    unlockedFeaturesVi: ['+1 Slot Tài khoản AI', 'Tối đa 3 dự án song song', '-4% Chi phí Hosting'],
    unlockedFeaturesEn: ['+1 AI Account Slot', 'Up to 3 concurrent projects', '-4% Hosting cost'],
    limitationsVi: ['Vẫn ở không gian cá nhân', 'Chưa đủ chỗ cho phòng họp'],
    limitationsEn: ['Still single-founder room', 'No team meeting zone yet'],
    prerequisites: {
      prevStage: 'stage_0_rented_room',
      minReputation: 4,
      minShippedProducts: 0,
      minDailyRevenue: 0,
      minTotalSkillLevels: 8,
    },
  },
  {
    id: 'stage_2_small_shared_office',
    mapSceneId: 'physical_stage_2_small_shared_office',
    index: 2,
    nameVi: 'Giai đoạn 2 — Văn Phòng Chung Nhỏ',
    nameEn: 'Stage 2 — Small Shared Office',
    subtitleVi: 'Thêm bàn làm việc • Khu họp nhỏ • Khu nhóm đầu tiên',
    subtitleEn: 'Additional workstations • Small meeting corner • Collaboration hub',
    descriptionVi:
      'Thuê chỗ trong văn phòng chia sẻ: mở khóa thêm chỗ ngồi cộng tác, bàn họp nhỏ và khu lưu trữ dùng chung.',
    descriptionEn:
      'Move into a cozy shared office adding collaborator desks, a compact meeting table, and structured storage.',
    unlockCost: 1_100,
    weeklyRent: 115,
    maxConcurrentProjects: 4,
    bonusAccountSlots: 2,
    hostingCostMultiplier: 0.92,
    reworkReductionPct: 0.08,
    revenueMultiplier: 1.08,
    legacyStudioTier: 'indie_maker',
    unlockedFeaturesVi: ['+2 Slot Tài khoản AI', 'Tối đa 4 dự án', '+8% Doanh thu sản phẩm'],
    unlockedFeaturesEn: ['+2 AI Account Slots', 'Up to 4 projects', '+8% Product revenue'],
    limitationsVi: ['Chia sẻ mặt bằng', 'Hạ tầng máy chủ còn hạn chế'],
    limitationsEn: ['Shared floor plan', 'Limited dedicated server infra'],
    prerequisites: {
      prevStage: 'stage_1_improved_workspace',
      minReputation: 10,
      minShippedProducts: 1,
      minDailyRevenue: 15,
      minSkillsAtLevel: { count: 2, level: 4 },
    },
  },
  {
    id: 'stage_3_startup_studio',
    mapSceneId: 'physical_stage_3_startup_studio',
    index: 3,
    nameVi: 'Giai đoạn 3 — Studio Khởi Nghiệp Độc Lập',
    nameEn: 'Stage 3 — Independent Startup Studio',
    subtitleVi: 'Mặt bằng riêng • Phòng họp • Bàn Dev chuyên biệt & Server cục bộ',
    subtitleEn: 'Independent office • Meeting room • Dedicated dev desks & local rack',
    descriptionVi:
      'Chuyển sang studio độc lập hoàn toàn với các khu làm việc tách biệt, phòng họp riêng và tủ mạng/server cục bộ đầu tiên.',
    descriptionEn:
      'Lease an independent studio with separated work zones, meeting lounge, dedicated dev desks, and initial local infra.',
    unlockCost: 2_400,
    weeklyRent: 170,
    maxConcurrentProjects: 6,
    bonusAccountSlots: 3,
    hostingCostMultiplier: 0.88,
    reworkReductionPct: 0.12,
    revenueMultiplier: 1.15,
    legacyStudioTier: 'micro_studio',
    unlockedFeaturesVi: ['+3 Slot Tài khoản', '6 dự án song song', '+15% Doanh thu & -12% Rework'],
    unlockedFeaturesEn: ['+3 Account Slots', '6 concurrent projects', '+15% Revenue & -12% Rework'],
    limitationsVi: ['Chưa chia các phòng ban chuyên trách riêng biệt'],
    limitationsEn: ['Departments still operate inside one unified studio'],
    prerequisites: {
      prevStage: 'stage_2_small_shared_office',
      minReputation: 18,
      minShippedProducts: 2,
      minDailyRevenue: 40,
      minSkillsAtLevel: { count: 3, level: 6 },
    },
  },
  {
    id: 'stage_4_multi_department_office',
    mapSceneId: 'physical_stage_4_multi_department_office',
    index: 4,
    nameVi: 'Giai đoạn 4 — Văn Phòng Đa Phòng Ban',
    nameEn: 'Stage 4 — Multi-Department Office',
    subtitleVi: '6 Khu chuyên trách: Design, Engineering, AI, Marketing, Business, QA',
    subtitleEn: 'Dedicated zones: Product/Design, Engineering, AI, Marketing, Analytics & QA',
    descriptionVi:
      'Công ty vận hành như một tổ chức thực thụ với từng phân khu chuyên môn rõ rệt cho Thiết kế, Kỹ thuật, AI Agents, Marketing và QA.',
    descriptionEn:
      'Become a structured multi-department organization with dedicated zones for Product & Design, Engineering, AI, Marketing, Business & QA.',
    unlockCost: 5_500,
    weeklyRent: 260,
    maxConcurrentProjects: 8,
    bonusAccountSlots: 4,
    hostingCostMultiplier: 0.84,
    reworkReductionPct: 0.16,
    revenueMultiplier: 1.24,
    legacyStudioTier: 'micro_studio',
    unlockedFeaturesVi: ['6 Phòng ban chuyên môn', '+4 Slot Tài khoản', '+24% Hiệu suất doanh thu'],
    unlockedFeaturesEn: ['6 Specialized Departments', '+4 Account Slots', '+24% Revenue Multiplier'],
    limitationsVi: ['Cần đầu tư phòng Server & Lab nghiên cứu chuyên sâu ở giai đoạn kế'],
    limitationsEn: ['Requires dedicated Server Room & Research Lab next'],
    prerequisites: {
      prevStage: 'stage_3_startup_studio',
      minReputation: 30,
      minShippedProducts: 4,
      minDailyRevenue: 110,
      minSkillsAtLevel: { count: 4, level: 9 },
    },
  },
  {
    id: 'stage_5_ai_ops_facility',
    mapSceneId: 'physical_stage_5_ai_ops_facility',
    index: 5,
    nameVi: 'Giai đoạn 5 — Cơ Sở Vận Hành AI Chuyên Sâu',
    nameEn: 'Stage 5 — Advanced AI Operations Facility',
    subtitleVi: 'Phòng Server riêng • Lab QA Chuyên biệt • Phòng Nghiên cứu AI',
    subtitleEn: 'Dedicated Server Room • Testing Environment • AI Research Lab',
    descriptionVi:
      'Bổ sung phòng máy chủ tách biệt làm mát chuẩn công nghiệp, môi trường QA tự động và phòng Nghiên cứu tối ưu mô hình/lưu lượng.',
    descriptionEn:
      'Build out specialized compute infrastructure: dedicated Server Room, Testing Bench, Research Lab, and high-throughput networking.',
    unlockCost: 11_500,
    weeklyRent: 420,
    maxConcurrentProjects: 12,
    bonusAccountSlots: 6,
    hostingCostMultiplier: 0.76,
    reworkReductionPct: 0.22,
    revenueMultiplier: 1.35,
    legacyStudioTier: 'micro_studio',
    unlockedFeaturesVi: ['+6 Slot Tài khoản', '-24% Chi phí Hosting', 'Tối đa 12 dự án song song'],
    unlockedFeaturesEn: ['+6 Account Slots', '-24% Hosting Cost', 'Up to 12 concurrent projects'],
    limitationsVi: ['Mặt bằng 1 tầng bắt đầu chạm trần cho đội ngũ lớn'],
    limitationsEn: ['Single-floor layout nears capacity for large-scale parallel teams'],
    prerequisites: {
      prevStage: 'stage_4_multi_department_office',
      minReputation: 45,
      minShippedProducts: 6,
      minDailyRevenue: 240,
      minSkillsAtLevel: { count: 4, level: 13 },
    },
  },
  {
    id: 'stage_6_multi_floor_center',
    mapSceneId: 'physical_stage_6_multi_floor_center',
    index: 6,
    nameVi: 'Giai đoạn 6 — Trung Tâm Phát Triển AI Nhiều Tầng',
    nameEn: 'Stage 6 — Multi-Floor AI Development Center',
    subtitleVi: 'Tầng lửng Điều hành • Khu R&D chuyên biệt • Tải đồng thời cao',
    subtitleEn: 'Multi-floor decks • Specialized R&D wings • High-concurrency facility',
    descriptionVi:
      'Mở rộng không gian theo chiều cao với tầng điều hành phía trên, mở rộng cụm R&D và năng lực chạy đồng thời nhiều dự án quy mô lớn.',
    descriptionEn:
      'Expand vertically with an upper mezzanine operational floor, specialized R&D teams, and high-concurrency project pipelines.',
    unlockCost: 24_000,
    weeklyRent: 680,
    maxConcurrentProjects: 16,
    bonusAccountSlots: 8,
    hostingCostMultiplier: 0.68,
    reworkReductionPct: 0.28,
    revenueMultiplier: 1.48,
    legacyStudioTier: 'micro_studio',
    unlockedFeaturesVi: ['+8 Slot Tài khoản', '16 Dự án song song', '+48% Doanh thu & -28% Rework'],
    unlockedFeaturesEn: ['+8 Account Slots', '16 Concurrent Projects', '+48% Revenue & -28% Rework'],
    limitationsVi: ['Chuẩn bị bước cuối lên Tổ hợp Vibe Studio Campus'],
    limitationsEn: ['One milestone away from the full Vibe Studio Campus'],
    prerequisites: {
      prevStage: 'stage_5_ai_ops_facility',
      minReputation: 65,
      minShippedProducts: 9,
      minDailyRevenue: 480,
      minSkillsAtLevel: { count: 5, level: 18 },
    },
  },
  {
    id: 'stage_7_ai_factory_campus',
    mapSceneId: 'physical_stage_7_ai_factory_campus',
    index: 7,
    nameVi: 'Giai đoạn 7 — Tổ Hợp Vibe Studio Campus',
    nameEn: 'Stage 7 — Vibe Studio Campus',
    subtitleVi: 'Khuôn viên Vibe Studio hoàn chỉnh • Cụm Compute • Vận hành đa sản phẩm',
    subtitleEn: 'Full Vibe Studio Campus • Compute Infrastructure • Large-scale Multi-Product Ops',
    descriptionVi:
      'Đạt đỉnh cao quy mô Vibe Studio: khuôn viên độc lập với trung tâm dữ liệu, đa phòng ban chuyên sâu, đội Agent công suất cao và danh mục sản phẩm toàn cầu.',
    descriptionEn:
      'The complete Vibe Studio milestone: expansive campus infrastructure, dedicated compute clusters, full departments, and large-scale multi-product operations.',
    unlockCost: 48_000,
    weeklyRent: 1_050,
    maxConcurrentProjects: 24,
    bonusAccountSlots: 12,
    hostingCostMultiplier: 0.6,
    reworkReductionPct: 0.35,
    revenueMultiplier: 1.65,
    legacyStudioTier: 'micro_studio',
    unlockedFeaturesVi: ['+12 Slot Tài khoản', '24 Dự án song song', '-40% Hosting & +65% Doanh thu'],
    unlockedFeaturesEn: ['+12 Account Slots', '24 Concurrent Projects', '-40% Hosting & +65% Revenue'],
    limitationsVi: ['Đã mở khóa toàn bộ quy mô Vibe Studio Campus!'],
    limitationsEn: ['Maximum Vibe Studio Campus scale unlocked!'],
    prerequisites: {
      prevStage: 'stage_6_multi_floor_center',
      minReputation: 85,
      minShippedProducts: 12,
      minDailyRevenue: 850,
      minSkillsAtLevel: { count: 5, level: 24 },
    },
  },
];

export const WORLD_STAGES_BY_ID: Record<WorldStageId, WorldStageSpec> =
  Object.fromEntries(WORLD_STAGES.map((s) => [s.id, s])) as Record<
    WorldStageId,
    WorldStageSpec
  >;

export function getWorldStageSpec(stageId?: WorldStageId | null): WorldStageSpec {
  return (stageId && WORLD_STAGES_BY_ID[stageId]) || WORLD_STAGES[0];
}

export function getNextWorldStage(stageId?: WorldStageId | null): WorldStageSpec | null {
  const cur = getWorldStageSpec(stageId);
  return WORLD_STAGES.find((s) => s.index === cur.index + 1) ?? null;
}

export function inferWorldStageFromLegacySave(
  studioTier: StudioTier | undefined,
  ownedUpgrades: string[]
): WorldStageId {
  if (studioTier === 'micro_studio' || ownedUpgrades.includes('micro_studio')) {
    return 'stage_3_startup_studio';
  }
  if (studioTier === 'indie_maker' || ownedUpgrades.length >= 3) {
    return 'stage_2_small_shared_office';
  }
  if (studioTier === 'freelance_dev' || ownedUpgrades.length >= 1) {
    return 'stage_1_improved_workspace';
  }
  return 'stage_0_rented_room';
}

export function getShippedProductCount(state: GameState): number {
  return Math.max(
    state.publishedProducts.length,
    (state.productRegistry ?? []).length
  );
}

export function getTotalDailyRevenue(state: GameState): number {
  const legacyRev = state.publishedProducts.reduce(
    (sum, p) => sum + p.dailyRevenue,
    0
  );
  const registryRev = (state.productRegistry ?? []).reduce(
    (sum, p) => sum + (p.businessMetrics?.dailyRevenue ?? 0),
    0
  );
  return Math.round((legacyRev + registryRev) * 100) / 100;
}

export function evaluateWorldStageUnlock(
  state: GameState,
  targetStageId: WorldStageId
): {
  canUnlock: boolean;
  alreadyUnlocked: boolean;
  unmetReasonsVi: string[];
  unmetReasonsEn: string[];
} {
  const curSpec = getWorldStageSpec(state.worldStage);
  const targetSpec = getWorldStageSpec(targetStageId);
  if (curSpec.index >= targetSpec.index) {
    return {
      canUnlock: false,
      alreadyUnlocked: true,
      unmetReasonsVi: [],
      unmetReasonsEn: [],
    };
  }

  const unmetVi: string[] = [];
  const unmetEn: string[] = [];
  const p = targetSpec.prerequisites;

  if (p.prevStage && curSpec.index !== getWorldStageSpec(p.prevStage).index) {
    const prevName = getWorldStageSpec(p.prevStage);
    unmetVi.push(`Cần đạt ${prevName.nameVi} trước`);
    unmetEn.push(`Requires ${prevName.nameEn} first`);
  }
  if (state.money < targetSpec.unlockCost) {
    unmetVi.push(`Cần $${targetSpec.unlockCost} (hiện có $${Math.floor(state.money)})`);
    unmetEn.push(`Requires $${targetSpec.unlockCost} (have $${Math.floor(state.money)})`);
  }
  if (state.reputation < p.minReputation) {
    unmetVi.push(`Cần Danh tiếng ${p.minReputation} (hiện có ${state.reputation})`);
    unmetEn.push(`Requires Reputation ${p.minReputation} (have ${state.reputation})`);
  }
  const shipped = getShippedProductCount(state);
  if (shipped < p.minShippedProducts) {
    unmetVi.push(`Cần ${p.minShippedProducts} sản phẩm đã phát hành (hiện có ${shipped})`);
    unmetEn.push(`Requires ${p.minShippedProducts} shipped products (have ${shipped})`);
  }
  const dailyRev = getTotalDailyRevenue(state);
  if (p.minDailyRevenue > 0 && dailyRev < p.minDailyRevenue) {
    unmetVi.push(`Cần doanh thu định kỳ $${p.minDailyRevenue}/ngày (hiện có $${dailyRev.toFixed(1)})`);
    unmetEn.push(`Requires $${p.minDailyRevenue}/day recurring revenue (have $${dailyRev.toFixed(1)})`);
  }
  if (p.minTotalSkillLevels) {
    const totalLv = (Object.keys(state.skills) as SkillId[]).reduce(
      (s, k) => s + state.skills[k].level,
      0
    );
    if (totalLv < p.minTotalSkillLevels) {
      unmetVi.push(`Cần tổng cấp kỹ năng >= ${p.minTotalSkillLevels} (hiện có ${totalLv})`);
      unmetEn.push(`Requires combined skill levels >= ${p.minTotalSkillLevels} (have ${totalLv})`);
    }
  }
  if (p.minSkillsAtLevel) {
    const qualifying = (Object.keys(state.skills) as SkillId[]).filter(
      (k) => state.skills[k].level >= p.minSkillsAtLevel!.level
    ).length;
    if (qualifying < p.minSkillsAtLevel.count) {
      unmetVi.push(
        `Cần ${p.minSkillsAtLevel.count} kỹ năng đạt Lv.${p.minSkillsAtLevel.level} (hiện có ${qualifying})`
      );
      unmetEn.push(
        `Requires ${p.minSkillsAtLevel.count} skills at Lv.${p.minSkillsAtLevel.level} (have ${qualifying})`
      );
    }
  }

  return {
    canUnlock: unmetVi.length === 0,
    alreadyUnlocked: false,
    unmetReasonsVi: unmetVi,
    unmetReasonsEn: unmetEn,
  };
}

export function getWorldGameplayBonuses(state: GameState): {
  stageSpec: WorldStageSpec;
  maxConcurrentProjects: number;
  bonusAccountSlots: number;
  hostingCostMultiplier: number;
  reworkReductionPct: number;
  revenueMultiplier: number;
  qaDefectMultiplier: number;
  tokenEfficiencyBonus: number;
  weeklyRent: number;
} {
  const stageSpec = getWorldStageSpec(state.worldStage);
  const owned = state.ownedUpgrades;

  let maxConcurrentProjects = stageSpec.maxConcurrentProjects;
  let hostingCostMultiplier = stageSpec.hostingCostMultiplier;
  let reworkReductionPct = stageSpec.reworkReductionPct;
  let revenueMultiplier = stageSpec.revenueMultiplier;
  let qaDefectMultiplier = owned.includes('qa_sandbox') ? 0.75 : 1.0;
  let tokenEfficiencyBonus = owned.includes('prompt_playbook') ? 0.08 : 0;

  if (owned.includes('cloud_autoscaler')) hostingCostMultiplier *= 0.75;
  if (owned.includes('ergonomic_workstation')) maxConcurrentProjects += 1;
  if (owned.includes('fiber_gateway')) reworkReductionPct += 0.03;
  if (owned.includes('design_system_suite')) reworkReductionPct += 0.05;
  if (owned.includes('ci_cd_pipeline')) qaDefectMultiplier *= 0.85;
  if (owned.includes('analytics_telemetry')) revenueMultiplier *= 1.08;
  if (owned.includes('dedicated_qa_lab')) qaDefectMultiplier *= 0.78;
  if (owned.includes('local_inference_rack')) tokenEfficiencyBonus += 0.08;
  if (owned.includes('multi_region_mesh')) {
    hostingCostMultiplier *= 0.82;
    revenueMultiplier *= 1.1;
  }
  if (owned.includes('ai_safety_eval_lab')) {
    qaDefectMultiplier *= 0.8;
    reworkReductionPct += 0.06;
  }
  if (owned.includes('autonomous_compute_cluster')) {
    maxConcurrentProjects += 4;
    tokenEfficiencyBonus += 0.1;
  }

  const officeBonuses = computeVirtualOfficeBonuses(state.virtualOffice);
  maxConcurrentProjects += officeBonuses.maxConcurrentBonus;
  reworkReductionPct += officeBonuses.reworkReductionPct / 100;
  revenueMultiplier *= 1 + officeBonuses.revenueBonusPct / 100;
  tokenEfficiencyBonus += officeBonuses.quotaEfficiencyPct / 100;

  return {
    stageSpec,
    maxConcurrentProjects,
    bonusAccountSlots: stageSpec.bonusAccountSlots,
    hostingCostMultiplier: Math.max(0.35, Math.round(hostingCostMultiplier * 100) / 100),
    reworkReductionPct: Math.min(0.55, Math.round(reworkReductionPct * 100) / 100),
    revenueMultiplier: Math.round(revenueMultiplier * 100) / 100,
    qaDefectMultiplier: Math.max(0.35, Math.round(qaDefectMultiplier * 100) / 100),
    tokenEfficiencyBonus: Math.min(0.35, Math.round(tokenEfficiencyBonus * 100) / 100),
    weeklyRent: stageSpec.weeklyRent,
  };
}

// ===========================================================================
// VIRTUAL STUDIO PROGRESSION (SEPARATE AI ORGANIZATION DIGITAL WORKSPACE)
// ===========================================================================

export interface VirtualDepartmentSpec {
  id: 'command' | 'development' | 'design' | 'research' | 'marketing' | 'business' | 'operations';
  nameVi: string;
  nameEn: string;
  accentHex: string;
  managerRole: string;
}

export interface VirtualStudioStagePrerequisites {
  prevStage?: VirtualStudioStageId;
  minPhysicalStageIndex: number;
  minActiveAccounts: number;
  minShippedProducts: number;
  minReputation: number;
  minAiSkillLevel: number;
}

export interface VirtualStudioStageSpec {
  id: VirtualStudioStageId;
  mapSceneId: string;
  index: number;
  nameVi: string;
  nameEn: string;
  subtitleVi: string;
  subtitleEn: string;
  descriptionVi: string;
  descriptionEn: string;
  unlockCost: number;
  departments: VirtualDepartmentSpec[];
  hierarchyLabelVi: string;
  hierarchyLabelEn: string;
  prerequisites: VirtualStudioStagePrerequisites;
}

export const VIRTUAL_DEPARTMENTS_CATALOG: Record<
  VirtualDepartmentSpec['id'],
  VirtualDepartmentSpec
> = {
  command: {
    id: 'command',
    nameVi: 'Trung tâm Chỉ huy Founder',
    nameEn: 'Founder Central Command',
    accentHex: '#0f172a',
    managerRole: 'Founder / Orchestrator Lead',
  },
  development: {
    id: 'development',
    nameVi: 'Phòng Kỹ thuật (Development)',
    nameEn: 'Development Dept',
    accentHex: '#2563eb',
    managerRole: 'Tech Lead Agent',
  },
  design: {
    id: 'design',
    nameVi: 'Phòng Thiết kế (Design)',
    nameEn: 'Design Dept',
    accentHex: '#7c3aed',
    managerRole: 'UI/UX Design Lead',
  },
  research: {
    id: 'research',
    nameVi: 'Phòng Nghiên cứu (Research & AI)',
    nameEn: 'Research & AI Lab',
    accentHex: '#0d9488',
    managerRole: 'Research & Prompt Lead',
  },
  marketing: {
    id: 'marketing',
    nameVi: 'Phòng Tiếp thị & Nội dung',
    nameEn: 'Marketing & Growth',
    accentHex: '#ea580c',
    managerRole: 'Growth Lead Agent',
  },
  business: {
    id: 'business',
    nameVi: 'Phòng Kinh doanh & Chiến lược',
    nameEn: 'Business & Strategy',
    accentHex: '#d97706',
    managerRole: 'Business Lead Agent',
  },
  operations: {
    id: 'operations',
    nameVi: 'Phòng Vận hành & QA',
    nameEn: 'Operations & QA',
    accentHex: '#16a34a',
    managerRole: 'Operations & QA Manager',
  },
};

export const VIRTUAL_STUDIO_STAGE_ORDER: VirtualStudioStageId[] = [
  'virtual_stage_0_command_pod',
  'virtual_stage_1_specialized_pods',
  'virtual_stage_2_shared_virtual_office',
  'virtual_stage_3_departmental_hq',
];

export const VIRTUAL_STUDIO_STAGES: VirtualStudioStageSpec[] = [
  {
    id: 'virtual_stage_0_command_pod',
    mapSceneId: 'virtual_stage_0_command_pod',
    index: 0,
    nameVi: 'Xưởng Ảo 0 — Cụm Điều Phối Thu Gọn',
    nameEn: 'Virtual Stage 0 — Compact Command Workspace',
    subtitleVi: '1 Điểm Chỉ huy Founder • Tổng quan Tổ chức • 2 Trạm Agent gọn',
    subtitleEn: 'Central Founder Console • Org Overview • 2 Compact Agent Workspaces',
    descriptionVi:
      'Không gian số tối giản của riêng bạn để thử nghiệm AI đầu tiên: 1 trạm chỉ huy trung tâm và bảng điều phối gọn nhẹ — tách biệt hoàn toàn với phòng trọ thật.',
    descriptionEn:
      'A focused compact digital command space separate from your physical rented bedroom: central Founder console, overview board, and minimal starter agent slots.',
    unlockCost: 0,
    departments: [VIRTUAL_DEPARTMENTS_CATALOG.command],
    hierarchyLabelVi: 'Founder -> Cụm Chỉ huy Đơn -> Agent Thực thi',
    hierarchyLabelEn: 'Founder -> Single Command Pod -> Worker Agent',
    prerequisites: {
      minPhysicalStageIndex: 0,
      minActiveAccounts: 0,
      minShippedProducts: 0,
      minReputation: 0,
      minAiSkillLevel: 1,
    },
  },
  {
    id: 'virtual_stage_1_specialized_pods',
    mapSceneId: 'virtual_stage_1_specialized_pods',
    index: 1,
    nameVi: 'Xưởng Ảo 1 — Không Gian Chuyên Biệt',
    nameEn: 'Virtual Stage 1 — Specialized Virtual Workspaces',
    subtitleVi: 'Tách phân khu Phát triển (Xanh dương), Thiết kế (Tím) & Nghiên cứu (Xanh ngọc)',
    subtitleEn: 'Dedicated Development (Blue), Design (Violet) & Research (Teal) Pods',
    descriptionVi:
      'Khi đã có tài khoản AI đầu tiên, tổ chức ảo tách thành 3 phân khu chuyên môn hóa có màu sắc, thiết bị và luồng truyền lệnh rõ ràng.',
    descriptionEn:
      'Organize your virtual AI teams into distinct Development (blue), Design (violet), and Research (teal) workspace pods connected to Founder Command.',
    unlockCost: 120,
    departments: [
      VIRTUAL_DEPARTMENTS_CATALOG.command,
      VIRTUAL_DEPARTMENTS_CATALOG.development,
      VIRTUAL_DEPARTMENTS_CATALOG.design,
      VIRTUAL_DEPARTMENTS_CATALOG.research,
    ],
    hierarchyLabelVi: 'Founder -> Command Console -> 3 Nhóm Chuyên biệt (Dev / Design / Research)',
    hierarchyLabelEn: 'Founder -> Command Console -> 3 Specialized Teams (Dev / Design / Research)',
    prerequisites: {
      prevStage: 'virtual_stage_0_command_pod',
      minPhysicalStageIndex: 0,
      minActiveAccounts: 1,
      minShippedProducts: 0,
      minReputation: 3,
      minAiSkillLevel: 2,
    },
  },
  {
    id: 'virtual_stage_2_shared_virtual_office',
    mapSceneId: 'virtual_stage_2_shared_virtual_office',
    index: 2,
    nameVi: 'Xưởng Ảo 2 — Văn Phòng Số Cộng Tác & Kiểm Thử',
    nameEn: 'Virtual Stage 2 — Shared Virtual Office & QA Floor',
    subtitleVi: 'Quảng trường Cộng tác • Khu Dev/Design/Research • Khu Quản trị & QA',
    subtitleEn: 'Central Collaboration Plaza • Specialized Zones • QA & Management Area',
    descriptionVi:
      'Nâng cấp lên văn phòng ảo mở với khu cộng tác trung tâm, cầu chỉ huy và phân khu Vận hành QA giúp nhiều đội Agent phối hợp mượt mà.',
    descriptionEn:
      'Step into an interactive multi-zone virtual office featuring a Central Collaboration Plaza, elevated Founder Command Bridge, and Operations QA wing.',
    unlockCost: 650,
    departments: [
      VIRTUAL_DEPARTMENTS_CATALOG.command,
      VIRTUAL_DEPARTMENTS_CATALOG.development,
      VIRTUAL_DEPARTMENTS_CATALOG.design,
      VIRTUAL_DEPARTMENTS_CATALOG.research,
      VIRTUAL_DEPARTMENTS_CATALOG.operations,
    ],
    hierarchyLabelVi: 'Founder -> Quản lý Điều phối -> 4 Nhóm Chuyên trách + Cộng tác',
    hierarchyLabelEn: 'Founder -> Coordinator Leads -> Dev, Design, Research & QA Teams',
    prerequisites: {
      prevStage: 'virtual_stage_1_specialized_pods',
      minPhysicalStageIndex: 1,
      minActiveAccounts: 1,
      minShippedProducts: 1,
      minReputation: 12,
      minAiSkillLevel: 5,
    },
  },
  {
    id: 'virtual_stage_3_departmental_hq',
    mapSceneId: 'virtual_stage_3_departmental_hq',
    index: 3,
    nameVi: 'Xưởng Ảo 3 — Tổng Hành Dinh Đa Phòng Ban AI',
    nameEn: 'Virtual Stage 3 — Departmental AI Headquarters',
    subtitleVi: '6 Phòng ban Rõ rệt • Trưởng Phòng Ban • Tuyến Điều hành Đầy đủ',
    subtitleEn: '6 Color-Coded Departments • Department Managers • Full Command Hierarchy',
    descriptionVi:
      'Đỉnh cao tổ chức ảo: 6 phòng ban tách biệt (Dev, Design, Research, Marketing, Business, Operations) dưới quyền các Department Manager báo cáo thẳng về Trung tâm Founder.',
    descriptionEn:
      'Full departmental AI Headquarters with 6 zoned departments (Dev, Design, Research, Marketing, Business, Operations), Department Managers, and live workflow conduits.',
    unlockCost: 3_200,
    departments: [
      VIRTUAL_DEPARTMENTS_CATALOG.command,
      VIRTUAL_DEPARTMENTS_CATALOG.development,
      VIRTUAL_DEPARTMENTS_CATALOG.design,
      VIRTUAL_DEPARTMENTS_CATALOG.research,
      VIRTUAL_DEPARTMENTS_CATALOG.marketing,
      VIRTUAL_DEPARTMENTS_CATALOG.business,
      VIRTUAL_DEPARTMENTS_CATALOG.operations,
    ],
    hierarchyLabelVi: 'Founder -> Command Center -> 6 Trưởng Phòng ban -> Đội Agent Chuyên sâu',
    hierarchyLabelEn: 'Founder -> Command Center -> 6 Department Managers -> Agent Teams',
    prerequisites: {
      prevStage: 'virtual_stage_2_shared_virtual_office',
      minPhysicalStageIndex: 3,
      minActiveAccounts: 2,
      minShippedProducts: 4,
      minReputation: 30,
      minAiSkillLevel: 10,
    },
  },
];

export const VIRTUAL_STUDIO_STAGES_BY_ID: Record<VirtualStudioStageId, VirtualStudioStageSpec> =
  Object.fromEntries(VIRTUAL_STUDIO_STAGES.map((s) => [s.id, s])) as Record<
    VirtualStudioStageId,
    VirtualStudioStageSpec
  >;

export function getVirtualStageSpec(
  stageId?: VirtualStudioStageId | null
): VirtualStudioStageSpec {
  return (stageId && VIRTUAL_STUDIO_STAGES_BY_ID[stageId]) || VIRTUAL_STUDIO_STAGES[0];
}

export function getNextVirtualStage(
  stageId?: VirtualStudioStageId | null
): VirtualStudioStageSpec | null {
  const cur = getVirtualStageSpec(stageId);
  return VIRTUAL_STUDIO_STAGES.find((s) => s.index === cur.index + 1) ?? null;
}

export function inferVirtualStageFromLegacySave(
  stateLike: Pick<GameState, 'worldStage' | 'aiCore' | 'publishedProducts' | 'productRegistry' | 'reputation'>
): VirtualStudioStageId {
  const physIdx = getWorldStageSpec(stateLike.worldStage).index;
  const shipped = Math.max(
    stateLike.publishedProducts?.length ?? 0,
    stateLike.productRegistry?.length ?? 0
  );
  const activeAccts = Object.values(stateLike.aiCore?.accounts ?? {}).filter(
    (a) => !a.removedAt && a.subscriptionActive
  ).length;
  if (physIdx >= 3 && shipped >= 4 && stateLike.reputation >= 30) {
    return 'virtual_stage_3_departmental_hq';
  }
  if (physIdx >= 1 && shipped >= 1) {
    return 'virtual_stage_2_shared_virtual_office';
  }
  if (activeAccts >= 1) {
    return 'virtual_stage_1_specialized_pods';
  }
  return 'virtual_stage_0_command_pod';
}

export function evaluateVirtualStageUnlock(
  state: GameState,
  targetStageId: VirtualStudioStageId
): {
  canUnlock: boolean;
  alreadyUnlocked: boolean;
  unmetReasonsVi: string[];
  unmetReasonsEn: string[];
} {
  const curSpec = getVirtualStageSpec(state.virtualStudioStage);
  const targetSpec = getVirtualStageSpec(targetStageId);
  if (curSpec.index >= targetSpec.index) {
    return {
      canUnlock: false,
      alreadyUnlocked: true,
      unmetReasonsVi: [],
      unmetReasonsEn: [],
    };
  }

  const unmetVi: string[] = [];
  const unmetEn: string[] = [];
  const p = targetSpec.prerequisites;

  if (p.prevStage && curSpec.index !== getVirtualStageSpec(p.prevStage).index) {
    const prevName = getVirtualStageSpec(p.prevStage);
    unmetVi.push(`Cần mở khóa ${prevName.nameVi} trước`);
    unmetEn.push(`Requires ${prevName.nameEn} first`);
  }
  const physIdx = getWorldStageSpec(state.worldStage).index;
  if (physIdx < p.minPhysicalStageIndex) {
    unmetVi.push(`Cần Không gian Vật lý đạt Stage ${p.minPhysicalStageIndex}+`);
    unmetEn.push(`Requires Physical Space Stage ${p.minPhysicalStageIndex}+`);
  }
  if (state.money < targetSpec.unlockCost) {
    unmetVi.push(`Cần $${targetSpec.unlockCost} (hiện có $${Math.floor(state.money)})`);
    unmetEn.push(`Requires $${targetSpec.unlockCost} (have $${Math.floor(state.money)})`);
  }
  const activeAccts = Object.values(state.aiCore?.accounts ?? {}).filter(
    (a) => !a.removedAt && a.subscriptionActive
  ).length;
  if (activeAccts < p.minActiveAccounts) {
    unmetVi.push(`Cần ít nhất ${p.minActiveAccounts} tài khoản AI đang hoạt động`);
    unmetEn.push(`Requires at least ${p.minActiveAccounts} active AI account(s)`);
  }
  const shipped = getShippedProductCount(state);
  if (shipped < p.minShippedProducts) {
    unmetVi.push(`Cần ${p.minShippedProducts} sản phẩm đã phát hành (hiện có ${shipped})`);
    unmetEn.push(`Requires ${p.minShippedProducts} shipped products (have ${shipped})`);
  }
  if (state.reputation < p.minReputation) {
    unmetVi.push(`Cần Danh tiếng ${p.minReputation} (hiện có ${state.reputation})`);
    unmetEn.push(`Requires Reputation ${p.minReputation} (have ${state.reputation})`);
  }
  if ((state.skills?.ai?.level ?? 1) < p.minAiSkillLevel) {
    unmetVi.push(`Cần kỹ năng AI Lv.${p.minAiSkillLevel} (hiện có Lv.${state.skills?.ai?.level ?? 1})`);
    unmetEn.push(`Requires AI Skill Lv.${p.minAiSkillLevel} (have Lv.${state.skills?.ai?.level ?? 1})`);
  }

  return {
    canUnlock: unmetVi.length === 0,
    alreadyUnlocked: false,
    unmetReasonsVi: unmetVi,
    unmetReasonsEn: unmetEn,
  };
}

export function resolveEffectiveMapDisplay(state: GameState): {
  activeSpace: ActiveSpaceMode;
  physicalStageId: WorldStageId;
  virtualStageId: VirtualStudioStageId;
} {
  const maxPhys = getWorldStageSpec(state.worldStage);
  const viewPhys = state.viewingPhysicalStage
    ? getWorldStageSpec(state.viewingPhysicalStage)
    : maxPhys;
  const physicalStageId =
    viewPhys.index <= maxPhys.index ? viewPhys.id : maxPhys.id;

  const maxVirt = getVirtualStageSpec(state.virtualStudioStage);
  const viewVirt = state.viewingVirtualStage
    ? getVirtualStageSpec(state.viewingVirtualStage)
    : maxVirt;
  const virtualStageId =
    viewVirt.index <= maxVirt.index ? viewVirt.id : maxVirt.id;

  return {
    activeSpace: state.activeSpace ?? 'physical',
    physicalStageId,
    virtualStageId,
  };
}
