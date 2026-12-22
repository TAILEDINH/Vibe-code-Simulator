import { isVietnameseLocale } from '../../i18n/locales';
import { useMemo, useState } from 'react';
import { FULL_DEFAULT_MODEL_CATALOG } from '../../core/ai/defaults';
import { Locale } from '../../i18n/types';
import { AgentRoleAvatar } from './AgentRoleAvatar';
import { GameIcon } from './GameIcon';
import { ModelSpecCard } from './ModelSpecCard';

export type AiLabId =
  | 'tokens'
  | 'context'
  | 'orchestration'
  | 'router'
  | 'qa'
  | 'models';

interface InteractiveAiLabsProps {
  locale: Locale;
}

const CONTEXT_CHUNKS = [
  { id: 'system', labelVi: 'System Rules (Chỉ dẫn)', labelEn: 'System Prompt', tokens: 2_000, color: '#347d83' },
  { id: 'spec', labelVi: 'Tài liệu Specs PRD', labelEn: 'Product Specs PRD', tokens: 3_500, color: '#e7a45b' },
  { id: 'code', labelVi: 'Mã nguồn Repo (Src)', labelEn: 'Repository Codebase', tokens: 5_000, color: '#4f635e' },
  { id: 'history', labelVi: 'Lịch sử Chat Dài', labelEn: 'Long Chat History', tokens: 3_000, color: '#d97b54' },
];

/**
 * Six interactive hands-on visual AI labs enabling discovery through direct
 * experimentation rather than textbook paragraphs.
 */
