import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  buildAwaySummary,
  deriveCurrentProductIssues,
  deriveProductBusinessReport,
  deriveProductOverview,
  ensureProductChatGroup,
  generateProductAgentProposals,
  getChatAgentById,
  getChatGroupIdForProduct,
} from '../core/chat';
import type {
  AgentProposal,
  BossInstruction,
  ChatMessageType,
  CompanyChatIssueItem,
} from '../core/chat';
import type { GameState } from '../types/game';

export interface CompanyChatDrawerProps {
  state: GameState;
  productId: string;
  pendingConfirmation: BossInstruction | null;
  onClose: () => void;
  onToggleAmbient: (enabled: boolean) => void;
  onDismissProposal: (proposalId: string) => void;
  onSubmitInstruction: (params: {
    text: string;
    linkedProposalId?: string | null;
    confirmed?: boolean;
  }) => void;
  onCancelConfirmation: () => void;
  onOpenProductAnalytics: (productId: string) => void;
  onOpenProductRegistry: (productId: string) => void;
  onOpenProjectWorkspace?: (projectId: string) => void;
}

const MSG_TYPE_META: Record<
  ChatMessageType,
  { border: string; bg: string; labelEn: string; labelVi: string }
> = {
  progress_update: { border: '#0284c7', bg: '#f8fafc', labelEn: 'Update', labelVi: 'Tiến độ' },
  task_handoff: { border: '#4f46e5', bg: '#eef2ff', labelEn: 'Handoff', labelVi: 'Bàn giao' },
  problem_report: { border: '#dc2626', bg: '#fef2f2', labelEn: 'Issue', labelVi: 'Vấn đề' },
  question: { border: '#d97706', bg: '#fffbeb', labelEn: 'Question', labelVi: 'Làm rõ' },
  recommendation: { border: '#0f766e', bg: '#f0fdfa', labelEn: 'Proposal', labelVi: 'Đề xuất' },
  completion_report: { border: '#059669', bg: '#ecfdf5', labelEn: 'Completed', labelVi: 'Hoàn tất' },
  boss_instruction: { border: '#1e293b', bg: '#0f766e', labelEn: 'Boss Directive', labelVi: 'Chỉ thị Boss' },
  approval_request: { border: '#b45309', bg: '#fef3c7', labelEn: 'Approval', labelVi: 'Cần duyệt' },
};

