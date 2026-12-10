import { useState } from 'react';
import { GraduationCap } from 'lucide-react';
import { SKILL_ORDER } from '../data/skills';
import { getDict } from '../i18n';
import { GameState, SkillId } from '../types/game';
import type { AcademyTrackId, QuizSubmissionEvaluation } from '../core/academy/types';
import { ACADEMY_LESSONS } from '../core/academy';
import { AcademyQuizPanel } from './AcademyQuizPanel';
import {
  CONCEPT_VISUAL_LIBRARY,
  ConceptIllustration,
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
  ) => { evaluation: QuizSubmissionEvaluation; xpAwarded: number } | undefined;
  onDismissAcademyRecommendation?: (recommendationId: string) => void;
  onSaveLessonStep?: (lessonId: string, step: number) => void;
  onCompleteLesson?: (lessonId: string) => void;
}

export function SkillAcademy({
  state,
  initialSkillFilter = 'all',
  initialConceptId = null,
  onSubmitAcademyAnswer,
  onDismissAcademyRecommendation,
  onSaveLessonStep,
  onCompleteLesson,
}: SkillAcademyProps) {
  const [academyTab, setAcademyTab] = useState<AcademyViewTab>('hub');
  const [selectedSkill, setSelectedSkill] = useState<SkillId | 'all'>(
    initialSkillFilter
  );
  const d = getDict(state.locale);
  const isVi = state.locale === 'vi';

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

  const completedConceptsCount = Object.values(
    state.academy?.conceptMastery ?? {}
  ).filter((m) => m.status === 'competent' || m.status === 'mastered').length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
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
            {isVi ? 'Trung tâm 5 Học viện' : '5 Learning Academies'}
          </button>
          <button
            type="button"
            className={`btn btn-sm ${academyTab === 'skills' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setAcademyTab('skills')}
          >
            <GameIcon name="skills" size={13} />
            {isVi ? 'Hồ sơ Kỹ năng Thực tế' : 'Skill Profile & XP'}
          </button>
          <button
            type="button"
            className={`btn btn-sm ${academyTab === 'labs' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setAcademyTab('labs')}
          >
            <GameIcon name="lab" size={13} />
            {isVi ? 'Phòng Thí nghiệm Tương tác (6)' : 'Interactive Labs (6)'}
          </button>
          <button
            type="button"
            className={`btn btn-sm ${academyTab === 'concepts' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setAcademyTab('concepts')}
          >
            <GameIcon name="knowledge" size={13} />
            {isVi ? 'Thư viện Minh họa (14)' : 'Concept Visuals (14)'}
          </button>
        </div>

        <span className="pill pill-teal mono">
          {completedConceptsCount}/{ACADEMY_LESSONS.length}{' '}
          {isVi ? 'Khái niệm Thành thạo' : 'Mastered Concepts'}
        </span>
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
              {isVi ? 'Vào 5 Học viện Thực hành' : 'Open 5 Practical Academies'}
            </button>
          </div>
        </div>
      )}

      {academyTab === 'labs' && <InteractiveAiLabs locale={state.locale} />}

      {academyTab === 'concepts' && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: 10,
          }}
        >
          {CONCEPT_VISUAL_LIBRARY.map((c) => (
            <div
              key={c.key}
              className="card"
              style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: 11 }}
            >
              <ConceptIllustration conceptKey={c.key} width={220} height={116} />
              <strong style={{ fontSize: 13.5 }}>{isVi ? c.titleVi : c.titleEn}</strong>
              <p
                style={{
                  margin: 0,
                  fontSize: 11.5,
                  color: 'var(--ink-secondary)',
                  lineHeight: 1.4,
                }}
              >
                {isVi ? c.taglineVi : c.taglineEn}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
