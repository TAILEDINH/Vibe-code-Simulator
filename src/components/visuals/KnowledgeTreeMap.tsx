import { CheckCircle2, Lock, Sparkles } from 'lucide-react';
import { COURSES } from '../../data/courses';
import { SKILL_DEFINITIONS, SKILL_ORDER } from '../../data/skills';
import { getDict } from '../../i18n';
import { GameState, SkillId } from '../../types/game';
import { GameIcon } from './GameIcon';

interface KnowledgeTreeMapProps {
  state: GameState;
  selectedSkill: SkillId | 'all';
  onSelectSkill: (skill: SkillId) => void;
}

/**
 * Interactive visual progression tree across all 5 studio skill domains
 * showing Locked -> Available -> Active -> Mastered progression states.
 */
export function KnowledgeTreeMap({
  state,
  selectedSkill,
  onSelectSkill,
}: KnowledgeTreeMapProps) {
  const isVi = state.locale === 'vi';
  const d = getDict(state.locale);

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
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 800, fontSize: 13.5 }}>
          <GameIcon name="skills" size={16} color="var(--teal-dark)" />
          {isVi ? 'Bản đồ Cây Tri thức Xưởng AI' : 'AI Studio Knowledge Progression Tree'}
        </span>
        <span className="mono" style={{ fontSize: 11.5, color: 'var(--ink-secondary)' }}>
          {state.completedCourseIds.length}/{COURSES.length} {isVi ? 'chứng chỉ' : 'mastered'}
        </span>
      </div>

      {/* Connected Skill Branches */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
          gap: 9,
        }}
      >
        {SKILL_ORDER.map((skillId) => {
          const def = SKILL_DEFINITIONS[skillId];
          const sk = state.skills[skillId];
          const domainCourses = COURSES.filter((c) => c.skillId === skillId).sort(
            (a, b) => a.tier - b.tier
          );
          const isSelected = selectedSkill === skillId;

          return (
            <button
              key={skillId}
              type="button"
              onClick={() => onSelectSkill(skillId)}
              style={{
                textAlign: 'left',
                cursor: 'pointer',
                padding: 10,
                borderRadius: 12,
                background: isSelected ? 'var(--surface-elevated)' : 'var(--surface-secondary)',
                border: `1.5px solid ${isSelected ? def.color : 'var(--border-soft)'}`,
                borderLeft: `4px solid ${def.color}`,
                display: 'flex',
                flexDirection: 'column',
                gap: 7,
                boxShadow: isSelected ? 'var(--shadow-card)' : undefined,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 5 }}>
                <span style={{ fontWeight: 800, fontSize: 12.5, color: 'var(--text-primary)' }}>
                  {d.skills[skillId].shortName}
                </span>
                <span className="pill mono" style={{ fontSize: 10.5, padding: '1px 6px' }}>
                  Lv.{sk.level}
                </span>
              </div>

              {/* Connected Course Tier Nodes */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                {domainCourses.map((c, idx) => {
                  const done = state.completedCourseIds.includes(c.id);
                  const active = state.activeCourse?.courseId === c.id;
                  const unlocked = sk.level >= c.requiredLevel;
                  const locCourse = d.catalogs.courses[c.id as keyof typeof d.catalogs.courses];

                  const badgeBg = done
                    ? 'var(--teal)'
                    : active
                    ? 'var(--amber)'
                    : unlocked
                    ? 'var(--paper)'
                    : 'var(--bg-subtle)';
                  const badgeColor = done || active ? '#fff' : unlocked ? 'var(--ink-primary)' : 'var(--ink-muted)';

                  return (
                    <div key={c.id} style={{ display: 'flex', alignItems: 'center', gap: 4, flex: 1 }}>
                      <span
                        title={`${locCourse?.title ?? c.title} (${
                          done ? 'Mastered' : active ? 'Active' : unlocked ? 'Available' : 'Locked'
                        })`}
                        style={{
                          width: 24,
                          height: 24,
                          borderRadius: 7,
                          background: badgeBg,
                          color: badgeColor,
                          border: `1.5px solid ${done ? 'var(--teal-dark)' : unlocked ? def.color : 'var(--border-strong)'}`,
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: 10,
                          fontWeight: 800,
                        }}
                      >
                        {done ? (
                          <CheckCircle2 size={12} />
                        ) : active ? (
                          <Sparkles size={12} />
                        ) : unlocked ? (
                          `T${c.tier}`
                        ) : (
                          <Lock size={11} />
                        )}
                      </span>
                      {idx < domainCourses.length - 1 && (
                        <span
                          style={{
                            flex: 1,
                            height: 2,
                            background: done ? 'var(--teal)' : 'var(--border-strong)',
                          }}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
