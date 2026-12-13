import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  GUIDE_TOPICS,
  GUIDE_TOPIC_MAP,
  GUIDED_WALKTHROUGHS,
  WALKTHROUGH_MAP,
  WINDOW_TO_GUIDE_TOPIC,
  DEFAULT_GUIDE_PROGRESS,
  markGuideTopicViewed,
  markWalkthroughCompleted,
  dismissOnboardingHint,
} from '../src/core/guide';
import { CONCEPT_VISUAL_LIBRARY } from '../src/components/visuals/ConceptIllustrations';

const ROOT = process.cwd();
let passed = 0;

function run(name: string, fn: () => void) {
  fn();
  passed++;
  console.log(`  [PASS] ${name}`);
}

console.log('=== UX/UI Redesign & Guide Center Verification Suite ===');

run('Guide Center defines all 17 real studio topics with complete bilingual fields', () => {
  assert.equal(GUIDE_TOPICS.length, 17, 'Expected exactly 17 guide topics');
  const conceptKeys = new Set(CONCEPT_VISUAL_LIBRARY.map((c) => c.key));

  for (const topic of GUIDE_TOPICS) {
    assert.ok(topic.titleEn.trim().length > 4, `Missing titleEn for ${topic.id}`);
    assert.ok(topic.titleVi.trim().length > 4, `Missing titleVi for ${topic.id}`);
    assert.ok(topic.whatItDoesEn.trim().length > 10, `Missing whatItDoesEn for ${topic.id}`);
    assert.ok(topic.whatItDoesVi.trim().length > 10, `Missing whatItDoesVi for ${topic.id}`);
    assert.ok(topic.whyItMattersEn.trim().length > 10, `Missing whyItMattersEn for ${topic.id}`);
    assert.ok(topic.whyItMattersVi.trim().length > 10, `Missing whyItMattersVi for ${topic.id}`);
    assert.ok(topic.stepsEn.length >= 3, `Expected >= 3 English steps for ${topic.id}`);
    assert.ok(topic.stepsVi.length >= 3, `Expected >= 3 Vietnamese steps for ${topic.id}`);
    assert.ok(topic.rulesEn.length >= 2, `Expected >= 2 English rules for ${topic.id}`);
    assert.ok(topic.rulesVi.length >= 2, `Expected >= 2 Vietnamese rules for ${topic.id}`);
    assert.ok(topic.mistakesEn.length >= 1, `Expected >= 1 English mistake for ${topic.id}`);
    assert.ok(topic.mistakesVi.length >= 1, `Expected >= 1 Vietnamese mistake for ${topic.id}`);

    for (const rel of topic.relatedTopics) {
      assert.ok(GUIDE_TOPIC_MAP[rel], `Invalid related topic ${rel} in ${topic.id}`);
    }
    if (topic.relatedGlossaryConcept) {
      assert.ok(
        conceptKeys.has(topic.relatedGlossaryConcept),
        `Invalid relatedGlossaryConcept ${topic.relatedGlossaryConcept} in ${topic.id}`
      );
    }
    if (topic.walkthroughId) {
      assert.ok(
        WALKTHROUGH_MAP[topic.walkthroughId],
        `Invalid walkthroughId ${topic.walkthroughId} in ${topic.id}`
      );
    }
  }
});

run('All 6 WindowId screens map to valid contextual Guide topics', () => {
  const expectedWindows = ['work', 'development', 'products', 'ai_agents', 'studio', 'academy'] as const;
  for (const win of expectedWindows) {
    const topicId = WINDOW_TO_GUIDE_TOPIC[win];
    assert.ok(GUIDE_TOPIC_MAP[topicId], `Window ${win} maps to invalid guide topic ${topicId}`);
  }
});

