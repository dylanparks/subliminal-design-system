import {
  Children,
  cloneElement,
  useState,
  useRef,
  useEffect,
  useEffectEvent,
  useCallback,
  useId,
  type ReactElement,
  type MouseEvent,
  type FocusEvent,
  type KeyboardEvent,
  type Ref,
} from 'react';
import {
  computePosition,
  flip,
  shift,
  offset,
  arrow,
  autoUpdate,
  type Placement,
  type Side,
} from '@floating-ui/dom';
import { createPortal } from 'react-dom';
import { useDirection } from '../../../utilities/useDirection';
import { usePortalContainer } from '../../../utilities/usePortalContainer';
import './Tooltip.css';

// ─── Types ────────────────────────────────────────────────────────────────────

/** `'start'` / `'end'` follow the reading direction. `'left'` / `'right'` are deprecated. */
export type TooltipSide = 'top' | 'bottom' | 'start' | 'end' | 'left' | 'right';

export interface TooltipProps {
  /** Brief text label — one short phrase. Never use for critical information. */
  content: string;
  /** Single interactive element that triggers the tooltip. Must accept a ref. */
  children: ReactElement;
  /**
   * Preferred side relative to the trigger. Flips automatically when there is
   * insufficient space on the preferred side.
   * @default 'top'
   */
  side?: TooltipSide;
  /**
   * Milliseconds to wait before opening on hover.
   * Focus always opens immediately.
   * @default 600
   */
  delay?: number;
  /** Suppress the tooltip entirely. */
  disabled?: boolean;
  /**
   * Show the tooltip regardless of hover and focus, for example to confirm an action
   * ("Copied") on touch screens and in browsers that don't focus a clicked button. Escape
   * still dismisses it. When it goes back to `undefined` the tooltip closes, unless the
   * trigger is still hovered or focused. `false` closes it.
   */
  open?: boolean;
  /**
   * Link the tooltip to its trigger as a description (`aria-describedby`). Set `false` when the
   * tooltip only repeats text the trigger already contains, such as a truncated label, so
   * screen readers don't read it twice. The tooltip is then hidden from assistive tech.
   * @default true
   */
  describe?: boolean;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const CARET_W = 12; // triangle base width
const CARET_H = 6; // triangle height
const EXIT_MS = 120;

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Sets a callback or object ref. */
function assignRef<T>(ref: Ref<T> | undefined, value: T | null) {
  if (typeof ref === 'function') ref(value);
  else if (ref) (ref as { current: T | null }).current = value;
}

function parseSide(placement: Placement): Side {
  return placement.split('-')[0] as Side;
}

// Position the SVG arrow element adjacent to the popup on the correct side.
function caretStyle(side: Side, x?: number, y?: number): React.CSSProperties {
  switch (side) {
    case 'top':
      return { position: 'absolute', bottom: -CARET_H, left: x };
    case 'bottom':
      return { position: 'absolute', top: -CARET_H, left: x };
    case 'left':
      return { position: 'absolute', right: -CARET_H, top: y };
    case 'right':
      return { position: 'absolute', left: -CARET_H, top: y };
  }
}

// SVG width/height — horizontal sides (top/bottom) are wider than tall; vertical sides swap.
function caretDims(side: Side): { w: number; h: number } {
  return side === 'left' || side === 'right'
    ? { w: CARET_H, h: CARET_W }
    : { w: CARET_W, h: CARET_H };
}

// Fill path closes the full triangle background, extended 1px into the popup to
// cover the popup's outline at the junction. Stroke path covers only the two
// outer sides — not the base — matching Base UI's ArrowOuterStroke pattern.
function caretPaths(side: Side, w: number, h: number): { fill: string; stroke: string } {
  switch (side) {
    case 'top':
      return {
        fill: `M0,-1 L${w},-1 L${w / 2},${h} Z`,
        stroke: `M0,0 L${w / 2},${h} L${w},0`,
      };
    case 'bottom':
      return {
        fill: `M0,${h + 1} L${w},${h + 1} L${w / 2},0 Z`,
        stroke: `M0,${h} L${w / 2},0 L${w},${h}`,
      };
    case 'left':
      return {
        fill: `M-1,0 L-1,${h} L${w},${h / 2} Z`,
        stroke: `M0,0 L${w},${h / 2} L0,${h}`,
      };
    case 'right':
      return {
        fill: `M${w + 1},0 L${w + 1},${h} L0,${h / 2} Z`,
        stroke: `M${w},0 L0,${h / 2} L${w},${h}`,
      };
  }
}

// ─── Tooltip ──────────────────────────────────────────────────────────────────

export function Tooltip({
  content,
  children,
  side = 'top',
  delay = 600,
  disabled = false,
  open,
  describe = true,
}: TooltipProps) {
  const dir = useDirection();
  const physicalSide: Side =
    side === 'start'
      ? dir === 'rtl'
        ? 'right'
        : 'left'
      : side === 'end'
        ? dir === 'rtl'
          ? 'left'
          : 'right'
        : side;
  const id = useId();
  const triggerRef = useRef<HTMLElement>(null);
  const [triggerCallbackRef, portalTarget] = usePortalContainer(triggerRef);
  const popupRef = useRef<HTMLDivElement>(null);
  const caretRef = useRef<SVGSVGElement>(null);
  const cleanupRef = useRef<(() => void) | null>(null);
  const openTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);
  const [activeSide, setActiveSide] = useState<Side>(physicalSide);
  const [caretOffset, setCaretOffset] = useState<{ x?: number; y?: number }>({});

