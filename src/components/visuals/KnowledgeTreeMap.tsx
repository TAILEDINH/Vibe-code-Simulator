import { isVietnameseLocale } from '../../i18n/locales';
import { CheckCircle2 } from 'lucide-react';
import { getCanonicalAcademyProgress } from '../../core/academy';
import type { AcademyTrackId } from '../../core/academy/types';
import { getSkillProgressSnapshot } from '../../core/skills';
import { SKILL_DEFINITIONS, SKILL_ORDER, getSkillRankLabel } from '../../data/skills';
import { getDict } from '../../i18n';
import { GameState, SkillId } from '../../types/game';
import { GameIcon } from './GameIcon';

interface KnowledgeTreeMapProps {
  state: GameState;
  selectedSkill: SkillId | 'all';
  onSelectSkill: (skill: SkillId) => void;
}

/**
 * Authoritative 5-Skill progression overview showing current level, XP progress bar
 * toward next level, rank, Practical vs Academy XP split, and 5-Academy lesson mastery.
 */
export function KnowledgeTreeMap({
  state,
  selectedSkill,
  onSelectSkill,
}: KnowledgeTreeMapProps) {
  const isVi = isVietnameseLocale(state.locale);
  const d = getDict(state.locale);
  const canonicalProgress = getCanonicalAcademyProgress(state.academy);
  const completedTracksCount = SKILL_ORDER.filter(
    (id) => canonicalProgress.byTrack[id as AcademyTrackId]?.progressPct === 100
  ).length;

  return (
    <div
      style={{
        background: 'var(--bg-tint)',
        border: '1px solid var(--border-soft)',
        borderRadius: 14,
        padding: 12,
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 8,
          flexWrap: 'wrap',
        }}
      >
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            fontWeight: 800,
            fontSize: 13.5,
          }}
        >
          <GameIcon name="skills" size={16} color="var(--teal-dark)" />
          {isVi
            ? 'Bản đồ Kỹ năng & Tiến độ Học viện'
            : 'Studio Skill Progression & Academy Mastery'}
        </span>
        <span className="mono" style={{ fontSize: 11.5, color: 'var(--ink-secondary)' }}>
          {canonicalProgress.completedCount}/{canonicalProgress.totalLessons}{' '}
          {isVi ? 'bài học' : 'lessons'} • {completedTracksCount}/{SKILL_ORDER.length}{' '}
          {isVi ? 'học viện' : 'academies'}
        </span>
      </div>

      {/* 5 Skill Progression Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(185px, 1fr))',
          gap: 9,
        }}
      >
        {SKILL_ORDER.map((skillId) => {
          const def = SKILL_DEFINITIONS[skillId];
          const snap = getSkillProgressSnapshot(state.skills[skillId]);
          const rankLabel = getSkillRankLabel(snap.level);
          const trackProg = canonicalProgress.byTrack[skillId as AcademyTrackId];
          const trackDone = trackProg?.progressPct === 100;
          const isSelected = selectedSkill === skillId;

          return (
            <button
              key={skillId}
              type="button"
              onClick={() => onSelectSkill(skillId)}
              data-testid={`skill-profile-card-${skillId}`}
              style={{
                textAlign: 'left',
                cursor: 'pointer',
                padding: 10,
                borderRadius: 12,
                background: isSelected
                  ? 'var(--surface-elevated)'
                  : 'var(--surface-secondary)',
                border: `1.5px solid ${isSelected ? def.color : 'var(--border-soft)'}`,
                borderLeft: `4px solid ${def.color}`,
                display: 'flex',
                flexDirection: 'column',
                gap: 7,
                boxShadow: isSelected ? 'var(--shadow-card)' : undefined,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 5,
                }}
              >
                <span
                  style={{
                    fontWeight: 800,
                    fontSize: 12.5,
                    color: 'var(--text-primary)',
                  }}
                >
                  {d.skills[skillId].shortName}
                </span>
                <span
                  className="pill mono"
                  style={{ fontSize: 11, padding: '1px 7px', fontWeight: 700 }}
                >
                  Lv.{snap.level}
                </span>
              </div>

              {/* XP Progress Bar toward next level */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    fontSize: 10.5,
                    color: 'var(--ink-secondary)',
                  }}
                >
                  <span>{rankLabel}</span>
                  <span className="mono">
                    {snap.currentXp}/{snap.xpForNextLevel} XP
                  </span>
                </div>
                <div
                  style={{
                    width: '100%',
                    height: 6,
                    borderRadius: 999,
                    background: 'var(--bg-subtle)',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      width: `${snap.progressPct}%`,
                      height: '100%',
                      borderRadius: 999,
                      background: def.color,
                      transition: 'width 200ms ease',
                    }}
                  />
                </div>
              </div>

              {/* Academy mastery + Practical/Course XP split */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: 10.5,
                  color: 'var(--ink-secondary)',
                }}
              >
                <span
                  className="mono"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 3,
                    color: trackDone ? 'var(--teal-dark)' : 'var(--ink-secondary)',
                    fontWeight: trackDone ? 700 : 500,
                  }}
                >
                  {trackDone && <CheckCircle2 size={11} />}
                  {trackProg?.completedLessons ?? 0}/{trackProg?.totalLessons ?? 0}{' '}
                  {isVi ? 'bài' : 'lessons'}
                </span>
                <span className="mono">
                  {snap.totalXpFromProjects}P / {snap.totalXpFromCourses}C
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
