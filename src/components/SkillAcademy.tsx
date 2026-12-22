import { isVietnameseLocale } from '../i18n/locales';
import { useState } from 'react';
import { ArrowLeft, CheckCircle2, GraduationCap, PlayCircle } from 'lucide-react';
import { SKILL_DEFINITIONS, SKILL_ORDER } from '../data/skills';
import { getDict } from '../i18n';
import { getCompetencyUiCopy } from '../i18n/competencyCopy';
import { GameState, SkillId } from '../types/game';
import type { AcademyTrackId, QuizSubmissionEvaluation } from '../core/academy/types';
import {
  evaluatePlayerCompetencies,
  getCanonicalAcademyProgress,
} from '../core/academy';
import { formatGuideUi, getAcademyNavCopy } from '../core/guide';
import { getSkillProgressSnapshot } from '../core/skills';
import { GLOSSARY_VIDEO_CATALOG } from '../core/academy/glossaryVideoCatalog';
import { AcademyQuizPanel } from './AcademyQuizPanel';
import { GlossaryVideoModal } from './GlossaryVideoModal';
import {
  CONCEPT_VISUAL_LIBRARY,
  ConceptIllustration,
  ConceptKey,
  GameIcon,
  InteractiveAiLabs,
  KnowledgeTreeMap,
} from './visuals';

type AcademyViewTab = 'hub' | 'skills' | 'labs' | 'concepts';

interface SkillAcademyProps {
  state: GameState;
  initialSkillFilter?: SkillId | 'all';
  initialConceptId?: string | null;
  onEnrollCourse?: (courseId: string) => void;
  onStudyModule?: () => void;
  onSubmitAcademyAnswer?: (
    questionId: string,
    submittedAnswer: string | string[]
  ) =>
    | {
        evaluation: QuizSubmissionEvaluation;
        xpAwarded: number;
        lessonJustCompleted?: boolean;
        trackJustCompleted?: boolean;
      }
    | undefined;
  onDismissAcademyRecommendation?: (recommendationId: string) => void;
  onSaveLessonStep?: (lessonId: string, step: number) => void;
  onCompleteLesson?: (lessonId: string) => void;
  returnContext?: {
    window: 'development' | 'products';
    devView?: string;
    productId?: string | null;
    targetConceptId?: string | null;
  } | null;
  onReturnToContext?: () => void;
}

