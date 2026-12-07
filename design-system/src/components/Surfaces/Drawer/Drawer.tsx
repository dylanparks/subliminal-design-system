import { useEffect, useId, useRef } from 'react';
import type { PointerEvent as ReactPointerEvent, ReactNode, SyntheticEvent } from 'react';
import { Button } from '../../Actions/Button/Button';
import { CloseIcon } from '../../../icons';
import { ScrollArea } from '../../Enhancers/ScrollArea/ScrollArea';
import './Drawer.css';

// ─── Types ────────────────────────────────────────────────────────────────────

export type DrawerSide = 'start' | 'end';
export type DrawerSize = 'medium' | 'small';

export interface DrawerAction {
  label: string;
  onClick: () => void;
}

export interface DrawerProps {
  open: boolean;
  /** Called when the user asks to close: close button, Escape, backdrop or swipe down. */
  onClose: () => void;
  title: string;
  /** Support text under the title. */
  description?: string;
  /** Content: a SideNav, a form, filters, details. Scrolls when it's taller than the drawer. */
  children?: ReactNode;
  primaryAction?: DrawerAction;
  secondaryAction?: DrawerAction;
  /** Replaces the default action buttons with your own. */
  actions?: ReactNode;
  /**
   * Edge the drawer slides in from on medium screens and up. `start` is the left edge in
   * left-to-right text and the right edge in right-to-left text. Below the MD breakpoint the
   * drawer is always a bottom sheet.
   * @default 'start'
   */
  side?: DrawerSide;
  /** Width on medium screens and up: `medium` 400px, `small` 320px. @default 'medium' */
  size?: DrawerSize;
  /**
   * When false, the close button, Escape, backdrop click and swipe-down are all off. Use for a
   * step the user has to finish.
   * @default true
   */
  dismissible?: boolean;
  /** Close button label. Translate it with the rest of your UI. @default 'Close' */
  closeLabel?: string;
  className?: string;
  id?: string;
}

/** Matches the enter/exit animation in Drawer.css. */
const EXIT_MS = 250;
/** Swipe the bottom sheet down this share of its height to close it. */
const SWIPE_CLOSE_RATIO = 0.25;
/** Set on the dialog while the exit animation plays (DOM-only, like the drag class). */
const CLOSING_CLASS = 'sds-drawer-dialog--closing';

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ─── Drawer ───────────────────────────────────────────────────────────────────

/**
 * A panel that slides in from the start or end edge over a backdrop, and becomes a bottom
 * sheet on small screens. Built on the native `<dialog>`: focus moves into it and is trapped
 * there, the rest of the page is inert, and focus returns to the trigger on close.
 */
