import { HelpCircle, Lightbulb, X } from 'lucide-react';
import { Locale } from '../i18n/types';
import type { GuideTopicId } from '../core/guide';

interface ContextualOnboardingHintProps {
  topicId: GuideTopicId;
  locale: Locale;
  dismissed: boolean;
  textEn: string;
  textVi: string;
  onDismiss: (topicId: GuideTopicId) => void;
  onOpenGuide: (topicId: GuideTopicId) => void;
}

export function ContextualOnboardingHint({
  topicId,
  locale,
  dismissed,
  textEn,
  textVi,
  onDismiss,
  onOpenGuide,
}: ContextualOnboardingHintProps) {
  if (dismissed) return null;
  const isVi = locale === 'vi';

  return (
    <div
      className="contextual-hint-bar"
      data-testid={`contextual-hint-${topicId}`}
      role="note"
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0, flex: 1 }}>
        <Lightbulb size={14} color="#38BDF8" style={{ flexShrink: 0 }} />
        <span style={{ fontSize: 12, color: 'var(--text-secondary, #CBD5E1)', lineHeight: 1.4 }}>
          {isVi ? textVi : textEn}
        </span>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={() => onOpenGuide(topicId)}
          style={{ height: 26, padding: '0 8px', fontSize: 11 }}
        >
          <HelpCircle size={12} color="#38BDF8" />
          <span>{isVi ? 'Chi tiết' : 'Guide'}</span>
        </button>
        <button
          type="button"
          className="btn-icon"
          onClick={() => onDismiss(topicId)}
          aria-label={isVi ? 'Ẩn mẹo này' : 'Dismiss tip'}
          title={isVi ? 'Ẩn mẹo này' : 'Dismiss tip'}
          style={{ width: 24, height: 24 }}
        >
          <X size={12} />
        </button>
      </div>
    </div>
  );
}