run('All 5 Guided Walkthroughs reference valid live data-testid selectors present in TSX source', () => {
  assert.equal(GUIDED_WALKTHROUGHS.length, 5, 'Expected exactly 5 live walkthroughs');

  const componentFiles = [
    'src/components/TopBar.tsx',
    'src/components/BottomToolbar.tsx',
    'src/components/TimeStatusHud.tsx',
    'src/components/GameWindowModal.tsx',
    'src/components/ObjectiveTracker.tsx',
  ];
  const combinedSource = componentFiles
    .map((f) => fs.readFileSync(path.join(ROOT, f), 'utf8'))
    .join('\n');

  for (const wt of GUIDED_WALKTHROUGHS) {
    assert.ok(GUIDE_TOPIC_MAP[wt.topicId], `Walkthrough ${wt.id} points to invalid topic ${wt.topicId}`);
    assert.ok(wt.steps.length >= 3, `Walkthrough ${wt.id} should have >= 3 steps`);
    for (const step of wt.steps) {
      const m = step.targetSelector.match(/\[data-testid="([^"]+)"\]/);
      assert.ok(m, `Walkthrough step ${step.id} must target a live data-testid selector`);
      const testId = m[1];
      const matchesLiteral = combinedSource.includes(testId);
      const matchesDynamicDock =
        testId.startsWith('nav-dock-') && combinedSource.includes('nav-dock-${item.id}');
      const matchesDynamicWindowGuide =
        testId.startsWith('window-guide-btn-') &&
        combinedSource.includes('window-guide-btn-${guideTopicId}');
      assert.ok(
        matchesLiteral || matchesDynamicDock || matchesDynamicWindowGuide,
        `Target selector ${testId} in walkthrough step ${step.id} not found in live UI components`
      );
    }
  }
});

run('Guide progress state transitions work deterministically without mutating inputs', () => {
  const s0 = { ...DEFAULT_GUIDE_PROGRESS };
  const s1 = markGuideTopicViewed(s0, 'tokens_api_credit');
  assert.deepEqual(s0.viewedTopics, []);
  assert.deepEqual(s1.viewedTopics, ['tokens_api_credit']);

  const s2 = markWalkthroughCompleted(s1, 'walkthrough_ai_accounts');
  assert.deepEqual(s2.completedWalkthroughs, ['walkthrough_ai_accounts']);

  const s3 = dismissOnboardingHint(s2, 'tokens_api_credit');
  assert.deepEqual(s3.dismissedHints, ['tokens_api_credit']);
});

run('GlossaryVideoModal, GuideCenterModal, and GuidedWalkthroughOverlay portal to document.body (zero .game-window clipping)', () => {
  for (const file of [
    'src/components/GlossaryVideoModal.tsx',
    'src/components/GuideCenterModal.tsx',
    'src/components/GuidedWalkthroughOverlay.tsx',
  ]) {
    const src = fs.readFileSync(path.join(ROOT, file), 'utf8');
    assert.ok(src.includes('createPortal('), `${file} must render via createPortal`);
    assert.ok(src.includes('document.body'), `${file} must portal into document.body`);
  }
});

run('AcademyVideoPlayer has no dark-on-dark title (#0f172a) or light white transcript (#ffffff) contrast bugs', () => {
  const src = fs.readFileSync(path.join(ROOT, 'src/components/AcademyVideoPlayer.tsx'), 'utf8');
  assert.ok(!src.includes("color: '#0f172a'"), 'Found dark #0f172a text on dark video shell');
  assert.ok(!src.includes("background: '#ffffff'"), 'Found light #ffffff transcript box on dark video shell');
  assert.ok(!src.includes("background: '#f0fdfa'"), 'Found harsh #f0fdfa light badge on dark video shell');
});

run('TopBar and BottomToolbar preserve all critical data-testid contracts and unified HUD structure', () => {
  const topSrc = fs.readFileSync(path.join(ROOT, 'src/components/TopBar.tsx'), 'utf8');
  assert.ok(topSrc.includes('data-testid="hud-balance-btn"'), 'Missing hud-balance-btn');
  assert.ok(topSrc.includes('data-testid="hud-ai-capacity-btn"'), 'Missing hud-ai-capacity-btn');
  assert.ok(topSrc.includes('data-testid="hud-guide-btn"'), 'Missing hud-guide-btn');
  assert.ok(topSrc.includes('data-testid="hud-pause-menu-btn"'), 'Missing hud-pause-menu-btn');

  const dockSrc = fs.readFileSync(path.join(ROOT, 'src/components/BottomToolbar.tsx'), 'utf8');
  assert.ok(dockSrc.includes('data-testid="hud-bottom-dock"'), 'Missing hud-bottom-dock');
  assert.ok(dockSrc.includes('aria-current={active ? \'page\' : undefined}'), 'Missing aria-current accessibility state');
});

console.log(`ALL ${passed} UX/UI REDESIGN TESTS PASSED!`);
