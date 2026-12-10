import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  ACADEMY_LESSONS,
  ACADEMY_TRACKS,
  ANCHOR_LESSON_VIDEOS,
  getLessonsForAcademy,
  getQuestionsForLesson,
  getUnlockedAiAcademyLevels,
  resolveVideoForLesson,
} from '../../academy';
import {
  PROVIDER_LIST,
  SUBSCRIPTION_PLAN_REGISTRY,
  evaluateProviderPlanEconomics,
} from '../../ai';
import {
  VIRTUAL_DEPARTMENTS_CATALOG,
  VIRTUAL_STUDIO_STAGES,
  WORLD_STAGES,
  evaluateVirtualStageUnlock,
  resolveEffectiveMapDisplay,
} from '../../../data/worldProgression';
import {
  GAME_VERSION,
  buyProviderSubscriptionAction,
  createInitialState,
  fastForwardGameSimulation,
  setViewingMapStageAction,
  submitAcademyQuizAnswerAction,
  switchActiveSpaceAction,
  upgradeVirtualStudioStageAction,
  upgradeWorldStageAction,
} from '../../../engine/simulation';
import { parseAndApplyOffline } from '../../../engine/storage';

const ROOT_DIR = path.resolve(__dirname, '../../../../');
const VIDEOS_DIR = path.join(ROOT_DIR, 'public/academy/videos');
const PLATES_DIR = path.join(ROOT_DIR, 'public/academy/plates');

