import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SUPPORTED_LOCALES } from '../../../i18n/locales';
import type { SupportedLocale } from '../../../i18n/types';
import { createInitialState } from '../../../engine/simulation';
import type { WindowId } from '../../../types/game';
import {
  GUIDE_LOCALE_BUNDLES,
  GUIDE_TOPICS,
  GUIDE_VISUAL_BUNDLES,
  GUIDED_WALKTHROUGHS,
  formatGuideUi,
  getAcademyNavCopy,
  getDemoObjectiveCopy,
  getGuideBundle,
  getGuideUi,
  getGuideVisualBundle,
  getLocalizedGuideTopic,
  getLocalizedGuideTopics,
  getLocalizedWalkthrough,
  getWindowOnboardingHint,
  type GuideUiStrings,
} from '../index';

vi.mock('react-dom', async () => {
  const actual = await vi.importActual<typeof import('react-dom')>('react-dom');
  return {
    ...actual,
    createPortal: (node: React.ReactNode) => node,
  };
});

import { GuideCenterModal } from '../../../components/GuideCenterModal';
import { GuideTopicVisual } from '../../../components/guide/GuideTopicVisual';
import { GuidedWalkthroughOverlay } from '../../../components/GuidedWalkthroughOverlay';
import { ContextualOnboardingHint } from '../../../components/ContextualOnboardingHint';
import { GameWindowModal } from '../../../components/GameWindowModal';
import { ObjectiveTracker } from '../../../components/ObjectiveTracker';
import { GlossaryVideoModal } from '../../../components/GlossaryVideoModal';

function collectStrings(value: unknown, out: string[] = []): string[] {
  if (typeof value === 'string') {
    out.push(value);
  } else if (Array.isArray(value)) {
    for (const item of value) collectStrings(item, out);
  } else if (value && typeof value === 'object') {
    for (const v of Object.values(value)) collectStrings(v, out);
  }
  return out;
}

const WINDOW_KEYS: WindowId[] = [
  'work',
  'development',
  'products',
  'ai_agents',
  'studio',
  'academy',
];

const EXPECTED_UI_KEYS: Array<keyof GuideUiStrings> = [
  'modalAriaLabel',
  'headerTitle',
  'headerSubtitle',
  'closeBtn',
  'searchPlaceholder',
  'emptySearch',
  'walkthroughCompletedTooltip',
  'walkthroughAvailableTooltip',
  'startWalkthrough',
  'replayWalkthrough',
  'watchConceptVideo',
  'whatItDoesHeading',
  'whyItMattersHeading',
  'stepsHeading',
  'rulesHeading',
  'mistakesHeading',
  'relatedTopicsHeading',
  'walkthroughBadge',
  'walkthroughExitTooltip',
  'walkthroughOpenTargetPanel',
  'walkthroughBack',
  'walkthroughNext',
  'walkthroughFinish',
  'hintGuideBtn',
  'hintDismissTooltip',
  'windowGuideBtn',
  'windowGuideTooltip',
  'objectiveLabel',
  'objectiveOpenGuideAria',
  'glossaryExplainerBadge',
  'glossaryTakeawaysHeading',
];

function installMinimalDom() {
  const noop = () => {};
  const mockDocument = {
    documentElement: {
      lang: 'en-US',
      dataset: {} as Record<string, string>,
      style: { setProperty: noop },
      setAttribute: noop,
      getAttribute: () => null,
    },
    body: {
      dataset: {} as Record<string, string>,
      style: { setProperty: noop },
    },
    addEventListener: noop,
    removeEventListener: noop,
    querySelector: () => null,
    querySelectorAll: () => [],
  };
  const mockWindow = {
    innerWidth: 1440,
    innerHeight: 900,
    addEventListener: noop,
    removeEventListener: noop,
    setTimeout: globalThis.setTimeout,
    clearTimeout: globalThis.clearTimeout,
    setInterval: globalThis.setInterval,
    clearInterval: globalThis.clearInterval,
  };
  (globalThis as Record<string, unknown>).document = mockDocument;
  (globalThis as Record<string, unknown>).window = mockWindow;
}

