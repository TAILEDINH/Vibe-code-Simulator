import { describe, expect, it } from 'vitest';
import {
  createInitialState,
  recordAcademyVideoProgressAction,
  recordGlossaryVideoWatchedAction,
} from '../../../engine/simulation';
import {
  HARD_MODE_MANDATORY_CURRICULUM,
  evaluateHardModeGate,
  getDifficultyProfile,
} from '../index';

describe('Difficulty Modes & Hard Mode Mandatory Academy Curriculum', () => {
  it('applies distinct economic profiles for Easy, Normal, and Hard', () => {
    const easy = getDifficultyProfile('easy');
    const normal = getDifficultyProfile('normal');
    const hard = getDifficultyProfile('hard');

    expect(easy.startingCashUsd).toBeGreaterThan(normal.startingCashUsd);
    expect(normal.startingCashUsd).toBeGreaterThan(hard.startingCashUsd);
    expect(easy.livingCostMult).toBeLessThan(normal.livingCostMult);
    expect(normal.livingCostMult).toBeLessThan(hard.livingCostMult);
    expect(hard.hardAcademyGating).toBe(true);
    expect(easy.hardAcademyGating).toBe(false);
    expect(normal.hardAcademyGating).toBe(false);
  });

  it('blocks Hard Mode advanced actions until real video playback AND lesson completion occur', () => {
    let hardState = createInitialState(1000, 'en-US', 'hard');
    const gateBefore = evaluateHardModeGate('hard', hardState.academy, 'advanced_design');
    expect(gateBefore.allowed).toBe(false);

    // Clicking/watching partial video (<85%) must NOT unlock
    hardState = recordAcademyVideoProgressAction(hardState, 'lesson_design_m1_foundations', 0.4, false);
    expect(evaluateHardModeGate('hard', hardState.academy, 'advanced_design').allowed).toBe(false);

    // Complete required videos + glossary + canonical completion for advanced_design
    const req = HARD_MODE_MANDATORY_CURRICULUM.find((r) => r.actionKey === 'advanced_design')!;
    for (const lid of req.requiredLessonIds) {
      hardState = recordAcademyVideoProgressAction(hardState, lid, 1.0, true);
      hardState = {
        ...hardState,
        academy: {
          ...hardState.academy,
          lessonProgress: {
            ...hardState.academy.lessonProgress,
            [lid]: {
              ...hardState.academy.lessonProgress[lid],
              completedAtSimMs: 2000,
              bestScorePct: 100,
            },
          },
        },
      };
    }
    for (const gk of req.requiredGlossaryConceptKeys) {
      hardState = recordGlossaryVideoWatchedAction(hardState, gk);
    }
    const gateAfter = evaluateHardModeGate('hard', hardState.academy, 'advanced_design');
    expect(gateAfter.allowed).toBe(true);
  });
});