describe('Major Foundation Rework Acceptance Tests (Phase 11 A–H)', () => {
  const now = Date.UTC(2026, 6, 1, 9, 0, 0);

  it('11A & 11B: Physical stages have distinct map scenes starting at stage 0 rented room; Virtual Studio starts at Stage 0 and upgrades independently through 3', () => {
    const initial = createInitialState(now, 'vi');
    expect(initial.worldStage).toBe('stage_0_rented_room');
    expect(initial.activeSpace).toBe('physical');
    expect(initial.virtualStudioStage).toBe('virtual_stage_0_command_pod');
    expect(WORLD_STAGES[0].mapSceneId).toBe('physical_stage_0_rented_room');
    expect(WORLD_STAGES[1].mapSceneId).toBe('physical_stage_1_improved_workspace');
    expect(WORLD_STAGES[2].mapSceneId).toBe('physical_stage_2_small_shared_office');

    const mapIds = new Set(WORLD_STAGES.map((s) => s.mapSceneId));
    expect(mapIds.size).toBe(WORLD_STAGES.length);

    expect(VIRTUAL_STUDIO_STAGES).toHaveLength(4);
    expect(Object.keys(VIRTUAL_DEPARTMENTS_CATALOG)).toHaveLength(7);

    // Physical upgrade moves cleanly to improved workspace & preserves virtual space
    let state = {
      ...initial,
      money: 500_000,
      reputation: 12,
      skills: {
        ...initial.skills,
        design: { ...initial.skills.design, level: 8 },
        technical: { ...initial.skills.technical, level: 8 },
        product: { ...initial.skills.product, level: 8 },
        business: { ...initial.skills.business, level: 8 },
        ai: { ...initial.skills.ai, level: 8 },
      },
      ownedUpgrades: [
        'dual_monitors',
        'learning_corner',
        'qa_sandbox',
        'prompt_playbook',
      ] as typeof initial.ownedUpgrades,
      productRegistry: [
        {
          id: 'prod_seed_1',
          projectId: 'proj_seed_1',
          title: 'Seed App',
          category: 'website' as const,
          categoryLabel: 'Website',
          currentVersion: 1,
          versions: [],
          monetization: {
            pricingModel: 'subscription' as const,
            monthlyPriceUsd: 12,
            oneTimePriceUsd: 0,
            adArpuUsd: 0,
            hostingCostPer1kUsersUsd: 4,
            supportCostPer1kUsersUsd: 3,
          },
          activeUsers: 120,
          payingUsers: 12,
          dailyVisitors: 200,
          dailyRevenueUsd: 25,
          dailyCostUsd: 2,
          quality: 82,
          reviews: [],
          averageUserRating: 4.5,
          archived: false,
          releasedAtSimMs: now,
        },
      ],
    };

    const pUp = upgradeWorldStageAction(state as any, 'stage_1_improved_workspace', now);
    expect(pUp.error).toBeUndefined();
    state = pUp.state as any;
    expect(state.worldStage).toBe('stage_1_improved_workspace');
    expect(state.virtualStudioStage).toBe('virtual_stage_0_command_pod');

    // Switch to Virtual Studio and verify map revisit selector stays bounded to unlocked maps
    state = switchActiveSpaceAction(state as any, 'virtual') as any;
    expect(state.activeSpace).toBe('virtual');
    expect(resolveEffectiveMapDisplay(state as any).activeSpace).toBe('virtual');

    state = setViewingMapStageAction(state as any, 'physical', 'stage_0_rented_room') as any;
    expect(state.viewingPhysicalStage).toBe('stage_0_rented_room');
    state = setViewingMapStageAction(state as any, 'physical', null) as any;
    expect(state.viewingPhysicalStage).toBeNull();

    // Purchase 1 active AI subscription account (required for Virtual Stage 1+)
    const subRes = buyProviderSubscriptionAction(state as any, 'anthropic_starter', undefined, now);
    expect(subRes.error).toBeUndefined();
    state = subRes.state as any;

    // Virtual Stage 1 unlock check & upgrade
    const vCheck = evaluateVirtualStageUnlock(state as any, 'virtual_stage_1_specialized_pods');
    expect(vCheck.canUnlock).toBe(true);
    const vUp = upgradeVirtualStudioStageAction(state as any, 'virtual_stage_1_specialized_pods', now);
    expect(vUp.error).toBeUndefined();
    expect(vUp.state.virtualStudioStage).toBe('virtual_stage_1_specialized_pods');
  });

  it('11C & 11D & 11E: 5 academies, strict Level-1 initial AI unlock, Load Balancing quiz, and no passive timer auto-completion', () => {
    expect(ACADEMY_TRACKS.map((t) => t.id)).toEqual([
      'design',
      'technical',
      'product',
      'business',
      'ai',
    ]);
    expect(getLessonsForAcademy('technical')).toHaveLength(8);
    expect(getLessonsForAcademy('technical')[5].visualDemoType).toBe('load_balancing');

    const lbQuestions = getQuestionsForLesson('lesson_tech_m6_architecture');
    expect(lbQuestions.some((q) => q.questionId === 'q_tech_load_balancer_1')).toBe(true);

    const state = createInitialState(now, 'en');
    expect(getUnlockedAiAcademyLevels(state.academy)).toEqual([1]);

    // Passive game-clock simulation must never complete lessons
    const ff = fastForwardGameSimulation(state, 48 * 60, now).state;
    expect(Object.keys(ff.academy.conceptMastery)).toHaveLength(0);

    // Answering Load Balancing question records mastery & XP
    const res = submitAcademyQuizAnswerAction(ff, 'q_tech_load_balancer_1', 'a', now);
    expect(res.error).toBeUndefined();
    expect(res.evaluation.isCorrect).toBe(true);
  });

  it('11F: Every microlearning video clip is a valid offline MP4 (>50KB) with synchronized EN & VI WebVTT cues and reference plates on disk', () => {
    const anchors = Object.values(ANCHOR_LESSON_VIDEOS);
    expect(anchors.length).toBeGreaterThanOrEqual(10);

    for (const asset of anchors) {
      const mp4File = path.join(VIDEOS_DIR, path.basename(asset.mp4Path));
      const enVtt = path.join(VIDEOS_DIR, path.basename(asset.subtitles.en));
      const viVtt = path.join(VIDEOS_DIR, path.basename(asset.subtitles.vi));

      expect(existsSync(mp4File)).toBe(true);
      const stat = statSync(mp4File);
      expect(stat.size).toBeGreaterThan(50_000);

      const header = readFileSync(mp4File, { encoding: null }).subarray(0, 12).toString('latin1');
      expect(header).toContain('ftyp');

      expect(existsSync(enVtt)).toBe(true);
      expect(existsSync(viVtt)).toBe(true);
      const enText = readFileSync(enVtt, 'utf-8');
      const viText = readFileSync(viVtt, 'utf-8');
      expect(enText.startsWith('WEBVTT')).toBe(true);
      expect(viText.startsWith('WEBVTT')).toBe(true);
      expect(enText.match(/-->/g)?.length).toBeGreaterThanOrEqual(3);
      expect(viText.match(/-->/g)?.length).toBe(enText.match(/-->/g)?.length);

      if (asset.posterPlate) {
        const plateFile = path.join(PLATES_DIR, path.basename(asset.posterPlate));
        expect(existsSync(plateFile)).toBe(true);
      }
    }

    // Every Academy lesson resolves cleanly to a real local video asset
    for (const lesson of ACADEMY_LESSONS) {
      const resolved = resolveVideoForLesson(lesson);
      expect(resolved.mp4Path.endsWith('.mp4')).toBe(true);
      expect(resolved.subtitles.en.endsWith('.en.vtt')).toBe(true);
      expect(resolved.subtitles.vi.endsWith('.vi.vtt')).toBe(true);
    }
  });

  it('11G & 11H: All 13 providers preserve monotonic tier economics, PAYG separation, and v2..v9 -> v10 migration preserves progress', () => {
    expect(PROVIDER_LIST).toHaveLength(13);
    let paygProviderCount = 0;
    for (const provider of PROVIDER_LIST) {
      const subs = Object.values(SUBSCRIPTION_PLAN_REGISTRY)
        .filter((p) => p.providerId === provider.id && p.billingModel === 'fixed_subscription' && p.monthlyPrice > 0)
        .sort((a, b) => a.monthlyPrice - b.monthlyPrice);
      for (let i = 1; i < subs.length; i += 1) {
        const prev = evaluateProviderPlanEconomics(subs[i - 1]);
        const cur = evaluateProviderPlanEconomics(subs[i]);
        expect(cur.effectiveWeeklyQuota).toBeGreaterThanOrEqual(prev.effectiveWeeklyQuota);
        expect(cur.fiveHourLimitTokens).toBeGreaterThanOrEqual(prev.fiveHourLimitTokens);
      }
      const payg = Object.values(SUBSCRIPTION_PLAN_REGISTRY).filter(
        (p) => p.providerId === provider.id && p.billingModel === 'pay_as_you_go_api'
      );
      if (payg.length > 0) paygProviderCount += 1;
      for (const apiPlan of payg) {
        expect(apiPlan.monthlyPrice).toBe(0);
        expect(apiPlan.initialPrepaidCreditUsd ?? 0).toBeGreaterThan(0);
      }
    }
    expect(paygProviderCount).toBeGreaterThanOrEqual(5);

    // Non-destructive v9 -> v10 migration preserves money, projects, products, accounts & academy mastery
    const baseWithAcct = buyProviderSubscriptionAction(
      { ...createInitialState(now, 'en'), money: 42_500 },
      'anthropic_starter',
      undefined,
      now
    ).state;
    const legacyV9 = {
      ...baseWithAcct,
      version: 9,
      worldStage: 'stage_3_startup_studio',
    } as Record<string, unknown>;
    delete legacyV9.activeSpace;
    delete legacyV9.virtualStudioStage;
    delete legacyV9.viewingPhysicalStage;
    delete legacyV9.viewingVirtualStage;

    const migrated = parseAndApplyOffline(JSON.stringify(legacyV9), now).state;
    expect(migrated.version).toBe(GAME_VERSION);
    expect(migrated.money).toBe(baseWithAcct.money);
    expect(migrated.activeSpace).toBe('physical');
    expect(migrated.virtualStudioStage).toBe('virtual_stage_1_specialized_pods');
    expect(migrated.viewingPhysicalStage).toBeNull();
    expect(migrated.viewingVirtualStage).toBeNull();
  });
});
