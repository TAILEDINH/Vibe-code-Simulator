import React, { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown } from 'lucide-react';
import { LOCALE_LIST, getLocaleMetadata, normalizeLocale } from '../i18n';
import type { Locale, SupportedLocale } from '../i18n/types';

export interface LanguageSelectorProps {
  value: Locale;
  onChange: (nextLocale: SupportedLocale) => void;
  ariaLabel: string;
  testId?: string;
  variant?: 'settings' | 'menu' | 'hud';
  disabled?: boolean;
  align?: 'left' | 'right';
}

interface MenuPosition {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
  placement: 'bottom' | 'top';
}

/**
 * Crisp, 100% offline, uniform 18x13 inline SVG country/region flags.
 * Ensures identical visual flag rendering across Windows WebView2 (where native
 * emoji flags render as monochrome letters), macOS, and Linux without remote assets.
 */
export function LocaleFlagIcon({
  flagCode,
  flagEmoji,
}: {
  flagCode: string;
  flagEmoji: string;
}) {
  return (
    <span
      className="lang-flag-icon"
      aria-hidden="true"
      data-flag-code={flagCode}
      data-flag-emoji={flagEmoji}
    >
      <svg
        viewBox="0 0 24 16"
        width="18"
        height="12"
        xmlns="http://www.w3.org/2000/svg"
        focusable="false"
      >
        {flagCode === 'US' && (
          <>
            <rect width="24" height="16" fill="#FFFFFF" />
            <rect y="0" width="24" height="1.35" fill="#B22234" />
            <rect y="2.45" width="24" height="1.35" fill="#B22234" />
            <rect y="4.9" width="24" height="1.35" fill="#B22234" />
            <rect y="7.35" width="24" height="1.35" fill="#B22234" />
            <rect y="9.8" width="24" height="1.35" fill="#B22234" />
            <rect y="12.25" width="24" height="1.35" fill="#B22234" />
            <rect y="14.65" width="24" height="1.35" fill="#B22234" />
            <rect width="10.5" height="8.7" fill="#3C3B6E" />
            <circle cx="2.2" cy="2.1" r="0.65" fill="#FFFFFF" />
            <circle cx="5.2" cy="2.1" r="0.65" fill="#FFFFFF" />
            <circle cx="8.2" cy="2.1" r="0.65" fill="#FFFFFF" />
            <circle cx="3.7" cy="4.3" r="0.65" fill="#FFFFFF" />
            <circle cx="6.7" cy="4.3" r="0.65" fill="#FFFFFF" />
            <circle cx="2.2" cy="6.5" r="0.65" fill="#FFFFFF" />
            <circle cx="5.2" cy="6.5" r="0.65" fill="#FFFFFF" />
            <circle cx="8.2" cy="6.5" r="0.65" fill="#FFFFFF" />
          </>
        )}

        {flagCode === 'CN' && (
          <>
            <rect width="24" height="16" fill="#DE2910" />
            <polygon
              points="5,2.4 5.7,4.5 7.9,4.5 6.1,5.8 6.8,7.9 5,6.6 3.2,7.9 3.9,5.8 2.1,4.5 4.3,4.5"
              fill="#FFDE00"
            />
            <circle cx="9.8" cy="2.5" r="0.65" fill="#FFDE00" />
            <circle cx="11.2" cy="4.2" r="0.65" fill="#FFDE00" />
            <circle cx="11.2" cy="6.3" r="0.65" fill="#FFDE00" />
            <circle cx="9.8" cy="7.9" r="0.65" fill="#FFDE00" />
          </>
        )}

        {flagCode === 'RU' && (
          <>
            <rect width="24" height="5.34" y="0" fill="#FFFFFF" />
            <rect width="24" height="5.34" y="5.33" fill="#0039A6" />
            <rect width="24" height="5.34" y="10.66" fill="#D52B1E" />
          </>
        )}

        {flagCode === 'ES' && (
          <>
            <rect width="24" height="16" fill="#AA151B" />
            <rect y="4" width="24" height="8" fill="#F1BF00" />
            <rect x="5.2" y="6.2" width="2.4" height="3.6" rx="0.5" fill="#AA151B" />
          </>
        )}

        {flagCode === 'BR' && (
          <>
            <rect width="24" height="16" fill="#009C3B" />
            <polygon points="12,2 21.5,8 12,14 2.5,8" fill="#FFDF00" />
            <circle cx="12" cy="8" r="3.4" fill="#002776" />
            <path d="M9.1 7.4 Q12 6.4 14.9 8.2" stroke="#FFFFFF" strokeWidth="0.9" fill="none" />
          </>
        )}

        {flagCode === 'DE' && (
          <>
            <rect width="24" height="5.34" y="0" fill="#111111" />
            <rect width="24" height="5.34" y="5.33" fill="#DD0000" />
            <rect width="24" height="5.34" y="10.66" fill="#FFCE00" />
          </>
        )}

        {flagCode === 'FR' && (
          <>
            <rect width="8" height="16" x="0" fill="#002395" />
            <rect width="8" height="16" x="8" fill="#FFFFFF" />
            <rect width="8" height="16" x="16" fill="#ED2939" />
          </>
        )}

        {flagCode === 'JP' && (
          <>
            <rect width="24" height="16" fill="#FFFFFF" />
            <circle cx="12" cy="8" r="4.4" fill="#BC002D" />
          </>
        )}

        {flagCode === 'PL' && (
          <>
            <rect width="24" height="8" y="0" fill="#FFFFFF" />
            <rect width="24" height="8" y="8" fill="#DC143C" />
          </>
        )}

        {flagCode === 'KR' && (
          <>
            <rect width="24" height="16" fill="#FFFFFF" />
            <path d="M12,4 A4,4 0 0,1 12,12 A2,2 0 0,1 12,8 A2,2 0 0,0 12,4 Z" fill="#CD2E3A" />
            <path d="M12,12 A4,4 0 0,1 12,4 A2,2 0 0,0 12,8 A2,2 0 0,1 12,12 Z" fill="#0047A0" />
            <line x1="4.2" y1="3.4" x2="6.6" y2="5.2" stroke="#111111" strokeWidth="1.2" />
            <line x1="17.4" y1="5.2" x2="19.8" y2="3.4" stroke="#111111" strokeWidth="1.2" />
            <line x1="4.2" y1="12.6" x2="6.6" y2="10.8" stroke="#111111" strokeWidth="1.2" />
            <line x1="17.4" y1="10.8" x2="19.8" y2="12.6" stroke="#111111" strokeWidth="1.2" />
          </>
        )}

        {flagCode === 'TR' && (
          <>
            <rect width="24" height="16" fill="#E30A17" />
            <circle cx="9.6" cy="8" r="4.1" fill="#FFFFFF" />
            <circle cx="10.8" cy="8" r="3.3" fill="#E30A17" />
            <polygon
              points="15.3,6 15.8,7.5 17.4,7.5 16.1,8.4 16.6,9.9 15.3,9 14,9.9 14.5,8.4 13.2,7.5 14.8,7.5"
              fill="#FFFFFF"
            />
          </>
        )}

        {flagCode === 'TW' && (
          <>
            <rect width="24" height="16" fill="#FE0000" />
            <rect width="12" height="8.5" fill="#000095" />
            <circle cx="6" cy="4.25" r="2.1" fill="#FFFFFF" />
            <circle cx="6" cy="4.25" r="1.4" fill="#000095" />
            <circle cx="6" cy="4.25" r="1.15" fill="#FFFFFF" />
          </>
        )}

        {flagCode === 'MX' && (
          <>
            <rect width="8" height="16" x="0" fill="#006847" />
            <rect width="8" height="16" x="8" fill="#FFFFFF" />
            <rect width="8" height="16" x="16" fill="#CE1126" />
            <circle cx="12" cy="8" r="2.1" fill="#8B5A2B" />
            <circle cx="12" cy="8.2" r="1.1" fill="#2E7D32" />
          </>
        )}

        {flagCode === 'TH' && (
          <>
            <rect width="24" height="2.6" y="0" fill="#A51931" />
            <rect width="24" height="2.6" y="2.6" fill="#F4F5F8" />
            <rect width="24" height="5.6" y="5.2" fill="#2D2A4A" />
            <rect width="24" height="2.6" y="10.8" fill="#F4F5F8" />
            <rect width="24" height="2.6" y="13.4" fill="#A51931" />
          </>
        )}

        {flagCode === 'VN' && (
          <>
            <rect width="24" height="16" fill="#DA251D" />
            <polygon
              points="12,3.4 13.2,6.9 16.9,6.9 13.9,9.1 15,12.6 12,10.5 9,12.6 10.1,9.1 7.1,6.9 10.8,6.9"
              fill="#FFDE00"
            />
          </>
        )}
      </svg>
    </span>
  );
}