export function SkillAcademy({
  state,
  initialSkillFilter = 'all',
  initialConceptId = null,
  onSubmitAcademyAnswer,
  onDismissAcademyRecommendation,
  onSaveLessonStep,
  onCompleteLesson,
  returnContext = null,
  onReturnToContext,
}: SkillAcademyProps) {
  const [academyTab, setAcademyTab] = useState<AcademyViewTab>('hub');
  const [selectedSkill, setSelectedSkill] = useState<SkillId | 'all'>(
    initialSkillFilter
  );
  const [activeVideoConcept, setActiveVideoConcept] = useState<ConceptKey | null>(null);
  const d = getDict(state.locale);
  const isVi = isVietnameseLocale(state.locale);
  const academyNav = getAcademyNavCopy(state.locale);
  const compCopy = getCompetencyUiCopy(state.locale);
  const compSnapshot = evaluatePlayerCompetencies(state.academy, state.skills);
  const targetConceptCompleted = Boolean(
    returnContext?.targetConceptId &&
      Object.values(compSnapshot.byId).some(
        (c) => c.def.conceptId === returnContext.targetConceptId && c.acquired
      )
  );

  const initialTrackId: AcademyTrackId | null =
    initialSkillFilter !== 'all' ? (initialSkillFilter as AcademyTrackId) : null;

  const totalPractical = SKILL_ORDER.reduce(
    (s, id) => s + state.skills[id].totalXpFromProjects,
    0
  );
  const totalCourses = SKILL_ORDER.reduce(
    (s, id) => s + state.skills[id].totalXpFromCourses,
    0
  );
  const totalXp = Math.max(1, totalPractical + totalCourses);
  const practicalPct = Math.round((totalPractical / totalXp) * 100);

  const canonicalProgress = getCanonicalAcademyProgress(state.academy);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {returnContext && onReturnToContext && (
        <div
          className="card"
          data-testid="academy-return-context-bar"
          style={{
            padding: '8px 12px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            flexWrap: 'wrap',
            background: targetConceptCompleted
              ? 'var(--status-success-bg, var(--teal-soft))'
              : 'var(--bg-tint)',
            borderColor: targetConceptCompleted
              ? 'var(--status-success-border, var(--teal-dark))'
              : 'var(--border-subtle)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, fontWeight: 700 }}>
            {targetConceptCompleted ? (
              <CheckCircle2 size={15} color="var(--teal-dark)" />
            ) : (
              <GraduationCap size={15} color="var(--amber-dark)" />
            )}
            <span>
              {targetConceptCompleted
                ? compCopy.lessonCompletedReady
                : compCopy.lockedMethodHint}
            </span>
          </div>
          <button
            type="button"
            className={`btn btn-sm ${targetConceptCompleted ? 'btn-primary' : 'btn-outline'}`}
            onClick={onReturnToContext}
          >
            <ArrowLeft size={13} />
            {returnContext.window === 'products'
              ? compCopy.returnToProduct
              : compCopy.returnToProject}
          </button>
        </div>
      )}
      {/* Top Academy Navigation (NO passive GameClock timer courses!) */}
      <div
        style={{
          display: 'flex',
          gap: 7,
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`btn btn-sm ${academyTab === 'hub' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setAcademyTab('hub')}
          >
            <GraduationCap size={13} />
            {academyNav.tabHub}
          </button>
          <button
            type="button"
            className={`btn btn-sm ${academyTab === 'skills' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setAcademyTab('skills')}
          >
            <GameIcon name="skills" size={13} />
            {academyNav.tabSkills}
          </button>
          <button
            type="button"
            className={`btn btn-sm ${academyTab === 'labs' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setAcademyTab('labs')}
          >
            <GameIcon name="lab" size={13} />
            {academyNav.tabLabs}
          </button>
          <button
            type="button"
            className={`btn btn-sm ${academyTab === 'concepts' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setAcademyTab('concepts')}
          >
            <GameIcon name="knowledge" size={13} />
            {formatGuideUi(academyNav.tabGlossary, { count: CONCEPT_VISUAL_LIBRARY.length })}
          </button>
        </div>

        {academyTab !== 'hub' && (
          <span className="mono" style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)' }} data-testid="academy-canonical-counter">
            {canonicalProgress.completedCount}/{canonicalProgress.totalLessons}{' '}
            {academyNav.lessonsCompleted}
          </span>
        )}
      </div>

      {academyTab === 'hub' && (
        <AcademyQuizPanel
          state={state}
          initialConceptId={initialConceptId}
          initialTrackId={initialTrackId}
          onSubmitAnswer={(qId, ans) => onSubmitAcademyAnswer?.(qId, ans)}
          onDismissRecommendation={(recId) => onDismissAcademyRecommendation?.(recId)}
          onSaveLessonStep={onSaveLessonStep}
          onCompleteLesson={onCompleteLesson}
        />
      )}

      {academyTab === 'skills' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <KnowledgeTreeMap
            state={state}
            selectedSkill={selectedSkill}
            onSelectSkill={(sk) => setSelectedSkill((prev) => (prev === sk ? 'all' : sk))}
          />

          <div
            className="card"
            style={{
              background: 'var(--bg-tint)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 10,
              flexWrap: 'wrap',
              padding: '10px 13px',
            }}
          >
            <div style={{ fontSize: 12.5 }}>
              <strong>{d.academy.philosophyTitle}</strong>
              <div style={{ color: 'var(--ink-secondary)', marginTop: 2 }}>
                {d.academy.practicalXp}{' '}
                <strong className="mono">{totalPractical}</strong> ({practicalPct}%) •{' '}
                {d.academy.courseXp}{' '}
                <strong className="mono">{totalCourses}</strong> ({100 - practicalPct}%)
              </div>
            </div>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => setAcademyTab('hub')}
            >
              {academyNav.openPracticalAcademies}
            </button>
          </div>

          {/* Primary Activities & Recent Authoritative XP Ledger */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
              gap: 12,
            }}
          >
            <div className="card" style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ fontSize: 13.5, color: 'var(--text-primary)' }}>
                  {isVi ? 'Tiến độ Kỹ năng' : 'Skill Progress'}
                </strong>
                {selectedSkill !== 'all' && (
                  <button
                    type="button"
                    className="btn btn-xs btn-outline"
                    onClick={() => setSelectedSkill('all')}
                  >
                    {isVi ? 'Xem tất cả 5' : 'Show all 5'}
                  </button>
                )}
              </div>
              {(selectedSkill === 'all' ? SKILL_ORDER : [selectedSkill]).map((sk) => {
                const def = SKILL_DEFINITIONS[sk];
                const snap = getSkillProgressSnapshot(state.skills[sk]);
                const trackTier = compSnapshot.trackTiers[sk];
                const trackAcq = compSnapshot.trackAcquiredCount[sk];
                const tierLabel =
                  trackTier === 'advanced'
                    ? compCopy.tierAdvanced
                    : trackTier === 'intermediate'
                    ? compCopy.tierIntermediate
                    : compCopy.tierBasic;
                const xpPct = Math.max(
                  0,
                  Math.min(100, Math.round((snap.currentXp / Math.max(1, snap.xpForNextLevel)) * 100))
                );
                return (
                  <div
                    key={sk}
                    data-testid={`skill-progress-row-${sk}`}
                    style={{
                      padding: '12px 14px',
                      borderRadius: 11,
                      borderLeft: `3px solid ${def.color}`,
                      background: 'var(--surface-secondary)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 8,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>
                        {d.skills[sk].name}
                        <span
                          className={`pill ${
                            trackTier === 'advanced'
                              ? 'pill-teal'
                              : trackTier === 'intermediate'
                              ? 'pill-amber'
                              : ''
                          }`}
                          style={{ fontSize: 10, padding: '2px 7px' }}
                        >
                          {tierLabel} ({trackAcq}/2)
                        </span>
                      </span>
                      <span className="mono" style={{ fontSize: 12, display: 'inline-flex', alignItems: 'baseline', gap: 6 }}>
                        <strong style={{ color: 'var(--text-primary)' }}>Lv.{snap.level}</strong>
                        <span style={{ fontSize: 11, color: 'var(--text-tertiary)' }}>
                          {snap.currentXp}/{snap.xpForNextLevel} XP
                        </span>
                      </span>
                    </div>
                    <div
                      className="progress-track"
                      style={{ height: 6, background: 'var(--surface-recessed)' }}
                    >
                      <div
                        className="progress-fill"
                        style={{ width: `${xpPct}%`, background: def.color }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="card" style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <strong style={{ fontSize: 13 }}>
                {isVi ? 'Nhật ký XP gần đây' : 'Recent XP Gains'}
              </strong>
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                  maxHeight: 340,
                  overflowY: 'auto',
                }}
              >
                {(state.skillLedger?.recentEvents ?? [])
                  .filter((ev) => selectedSkill === 'all' || ev.skillId === selectedSkill)
                  .slice(0, 18)
                  .map((ev) => {
                    const def = SKILL_DEFINITIONS[ev.skillId];
                    return (
                      <div
                        key={ev.eventId}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: 8,
                          padding: '6px 9px',
                          borderRadius: 8,
                          background: 'var(--bg-subtle)',
                          fontSize: 11.5,
                        }}
                      >
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
                          <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                            {isVi ? ev.labelVi : ev.labelEn}
                          </span>
                          <span style={{ fontSize: 10.5, color: 'var(--ink-secondary)' }}>
                            {d.skills[ev.skillId].shortName}
                          </span>
                        </div>
                        <span
                          className="pill mono"
                          style={{
                            borderColor: def.color,
                            color: 'var(--text-primary)',
                            fontWeight: 700,
                            flexShrink: 0,
                          }}
                        >
                          +{ev.xpAwarded} XP
                        </span>
                      </div>
                    );
                  })}
                {(state.skillLedger?.recentEvents ?? []).filter(
                  (ev) => selectedSkill === 'all' || ev.skillId === selectedSkill
                ).length === 0 && (
                  <div style={{ fontSize: 12, color: 'var(--ink-secondary)', padding: 8 }}>
                    {isVi
                      ? 'Hoàn thành bài học Học viện, tạo Sản phẩm mới hoặc Nâng cấp Sản phẩm để ghi nhận XP.'
                      : 'Complete Academy lessons, create products, or ship upgrades to record XP gains.'}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {academyTab === 'labs' && <InteractiveAiLabs locale={state.locale} />}

      {academyTab === 'concepts' && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(255px, 1fr))',
            gap: 12,
          }}
        >
          {CONCEPT_VISUAL_LIBRARY.map((c) => {
            const vidEntry = GLOSSARY_VIDEO_CATALOG[c.key];
            const sec = Math.round(vidEntry?.videoAsset.durationSec ?? 25);
            const durLabel = `0:${String(sec).padStart(2, '0')}`;
            return (
              <button
                key={c.key}
                type="button"
                data-testid={`glossary-card-${c.key}`}
                className="card"
                onClick={() => setActiveVideoConcept(c.key)}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                  padding: 11,
                  textAlign: 'left',
                  cursor: 'pointer',
                  background: 'var(--surface-panel)',
                  border: '1px solid var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              >
                <div style={{ position: 'relative', width: '100%' }}>
                  <ConceptIllustration conceptKey={c.key} width={640} height={360} />
                  <span
                    className="mono"
                    style={{
                      position: 'absolute',
                      left: 6,
                      bottom: 6,
                      padding: '2px 6px',
                      borderRadius: 5,
                      background: 'rgba(15, 23, 42, 0.84)',
                      border: '1px solid rgba(255, 255, 255, 0.2)',
                      color: '#F8FAFC',
                      fontSize: 10,
                      fontWeight: 700,
                    }}
                  >
                    {durLabel}
                  </span>
                  <span
                    style={{
                      position: 'absolute',
                      right: 6,
                      bottom: 6,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      padding: '3px 8px',
                      borderRadius: 6,
                      background: 'var(--primary)',
                      border: '1px solid var(--primary-hover)',
                      color: '#FFFFFF',
                      fontSize: 10.5,
                      fontWeight: 700,
                    }}
                  >
                    <PlayCircle size={12} />
                    {isVi ? 'Xem Video' : 'Watch Video'}
                  </span>
                </div>
                <strong style={{ fontSize: 13.5, color: 'var(--text-primary)' }}>
                  {isVi ? c.titleVi : c.titleEn}
                </strong>
                <p
                  style={{
                    margin: 0,
                    fontSize: 11.5,
                    color: 'var(--text-secondary)',
                    lineHeight: 1.45,
                  }}
                >
                  {isVi ? c.taglineVi : c.taglineEn}
                </p>
              </button>
            );
          })}
        </div>
      )}

      <GlossaryVideoModal
        conceptKey={activeVideoConcept}
        locale={state.locale}
        onClose={() => setActiveVideoConcept(null)}
      />
    </div>
  );
}
