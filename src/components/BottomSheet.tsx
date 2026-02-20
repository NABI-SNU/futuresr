/**
 * @file BottomSheet — Swipe-to-dismiss modal sheet for mobile UI.
 *
 * ## Purpose
 * Generic bottom-sheet component used for the Settings panel.
 * Slides up from the bottom of the viewport; can be dismissed by
 * swiping down on the header or tapping the backdrop.
 *
 * ## Key behaviours
 * - **Open/close**: controlled via the `open` prop. When closed, the
 *   sheet translates to `translateY(100%)` (off-screen).
 * - **Swipe-to-dismiss**: dragging the sheet header downward by >100 px
 *   triggers `onClose()`. Smaller drags snap back to the open position.
 * - **Backdrop**: a semi-transparent overlay that calls `onClose()` on
 *   click/tap.
 * - The drag handle is a small pill-shaped `<div>` that visually
 *   signals swipe-ability.
 *
 * ## Props
 * - `open` — whether the sheet is visible
 * - `onClose` — callback to dismiss the sheet
 * - `children` — sheet body content
 * - `title` — optional header text
 *
 * ## Data flow
 * Touch events on `.sheet-header` → `dragRef` tracks delta →
 * `translateY` state → applied via inline `transform` →
 * on release: if delta > 100 px → `onClose()`, else snap to 0.
 *
 * ## Refactoring notes
 * - The 100 px threshold is hardcoded; a percentage of sheet height
 *   would scale better across screen sizes.
 * - Animation is handled purely by CSS transition on `.bottom-sheet`.
 *   Consider `framer-motion` for more polished spring physics.
 * - `effectiveTranslateY` variable exists but is only useful when
 *   `open === true`; the conditional in the style could be simplified.
 */
import { useRef, useCallback, useState } from 'react';

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  title?: string;
}

export function BottomSheet({ open, onClose, children, title }: BottomSheetProps) {
  const sheetRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef({ startY: 0, currentY: 0, dragging: false });
  const [translateY, setTranslateY] = useState(0);

  // Derive translate: if not open, always 0
  const effectiveTranslateY = open ? translateY : 0;

  const onTouchStart = useCallback((e: React.TouchEvent) => {
    const target = e.target as HTMLElement;
    if (!target.classList.contains('sheet-handle') && !target.closest('.sheet-header')) return;
    dragRef.current.startY = e.touches[0].clientY;
    dragRef.current.dragging = true;
  }, []);

  const onTouchMove = useCallback((e: React.TouchEvent) => {
    if (!dragRef.current.dragging) return;
    const delta = e.touches[0].clientY - dragRef.current.startY;
    if (delta > 0) {
      setTranslateY(delta);
    }
  }, []);

  const onTouchEnd = useCallback(() => {
    if (!dragRef.current.dragging) return;
    dragRef.current.dragging = false;
    if (translateY > 100) {
      onClose();
    }
    setTranslateY(0);
  }, [translateY, onClose]);

  return (
    <>
      <div
        className={`sheet-backdrop ${open ? 'visible' : ''}`}
        onClick={onClose}
      />
      <div
        ref={sheetRef}
        className={`bottom-sheet ${open ? 'open' : ''}`}
        style={{
          transform: open
            ? `translateY(${effectiveTranslateY}px)`
            : 'translateY(100%)',
        }}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
      >
        <div className="sheet-header">
          <div className="sheet-handle" />
          {title && <h2 className="sheet-title">{title}</h2>}
        </div>
        <div className="sheet-content">
          {children}
        </div>
      </div>
    </>
  );
}