  const reposition = useCallback(() => {
    const trigger = triggerRef.current;
    const popup = popupRef.current;
    const caretEl = caretRef.current;
    if (!trigger || !popup || !caretEl) return;

    computePosition(trigger, popup, {
      placement: physicalSide as Placement,
      strategy: 'fixed',
      middleware: [
        offset(8),
        flip({ padding: 8 }),
        shift({ padding: 8 }),
        arrow({ element: caretEl, padding: 6 }),
      ],
    }).then(({ x, y, placement, middlewareData }) => {
      if (!popup) return;
      popup.style.left = `${x}px`;
      popup.style.top = `${y}px`;
      setActiveSide(parseSide(placement));
      const a = middlewareData.arrow;
      setCaretOffset({ x: a?.x, y: a?.y });
    });
  }, [physicalSide]);

  useEffect(() => {
    if (!mounted) return;
    const trigger = triggerRef.current;
    const popup = popupRef.current;
    if (!trigger || !popup) return;

    const rafId = requestAnimationFrame(() => setVisible(true));
    const cleanup = autoUpdate(trigger, popup, reposition);
    cleanupRef.current = cleanup;

    return () => {
      cancelAnimationFrame(rafId);
      cleanup();
      cleanupRef.current = null;
    };
  }, [mounted, reposition]);

  useEffect(
    () => () => {
      clearTimeout(openTimer.current);
      clearTimeout(closeTimer.current);
      cleanupRef.current?.();
    },
    [],
  );

  function openTooltip() {
    clearTimeout(closeTimer.current);
    setMounted(true);
  }

  /** `force` closes a tooltip held open by the `open` prop (Escape). */
  function closeTooltip(force = false) {
    if (open && !force) return;
    clearTimeout(openTimer.current);
    setVisible(false);
    closeTimer.current = setTimeout(() => setMounted(false), EXIT_MS);
  }