export function InteractiveAiLabs({ locale }: InteractiveAiLabsProps) {
  const isVi = isVietnameseLocale(locale);
  const [lab, setLab] = useState<AiLabId>('tokens');

  // Lab 1: Tokens
  const [promptSize, setPromptSize] = useState<'short' | 'medium' | 'large'>('medium');
  const tokenStats =
    promptSize === 'short'
      ? { input: 250, output: 180, units: 3 }
      : promptSize === 'medium'
      ? { input: 1_200, output: 900, units: 6 }
      : { input: 4_800, output: 2_600, units: 10 };

  // Lab 2: Context Window
  const maxCtx = 8_000;
  const [selectedChunks, setSelectedChunks] = useState<string[]>(['system', 'spec']);
  const totalCtxUsed = selectedChunks.reduce(
    (s, id) => s + (CONTEXT_CHUNKS.find((c) => c.id === id)?.tokens ?? 0),
    0
  );
  const ctxOverflow = totalCtxUsed > maxCtx;

  // Lab 3: Agent Orchestration
  const [orchMode, setOrchMode] = useState<'sequential' | 'parallel'>('parallel');

  // Lab 4: Router Behavior
  const [routerUnlockedSim, setRouterUnlockedSim] = useState(false);
  const [acct1ExhaustedSim, setAcct1ExhaustedSim] = useState(false);

  // Lab 5: QA Station
  const [skipQaSim, setSkipQaSim] = useState(false);

  // Lab 6: Model Selection (real catalog comparison)
  const [taskGoal, setTaskGoal] = useState<'fast_draft' | 'deep_code' | 'long_research'>('fast_draft');
  const labModels = useMemo(() => {
    const ids =
      taskGoal === 'fast_draft'
        ? ['openai/gpt-4.1-nano', 'google/gemini-2.5-flash-lite', 'openai/gpt-5']
        : taskGoal === 'deep_code'
        ? ['openai/gpt-4.1-mini', 'anthropic/claude-sonnet-4.5', 'openai/gpt-5']
        : ['deepseek/deepseek-chat-v3', 'google/gemini-2.5-pro', 'openai/gpt-4.1'];
    return ids.map((id) => FULL_DEFAULT_MODEL_CATALOG[id]).filter(Boolean);
  }, [taskGoal]);

  const tabs: Array<{ id: AiLabId; icon: 'tokens' | 'context_window' | 'orchestration' | 'router' | 'testing' | 'model'; vi: string; en: string }> = [
    { id: 'tokens', icon: 'tokens', vi: '1. Tokens', en: '1. Tokens' },
    { id: 'context', icon: 'context_window', vi: '2. Context', en: '2. Context' },
    { id: 'orchestration', icon: 'orchestration', vi: '3. Agents', en: '3. Agents' },
    { id: 'router', icon: 'router', vi: '4. Router', en: '4. Router' },
    { id: 'qa', icon: 'testing', vi: '5. QA/Eval', en: '5. QA/Eval' },
    { id: 'models', icon: 'model', vi: '6. Models', en: '6. Models' },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            className={`btn btn-sm ${lab === t.id ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setLab(t.id)}
          >
            <GameIcon name={t.icon} size={13} />
            {isVi ? t.vi : t.en}
          </button>
        ))}
      </div>

      {/* LAB 1: TOKENS FLOW */}
      {lab === 'tokens' && (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <strong style={{ fontSize: 14.5 }}>
              {isVi ? 'Thí nghiệm 1: Dòng chảy Input → Output Token' : 'Lab 1: Watch Input & Output Tokens Flow'}
            </strong>
            <div style={{ display: 'flex', gap: 6 }}>
              {(['short', 'medium', 'large'] as const).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  className={`btn btn-xs ${promptSize === sz ? 'btn-secondary' : 'btn-outline'}`}
                  onClick={() => setPromptSize(sz)}
                >
                  {sz === 'short' ? (isVi ? 'Ngắn' : 'Short') : sz === 'medium' ? (isVi ? 'Vừa' : 'Medium') : isVi ? 'Lớn' : 'Large'}
                </button>
              ))}
            </div>
          </div>

          <svg width="100%" viewBox="0 0 460 110" style={{ background: 'var(--surface-secondary)', borderRadius: 12, border: '1px solid var(--border-soft)' }} fill="none">
            <rect x="16" y="28" width="104" height="54" rx="10" fill="#1E2C39" stroke="#F59E0B" strokeWidth="1.8" />
            <text x="68" y="51" textAnchor="middle" fontSize="11" fontWeight="700" fill="#FBBF24">Input Prompt</text>
            <text x="68" y="68" textAnchor="middle" fontSize="11" fontWeight="800" fill="#F8FAFC">{tokenStats.input.toLocaleString()} tok</text>

            {/* Animated flowing line in */}
            <line x1="120" y1="55" x2="184" y2="55" stroke="#F59E0B" strokeWidth="3" strokeDasharray="6 4" className="flow-dash-anim" />
            {Array.from({ length: Math.min(5, Math.ceil(tokenStats.units / 2)) }).map((_, i) => (
              <rect key={`in_${i}`} x={126 + i * 11} y="49" width="7" height="12" rx="2" fill="#FBBF24" />
            ))}

            {/* Model Core */}
            <polygon points="230,18 266,38 266,72 230,92 194,72 194,38" fill="#1E3A4C" stroke="#38BDF8" strokeWidth="2.2" />
            <circle cx="230" cy="55" r="12" fill="#0F172A" stroke="#38BDF8" strokeWidth="1.2" />
            <circle cx="230" cy="55" r="4.5" fill="#4ADE80" />

            {/* Flowing line out */}
            <line x1="274" y1="55" x2="340" y2="55" stroke="#22C55E" strokeWidth="3" strokeDasharray="6 4" className="flow-dash-anim" />
            {Array.from({ length: Math.min(5, Math.ceil(tokenStats.units / 2)) }).map((_, i) => (
              <rect key={`out_${i}`} x={280 + i * 11} y="49" width="7" height="12" rx="2" fill="#4ADE80" />
            ))}

            <rect x="340" y="28" width="104" height="54" rx="10" fill="#1B322C" stroke="#22C55E" strokeWidth="1.8" />
            <text x="392" y="51" textAnchor="middle" fontSize="11" fontWeight="700" fill="#4ADE80">Output Code</text>
            <text x="392" y="68" textAnchor="middle" fontSize="11" fontWeight="800" fill="#F8FAFC">{tokenStats.output.toLocaleString()} tok</text>
          </svg>

          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--ink-secondary)', flexWrap: 'wrap', gap: 6 }}>
            <span>
              {isVi
                ? 'Prompt càng dài + yêu cầu trả lời chi tiết càng tốn nhiều Quota Token.'
                : 'Larger prompts and longer answers consume more input + output tokens.'}
            </span>
            <strong className="mono">
              {isVi ? 'Tổng trừ Quota:' : 'Total Burn:'} {(tokenStats.input + tokenStats.output).toLocaleString()} tokens
            </strong>
          </div>
        </div>
      )}

      {/* LAB 2: CONTEXT WINDOW */}
      {lab === 'context' && (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <strong style={{ fontSize: 14.5 }}>
              {isVi ? 'Thí nghiệm 2: Thử nhồi dữ liệu vào Context Window (Giới hạn 8,000)' : 'Lab 2: Context Window Capacity (8,000 Token Limit)'}
            </strong>
            <span className={`pill mono ${ctxOverflow ? '' : 'pill-teal'}`} style={ctxOverflow ? { background: 'var(--danger-soft)', color: 'var(--danger)' } : undefined}>
              {totalCtxUsed.toLocaleString()} / {maxCtx.toLocaleString()}
            </span>
          </div>

          <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap' }}>
            {CONTEXT_CHUNKS.map((ch) => {
              const active = selectedChunks.includes(ch.id);
              return (
                <button
                  key={ch.id}
                  type="button"
                  className={`btn btn-sm ${active ? 'btn-secondary' : 'btn-outline'}`}
                  onClick={() =>
                    setSelectedChunks((prev) =>
                      prev.includes(ch.id) ? prev.filter((x) => x !== ch.id) : [...prev, ch.id]
                    )
                  }
                >
                  {active ? '✓ ' : '+ '}
                  {isVi ? ch.labelVi : ch.labelEn} ({ch.tokens.toLocaleString()})
                </button>
              );
            })}
          </div>

          {/* Context Container Meter */}
          <div
            style={{
              height: 36,
              borderRadius: 10,
              border: `2px solid ${ctxOverflow ? 'var(--danger)' : 'var(--graphite)'}`,
              background: 'var(--bg-tint)',
              display: 'flex',
              overflow: 'hidden',
              padding: 3,
              gap: 3,
            }}
          >
            {CONTEXT_CHUNKS.filter((c) => selectedChunks.includes(c.id)).map((c) => (
              <div
                key={c.id}
                style={{
                  width: `${Math.min(100, (c.tokens / maxCtx) * 100)}%`,
                  background: ctxOverflow ? 'var(--danger)' : c.color,
                  borderRadius: 6,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#fff',
                  fontSize: 10.5,
                  fontWeight: 700,
                  overflow: 'hidden',
                }}
              >
                {c.tokens / 1000}k
              </div>
            ))}
          </div>

          <div style={{ fontSize: 12, color: ctxOverflow ? 'var(--danger)' : 'var(--ink-secondary)', fontWeight: ctxOverflow ? 700 : 500 }}>
            {ctxOverflow
              ? isVi
                ? 'VƯỢT NGƯỠNG CONTEXT! Yêu cầu bị từ chối hoặc phải cắt bớt thông tin cũ.'
                : 'CONTEXT OVERFLOW! Request is rejected or older context must be dropped.'
              : isVi
              ? 'Còn trống không gian — AI đọc trọn vẹn toàn bộ thông tin đã đưa vào.'
              : 'Healthy fit — AI retains all selected instructions and files.'}
          </div>
        </div>
      )}

      {/* LAB 3: AGENT ORCHESTRATION */}
      {lab === 'orchestration' && (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <strong style={{ fontSize: 14.5 }}>
              {isVi ? 'Thí nghiệm 3: So sánh Tuần tự vs Song song (Orchestration)' : 'Lab 3: Sequential vs Parallel Agent Orchestration'}
            </strong>
            <div style={{ display: 'flex', gap: 6 }}>
              <button type="button" className={`btn btn-xs ${orchMode === 'sequential' ? 'btn-secondary' : 'btn-outline'}`} onClick={() => setOrchMode('sequential')}>
                {isVi ? 'Tuần tự (18h)' : 'Sequential (18h)'}
              </button>
              <button type="button" className={`btn btn-xs ${orchMode === 'parallel' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setOrchMode('parallel')}>
                {isVi ? 'Song song (8h)' : 'Parallel (8h)'}
              </button>
            </div>
          </div>

          {orchMode === 'sequential' ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', padding: 10, background: 'var(--bg-tint)', borderRadius: 12 }}>
              <AgentRoleAvatar role="researcher" size={34} status="working" />
              <span>→</span>
              <AgentRoleAvatar role="designer" size={34} status="waiting" />
              <span>→</span>
              <AgentRoleAvatar role="coder" size={34} status="waiting" />
              <span>→</span>
              <AgentRoleAvatar role="qa" size={34} status="idle" />
              <span className="pill pill-amber mono" style={{ marginLeft: 'auto' }}>6h + 4h + 6h + 2h = 18h</span>
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', padding: 10, background: 'var(--teal-soft)', borderRadius: 12 }}>
              <AgentRoleAvatar role="planner" size={34} status="working" />
              <span>→</span>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <AgentRoleAvatar role="researcher" size={28} status="working" />
                  <span style={{ fontSize: 11, fontWeight: 700 }}>Research</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <AgentRoleAvatar role="designer" size={28} status="working" />
                  <span style={{ fontSize: 11, fontWeight: 700 }}>UI Design</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <AgentRoleAvatar role="coder" size={28} status="working" />
                  <span style={{ fontSize: 11, fontWeight: 700 }}>Core Code</span>
                </div>
              </div>
              <span>→</span>
              <AgentRoleAvatar role="qa" size={34} status="working" />
              <span className="pill pill-teal mono" style={{ marginLeft: 'auto' }}>Max(6h) + 2h = 8h</span>
            </div>
          )}
        </div>
      )}

      {/* LAB 4: ROUTER */}
      {lab === 'router' && (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <strong style={{ fontSize: 14.5 }}>
              {isVi ? 'Thí nghiệm 4: Hành vi Router Trước & Sau Mở Khóa' : 'Lab 4: Pre-Router Manual Mode vs Unlocked Auto-Router'}
            </strong>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                className={`btn btn-xs ${!routerUnlockedSim ? 'btn-secondary' : 'btn-outline'}`}
                onClick={() => setRouterUnlockedSim(false)}
              >
                {isVi ? 'Trước mở khóa (Thủ công)' : 'Locked (Manual)'}
              </button>
              <button
                type="button"
                className={`btn btn-xs ${routerUnlockedSim ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setRouterUnlockedSim(true)}
              >
                {isVi ? 'Đã mở Router' : 'Router Unlocked'}
              </button>
              <button
                type="button"
                className="btn btn-xs btn-outline"
                onClick={() => setAcct1ExhaustedSim((v) => !v)}
              >
                {acct1ExhaustedSim
                  ? isVi
                    ? 'Nạp lại Account #1'
                    : 'Refill Account #1'
                  : isVi
                  ? 'Làm cạn Account #1'
                  : 'Deplete Account #1'}
              </button>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', gap: 10, alignItems: 'center', padding: 10, borderRadius: 12, background: 'var(--bg-tint)' }}>
            <div style={{ padding: 9, borderRadius: 10, background: 'var(--paper)', border: '1px solid var(--border-strong)', textAlign: 'center' }}>
              <strong style={{ fontSize: 12 }}>Project</strong>
              <div style={{ fontSize: 11, marginTop: 4, fontWeight: 700, color: acct1ExhaustedSim && !routerUnlockedSim ? 'var(--danger)' : 'var(--teal-dark)' }}>
                {acct1ExhaustedSim && !routerUnlockedSim
                  ? isVi
                    ? 'PAUSED (Chờ đổi tay hoặc Reset)'
                    : 'PAUSED (Switch Manually or Wait)'
                  : isVi
                  ? 'Đang chạy trơn tru'
                  : 'Running Smoothly'}
              </div>
            </div>

            <div style={{ textAlign: 'center' }}>
              <GameIcon
                name="router"
                size={22}
                color={routerUnlockedSim ? 'var(--teal-dark)' : 'var(--amber-dark)'}
              />
              <div style={{ fontSize: 10.5, fontWeight: 800 }}>
                {routerUnlockedSim ? 'AUTO FAILOVER →' : 'LOCKED PIN'}
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ padding: '6px 9px', borderRadius: 8, background: acct1ExhaustedSim ? 'var(--danger-soft)' : 'var(--teal-soft)', fontSize: 11.5, fontWeight: 700 }}>
                Account #1: {acct1ExhaustedSim ? (isVi ? '0% (Cạn)' : '0% (Empty)') : '100%'}
              </div>
              <div style={{ padding: '6px 9px', borderRadius: 8, background: acct1ExhaustedSim && routerUnlockedSim ? 'var(--teal-soft)' : 'var(--paper)', border: '1px solid var(--border-soft)', fontSize: 11.5, fontWeight: 700 }}>
                Account #2: {acct1ExhaustedSim && routerUnlockedSim ? (isVi ? 'Đang gánh tự động!' : 'Serving Failover!') : isVi ? 'Dự phòng 100%' : 'Standby 100%'}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* LAB 5: QUALITY ASSURANCE */}
      {lab === 'qa' && (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <strong style={{ fontSize: 14.5 }}>
              {isVi ? 'Thí nghiệm 5: Ảnh hưởng của Trạm Kiểm thử QA' : 'Lab 5: QA Evaluation Station Impact'}
            </strong>
            <div style={{ display: 'flex', gap: 6 }}>
              <button type="button" className={`btn btn-xs ${!skipQaSim ? 'btn-primary' : 'btn-outline'}`} onClick={() => setSkipQaSim(false)}>
                {isVi ? 'Chạy QA Đầy đủ' : 'Run Full QA'}
              </button>
              <button type="button" className={`btn btn-xs ${skipQaSim ? 'btn-secondary' : 'btn-outline'}`} onClick={() => setSkipQaSim(true)}>
                {isVi ? 'Bỏ qua QA' : 'Skip QA'}
              </button>
            </div>
          </div>

          <div className="grid-2" style={{ gap: 10 }}>
            <div className="inset-panel" style={{ borderColor: skipQaSim ? 'var(--danger)' : 'var(--teal)' }}>
              <div style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>{isVi ? 'Lỗi lọt ra Sản phẩm' : 'Defects Reached Users'}</div>
              <strong className="mono" style={{ fontSize: 20, color: skipQaSim ? 'var(--danger)' : 'var(--teal-dark)' }}>
                {skipQaSim ? '6 Bugs' : '0 Bugs'}
              </strong>
            </div>
            <div className="inset-panel" style={{ borderColor: skipQaSim ? 'var(--amber)' : 'var(--teal)' }}>
              <div style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>{isVi ? 'Điểm Chất lượng Dự kiến' : 'Projected Quality'}</div>
              <strong className="mono" style={{ fontSize: 20, color: skipQaSim ? 'var(--amber-dark)' : 'var(--teal-dark)' }}>
                {skipQaSim ? '54 / 100 (C)' : '89 / 100 (A)'}
              </strong>
            </div>
          </div>
        </div>
      )}

      {/* LAB 6: MODEL SELECTION (REAL CATALOG DATA) */}
      {lab === 'models' && (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <strong style={{ fontSize: 14.5 }}>
              {isVi ? 'Thí nghiệm 6: So sánh Dữ liệu Thật — Model Lớn Không Phải Lúc Nào Cũng Tối Ưu' : 'Lab 6: Real Model Comparison — Larger Is Not Always Optimal'}
            </strong>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              <button type="button" className={`btn btn-xs ${taskGoal === 'fast_draft' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setTaskGoal('fast_draft')}>
                {isVi ? 'Nháp nhanh' : 'Fast Draft'}
              </button>
              <button type="button" className={`btn btn-xs ${taskGoal === 'deep_code' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setTaskGoal('deep_code')}>
                {isVi ? 'Code Phức tạp' : 'Deep Coding'}
              </button>
              <button type="button" className={`btn btn-xs ${taskGoal === 'long_research' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setTaskGoal('long_research')}>
                {isVi ? 'Nghiên cứu 1M Ctx' : '1M Context Research'}
              </button>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(185px, 1fr))', gap: 8 }}>
            {labModels.map((m) => (
              <ModelSpecCard key={m.id} model={m} locale={locale} compact />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