const COMPACT_MENU_MIN_WIDTH = 232;
const COMPACT_MENU_MAX_HEIGHT = 296;
const VIEWPORT_MARGIN = 8;

export const LanguageSelector: React.FC<LanguageSelectorProps> = ({
  value,
  onChange,
  ariaLabel,
  testId = 'language-selector',
  variant = 'settings',
  disabled = false,
  align = 'right',
}) => {
  const activeLocale = normalizeLocale(value);
  const activeMeta = getLocaleMetadata(activeLocale);
  const listboxId = useId();

  const [open, setOpen] = useState(false);
  const [highlightedIdx, setHighlightedIdx] = useState<number>(() =>
    Math.max(0, LOCALE_LIST.findIndex((l) => l.code === activeLocale))
  );
  const [menuPos, setMenuPos] = useState<MenuPosition | null>(null);

  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const updateMenuPosition = useCallback(() => {
    if (!triggerRef.current || typeof window === 'undefined') return;
    const rect = triggerRef.current.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    const desiredWidth = Math.min(
      Math.max(rect.width, COMPACT_MENU_MIN_WIDTH),
      vw - VIEWPORT_MARGIN * 2
    );

    const spaceBelow = vh - rect.bottom - VIEWPORT_MARGIN - 4;
    const spaceAbove = rect.top - VIEWPORT_MARGIN - 4;
    const openUp = spaceBelow < 180 && spaceAbove > spaceBelow;
    const availableHeight = openUp ? spaceAbove : spaceBelow;
    const maxHeight = Math.max(120, Math.min(COMPACT_MENU_MAX_HEIGHT, availableHeight));

    let left = align === 'right' ? rect.right - desiredWidth : rect.left;
    if (left + desiredWidth > vw - VIEWPORT_MARGIN) {
      left = vw - VIEWPORT_MARGIN - desiredWidth;
    }
    if (left < VIEWPORT_MARGIN) {
      left = VIEWPORT_MARGIN;
    }

    const top = openUp
      ? Math.max(VIEWPORT_MARGIN, rect.top - 4 - maxHeight)
      : rect.bottom + 4;

    setMenuPos({
      top,
      left,
      width: desiredWidth,
      maxHeight,
      placement: openUp ? 'top' : 'bottom',
    });
  }, [align]);

  useLayoutEffect(() => {
    if (!open) return;
    updateMenuPosition();
  }, [open, updateMenuPosition]);

  useEffect(() => {
    if (!open) return;
    const currentIndex = Math.max(
      0,
      LOCALE_LIST.findIndex((l) => l.code === activeLocale)
    );
    setHighlightedIdx(currentIndex);

    const raf = window.requestAnimationFrame(() => {
      const selectedEl = menuRef.current?.querySelector<HTMLElement>(
        `[data-locale-option="${activeLocale}"]`
      );
      selectedEl?.scrollIntoView({ block: 'nearest' });
    });

    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) {
        return;
      }
      setOpen(false);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setOpen(false);
        triggerRef.current?.focus();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setHighlightedIdx((prev) => (prev + 1) % LOCALE_LIST.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setHighlightedIdx((prev) => (prev - 1 + LOCALE_LIST.length) % LOCALE_LIST.length);
      } else if (e.key === 'Home') {
        e.preventDefault();
        setHighlightedIdx(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        setHighlightedIdx(LOCALE_LIST.length - 1);
      } else if (e.key === 'Enter' || e.key === ' ') {
        const chosen = LOCALE_LIST[highlightedIdx];
        if (chosen) {
          e.preventDefault();
          onChange(chosen.code);
          setOpen(false);
          triggerRef.current?.focus();
        }
      }
    };

    const handleResize = () => updateMenuPosition();
    const handleScroll = (e: Event) => {
      if (
        menuRef.current &&
        typeof Node !== 'undefined' &&
        e.target instanceof Node &&
        menuRef.current.contains(e.target)
      ) {
        return;
      }
      updateMenuPosition();
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown, true);
    window.addEventListener('resize', handleResize);
    window.addEventListener('scroll', handleScroll, true);

    return () => {
      window.cancelAnimationFrame(raf);
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown, true);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('scroll', handleScroll, true);
    };
  }, [open, activeLocale, highlightedIdx, onChange, updateMenuPosition]);

  const handleSelect = (code: SupportedLocale) => {
    onChange(code);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const menuPortal =
    open && menuPos && typeof document !== 'undefined' && document.body
      ? createPortal(
          <div
            ref={menuRef}
            id={listboxId}
            role="listbox"
            aria-label={ariaLabel}
            data-testid={`${testId}-menu`}
            className="lang-selector-menu"
            style={{
              top: menuPos.top,
              left: menuPos.left,
              width: menuPos.width,
              maxHeight: menuPos.maxHeight,
            }}
          >
            {LOCALE_LIST.map((loc, idx) => {
              const isSelected = loc.code === activeLocale;
              const isHighlighted = idx === highlightedIdx;
              return (
                <button
                  key={loc.code}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  data-locale-option={loc.code}
                  data-testid={`${testId}-option-${loc.code}`}
                  className={`lang-selector-option${isSelected ? ' is-selected' : ''}${
                    isHighlighted ? ' is-highlighted' : ''
                  }`}
                  onMouseEnter={() => setHighlightedIdx(idx)}
                  onClick={() => handleSelect(loc.code)}
                >
                  <LocaleFlagIcon flagCode={loc.flagCode} flagEmoji={loc.flag} />
                  <span className="lang-selector-option-label">{loc.nativeName}</span>
                  {isSelected && (
                    <Check size={13} className="lang-selector-check" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </div>,
          document.body
        )
      : null;

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        data-testid={testId}
        data-value={activeLocale}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        className={`lang-selector-trigger lang-selector-trigger--${variant}${
          open ? ' is-open' : ''
        }`}
        onClick={() => {
          if (disabled) return;
          setOpen((v) => !v);
        }}
        onKeyDown={(e) => {
          if (disabled) return;
          if (!open && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
            e.preventDefault();
            setOpen(true);
          }
        }}
      >
        <span className="lang-selector-trigger-content">
          <LocaleFlagIcon
            flagCode={activeMeta.flagCode}
            flagEmoji={activeMeta.flag}
          />
          <span className="lang-selector-trigger-label">{activeMeta.nativeName}</span>
        </span>
        <ChevronDown
          size={14}
          className={`lang-selector-chevron${open ? ' is-open' : ''}`}
          aria-hidden="true"
        />
      </button>
      {menuPortal}
    </>
  );
};