export function Drawer({
  open,
  onClose,
  title,
  description,
  children,
  primaryAction,
  secondaryAction,
  actions,
  side = 'start',
  size = 'medium',
  dismissible = true,
  closeLabel = 'Close',
  className,
  id,
}: DrawerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const exitTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const drag = useRef<{ startY: number; dy: number } | null>(null);
  /** Mirrors `open` for the native close handler. */
  const openRef = useRef(open);
  const uid = useId();
  const titleId = `${uid}title`;
  const descId = `${uid}desc`;

  /** Undo everything opening did: exit class, swipe offset, scroll lock; return focus. */
  const restore = () => {
    clearTimeout(exitTimer.current);
    dialogRef.current?.classList.remove(CLOSING_CLASS);
    if (panelRef.current) panelRef.current.style.transform = '';
    document.body.style.overflow = '';
    returnFocus.current?.focus();
    returnFocus.current = null;
  };

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    openRef.current = open;

    const finishClose = () => {
      if (dialog.open) dialog.close();
      restore();
    };

    if (open) {
      // Reopened mid-exit: cancel the pending close.
      clearTimeout(exitTimer.current);
      dialog.classList.remove(CLOSING_CLASS);
      if (!dialog.open) {
        returnFocus.current = document.activeElement as HTMLElement | null;
        dialog.showModal();
      }
      document.body.style.overflow = 'hidden';
    } else if (dialog.open) {
      if (prefersReducedMotion()) {
        finishClose();
      } else {
        // Play the exit animation, then close the dialog.
        dialog.classList.add(CLOSING_CLASS);
        exitTimer.current = setTimeout(finishClose, EXIT_MS);
      }
    }

    return () => clearTimeout(exitTimer.current);
    // restore only touches refs and the DOM.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // Unmounting while open: release the scroll lock.
  useEffect(
    () => () => {
      document.body.style.overflow = '';
    },
    [],
  );

  const handleCancel = (e: SyntheticEvent) => {
    e.preventDefault();
    if (dismissible) onClose();
  };

  // The browser can close the dialog itself: Chrome ignores preventDefault() on a repeated
  // Escape with no user activation in between. Clean up and tell the parent, or reopen a
  // drawer that isn't dismissible.
  const handleNativeClose = () => {
    if (!openRef.current) return;
    if (!dismissible) {
      dialogRef.current?.showModal();
      return;
    }
    restore();
    onClose();
  };

  const handleDialogClick = (e: React.MouseEvent<HTMLDialogElement>) => {
    if (dismissible && e.target === dialogRef.current) onClose();
  };

  // ── Swipe down to close (bottom sheet, pointer only; keyboard uses Escape) ──
  const onHandlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!dismissible) return;
    drag.current = { startY: e.clientY, dy: 0 };
    e.currentTarget.setPointerCapture(e.pointerId);
    panelRef.current?.classList.add('sds-drawer--dragging');
  };
  const onHandlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!drag.current || !panelRef.current) return;
    drag.current.dy = Math.max(0, e.clientY - drag.current.startY);
    panelRef.current.style.transform = `translateY(${drag.current.dy}px)`;
  };
  const onHandlePointerUp = () => {
    const panel = panelRef.current;
    if (!drag.current || !panel) return;
    const shouldClose = drag.current.dy > panel.offsetHeight * SWIPE_CLOSE_RATIO;
    drag.current = null;
    panel.classList.remove('sds-drawer--dragging');
    // Closing: the exit animation continues from where the finger let go.
    // Not closing: clearing the offset snaps the sheet back (transform transition).
    if (shouldClose) onClose();
    else panel.style.transform = '';
  };

  const hasActions = Boolean(actions || primaryAction || secondaryAction);

  return (
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions -- clicks on the ::backdrop land on the <dialog> and close it; Escape closes it through onCancel
    <dialog
      ref={dialogRef}
      id={id}
      className={`sds-drawer-dialog sds-drawer-dialog--${side}`}
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
      onCancel={handleCancel}
      onClose={handleNativeClose}
      onClick={handleDialogClick}
    >
      <div
        ref={panelRef}
        className={['sds-drawer', `sds-drawer--${side}`, `sds-drawer--${size}`, className]
          .filter(Boolean)
          .join(' ')}
      >
        <div
          className="sds-drawer__handle"
          aria-hidden="true"
          onPointerDown={onHandlePointerDown}
          onPointerMove={onHandlePointerMove}
          onPointerUp={onHandlePointerUp}
          onPointerCancel={onHandlePointerUp}
        >
          <span className="sds-drawer__handle-bar" />
        </div>

        <div className="sds-drawer__header">
          <div className="sds-drawer__heading">
            <h2 id={titleId} className="sds-drawer__title sds-text--title-xsmall">
              {title}
            </h2>
            {description && (
              <p id={descId} className="sds-drawer__description sds-text--content-medium">
                {description}
              </p>
            )}
          </div>
          {dismissible && (
            <button
              type="button"
              className="sds-drawer__dismiss"
              aria-label={closeLabel}
              onClick={onClose}
            >
              <CloseIcon size={24} />
            </button>
          )}
        </div>

        {children && (
          <ScrollArea
            fades
            className="sds-drawer__content"
            viewportClassName="sds-drawer__content-viewport"
          >
            {children}
          </ScrollArea>
        )}

        {hasActions && (
          <div className="sds-drawer__actions">
            {actions ?? (
              <>
                {primaryAction && (
                  <Button
                    variant="primary"
                    fillStyle="filled"
                    size="medium"
                    label={primaryAction.label}
                    onClick={primaryAction.onClick}
                  />
                )}
                {secondaryAction && (
                  <Button
                    variant="secondary"
                    fillStyle="hollow"
                    size="medium"
                    label={secondaryAction.label}
                    onClick={secondaryAction.onClick}
                  />
                )}
              </>
            )}
          </div>
        )}
      </div>
    </dialog>
  );
}
