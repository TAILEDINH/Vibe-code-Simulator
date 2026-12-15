import { useState } from 'react';
import { GraduationCap, PlayCircle } from 'lucide-react';
import { SKILL_DEFINITIONS, SKILL_ORDER } from '../data/skills';
import { getDict } from '../i18n';
import { GameState, SkillId } from '../types/game';
import type { AcademyTrackId, QuizSubmissionEvaluation } from '../core/academy/types';
import { getCanonicalAcademyProgress } from '../core/academy';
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
}

const PRIMARY_SKILL_ACTIVITIES: Record<
  SkillId,
  { vi: string[]; en: string[] }
> = {
  design: {
    vi: [
      'Học viện Thiết kế UI/UX (8 bài học + chứng chỉ)',
      'Giai đoạn Thiết kế giao diện khi tạo Sản phẩm mới',
      'Nâng cấp Sản phẩm hạng mục Cải thiện UI/UX',
    ],
    en: [
      'Design Skills Academy (8 lessons + track bonus)',
      'UI/UX Design stage during New Product Creation',
      'Product Upgrades focused on UI/UX Redesign',
    ],
  },
  technical: {
    vi: [
      'Học viện Kỹ thuật (8 bài học + chứng chỉ)',
      'Giai đoạn Kiến trúc, Lập trình & Kiểm thử QA khi tạo Sản phẩm',
      'Nâng cấp Tính năng mới, Sửa lỗi, Tái cấu trúc, Hiệu năng & Bảo mật',
    ],
    en: [
      'Technical Skills Academy (8 lessons + track bonus)',
      'Architecture, Implementation & QA stages on New Products',
      'Product Upgrades: New Features, Bug Fixes, Refactoring, Performance & Security',
    ],
  },
  product: {
    vi: [
      'Học viện Sản phẩm (8 bài học + chứng chỉ)',
      'Lập kế hoạch, Nghiên cứu, Đánh giá & Bàn giao Sản phẩm',
      'Nâng cấp Tính năng mới, Chiến lược & Nghiên cứu Thị trường',
    ],
    en: [
      'Product Skills Academy (8 lessons + track bonus)',
      'Planning, Discovery & Product Delivery milestones',
      'Product Upgrades (Features & Strategy) + Business Strategy',
    ],
  },
  business: {
    vi: [
      'Học viện Kinh doanh (8 bài học + chứng chỉ)',
      'Chiến dịch Marketing & Áp dụng Chiến lược Định giá/Mô hình doanh thu',
      'Nâng cấp Nội dung & Mô hình Kinh doanh + Bàn giao Sản phẩm',
    ],
    en: [
      'Business Skills Academy (8 lessons + track bonus)',
      'Marketing Campaigns & Business Strategy / Pricing updates',
      'Content & Business Upgrades + Product Delivery',
    ],
  },
  ai: {
    vi: [
      'Học viện Điều phối AI (10 bài học + chứng chỉ)',
      'Điều phối Agent qua các giai đoạn Thiết kế, Kiến trúc, Code & QA',
      'Hoàn thành Hợp đồng Vibe Studio & Nâng cấp quy trình AI',
    ],
    en: [
      'AI Skills Academy (10 lessons + track bonus)',
      'Steering AI Agents across Design, Architecture, Coding & QA',
      'Vibe Studio Client Contracts & AI-assisted Product Upgrades',
    ],
  },
};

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
  const [activeVideoConcept, setActiveVideoConcept] = useState<ConceptKey | null>(null);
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

  const canonicalProgress = getCanonicalAcademyProgress(state.academy);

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
            {isVi
              ? `Thư viện Video Minh họa (${CONCEPT_VISUAL_LIBRARY.length})`
              : `Visual Glossary Videos (${CONCEPT_VISUAL_LIBRARY.length})`}
          </button>
        </div>

        <span className="pill pill-teal mono" data-testid="academy-canonical-counter">
          {canonicalProgress.completedCount}/{canonicalProgress.totalLessons}{' '}
          {isVi ? 'Bài học Hoàn thành' : 'Lessons Completed'}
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

          {/* Primary Activities & Recent Authoritative XP Ledger */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
              gap: 12,
            }}
          >
            <div className="card" style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ fontSize: 13 }}>
                  {isVi ? 'Hoạt động Rèn luyện Chính' : 'Primary XP Activities'}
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
                const acts = isVi
                  ? PRIMARY_SKILL_ACTIVITIES[sk].vi
                  : PRIMARY_SKILL_ACTIVITIES[sk].en;
                return (
                  <div
                    key={sk}
                    style={{
                      padding: '8px 10px',
                      borderRadius: 10,
                      borderLeft: `3px solid ${def.color}`,
                      background: 'var(--bg-subtle)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 4,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 700 }}>
                      <span>{d.skills[sk].name}</span>
                      <span className="mono">
                        Lv.{snap.level} ({snap.currentXp}/{snap.xpForNextLevel} XP)
                      </span>
                    </div>
                    <ul style={{ margin: 0, paddingLeft: 16, fontSize: 11.5, color: 'var(--ink-secondary)' }}>
                      {acts.map((line, i) => (
                        <li key={i}>{line}</li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>

            <div className="card" style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <strong style={{ fontSize: 13 }}>
                {isVi ? 'Nhật ký XP Gần đây (Sổ cái Chuẩn)' : 'Recent XP Gains (Authoritative Ledger)'}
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
                            {d.skills[ev.skillId].shortName} • {ev.sourceSystem}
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