function formatSimTime(simMs: number): string {
  const d = new Date(simMs);
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mm = String(d.getUTCMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export const CompanyChatDrawer: React.FC<CompanyChatDrawerProps> = ({
  state,
  productId,
  pendingConfirmation,
  onClose,
  onToggleAmbient,
  onDismissProposal,
  onSubmitInstruction,
  onCancelConfirmation,
  onOpenProductAnalytics,
  onOpenProductRegistry,
  onOpenProjectWorkspace,
}) => {
  const isVi = state.locale === 'vi';
  const [draftText, setDraftText] = useState('');
  const [linkedProposalId, setLinkedProposalId] = useState<string | null>(null);
  const [visibleLimit, setVisibleLimit] = useState(40);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [awayOpen, setAwayOpen] = useState(true);
  const [expandedSections, setExpandedSections] = useState({
    business: true,
    overview: true,
    issues: true,
    proposals: true,
  });
  const [selectedProposalId, setSelectedProposalId] = useState<string | null>(null);
  const [selectedIssueId, setSelectedIssueId] = useState<string | null>(null);

  const feedEndRef = useRef<HTMLDivElement | null>(null);

  const chatState = useMemo(() => ensureProductChatGroup(state, productId), [state, productId]);
  const groupId = getChatGroupIdForProduct(productId);
  const group = chatState.groups[groupId];
  const allMessages = chatState.messagesByGroup[groupId] ?? [];
  const visibleMessages = useMemo(
    () => allMessages.slice(Math.max(0, allMessages.length - visibleLimit)),
    [allMessages, visibleLimit]
  );

  const businessReport = useMemo(
    () => deriveProductBusinessReport(state, productId),
    [state, productId]
  );
  const productOverview = useMemo(
    () => deriveProductOverview(state, productId),
    [state, productId]
  );
  const issues = useMemo(
    () => deriveCurrentProductIssues(state, productId),
    [state, productId]
  );
  const proposals = useMemo(
    () => generateProductAgentProposals(state, productId),
    [state, productId]
  );
  const awaySummary = useMemo(
    () => buildAwaySummary(state, productId),
    [state, productId]
  );

  useEffect(() => {
    feedEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [allMessages.length]);

  const toggleSection = (key: keyof typeof expandedSections) => {
    setExpandedSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleLoadProposalIntoInput = (prop: AgentProposal) => {
    setDraftText(prop.draftBossMessage);
    setLinkedProposalId(prop.proposalId);
  };

  const handleLoadIssueIntoInput = (issue: CompanyChatIssueItem) => {
    setDraftText(issue.draftInstruction);
    setLinkedProposalId(null);
  };

  const handleSend = () => {
    const clean = draftText.trim();
    if (!clean) return;
    onSubmitInstruction({ text: clean, linkedProposalId });
    setDraftText('');
    setLinkedProposalId(null);
  };

  const members = useMemo(
    () => (group?.memberAgentIds ?? []).map((id) => getChatAgentById(id)),
    [group]
  );

  return (
    <div
      data-testid="company-chat-drawer"
      style={{
        position: 'fixed',
        right: 16,
        bottom: 68,
        width: sidebarOpen ? 'min(940px, 94vw)' : 'min(560px, 92vw)',
        height: 'min(76vh, 660px)',
        zIndex: 32,
        background: '#ffffff',
        border: '1px solid #cbd5e1',
        borderRadius: 14,
        boxShadow: '0 18px 46px rgba(15, 23, 42, 0.22)',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        pointerEvents: 'auto',
      }}
    >
      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          padding: '10px 14px',
          background: '#f8fafc',
          borderBottom: '1px solid #e2e8f0',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
          <span style={{ fontSize: 18 }}>💬</span>
          <div style={{ minWidth: 0 }}>
            <div
              style={{
                fontWeight: 700,
                fontSize: 13.5,
                color: '#0f172a',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {group?.groupName ?? productOverview.title}
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 2 }}>
              {members.map((m) => (
                <span
                  key={m.agentId}
                  title={isVi ? `${m.name} — ${m.roleVi}` : `${m.name} — ${m.roleEn}`}
                  style={{
                    fontSize: 10.5,
                    color: '#334155',
                    background: '#e2e8f0',
                    padding: '1px 6px',
                    borderRadius: 99,
                  }}
                >
                  {m.icon} {m.name}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              fontSize: 11,
              color: '#475569',
              cursor: 'pointer',
              padding: '3px 7px',
              borderRadius: 6,
              background: '#ffffff',
              border: '1px solid #e2e8f0',
            }}
          >
            <input
              type="checkbox"
              data-testid="chat-ambient-toggle"
              checked={chatState.ambientChatterEnabled}
              onChange={(e) => onToggleAmbient(e.target.checked)}
            />
            {isVi ? 'Trao đổi nhóm' : 'Casual sync'}
          </label>
          <button
            type="button"
            data-testid="chat-sidebar-toggle"
            onClick={() => setSidebarOpen((v) => !v)}
            className="btn btn-sm btn-ghost"
            style={{ fontSize: 11, padding: '4px 8px' }}
          >
            {sidebarOpen
              ? isVi ? 'Ẩn Báo Cáo' : 'Hide Intel'
              : isVi ? 'Mở Báo Cáo' : 'Show Intel'}
          </button>
          <button
            type="button"
            data-testid="close-company-chat-btn"
            onClick={onClose}
            className="btn btn-sm btn-ghost"
            style={{ fontSize: 12, padding: '4px 8px' }}
          >
            ✕
          </button>
        </div>
      </div>

      {/* Main Split Content */}
      <div style={{ flex: 1, display: 'flex', minHeight: 0, overflow: 'hidden' }}>
        {/* Left: Chat Feed + Input */}
        <div
          style={{
            flex: 1.25,
            display: 'flex',
            flexDirection: 'column',
            minWidth: 0,
            borderRight: sidebarOpen ? '1px solid #e2e8f0' : 'none',
          }}
        >
          {/* Away Summary */}
          {(awaySummary.completedCount > 0 ||
            awaySummary.runningCount > 0 ||
            awaySummary.blockedCount > 0 ||
            awaySummary.approvalCount > 0) && (
            <div
              style={{
                background: '#f0fdfa',
                borderBottom: '1px solid #ccfbf1',
                padding: '6px 12px',
                fontSize: 11.5,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  cursor: 'pointer',
                  fontWeight: 700,
                  color: '#0f766e',
                }}
                onClick={() => setAwayOpen((v) => !v)}
              >
                <span>
                  {isVi ? 'Tóm tắt nhanh hoạt động' : 'Team Status Summary'} •{' '}
                  {awaySummary.runningCount} {isVi ? 'đang chạy' : 'running'} ·{' '}
                  {awaySummary.completedCount} {isVi ? 'xong' : 'done'} ·{' '}
                  {awaySummary.approvalCount} {isVi ? 'chờ duyệt' : 'approvals'} ·{' '}
                  {awaySummary.blockedCount} {isVi ? 'chặn' : 'blocked'}
                </span>
                <span>{awayOpen ? '▾' : '▸'}</span>
              </div>
              {awayOpen && awaySummary.topProposalTitle && (
                <div style={{ marginTop: 3, color: '#334155', fontSize: 11 }}>
                  {isVi ? 'Đề xuất ưu tiên:' : 'Top Agent recommendation:'}{' '}
                  <strong>{awaySummary.topProposalTitle}</strong>
                </div>
              )}
            </div>
          )}

          {/* Messages */}
          <div
            data-testid="company-chat-messages"
            style={{
              flex: 1,
              overflowY: 'auto',
              padding: '12px 14px',
              display: 'flex',
              flexDirection: 'column',
              gap: 9,
              background: '#fcfcfd',
            }}
          >
            {allMessages.length > visibleMessages.length && (
              <button
                type="button"
                onClick={() => setVisibleLimit((v) => v + 40)}
                className="btn btn-sm btn-ghost"
                style={{ alignSelf: 'center', fontSize: 11 }}
              >
                {isVi
                  ? `Xem thêm ${allMessages.length - visibleMessages.length} tin trước`
                  : `Load ${allMessages.length - visibleMessages.length} earlier messages`}
              </button>
            )}

            {visibleMessages.map((msg) => {
              const isBoss = msg.senderType === 'boss';
              const meta = MSG_TYPE_META[msg.messageType] ?? MSG_TYPE_META.progress_update;
              return (
                <div
                  key={msg.messageId}
                  data-testid={`chat-msg-${msg.messageType}`}
                  style={{
                    alignSelf: isBoss ? 'flex-end' : 'flex-start',
                    maxWidth: '88%',
                    background: isBoss ? '#0f766e' : meta.bg,
                    color: isBoss ? '#ffffff' : '#0f172a',
                    borderRadius: 10,
                    borderLeft: isBoss ? 'none' : `3.5px solid ${meta.border}`,
                    border: isBoss ? 'none' : '1px solid #e2e8f0',
                    borderLeftWidth: isBoss ? 0 : 3.5,
                    borderLeftColor: isBoss ? undefined : meta.border,
                    padding: '8px 11px',
                    boxShadow: '0 1px 3px rgba(15, 23, 42, 0.05)',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      fontSize: 11,
                      marginBottom: 3,
                    }}
                  >
                    <span style={{ fontWeight: 700 }}>
                      {msg.avatarIcon} {msg.senderName}{' '}
                      <span style={{ fontWeight: 500, opacity: isBoss ? 0.85 : 0.72 }}>
                        — {msg.senderRole}
                      </span>
                    </span>
                    <span style={{ fontSize: 10, opacity: isBoss ? 0.8 : 0.6 }}>
                      {isVi ? meta.labelVi : meta.labelEn} · {formatSimTime(msg.createdAt)}
                    </span>
                  </div>
                  <div style={{ fontSize: 12.5, lineHeight: 1.45, whiteSpace: 'pre-wrap' }}>
                    {msg.content}
                  </div>
                  {(msg.relatedProjectId || msg.relatedTaskId) && (
                    <div
                      style={{
                        marginTop: 5,
                        display: 'flex',
                        gap: 6,
                        flexWrap: 'wrap',
                        fontSize: 10.5,
                      }}
                    >
                      {msg.relatedProjectId && (
                        <button
                          type="button"
                          onClick={() => onOpenProjectWorkspace?.(msg.relatedProjectId!)}
                          style={{
                            fontSize: 10,
                            padding: '1px 6px',
                            borderRadius: 4,
                            background: isBoss ? 'rgba(255,255,255,0.18)' : '#e2e8f0',
                            color: isBoss ? '#ffffff' : '#334155',
                            border: 'none',
                            cursor: onOpenProjectWorkspace ? 'pointer' : 'default',
                          }}
                        >
                          📁 {msg.relatedProjectId.slice(0, 14)}
                        </button>
                      )}
                      {msg.relatedTaskId && (
                        <span
                          style={{
                            fontSize: 10,
                            padding: '1px 6px',
                            borderRadius: 4,
                            background: isBoss ? 'rgba(255,255,255,0.18)' : '#e2e8f0',
                            color: isBoss ? '#ffffff' : '#334155',
                          }}
                        >
                          🔧 {msg.relatedTaskId.slice(0, 16)}
                        </span>
                      )}
                    </div>
                  )}

                  {msg.clarificationOptions && msg.clarificationOptions.length > 0 && (
                    <div style={{ marginTop: 7, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {msg.clarificationOptions.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            setDraftText(isVi ? opt.instructionVi : opt.instructionEn)
                          }
                          style={{
                            fontSize: 11,
                            padding: '4px 8px',
                            borderRadius: 6,
                            border: '1px solid #d97706',
                            background: '#ffffff',
                            color: '#92400e',
                            cursor: 'pointer',
                            fontWeight: 600,
                          }}
                        >
                          {isVi ? opt.labelVi : opt.labelEn}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
            <div ref={feedEndRef} />
          </div>

          {/* Pending Expensive / Approval Confirmation Strip */}
          {pendingConfirmation && (
            <div
              data-testid="boss-confirm-bar"
              style={{
                background: '#fffbeb',
                borderTop: '1px solid #fcd34d',
                padding: '8px 12px',
                fontSize: 11.5,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
                flexWrap: 'wrap',
              }}
            >
              <div>
                <div style={{ fontWeight: 700, color: '#92400e' }}>
                  {isVi ? 'Xác nhận Chi phí & Tài nguyên AI' : 'Confirm Estimated Execution Resources'}
                </div>
                <div style={{ color: '#78350f', fontSize: 11 }}>
                  ~{Math.round(pendingConfirmation.estimatedResources.estimatedTokens / 1000)}k tokens ·{' '}
                  ~{pendingConfirmation.estimatedResources.estimatedDurationMin}m ·{' '}
                  {pendingConfirmation.estimatedResources.modelId} (
                  {pendingConfirmation.estimatedResources.accountLabel}) ·{' '}
                  {pendingConfirmation.estimatedResources.estimatedCostUsd > 0
                    ? `$${pendingConfirmation.estimatedResources.estimatedCostUsd.toFixed(2)}`
                    : isVi ? 'Trong gói' : 'Included'}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  type="button"
                  data-testid="boss-confirm-execute-btn"
                  onClick={() =>
                    onSubmitInstruction({
                      text: pendingConfirmation.objective,
                      confirmed: true,
                    })
                  }
                  className="btn btn-sm btn-primary"
                >
                  {isVi ? 'Xác nhận & Giao việc' : 'Confirm & Execute'}
                </button>
                <button
                  type="button"
                  onClick={onCancelConfirmation}
                  className="btn btn-sm btn-ghost"
                >
                  {isVi ? 'Hủy' : 'Cancel'}
                </button>
              </div>
            </div>
          )}

          {/* Boss Input Bar */}
          <div
            style={{
              padding: '10px 12px',
              borderTop: '1px solid #e2e8f0',
              background: '#ffffff',
              display: 'flex',
              flexDirection: 'column',
              gap: 6,
            }}
          >
            {linkedProposalId && (
              <div
                style={{
                  fontSize: 11,
                  color: '#0f766e',
                  display: 'flex',
                  justifyContent: 'space-between',
                }}
              >
                <span>
                  {isVi
                    ? 'Chỉ thị nháp từ Đề xuất của Agent — bạn có thể chỉnh sửa trước khi gửi:'
                    : 'Draft pre-filled from Agent Proposal — edit freely before sending:'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setDraftText('');
                    setLinkedProposalId(null);
                  }}
                  style={{ border: 'none', background: 'transparent', color: '#64748b', cursor: 'pointer' }}
                >
                  {isVi ? 'Xóa nháp' : 'Clear'}
                </button>
              </div>
            )}
            <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
              <textarea
                data-testid="company-chat-input"
                rows={2}
                value={draftText}
                onChange={(e) => setDraftText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSend();
                  }
                }}
                placeholder={
                  isVi
                    ? 'Gửi chỉ thị với vai trò Founder / CEO (VD: "Ưu tiên sửa lỗi điều hướng mobile")...'
                    : 'Send an instruction as Founder / CEO (e.g. "Prioritize fixing mobile navigation")...'
                }
                style={{
                  flex: 1,
                  resize: 'none',
                  borderRadius: 8,
                  border: '1px solid #cbd5e1',
                  padding: '7px 10px',
                  fontSize: 12.5,
                  fontFamily: 'inherit',
                  outline: 'none',
                }}
              />
              <button
                type="button"
                data-testid="company-chat-send-btn"
                disabled={!draftText.trim()}
                onClick={handleSend}
                className="btn btn-primary"
                style={{ height: 42, padding: '0 14px', fontSize: 12.5 }}
              >
                {isVi ? 'Giao Việc' : 'Send'}
              </button>
            </div>
          </div>
        </div>

        {/* Right: Company Intelligence Sidebar */}
        {sidebarOpen && (
          <div
            data-testid="company-chat-sidebar"
            style={{
              flex: 0.95,
              overflowY: 'auto',
              padding: '10px 12px',
              background: '#f8fafc',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            {/* 1. Business Report */}
            <div
              data-testid="chat-sidebar-business"
              style={{
                background: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: 10,
                padding: '9px 11px',
              }}
            >
              <div
                onClick={() => toggleSection('business')}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  cursor: 'pointer',
                  fontWeight: 700,
                  fontSize: 12.5,
                  color: '#0f172a',
                }}
              >
                <span>📈 {isVi ? 'Báo cáo Kinh doanh' : 'Business Report'}</span>
                <span>{expandedSections.business ? '▾' : '▸'}</span>
              </div>
              {expandedSections.business && (
                <div style={{ marginTop: 8, fontSize: 11.5 }}>
                  {!businessReport.hasLiveData ? (
                    <div style={{ color: '#64748b' }}>
                      {isVi
                        ? 'Sản phẩm chưa ra mắt — chưa ghi nhận doanh thu hay truy cập thực tế.'
                        : 'Pre-launch studio — live revenue and traffic begin after delivery.'}
                    </div>
                  ) : (
                    <>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                        <div>
                          <div style={{ color: '#64748b', fontSize: 10.5 }}>
                            {isVi ? 'Doanh thu/ngày' : 'Daily Revenue'}
                          </div>
                          <strong style={{ color: '#0f172a' }}>
                            ${businessReport.dailyRevenue.toFixed(2)}
                            {businessReport.revenueDeltaPct !== null && (
                              <span style={{ fontSize: 10, marginLeft: 4, color: businessReport.revenueDeltaPct >= 0 ? '#059669' : '#dc2626' }}>
                                ({businessReport.revenueDeltaPct >= 0 ? '+' : ''}{businessReport.revenueDeltaPct}%)
                              </span>
                            )}
                          </strong>
                        </div>
                        <div>
                          <div style={{ color: '#64748b', fontSize: 10.5 }}>
                            {isVi ? 'Chi phí / Lãi ròng' : 'Expenses / Net'}
                          </div>
                          <strong style={{ color: businessReport.dailyNetProfit >= 0 ? '#059669' : '#dc2626' }}>
                            ${businessReport.dailyExpenses.toFixed(2)} ·{' '}
                            {businessReport.dailyNetProfit >= 0 ? '+' : '-'}${Math.abs(businessReport.dailyNetProfit).toFixed(2)}
                          </strong>
                        </div>
                        <div>
                          <div style={{ color: '#64748b', fontSize: 10.5 }}>
                            {isVi ? 'Truy cập / Hoạt động' : 'Visitors / Active'}
                          </div>
                          <strong>
                            {businessReport.dailyVisitors.toLocaleString()} /{' '}
                            {businessReport.activeUsers.toLocaleString()}
                          </strong>
                        </div>
                        <div>
                          <div style={{ color: '#64748b', fontSize: 10.5 }}>
                            {isVi ? 'Khách trả phí / Chuyển đổi' : 'Customers / Conv.'}
                          </div>
                          <strong>
                            {businessReport.payingCustomers} ({businessReport.conversionRatePct}%)
                          </strong>
                        </div>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6, color: '#475569', fontSize: 11 }}>
                        <span>
                          Marketing: ${businessReport.dailyMarketingSpend.toFixed(2)}/d
                        </span>
                        <span>
                          {businessReport.publicUserRating !== null
                            ? `⭐ ${businessReport.publicUserRating.toFixed(1)} (${businessReport.totalReviews})`
                            : isVi ? 'Chưa có đánh giá' : 'No reviews yet'}
                        </span>
                      </div>
                      <button
                        type="button"
                        data-testid="chat-open-analytics-btn"
                        onClick={() => onOpenProductAnalytics(productId)}
                        className="btn btn-sm btn-outline"
                        style={{ marginTop: 7, width: '100%', fontSize: 11 }}
                      >
                        {isVi ? 'Mở Phân tích Chi tiết →' : 'Open Detailed Analytics →'}
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* 2. Product Overview */}
            <div
              data-testid="chat-sidebar-overview"
              style={{
                background: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: 10,
                padding: '9px 11px',
              }}
            >
              <div
                onClick={() => toggleSection('overview')}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  cursor: 'pointer',
                  fontWeight: 700,
                  fontSize: 12.5,
                  color: '#0f172a',
                }}
              >
                <span>📦 {isVi ? 'Tổng quan Sản phẩm' : 'Product Overview'}</span>
                <span>{expandedSections.overview ? '▾' : '▸'}</span>
              </div>
              {expandedSections.overview && (
                <div style={{ marginTop: 7, fontSize: 11.5 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong>{productOverview.title}</strong>
                    <span className="office-pill">{productOverview.version}</span>
                  </div>
                  <div style={{ display: 'flex', gap: 10, marginTop: 5, fontSize: 11, color: '#334155' }}>
                    <span>
                      {isVi ? 'Kỹ thuật:' : 'Tech Quality:'}{' '}
                      <strong>{productOverview.technicalQualityScore}/100</strong>
                    </span>
                    <span>
                      {isVi ? 'Người dùng:' : 'User Rating:'}{' '}
                      <strong>
                        {productOverview.publicUserRating !== null
                          ? `${productOverview.publicUserRating.toFixed(1)}★ (${productOverview.totalReviewCount})`
                          : 'N/A'}
                      </strong>
                    </span>
                  </div>
                  {productOverview.activeUpgradeTitle && (
                    <div style={{ marginTop: 4, fontSize: 11, color: '#4f46e5' }}>
                      🚀 {productOverview.activeUpgradeTitle} ({productOverview.activeUpgradeProgressPct ?? 0}%)
                    </div>
                  )}
                  {productOverview.featureSummary.length > 0 && (
                    <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginTop: 6 }}>
                      {productOverview.featureSummary.slice(0, 4).map((f, idx) => (
                        <span
                          key={idx}
                          style={{
                            fontSize: 10,
                            background: '#f1f5f9',
                            color: '#334155',
                            padding: '2px 6px',
                            borderRadius: 5,
                          }}
                        >
                          {f}
                        </span>
                      ))}
                    </div>
                  )}
                  {!productOverview.isPreLaunchProject && (
                    <button
                      type="button"
                      data-testid="chat-open-registry-btn"
                      onClick={() => onOpenProductRegistry(productOverview.productId)}
                      className="btn btn-sm btn-outline"
                      style={{ marginTop: 7, width: '100%', fontSize: 11 }}
                    >
                      {isVi ? 'Mở Hồ sơ Sản phẩm →' : 'Open Product Registry →'}
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* 3. Current Issues */}
            <div
              data-testid="chat-sidebar-issues"
              style={{
                background: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: 10,
                padding: '9px 11px',
              }}
            >
              <div
                onClick={() => toggleSection('issues')}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  cursor: 'pointer',
                  fontWeight: 700,
                  fontSize: 12.5,
                  color: '#0f172a',
                }}
              >
                <span>
                  🚨 {isVi ? 'Vấn đề Hiện tại' : 'Current Issues'} ({issues.length})
                </span>
                <span>{expandedSections.issues ? '▾' : '▸'}</span>
              </div>
              {expandedSections.issues && (
                <div style={{ marginTop: 7, display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {issues.length === 0 ? (
                    <div style={{ fontSize: 11, color: '#059669' }}>
                      {isVi
                        ? 'Không còn lỗi hay điểm nghẽn mở nào.'
                        : 'No unresolved issues or active blockers.'}
                    </div>
                  ) : (
                    issues.map((issue) => {
                      const isExp = selectedIssueId === issue.issueId;
                      return (
                        <div
                          key={issue.issueId}
                          data-testid={`chat-issue-${issue.issueId}`}
                          style={{
                            border: '1px solid #fecaca',
                            background: '#fef2f2',
                            borderRadius: 7,
                            padding: '6px 8px',
                            fontSize: 11,
                            cursor: 'pointer',
                          }}
                          onClick={() =>
                            setSelectedIssueId(isExp ? null : issue.issueId)
                          }
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                            <strong style={{ color: '#991b1b' }}>{issue.title}</strong>
                            <span style={{ fontSize: 9.5, textTransform: 'uppercase', fontWeight: 700, color: '#b91c1c' }}>
                              {issue.severity}
                            </span>
                          </div>
                          <div style={{ color: '#7f1d1d', fontSize: 10.5, marginTop: 2 }}>
                            {issue.assignedAgentName} · {issue.productArea} · {issue.status}
                          </div>
                          {isExp && (
                            <div style={{ marginTop: 5 }}>
                              <div style={{ color: '#450a0a', marginBottom: 5 }}>{issue.detail}</div>
                              <button
                                type="button"
                                data-testid="issue-send-draft-btn"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleLoadIssueIntoInput(issue);
                                }}
                                className="btn btn-sm btn-primary"
                                style={{ fontSize: 10.5, padding: '3px 8px' }}
                              >
                                {isVi ? 'Gửi cho Đội ngũ →' : 'Send to Team →'}
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>

            {/* 4. Agent Proposals */}
            <div
              data-testid="chat-sidebar-proposals"
              style={{
                background: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: 10,
                padding: '9px 11px',
              }}
            >
              <div
                onClick={() => toggleSection('proposals')}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  cursor: 'pointer',
                  fontWeight: 700,
                  fontSize: 12.5,
                  color: '#0f172a',
                }}
              >
                <span>
                  💡 {isVi ? 'Đề xuất từ Agent' : 'Agent Proposals'} ({proposals.length})
                </span>
                <span>{expandedSections.proposals ? '▾' : '▸'}</span>
              </div>
              {expandedSections.proposals && (
                <div style={{ marginTop: 7, display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {proposals.length === 0 ? (
                    <div style={{ fontSize: 11, color: '#64748b' }}>
                      {isVi
                        ? 'Các Agent chưa có đề xuất mới cho trạng thái hiện tại.'
                        : 'Agents have no additional proposals for current product metrics.'}
                    </div>
                  ) : (
                    proposals.map((prop) => {
                      const isExp = selectedProposalId === prop.proposalId;
                      return (
                        <div
                          key={prop.proposalId}
                          data-testid={`chat-proposal-${prop.proposalId}`}
                          style={{
                            border: '1px solid #99f6e4',
                            background: prop.status === 'sent' ? '#f1f5f9' : '#f0fdfa',
                            borderRadius: 7,
                            padding: '6px 8px',
                            fontSize: 11,
                            cursor: 'pointer',
                          }}
                          onClick={() =>
                            setSelectedProposalId(isExp ? null : prop.proposalId)
                          }
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                            <strong style={{ color: '#0f766e' }}>{prop.title}</strong>
                            <span style={{ fontSize: 9.5, textTransform: 'uppercase', fontWeight: 700, color: '#115e59' }}>
                              {prop.status === 'sent' ? (isVi ? 'Đã gửi' : 'SENT') : prop.priority}
                            </span>
                          </div>
                          <div style={{ color: '#334155', fontSize: 10.5, marginTop: 2 }}>
                            {prop.sourceAgentName} ({prop.sourceRoleLabel})
                          </div>
                          {isExp && (
                            <div style={{ marginTop: 5, color: '#0f172a' }}>
                              <div>{prop.reason}</div>
                              <div style={{ color: '#475569', marginTop: 3 }}>
                                {isVi ? 'Dự kiến:' : 'Expected:'} {prop.expectedResult}
                              </div>
                              <div style={{ color: '#475569', marginTop: 2, fontSize: 10 }}>
                                {isVi ? 'Nhóm:' : 'Team:'} {prop.requiredAgents.join(', ')} · ~
                                {Math.round(prop.estimatedResources.estimatedTokens / 1000)}k tok ·{' '}
                                {prop.estimatedResources.modelId}
                              </div>
                              <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                                <button
                                  type="button"
                                  data-testid="proposal-send-draft-btn"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleLoadProposalIntoInput(prop);
                                  }}
                                  className="btn btn-sm btn-primary"
                                  style={{ fontSize: 10.5, padding: '3px 8px' }}
                                >
                                  {isVi ? 'Soạn Chỉ thị cho Nhóm' : 'Send Instruction to Team'}
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onDismissProposal(prop.proposalId);
                                  }}
                                  className="btn btn-sm btn-ghost"
                                  style={{ fontSize: 10.5, padding: '3px 6px' }}
                                >
                                  {isVi ? 'Bỏ qua' : 'Dismiss'}
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
