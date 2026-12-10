import { UpgradeDef, UpgradeId } from '../types/game';

export const UPGRADES: UpgradeDef[] = [
  // --- Early Room & Workstation Upgrades ---
  {
    id: 'dual_monitors',
    name: 'Dual Monitor Workstation',
    cost: 280,
    category: 'equipment',
    stageRequired: 'stage_0_rented_room',
    shortEffect: '+15% dev speed & visual desk monitor',
    description:
      'Keep specs and debug logs visible beside your editor, reducing development hours required.',
  },
  {
    id: 'learning_corner',
    name: 'Cozy Learning Corner & Espresso Bar',
    cost: 340,
    category: 'equipment',
    stageRequired: 'stage_0_rented_room',
    shortEffect: '-25% study energy & +15% course XP',
    description:
      'A reading nook with fresh espresso makes focused study and experiments far less tiring.',
  },
  {
    id: 'qa_sandbox',
    name: 'Local QA Test Bench',
    cost: 460,
    category: 'equipment',
    stageRequired: 'stage_0_rented_room',
    shortEffect: '+7 Stability & -25% defect chance',
    description:
      'Dedicated test devices catch layout breaks and state bugs before users ever see them.',
  },
  {
    id: 'prompt_playbook',
    name: 'Studio Prompt Playbook',
    cost: 540,
    category: 'research',
    stageRequired: 'stage_1_improved_workspace',
    shortEffect: '+8 effective AI Skill & -15% AI quota burn',
    description:
      'Curated prompt templates stretch your AI quota and sharpen structured agent output.',
  },
  {
    id: 'cloud_autoscaler',
    name: 'Cloud Auto-Scaler Rack',
    cost: 700,
    category: 'infrastructure',
    stageRequired: 'stage_1_improved_workspace',
    shortEffect: '-25% daily server costs & 7-day offline cap',
    description:
      'Right-sizes live product hosting bills and stabilizes multi-product traffic spikes.',
  },
  {
    id: 'micro_studio',
    name: 'Lease Cozy Micro-Studio',
    cost: 1_400,
    category: 'department',
    stageRequired: 'stage_2_small_shared_office',
    shortEffect: 'Micro Studio Tier: +15% freelance pay & product revenue',
    description:
      'Expand into a bright startup studio space with lounge area, attracting bigger clients and users.',
    requiresReputation: 20,
    requiresPublished: 2,
  },

  // --- Mid-Game Equipment, Departments & Infra Upgrades ---
  {
    id: 'ergonomic_workstation',
    name: 'Multi-Agent Ergonomic Pod',
    cost: 1_200,
    category: 'equipment',
    stageRequired: 'stage_1_improved_workspace',
    shortEffect: '+1 Max Concurrent Studio Project',
    description:
      'Dual-arm ultra-wide displays and acoustic partitions let you supervise an extra concurrent build cleanly.',
    requiresReputation: 8,
  },
  {
    id: 'fiber_gateway',
    name: 'Dedicated Dual-Fiber API Gateway',
    cost: 1_650,
    category: 'infrastructure',
    stageRequired: 'stage_2_small_shared_office',
    shortEffect: '-3% Rework rate & zero local connection stalls',
    description:
      'Low-latency redundant networking keeps multi-agent parallel tool waves responsive.',
    requiresSkills: { technical: 5 },
  },
  {
    id: 'design_system_suite',
    name: 'Studio Design System & UI Lab',
    cost: 2_300,
    category: 'department',
    stageRequired: 'stage_3_startup_studio',
    shortEffect: '-5% UI Rework & +UI Design quality consistency',
    description:
      'Reusable component tokens, contrast checkers, and responsive preview rigs elevate every launch.',
    requiresReputation: 16,
    requiresSkills: { design: 6 },
  },
  {
    id: 'ci_cd_pipeline',
    name: 'Automated CI/CD Regression Runner',
    cost: 3_100,
    category: 'infrastructure',
    stageRequired: 'stage_3_startup_studio',
    shortEffect: '-15% Defect recurrence across upgrades',
    description:
      'Automated smoke and regression test runners catch breaking changes before QA sign-off.',
    requiresReputation: 18,
    requiresSkills: { technical: 7 },
  },
  {
    id: 'analytics_telemetry',
    name: 'Product Analytics & Growth Desk',
    cost: 4_200,
    category: 'department',
    stageRequired: 'stage_4_multi_department_office',
    shortEffect: '+8% Product revenue multiplier & sharper funnel insights',
    description:
      'Dedicated Product & Business telemetry desk tracking cohort retention and pricing tests.',
    requiresReputation: 28,
    requiresSkills: { product: 8, business: 8 },
  },

  // --- Late-Game AI Factory Infrastructure & Research ---
  {
    id: 'dedicated_qa_lab',
    name: 'Dedicated Cross-Device QA Chamber',
    cost: 6_200,
    category: 'department',
    stageRequired: 'stage_4_multi_department_office',
    shortEffect: '-22% Defect probability across complex builds',
    description:
      'Isolated test farm running automated mobile, desktop, and security verification suites.',
    requiresReputation: 34,
    requiresSkills: { technical: 10 },
  },
  {
    id: 'local_inference_rack',
    name: 'Local Embedding & Evaluation Rack',
    cost: 8_800,
    category: 'research',
    stageRequired: 'stage_5_ai_ops_facility',
    shortEffect: '+8% Token Context Efficiency across all projects',
    description:
      'On-premise vector indexing and prompt pre-filtering trim wasted input tokens on every wave.',
    requiresReputation: 45,
    requiresSkills: { ai: 12, technical: 12 },
  },
  {
    id: 'multi_region_mesh',
    name: 'Multi-Region Cloud Edge Cluster',
    cost: 13_500,
    category: 'infrastructure',
    stageRequired: 'stage_5_ai_ops_facility',
    shortEffect: '-18% Hosting costs & +10% Global revenue reach',
    description:
      'Distributes live products across regional edge nodes for lower latency and higher conversion.',
    requiresReputation: 55,
    requiresPublished: 4,
  },
  {
    id: 'ai_safety_eval_lab',
    name: 'AI Evaluation & Alignment Lab',
    cost: 19_000,
    category: 'research',
    stageRequired: 'stage_6_multi_floor_center',
    shortEffect: '-20% Defects & -6% Rework on ambitious projects',
    description:
      'Continuous benchmark suites score hallucination rates, prompt adherence, and guardrail safety.',
    requiresReputation: 65,
    requiresSkills: { ai: 16 },
  },
  {
    id: 'autonomous_compute_cluster',
    name: 'Campus Compute & Orchestration Array',
    cost: 32_000,
    category: 'infrastructure',
    stageRequired: 'stage_7_ai_factory_campus',
    shortEffect: '+4 Concurrent Projects & +10% AI Context Efficiency',
    description:
      'Flagship campus compute cluster powering high-concurrency enterprise AI operations.',
    requiresReputation: 85,
    requiresSkills: { ai: 20, technical: 20 },
  },
];

export const UPGRADES_BY_ID: Record<UpgradeId, UpgradeDef> = Object.fromEntries(
  UPGRADES.map((u) => [u.id, u])
) as Record<UpgradeId, UpgradeDef>;
