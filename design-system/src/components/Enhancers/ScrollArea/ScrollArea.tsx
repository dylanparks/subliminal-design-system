import { useEffect, useEffectEvent, useRef, useState } from 'react';
import type {
  CSSProperties,
  HTMLAttributes,
  PointerEvent as ReactPointerEvent,
  ReactNode,
  Ref,
} from 'react';
import './ScrollArea.css';

// ─── Types ────────────────────────────────────────────────────────────────────

export type ScrollAreaOrientation = 'vertical' | 'horizontal' | 'both';

export interface ScrollAreaProps extends Omit<
  HTMLAttributes<HTMLElement>,
  'children' | 'className' | 'style' | 'dir'
> {
  children?: ReactNode;
  /** Which way the content scrolls. @default 'vertical' */
  orientation?: ScrollAreaOrientation;
  /** Caps the scrolling area's height; taller content scrolls. */
  maxHeight?: CSSProperties['maxHeight'];
  /**
   * Fades content out at each edge with more beyond it, over the last 16px. The fade colour is
   * `--sds-scroll-area-fade-color` (default: the page background); set it to the surface colour.
   * @default false
   */
  fades?: boolean;
  /**
   * Insets the horizontal track from both ends, in px, so it clears rounded corners or lines up
   * with padded content. @default 0
   */
  horizontalTrackInset?: number;
  /**
   * The element that scrolls: `ul` for a list such as a menu. Every prop not listed here
   * (`role`, `aria-*`, `id`, `tabIndex`, handlers) goes on this element.
   * @default 'div'
   */
  viewportAs?: 'div' | 'ul';
  /** Ref to the scrolling element, for focus and scroll-into-view logic. */
  viewportRef?: Ref<HTMLElement> | Ref<HTMLDivElement> | Ref<HTMLUListElement>;
  viewportClassName?: string;
  viewportStyle?: CSSProperties;
  /** Class on the outer element (the box holding the scroller and its tracks). */
  className?: string;
  style?: CSSProperties;
  /** Direction of the outer element. Tracks and fades follow it. */
  dir?: 'ltr' | 'rtl' | 'auto';
}

type Axis = 'x' | 'y';

interface Thumb {
  size: number;
  offset: number;
}

interface Overflow {
  top: boolean;
  bottom: boolean;
  left: boolean;
  right: boolean;
}

/** 24px minimum thumb (WCAG 2.5.8 target size), 4px from each end of the track. */
const MIN_THUMB = 24;
const TRACK_INSET = 4;

const NO_OVERFLOW: Overflow = { top: false, bottom: false, left: false, right: false };

/** Anything a keyboard user can Tab to. */
const FOCUSABLE = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
  '[contenteditable="true"]',
  'summary',
  'iframe',
  'audio[controls]',
  'video[controls]',
].join(',');

const sameThumb = (a: Thumb | null, b: Thumb | null) =>
  a === b || (!!a && !!b && Math.abs(a.size - b.size) < 0.5 && Math.abs(a.offset - b.offset) < 0.5);

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const isRtl = (el: HTMLElement) => getComputedStyle(el).direction === 'rtl';

/** How far along an axis the content has scrolled, from 0 at the start. Right-to-left
    `scrollLeft` runs from 0 down to negative, so it's measured from the left end instead. */
function scrollPosition(el: HTMLElement, axis: Axis) {
  if (axis === 'y') return el.scrollTop;
  const range = el.scrollWidth - el.clientWidth;
  return isRtl(el) ? range + el.scrollLeft : el.scrollLeft;
}

function setScrollPosition(el: HTMLElement, axis: Axis, pos: number, smooth = false) {
  const behavior: ScrollBehavior = smooth && !prefersReducedMotion() ? 'smooth' : 'auto';
  if (axis === 'y') {
    el.scrollTo({ top: pos, behavior });
    return;
  }
  const range = el.scrollWidth - el.clientWidth;
  el.scrollTo({ left: isRtl(el) ? pos - range : pos, behavior });
}

function setRef(ref: ScrollAreaProps['viewportRef'], value: HTMLElement | null) {
  if (typeof ref === 'function') (ref as (el: HTMLElement | null) => void)(value);
  else if (ref) (ref as { current: HTMLElement | null }).current = value;
}

