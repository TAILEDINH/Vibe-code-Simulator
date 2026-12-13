import { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Compass,
  Lightbulb,
  Navigation,
  X,
} from 'lucide-react';
import { Locale } from '../i18n/types';
import { WALKTHROUGH_MAP, type WalkthroughId } from '../core/guide';
import type { WindowId } from '../types/game';

interface GuidedWalkthroughOverlayProps {
  walkthroughId: WalkthroughId | null;
  locale: Locale;
  activeWindow: WindowId | null;
  onEnsureWindow: (win: WindowId | null) => void;
  onComplete: (walkthroughId: WalkthroughId) => void;
  onSkip: () => void;
}

interface SpotlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

export function GuidedWalkthroughOverlay({
  walkthroughId,
  locale,
  activeWindow,
  onEnsureWindow,
  onComplete,
  onSkip,
}: GuidedWalkthroughOverlayProps) {
  const isVi = locale === 'vi';
  const walkthrough = walkthroughId ? WALKTHROUGH_MAP[walkthroughId] : null;
  const [stepIndex, setStepIndex] = useState(0);
  const [targetRect, setTargetRect] = useState<SpotlightRect | null>(null);

  useEffect(() => {
    setStepIndex(0);
  }, [walkthroughId]);

  const currentStep = walkthrough ? walkthrough.steps[stepIndex] ?? null : null;

  // Auto-align window when entering a step that explicitly expects a specific window (or closed world view)
  useEffect(() => {
    if (!currentStep) return;
    if (currentStep.ensureWindow !== undefined && currentStep.ensureWindow !== activeWindow) {
      onEnsureWindow(currentStep.ensureWindow);
    }
  }, [currentStep, activeWindow, onEnsureWindow]);

  const measureTarget = useCallback(() => {
    if (!currentStep || typeof document === 'undefined') {
      setTargetRect(null);
      return;
    }
    const el = document.querySelector(currentStep.targetSelector) as HTMLElement | null;
    if (!el) {
      setTargetRect(null);
      return;
    }
    const r = el.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) {
      setTargetRect(null);
      return;
    }
    setTargetRect({
      top: r.top,
      left: r.left,
      width: r.width,
      height: r.height,
    });
  }, [currentStep]);

  useLayoutEffect(() => {
    if (!currentStep) return undefined;
    measureTarget();
    const timer = window.setInterval(measureTarget, 220);
    window.addEventListener('resize', measureTarget);
    window.addEventListener('scroll', measureTarget, true);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('resize', measureTarget);
      window.removeEventListener('scroll', measureTarget, true);
    };
  }, [currentStep, measureTarget]);

  const handleNext = useCallback(() => {
    if (!walkthrough) return;
    if (stepIndex + 1 >= walkthrough.steps.length) {
      onComplete(walkthrough.id);
    } else {
      setStepIndex((idx) => idx + 1);
    }
  }, [walkthrough, stepIndex, onComplete]);

  // Listen to real clicks on the highlighted live element when advanceOnTargetClick is enabled
  useEffect(() => {
    if (!currentStep || !currentStep.advanceOnTargetClick || typeof document === 'undefined') {
      return undefined;
    }
    const onDocClick = (e: MouseEvent) => {
      const targetEl = document.querySelector(currentStep.targetSelector);
      if (targetEl && e.target instanceof Node && targetEl.contains(e.target)) {
        window.setTimeout(() => {
          handleNext();
        }, 120);
      }
    };
    document.addEventListener('click', onDocClick, true);
    return () => document.removeEventListener('click', onDocClick, true);
  }, [currentStep, handleNext]);

  useEffect(() => {
    if (!walkthrough) return undefined;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onSkip();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [walkthrough, onSkip]);

  if (!walkthrough || !currentStep || typeof document === 'undefined') return null;

  const totalSteps = walkthrough.steps.length;
  const isLastStep = stepIndex === totalSteps - 1;

  // Smart non-overlapping popover positioning relative to the spotlight target
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 720;
  const cardWidth = Math.min(368, vw - 24);
  const cardEstimatedHeight = 230;
  const pad = 14;

  let cardTop = Math.max(72, Math.round((vh - cardEstimatedHeight) / 2));
  let cardLeft = Math.max(12, Math.round((vw - cardWidth) / 2));

  if (targetRect) {
    const preferBelow = targetRect.top + targetRect.height + pad + cardEstimatedHeight < vh - 12;
    const preferAbove = targetRect.top - pad - cardEstimatedHeight > 12;
    if (preferBelow) {
      cardTop = targetRect.top + targetRect.height + pad;
    } else if (preferAbove) {
      cardTop = Math.max(12, targetRect.top - cardEstimatedHeight - pad);
    } else {
      cardTop = Math.max(12, Math.min(vh - cardEstimatedHeight - 12, targetRect.top));
    }

    const centeredLeft = targetRect.left + targetRect.width / 2 - cardWidth / 2;
    cardLeft = Math.max(12, Math.min(vw - cardWidth - 12, Math.round(centeredLeft)));
  }

  return createPortal(
    <div
      className="walkthrough-layer"
      data-testid="guided-walkthrough-overlay"
      aria-live="polite"
    >
      {/* Non-blocking Spotlight Ring over the real live UI element */}
      {targetRect && (
        <div
          className="walkthrough-spotlight-ring"
          data-testid="walkthrough-spotlight-ring"
          style={{
            top: Math.max(2, targetRect.top - 5),
            left: Math.max(2, targetRect.left - 5),
            width: targetRect.width + 10,
            height: targetRect.height + 10,
          }}
        />
      )}

      {/* Floating Guided Coach Card */}
      <div
        className="walkthrough-card"
        data-testid="walkthrough-coach-card"
        role="dialog"
        aria-label={isVi ? walkthrough.titleVi : walkthrough.titleEn}
        style={{
          top: cardTop,
          left: cardLeft,
          width: cardWidth,
        }}
      >
        <div className="walkthrough-card-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, minWidth: 0 }}>
            <Compass size={15} color="var(--status-success-fg)" style={{ flexShrink: 0 }} />
            <span
              style={{
                fontSize: 11,
                fontWeight: 800,
                letterSpacing: '0.03em',
                color: 'var(--status-success-fg)',
                textTransform: 'uppercase',
              }}
            >
              {isVi
                ? `Hướng dẫn Trực tiếp · Bước ${stepIndex + 1}/${totalSteps}`
                : `Live Walkthrough · Step ${stepIndex + 1}/${totalSteps}`}
            </span>
          </div>
          <button
            type="button"
            className="btn-icon"
            data-testid="walkthrough-skip-btn"
            onClick={onSkip}
            title={isVi ? 'Thoát hướng dẫn (Esc)' : 'Exit walkthrough (Esc)'}
            style={{ width: 26, height: 26 }}
          >
            <X size={13} />
          </button>
        </div>

        <h4
          style={{
            margin: '6px 0 6px',
            fontSize: 15,
            fontWeight: 800,
            color: 'var(--text-primary, #F8FAFC)',
            lineHeight: 1.3,
          }}
        >
          {isVi ? currentStep.titleVi : currentStep.titleEn}
        </h4>

        <p
          style={{
            margin: 0,
            fontSize: 12.5,
            color: 'var(--text-secondary, #CBD5E1)',
            lineHeight: 1.5,
          }}
        >
          {isVi ? currentStep.instructionVi : currentStep.instructionEn}
        </p>

        {(currentStep.tipEn || currentStep.tipVi) && (
          <div className="walkthrough-tip-box">
            <Lightbulb size={13} color="#F59E0B" style={{ flexShrink: 0, marginTop: 1 }} />
            <span>{isVi ? currentStep.tipVi : currentStep.tipEn}</span>
          </div>
        )}

        {!targetRect && currentStep.ensureWindow && (
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => onEnsureWindow(currentStep.ensureWindow!)}
            style={{ marginTop: 8, width: '100%' }}
          >
            <Navigation size={13} />
            <span>{isVi ? 'Mở đúng bảng mục tiêu' : 'Open Target Panel'}</span>
          </button>
        )}

        {/* Step Progress Pips */}
        <div className="walkthrough-pips" aria-hidden="true">
          {walkthrough.steps.map((s, i) => (
            <span
              key={s.id}
              className={`walkthrough-pip ${i === stepIndex ? 'active' : i < stepIndex ? 'done' : ''}`}
            />
          ))}
        </div>

        {/* Footer Controls */}
        <div className="walkthrough-card-footer">
          <button
            type="button"
            className="btn btn-outline btn-sm"
            disabled={stepIndex === 0}
            onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
          >
            <ArrowLeft size={13} />
            <span>{isVi ? 'Trước' : 'Back'}</span>
          </button>

          <button
            type="button"
            className="btn btn-primary btn-sm"
            data-testid="walkthrough-next-btn"
            onClick={handleNext}
          >
            {isLastStep ? (
              <>
                <CheckCircle2 size={13} />
                <span>{isVi ? 'Hoàn tất' : 'Finish'}</span>
              </>
            ) : (
              <>
                <span>{isVi ? 'Tiếp theo' : 'Next'}</span>
                <ArrowRight size={13} />
              </>
            )}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