  // Escape dismisses the tooltip wherever focus is, so one opened by hover can be closed
  // without moving the pointer (WCAG 1.4.13). It doesn't stop the key: a Modal behind still
  // closes on the same press.
  const dismissOnEscape = useEffectEvent((e: globalThis.KeyboardEvent) => {
    if (e.key === 'Escape') closeTooltip(true);
  });
  useEffect(() => {
    if (!mounted) return;
    const onKeyDown = (e: globalThis.KeyboardEvent) => dismissOnEscape(e);
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [mounted]);

  function handleMouseEnter() {
    if (disabled) return;
    clearTimeout(closeTimer.current);
    if (popupRef.current) setVisible(true);
    openTimer.current = setTimeout(openTooltip, delay);
  }

  function handleMouseLeave() {
    clearTimeout(openTimer.current);
    closeTooltip();
  }

  function handlePopupMouseEnter() {
    clearTimeout(closeTimer.current);
    setVisible(true);
  }

  function handlePopupMouseLeave() {
    closeTooltip();
  }

  function handleFocus() {
    if (disabled) return;
    clearTimeout(closeTimer.current);
    openTooltip();
  }

  function handleBlur() {
    closeTooltip();
  }

  function handleKeyDown(e: KeyboardEvent<HTMLElement>) {
    if (e.key === 'Escape') closeTooltip(true);
  }

  // ── Controlled open ─────────────────────────────────────────────────────────
  const heldOpen = useRef(false);
  useEffect(() => {
    if (disabled) return;
    if (open) {
      heldOpen.current = true;
      clearTimeout(openTimer.current);
      clearTimeout(closeTimer.current);
      // Already mounted (hovered or focused): just make sure it's showing.
      if (popupRef.current) setVisible(true);
      else setMounted(true);
      return;
    }
    if (!heldOpen.current) return;
    heldOpen.current = false;
    const t = triggerRef.current;
    const stillWanted =
      open === undefined && t !== null && (t.matches(':hover') || t === document.activeElement);
    if (!stillWanted) closeTooltip(true);
    // Reacts to `open` only; the handlers read the latest props.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, disabled]);

  // ── Clone child to inject ref + aria + events ───────────────────────────────

  const child = Children.only(children);
  const existingProps = child.props as Record<string, unknown>;
  // Keep the child's own ref working: the trigger takes this callback in its place.
  const childRef = existingProps.ref as Ref<HTMLElement> | undefined;
  const triggerRefs = (el: HTMLElement | null) => {
    triggerCallbackRef(el);
    assignRef(childRef, el);
  };

  function compose<E>(handler: (e: E) => void, existing: unknown): (e: E) => void {
    return (e: E) => {
      handler(e);
      (existing as ((e: E) => void) | undefined)?.(e);
    };
  }

  const trigger = cloneElement(child as ReactElement<Record<string, unknown>>, {
    ref: triggerRefs,
    'aria-describedby': mounted && describe ? id : (existingProps['aria-describedby'] ?? undefined),
    onMouseEnter: compose<MouseEvent<HTMLElement>>(handleMouseEnter, existingProps.onMouseEnter),
    onMouseLeave: compose<MouseEvent<HTMLElement>>(handleMouseLeave, existingProps.onMouseLeave),
    onFocus: compose<FocusEvent<HTMLElement>>(handleFocus, existingProps.onFocus),
    onBlur: compose<FocusEvent<HTMLElement>>(handleBlur, existingProps.onBlur),
    onKeyDown: compose<KeyboardEvent<HTMLElement>>(handleKeyDown, existingProps.onKeyDown),
  });

  const { w, h } = caretDims(activeSide);
  const { fill, stroke } = caretPaths(activeSide, w, h);

  return (
    <>
      {trigger}
      {mounted &&
        createPortal(
          <div
            ref={popupRef}
            id={id}
            role={describe ? 'tooltip' : undefined}
            aria-hidden={describe ? undefined : true}
            className={[
              'sds-tooltip',
              `sds-tooltip--${activeSide}`,
              visible && 'sds-tooltip--visible',
            ]
              .filter(Boolean)
              .join(' ')}
            style={{ position: 'fixed' }}
          >
            <div
              className="sds-tooltip__popup"
              onMouseEnter={handlePopupMouseEnter}
              onMouseLeave={handlePopupMouseLeave}
            >
              <span className="sds-tooltip__text sds-text--content-small">{content}</span>
            </div>
            <svg
              ref={caretRef}
              className="sds-tooltip__caret"
              width={w}
              height={h}
              viewBox={`0 0 ${w} ${h}`}
              aria-hidden="true"
              style={caretStyle(activeSide, caretOffset.x, caretOffset.y)}
            >
              <path className="sds-tooltip__caret-fill" d={fill} />
              <path className="sds-tooltip__caret-stroke" d={stroke} />
            </svg>
          </div>,
          portalTarget,
        )}
    </>
  );
}