describe('15-Locale In-Game Guide, Walkthrough & Help Localization', () => {
  beforeEach(() => {
    installMinimalDom();
  });

  afterEach(() => {
    delete (globalThis as Record<string, unknown>).document;
    delete (globalThis as Record<string, unknown>).window;
  });

  it('registers all 15 supported locales in GUIDE_LOCALE_BUNDLES', () => {
    expect(SUPPORTED_LOCALES).toHaveLength(15);
    expect(Object.keys(GUIDE_LOCALE_BUNDLES).sort()).toEqual(
      [...SUPPORTED_LOCALES].sort()
    );
  });

  it('provides complete, non-empty, natively translated content for all 17 Guide topics across all 15 locales with zero silent English fallback', () => {
    expect(GUIDE_TOPICS).toHaveLength(17);
    const enBundle = getGuideBundle('en-US');

    for (const locale of SUPPORTED_LOCALES) {
      const topics = getLocalizedGuideTopics(locale);
      expect(topics, `topic count for ${locale}`).toHaveLength(17);

      const categoryNames = new Set(topics.map((t) => t.category));
      expect(categoryNames.size, `category count for ${locale}`).toBe(6);

      for (const baseTopic of GUIDE_TOPICS) {
        const localized = getLocalizedGuideTopic(baseTopic.id, locale);
        expect(localized, `${locale} missing topic ${baseTopic.id}`).toBeDefined();
        if (!localized) continue;

        expect(localized.category.trim().length, `${locale}.${baseTopic.id}.category`).toBeGreaterThan(1);
        expect(localized.title.trim().length, `${locale}.${baseTopic.id}.title`).toBeGreaterThan(1);
        expect(localized.summary.trim().length, `${locale}.${baseTopic.id}.summary`).toBeGreaterThan(8);
        expect(localized.whatItDoes.trim().length, `${locale}.${baseTopic.id}.whatItDoes`).toBeGreaterThan(10);
        expect(localized.whyItMatters.trim().length, `${locale}.${baseTopic.id}.whyItMatters`).toBeGreaterThan(10);

        expect(localized.steps, `${locale}.${baseTopic.id}.steps length`).toHaveLength(baseTopic.stepsEn.length);
        expect(localized.rules, `${locale}.${baseTopic.id}.rules length`).toHaveLength(baseTopic.rulesEn.length);
        expect(localized.mistakes, `${locale}.${baseTopic.id}.mistakes length`).toHaveLength(baseTopic.mistakesEn.length);

        const allStrings = [
          localized.category,
          localized.title,
          localized.summary,
          localized.whatItDoes,
          localized.whyItMatters,
          ...localized.steps,
          ...localized.rules,
          ...localized.mistakes,
        ];
        for (const s of allStrings) {
          expect(s.trim().length, `${locale}.${baseTopic.id} empty string`).toBeGreaterThan(0);
          expect(s, `${locale}.${baseTopic.id} raw placeholder`).not.toMatch(/\{[a-zA-Z0-9_]+\}/);
          expect(s, `${locale}.${baseTopic.id} undefined`).not.toContain('undefined');
          expect(s, `${locale}.${baseTopic.id} raw key`).not.toMatch(/^guide\.[a-z_]+/);
        }

        // Verify zero silent English fallback for every non-English locale
        if (locale !== 'en-US') {
          const enTopic = enBundle.topics[baseTopic.id];
          expect(
            localized.title,
            `${locale}.${baseTopic.id}.title fell back to English`
          ).not.toBe(enTopic.title);
          expect(
            localized.summary,
            `${locale}.${baseTopic.id}.summary fell back to English`
          ).not.toBe(enTopic.summary);
          expect(
            localized.whatItDoes,
            `${locale}.${baseTopic.id}.whatItDoes fell back to English`
          ).not.toBe(enTopic.whatItDoes);
          expect(
            localized.whyItMatters,
            `${locale}.${baseTopic.id}.whyItMatters fell back to English`
          ).not.toBe(enTopic.whyItMatters);
          expect(
            localized.steps[0],
            `${locale}.${baseTopic.id}.steps[0] fell back to English`
          ).not.toBe(enTopic.steps[0]);
          expect(
            localized.rules[0],
            `${locale}.${baseTopic.id}.rules[0] fell back to English`
          ).not.toBe(enTopic.rules[0]);
          expect(
            localized.mistakes[0],
            `${locale}.${baseTopic.id}.mistakes[0] fell back to English`
          ).not.toBe(enTopic.mistakes[0]);
        }

        // Preserve metadata links intact across locales
        expect(localized.walkthroughId).toBe(baseTopic.walkthroughId);
        expect(localized.relatedGlossaryConcept).toBe(baseTopic.relatedGlossaryConcept);
        expect(localized.relatedTopics).toEqual(baseTopic.relatedTopics);
      }
    }
  });

  it('distinguishes regional variants (zh-CN vs zh-TW and es-ES vs es-419) in Guide copy', () => {
    const zhCn = getGuideBundle('zh-CN');
    const zhTw = getGuideBundle('zh-TW');
    const esEs = getGuideBundle('es-ES');
    const es419 = getGuideBundle('es-419');

    expect(zhCn.ui.headerTitle).not.toBe(zhTw.ui.headerTitle);
    expect(zhCn.topics.getting_started.title).not.toBe(zhTw.topics.getting_started.title);
    expect(zhCn.topics.saves_settings.summary).not.toBe(zhTw.topics.saves_settings.summary);

    // Spanish (Spain) vs Spanish (Latin America) should differ in UI/topics
    const esDiffCount = GUIDE_TOPICS.filter(
      (t) =>
        esEs.topics[t.id].summary !== es419.topics[t.id].summary ||
        esEs.topics[t.id].whatItDoes !== es419.topics[t.id].whatItDoes
    ).length;
    expect(esDiffCount).toBeGreaterThanOrEqual(5);
  });

  it('provides complete localized walkthroughs (5 walkthroughs, 15 steps), window hints, Demo objectives, Academy nav, and UI chrome across all 15 locales', () => {
    expect(GUIDED_WALKTHROUGHS).toHaveLength(5);
    const totalSteps = GUIDED_WALKTHROUGHS.reduce((sum, w) => sum + w.steps.length, 0);
    expect(totalSteps).toBe(15);

    const enBundle = getGuideBundle('en-US');

    for (const locale of SUPPORTED_LOCALES) {
      // 1. All 5 walkthroughs & 15 steps
      for (const baseWt of GUIDED_WALKTHROUGHS) {
        const wt = getLocalizedWalkthrough(baseWt.id, locale);
        expect(wt, `${locale} missing walkthrough ${baseWt.id}`).toBeDefined();
        if (!wt) continue;

        expect(wt.title.trim().length).toBeGreaterThan(2);
        expect(wt.steps).toHaveLength(baseWt.steps.length);

        wt.steps.forEach((step, idx) => {
          const baseStep = baseWt.steps[idx];
          expect(step.title.trim().length, `${locale}.${baseWt.id}.steps[${idx}].title`).toBeGreaterThan(2);
          expect(step.instruction.trim().length, `${locale}.${baseWt.id}.steps[${idx}].instruction`).toBeGreaterThan(8);
          if (baseStep.tipEn) {
            expect(step.tip?.trim().length ?? 0, `${locale}.${baseWt.id}.steps[${idx}].tip`).toBeGreaterThan(6);
          }

          if (locale !== 'en-US') {
            const enStep = enBundle.walkthroughs[baseWt.id].steps[baseStep.id];
            expect(step.title, `${locale}.${baseWt.id}.steps[${idx}].title fell back to English`).not.toBe(enStep.title);
            expect(step.instruction, `${locale}.${baseWt.id}.steps[${idx}].instruction fell back to English`).not.toBe(enStep.instruction);
            if (baseStep.tipEn && enStep.tip) {
              expect(step.tip, `${locale}.${baseWt.id}.steps[${idx}].tip fell back to English`).not.toBe(enStep.tip);
            }
          }
        });

        if (locale !== 'en-US') {
          expect(wt.title, `${locale}.${baseWt.id}.title fell back to English`).not.toBe(
            enBundle.walkthroughs[baseWt.id].title
          );
        }
      }

      // 2. All 6 contextual window onboarding hints
      for (const winKey of WINDOW_KEYS) {
        const hint = getWindowOnboardingHint(winKey, locale);
        expect(hint.trim().length, `${locale}.windowHints.${winKey}`).toBeGreaterThan(10);
        if (locale !== 'en-US') {
          expect(hint, `${locale}.windowHints.${winKey} fell back to English`).not.toBe(
            enBundle.windowHints[winKey]
          );
        }
      }

      // 3. UI chrome strings + placeholder interpolation
      const ui = getGuideUi(locale);
      for (const key of EXPECTED_UI_KEYS) {
        expect(ui[key].trim().length, `${locale}.ui.${key}`).toBeGreaterThan(0);
      }
      const formattedStep = formatGuideUi(ui.walkthroughBadge, { step: 2, total: 3 });
      expect(formattedStep).toContain('2');
      expect(formattedStep).toContain('3');
      expect(formattedStep).not.toMatch(/\{step\}|\{total\}/);

      const formattedSubtitle = formatGuideUi(ui.headerSubtitle, {
        topics: 17,
        completed: 2,
        total: 5,
      });
      expect(formattedSubtitle).toContain('17');
      expect(formattedSubtitle).toContain('2');
      expect(formattedSubtitle).toContain('5');
      expect(formattedSubtitle).not.toMatch(/\{topics\}|\{completed\}|\{total\}/);

      if (locale !== 'en-US') {
        expect(ui.headerTitle, `${locale}.ui.headerTitle`).not.toBe(enBundle.ui.headerTitle);
        expect(ui.headerSubtitle, `${locale}.ui.headerSubtitle`).not.toBe(enBundle.ui.headerSubtitle);
        expect(ui.searchPlaceholder, `${locale}.ui.searchPlaceholder`).not.toBe(enBundle.ui.searchPlaceholder);
        expect(ui.whatItDoesHeading, `${locale}.ui.whatItDoesHeading`).not.toBe(enBundle.ui.whatItDoesHeading);
        expect(ui.stepsHeading, `${locale}.ui.stepsHeading`).not.toBe(enBundle.ui.stepsHeading);
      }

      // 4. Demo objectives & Academy nav copy
      const demoObj = getDemoObjectiveCopy(locale);
      expect(demoObj.demoCompleteTitle.trim().length).toBeGreaterThan(4);
      expect(demoObj.firstProductTitle.trim().length).toBeGreaterThan(4);
      expect(demoObj.secondProductTitle.trim().length).toBeGreaterThan(4);
      const formattedActiveObj = formatGuideUi(demoObj.activeProduct1Title, {
        title: 'TaskFlow',
      });
      expect(formattedActiveObj).toContain('TaskFlow');
      expect(formattedActiveObj).not.toContain('{title}');

      const academyNav = getAcademyNavCopy(locale);
      expect(academyNav.tabHub.trim().length).toBeGreaterThan(2);
      expect(academyNav.tabSkills.trim().length).toBeGreaterThan(2);
      expect(academyNav.tabLabs.trim().length).toBeGreaterThan(2);
      const formattedGlossaryTab = formatGuideUi(academyNav.tabGlossary, { count: 15 });
      expect(formattedGlossaryTab).toContain('15');
      expect(formattedGlossaryTab).not.toContain('{count}');
      expect(academyNav.lessonsCompleted.trim().length).toBeGreaterThan(2);
      expect(academyNav.openPracticalAcademies.trim().length).toBeGreaterThan(2);

      if (locale !== 'en-US') {
        expect(demoObj.firstProductTitle).not.toBe(enBundle.demoObjectives.firstProductTitle);
        expect(academyNav.openPracticalAcademies).not.toBe(
          enBundle.academyNav.openPracticalAcademies
        );
      }
    }
  });

  it('registers complete 15-locale visual diagram bundles with zero silent English fallback and regional variant distinction', () => {
    expect(Object.keys(GUIDE_VISUAL_BUNDLES).sort()).toEqual(
      [...SUPPORTED_LOCALES].sort()
    );

    const enVisual = getGuideVisualBundle('en-US');

    for (const locale of SUPPORTED_LOCALES) {
      const v = getGuideVisualBundle(locale);
      const allStrings = collectStrings(v);
      expect(allStrings.length, `${locale} visual string count`).toBeGreaterThan(100);

      for (const s of allStrings) {
        expect(s.trim().length, `${locale} empty visual string`).toBeGreaterThan(0);
        expect(s, `${locale} raw placeholder in visual`).not.toMatch(/\{[a-zA-Z0-9_]+\}/);
        expect(s, `${locale} undefined in visual`).not.toContain('undefined');
      }

      if (locale !== 'en-US') {
        expect(v.chrome.moreDetailsShow, `${locale}.chrome.moreDetailsShow`).not.toBe(enVisual.chrome.moreDetailsShow);
        expect(v.chrome.quickStepsTitle, `${locale}.chrome.quickStepsTitle`).not.toBe(enVisual.chrome.quickStepsTitle);
        expect(v.gettingStarted.heading, `${locale}.gettingStarted.heading`).not.toBe(enVisual.gettingStarted.heading);
        expect(v.physicalSpace.heading, `${locale}.physicalSpace.heading`).not.toBe(enVisual.physicalSpace.heading);
        expect(v.jobsEconomy.heading, `${locale}.jobsEconomy.heading`).not.toBe(enVisual.jobsEconomy.heading);
        expect(v.devPipeline.heading, `${locale}.devPipeline.heading`).not.toBe(enVisual.devPipeline.heading);
        expect(v.aiAgents.heading, `${locale}.aiAgents.heading`).not.toBe(enVisual.aiAgents.heading);
        expect(v.providersBilling.heading, `${locale}.providersBilling.heading`).not.toBe(enVisual.providersBilling.heading);
        expect(v.tokensQuota.heading, `${locale}.tokensQuota.heading`).not.toBe(enVisual.tokensQuota.heading);
        expect(v.clockSystem.heading, `${locale}.clockSystem.heading`).not.toBe(enVisual.clockSystem.heading);
      }
    }

    // Regional variants must differ in visual bundles as well
    const zhCn = getGuideVisualBundle('zh-CN');
    const zhTw = getGuideVisualBundle('zh-TW');
    const esEs = getGuideVisualBundle('es-ES');
    const es419 = getGuideVisualBundle('es-419');

    expect(zhCn.chrome.moreDetailsShow).not.toBe(zhTw.chrome.moreDetailsShow);
    expect(zhCn.gettingStarted.heading).not.toBe(zhTw.gettingStarted.heading);
    expect(zhCn.clockSystem.heading).not.toBe(zhTw.clockSystem.heading);
    expect(esEs.gettingStarted.nodes[1].label).not.toBe(es419.gettingStarted.nodes[1].label);
  });

  it('renders dedicated visual diagrams for all 17 topics across all 15 locales and verifies every bundled local image exists on disk', () => {
    const publicDir = path.resolve(process.cwd(), 'public');
    const verifiedAssets = new Set<string>();

    for (const locale of SUPPORTED_LOCALES) {
      const v = getGuideVisualBundle(locale);
      for (const topic of GUIDE_TOPICS) {
        const html = renderToString(
          React.createElement(GuideTopicVisual, {
            topicId: topic.id,
            locale,
          })
        );
        expect(html, `${locale}.${topic.id} visual testid`).toContain(
          `data-testid="guide-visual-${topic.id}"`
        );

        // Verify all referenced ./assets/... PNG files actually exist under public/
        const assetMatches = html.matchAll(/src="(\.\/assets\/[^"]+)"/g);
        for (const match of assetMatches) {
          const relPath = match[1].replace(/^\.\//, '');
          if (!verifiedAssets.has(relPath)) {
            const fullPath = path.join(publicDir, relPath);
            expect(fs.existsSync(fullPath), `Missing Guide visual asset: ${relPath}`).toBe(true);
            verifiedAssets.add(relPath);
          }
        }
      }

      // Spot-check localized visual headings in non-English render output
      const pipelineHtml = renderToString(
        React.createElement(GuideTopicVisual, {
          topicId: 'product_development',
          locale,
        })
      );
      expect(pipelineHtml).toContain(v.devPipeline.heading);
      expect(pipelineHtml).toContain(v.devPipeline.stages[0].label);
    }

    // Confirm real bundled screenshots & sprites/upgrades were checked
    expect(verifiedAssets.has('assets/guide/physical-space.png')).toBe(true);
    expect(verifiedAssets.has('assets/guide/virtual-studio.png')).toBe(true);
    expect(verifiedAssets.has('assets/guide/build-studio.png')).toBe(true);
    expect(verifiedAssets.size).toBeGreaterThanOrEqual(15);
  });

  it('reactively renders GuideCenterModal (visual-first collapsed + expanded disclosure), GuidedWalkthroughOverlay, ContextualOnboardingHint, GameWindowModal, ObjectiveTracker, and GlossaryVideoModal across all 15 locales', () => {
    const noop = () => {};
    const baseState = createInitialState(1_780_000_000_000);
    const enBundle = getGuideBundle('en-US');
    const enVisual = getGuideVisualBundle('en-US');

    const switchSequence: SupportedLocale[] = [
      'en-US',
      'vi-VN',
      'zh-CN',
      'zh-TW',
      'ja-JP',
      'ko-KR',
      'ru-RU',
      'de-DE',
      'fr-FR',
      'pl-PL',
      'es-ES',
      'es-419',
      'pt-BR',
      'tr-TR',
      'th-TH',
    ];

    const decodeHtml = (html: string) =>
      html
        .replace(/&amp;/g, '&')
        .replace(/&#x27;/g, "'")
        .replace(/&quot;/g, '"');

    for (const locale of switchSequence) {
      const bundle = getGuideBundle(locale);
      const visual = getGuideVisualBundle(locale);
      const gettingStarted = bundle.topics.getting_started;
      const firstWalkthrough = bundle.walkthroughs.walkthrough_first_job;
      const firstBaseStep = GUIDED_WALKTHROUGHS[0].steps[0];
      const firstStep = firstWalkthrough.steps[firstBaseStep.id];

      // 1. GuideCenterModal default visual-first view (progressive disclosure collapsed)
      const guideHtml = decodeHtml(
        renderToString(
          React.createElement(GuideCenterModal, {
            open: true,
            locale,
            initialTopicId: 'getting_started',
            progress: {
              completedWalkthroughs: [],
              dismissedHints: [],
              viewedTopics: ['getting_started'],
            },
            onTopicViewed: noop,
            onStartWalkthrough: noop,
            onOpenGlossaryVideo: noop,
            onClose: noop,
          })
        )
      );
      expect(guideHtml).toContain(`data-locale="${locale}"`);
      expect(guideHtml).toContain('data-testid="guide-visual-getting_started"');
      expect(guideHtml).toContain(visual.gettingStarted.heading);
      expect(guideHtml).toContain(visual.chrome.quickStepsTitle);
      expect(guideHtml).toContain('data-testid="guide-details-toggle"');
      expect(guideHtml).toContain('aria-expanded="false"');
      expect(guideHtml).toContain(visual.chrome.moreDetailsShow);
      expect(guideHtml).not.toContain('data-testid="guide-details-panel"');
      expect(guideHtml).toContain(bundle.ui.headerTitle);
      expect(guideHtml).toContain(bundle.ui.relatedTopicsHeading);
      expect(guideHtml).toContain(bundle.ui.startWalkthrough);
      expect(guideHtml).toContain(gettingStarted.title);
      expect(guideHtml).toContain(gettingStarted.summary);
      expect(guideHtml).toContain(gettingStarted.steps[0]);
      // Verify switching away from English leaves no stale English Guide Center header, topic title, or visual chrome
      if (locale !== 'en-US') {
        expect(guideHtml).not.toContain(enBundle.ui.headerTitle);
        expect(guideHtml).not.toContain(enBundle.topics.getting_started.title);
        expect(guideHtml).not.toContain(enVisual.chrome.moreDetailsShow);
      }

      // 2. GuideCenterModal expanded progressive disclosure view preserves full detail & rules
      const expandedGuideHtml = decodeHtml(
        renderToString(
          React.createElement(GuideCenterModal, {
            open: true,
            locale,
            initialTopicId: 'getting_started',
            defaultDetailsExpanded: true,
            progress: {
              completedWalkthroughs: [],
              dismissedHints: [],
              viewedTopics: ['getting_started'],
            },
            onTopicViewed: noop,
            onStartWalkthrough: noop,
            onOpenGlossaryVideo: noop,
            onClose: noop,
          })
        )
      );
      expect(expandedGuideHtml).toContain('aria-expanded="true"');
      expect(expandedGuideHtml).toContain('data-testid="guide-details-panel"');
      expect(expandedGuideHtml).toContain(visual.chrome.moreDetailsHide);
      expect(expandedGuideHtml).toContain(bundle.ui.whatItDoesHeading);
      expect(expandedGuideHtml).toContain(bundle.ui.whyItMattersHeading);
      expect(expandedGuideHtml).toContain(bundle.ui.rulesHeading);
      expect(expandedGuideHtml).toContain(bundle.ui.mistakesHeading);

      // 3. GuidedWalkthroughOverlay
      const walkthroughHtml = decodeHtml(
        renderToString(
          React.createElement(GuidedWalkthroughOverlay, {
            walkthroughId: 'walkthrough_first_job',
            locale,
            activeWindow: null,
            onEnsureWindow: noop,
            onComplete: noop,
            onSkip: noop,
          })
        )
      );
      expect(walkthroughHtml).toContain(`data-locale="${locale}"`);
      expect(walkthroughHtml).toContain(firstWalkthrough.title);
      expect(walkthroughHtml).toContain(firstStep.title);
      expect(walkthroughHtml).toContain(firstStep.instruction);
      if (firstStep.tip) {
        expect(walkthroughHtml).toContain(firstStep.tip);
      }
      expect(walkthroughHtml).toContain(bundle.ui.walkthroughBack);
      expect(walkthroughHtml).toContain(bundle.ui.walkthroughNext);
      if (locale !== 'en-US') {
        expect(walkthroughHtml).not.toContain(enBundle.walkthroughs.walkthrough_first_job.title);
      }

      // 4. ContextualOnboardingHint
      const hintHtml = decodeHtml(
        renderToString(
          React.createElement(ContextualOnboardingHint, {
            topicId: 'jobs_daily_life',
            locale,
            dismissed: false,
            text: bundle.windowHints.work,
            onDismiss: noop,
            onOpenGuide: noop,
          })
        )
      );
      expect(hintHtml).toContain(bundle.windowHints.work);
      expect(hintHtml).toContain(bundle.ui.hintGuideBtn);

      // 5. GameWindowModal contextual Guide header button
      const modalHtml = decodeHtml(
        renderToString(
          React.createElement(
            GameWindowModal,
            {
              open: true,
              locale,
              title: 'Studio',
              guideTopicId: 'virtual_studio',
              onOpenGuide: noop,
              onClose: noop,
            },
            React.createElement('div', null, 'Body')
          )
        )
      );
      expect(modalHtml).toContain(bundle.ui.windowGuideBtn);

      // 6. ObjectiveTracker
      const trackerHtml = decodeHtml(
        renderToString(
          React.createElement(ObjectiveTracker, {
            state: { ...baseState, locale },
            onAction: noop,
          })
        )
      );
      expect(trackerHtml).toContain(bundle.ui.objectiveLabel);

      // 7. GlossaryVideoModal
      const glossaryHtml = decodeHtml(
        renderToString(
          React.createElement(GlossaryVideoModal, {
            conceptKey: 'llm_core',
            locale,
            onClose: noop,
          })
        )
      );
      expect(glossaryHtml).toContain(bundle.ui.glossaryExplainerBadge);
      expect(glossaryHtml).toContain(bundle.ui.glossaryTakeawaysHeading);
      expect(glossaryHtml).toContain(bundle.ui.closeBtn);
    }
  });
});