// ─── ScrollArea ───────────────────────────────────────────────────────────────

/**
 * A scrolling box with the system scrollbar: the native one is hidden and a 12px track with
 * a 6px thumb takes its place, per axis, only while there is more to scroll. Pointer cursor on
 * the track (click to jump), grab / grabbing on the thumb (drag). Wheel, touch and keyboard
 * scrolling stay native; the tracks are pointer-only and hidden from screen readers.
 */
export function ScrollArea({
  children,
  orientation = 'vertical',
  maxHeight,
  fades = false,
  horizontalTrackInset = 0,
  viewportAs: Viewport = 'div',
  viewportRef,
  viewportClassName,
  viewportStyle,
  className,
  style,
  dir,
  onScroll,
  ...viewportProps
}: ScrollAreaProps) {
  const ref = useRef<HTMLElement | null>(null);
  const [bars, setBars] = useState<{ x: Thumb | null; y: Thumb | null }>({ x: null, y: null });
  const [overflow, setOverflow] = useState<Overflow>(NO_OVERFLOW);
  // Content that scrolls with nothing focusable inside: the viewport becomes the tab stop.
  const [needsTabStop, setNeedsTabStop] = useState(false);
  const scrollsX = orientation !== 'vertical';
  const scrollsY = orientation !== 'horizontal';

  const trackLength = (el: HTMLElement, axis: Axis) =>
    axis === 'x' ? el.clientWidth - horizontalTrackInset * 2 : el.clientHeight;

  const thumbFor = (el: HTMLElement, axis: Axis): Thumb | null => {
    const scrollSize = axis === 'x' ? el.scrollWidth : el.scrollHeight;
    const clientSize = axis === 'x' ? el.clientWidth : el.clientHeight;
    if (scrollSize <= clientSize + 1) return null;
    const track = trackLength(el, axis) - TRACK_INSET * 2;
    const size = Math.max((clientSize / scrollSize) * track, MIN_THUMB);
    const range = track - size;
    const pos = scrollPosition(el, axis) / (scrollSize - clientSize);
    return { size, offset: TRACK_INSET + Math.min(Math.max(pos, 0), 1) * range };
  };

  const update = () => {
    const el = ref.current;
    if (!el) return;
    const next = { x: scrollsX ? thumbFor(el, 'x') : null, y: scrollsY ? thumbFor(el, 'y') : null };
    // Skip re-rendering when nothing moved (re-measures fire often while content loads).
    setBars((prev) => (sameThumb(prev.x, next.x) && sameThumb(prev.y, next.y) ? prev : next));
    setNeedsTabStop(Boolean(next.x || next.y) && !el.querySelector(FOCUSABLE));
    const x = scrollPosition(el, 'x');
    const atStart = x > 0;
    const atEnd = x + el.clientWidth < el.scrollWidth - 1;
    const rtl = isRtl(el);
    const edges: Overflow = {
      top: scrollsY && el.scrollTop > 0,
      bottom: scrollsY && el.scrollTop + el.clientHeight < el.scrollHeight - 1,
      left: scrollsX && (rtl ? atEnd : atStart),
      right: scrollsX && (rtl ? atStart : atEnd),
    };
    setOverflow((prev) =>
      prev.top === edges.top &&
      prev.bottom === edges.bottom &&
      prev.left === edges.left &&
      prev.right === edges.right
        ? prev
        : edges,
    );
  };
  const remeasure = useEffectEvent(update);

  // Re-measure when the box or its content changes size, or items are added or removed.
  // Observer callbacks are batched into one measure per frame.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let frame = 0;
    const run = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        remeasure();
      });
    };
    remeasure();
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(run);
    ro?.observe(el);
    for (const child of Array.from(el.children)) ro?.observe(child);
    const mo =
      typeof MutationObserver === 'undefined'
        ? null
        : new MutationObserver(() => {
            for (const child of Array.from(el.children)) ro?.observe(child);
            run();
          });
    // Direct children only: a size change deeper down resizes a child, which the
    // ResizeObserver already reports.
    mo?.observe(el, { childList: true });
    return () => {
      cancelAnimationFrame(frame);
      ro?.disconnect();
      mo?.disconnect();
    };
  }, []);

  const scrollRange = (el: HTMLElement, axis: Axis) =>
    axis === 'x' ? el.scrollWidth - el.clientWidth : el.scrollHeight - el.clientHeight;

  // Drag the thumb: pointer capture keeps the drag going outside the track.
  const onThumbPointerDown = (axis: Axis) => (e: ReactPointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    const thumb = bars[axis];
    if (!el || !thumb) return;
    e.preventDefault();
    e.stopPropagation();
    const start = axis === 'x' ? e.clientX : e.clientY;
    const startPos = scrollPosition(el, axis);
    const range = trackLength(el, axis) - TRACK_INSET * 2 - thumb.size;
    const ratio = scrollRange(el, axis) / Math.max(range, 1);
    const target = e.currentTarget;
    target.setPointerCapture?.(e.pointerId);
    const move = (ev: PointerEvent) => {
      const delta = ((axis === 'x' ? ev.clientX : ev.clientY) - start) * ratio;
      setScrollPosition(el, axis, startPos + delta);
    };
    const up = () => {
      target.removeEventListener('pointermove', move);
      target.removeEventListener('pointerup', up);
      target.removeEventListener('pointercancel', up);
    };
    target.addEventListener('pointermove', move);
    target.addEventListener('pointerup', up);
    target.addEventListener('pointercancel', up);
  };

  // Click the track: jump there (smoothly, unless reduced motion is on).
  const onTrackPointerDown = (axis: Axis) => (e: ReactPointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio =
      axis === 'x' ? (e.clientX - rect.left) / rect.width : (e.clientY - rect.top) / rect.height;
    setScrollPosition(el, axis, ratio * scrollRange(el, axis), true);
  };

  const track = (axis: Axis, thumb: Thumb) => (
    <div
      className={`sds-scroll-area__scrollbar sds-scroll-area__scrollbar--${axis}`}
      style={
        axis === 'x' && horizontalTrackInset ? { marginInline: horizontalTrackInset } : undefined
      }
      aria-hidden="true"
      onPointerDown={onTrackPointerDown(axis)}
      // Clicking a track leaves focus where it was (a field, a menu item).
      onMouseDown={(e) => e.preventDefault()}
    >
      <div
        className="sds-scroll-area__thumb"
        style={
          axis === 'x'
            ? { width: thumb.size, left: thumb.offset }
            : { height: thumb.size, top: thumb.offset }
        }
        onPointerDown={onThumbPointerDown(axis)}
      />
    </div>
  );

  return (
    <div
      className={['sds-scroll-area', className].filter(Boolean).join(' ')}
      style={style}
      dir={dir}
      data-overflow-top={overflow.top || undefined}
      data-overflow-bottom={overflow.bottom || undefined}
      data-overflow-left={overflow.left || undefined}
      data-overflow-right={overflow.right || undefined}
    >
      <Viewport
        {...viewportProps}
        // Keyboard users scroll by focusing the scroller (WCAG 2.1.1). Chrome and Firefox make a
        // scroller with nothing focusable inside a tab stop themselves; Safari doesn't, so it's
        // done here. Left alone when the caller sets tabIndex or a role (a listbox or menu owns
        // its own focus).
        tabIndex={
          viewportProps.tabIndex ??
          (needsTabStop && viewportProps.role === undefined ? 0 : undefined)
        }
        ref={(el: HTMLElement | null) => {
          ref.current = el;
          setRef(viewportRef, el);
        }}
        className={[
          'sds-scroll-area__viewport',
          `sds-scroll-area__viewport--${orientation}`,
          viewportClassName,
        ]
          .filter(Boolean)
          .join(' ')}
        style={maxHeight !== undefined ? { maxHeight, ...viewportStyle } : viewportStyle}
        onScroll={(e: React.UIEvent<HTMLElement>) => {
          update();
          onScroll?.(e);
        }}
      >
        {children}
      </Viewport>
      {fades &&
        (['top', 'bottom', 'left', 'right'] as const).map((edge) => (
          <span
            key={edge}
            className={[
              'sds-scroll-area__fade',
              `sds-scroll-area__fade--${edge}`,
              overflow[edge] && 'sds-scroll-area__fade--visible',
            ]
              .filter(Boolean)
              .join(' ')}
            aria-hidden="true"
          />
        ))}
      {bars.y && track('y', bars.y)}
      {bars.x && track('x', bars.x)}
    </div>
  );
}
