import {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  useCallback,
  type ReactNode,
  type FocusEvent,
} from 'react';
import { createPortal } from 'react-dom';
import { CloseIcon } from '../../../icons';
import { Button } from '../../Actions/Button/Button';
import { useTopLayerContainer } from '../../../utilities/usePortalContainer';
import './Toast.css';

// ─── Types ────────────────────────────────────────────────────────────────────

export type ToastPosition =
  'bottom-end' | 'bottom-center' | 'bottom-start' | 'top-end' | 'top-center' | 'top-start';

export interface ToastAction {
  label: string;
  onClick?: () => void;
  /** @default 'filled' for first action, 'hollow' for subsequent */
  variant?: 'filled' | 'hollow';
  icon?: ReactNode;
}

export interface ToastOptions {
  /** Short heading — required. */
  title: ReactNode;
  /** Supporting text below the title. */
  description?: ReactNode;
  /**
   * Milliseconds before auto-dismissing. Pass `0` to persist indefinitely.
   * @default 5000
   */
  duration?: number;
  /** Show the × dismiss button. @default true */
  showCloseButton?: boolean;
  /** Up to 2 action buttons. Clicking any action also dismisses the toast. */
  actions?: ToastAction[];
}

interface ToastItem extends ToastOptions {
  id: string;
}

interface ToastContextValue {
  add: (options: ToastOptions) => string;
  dismiss: (id: string) => void;
  dismissAll: () => void;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const DEFAULT_DURATION = 5000;
const EXIT_MS = 200;

/** Collapsed stack: each card behind the front one sits 6px further out and 6% narrower
    (about 8px a side on a 17rem card); three cards show at most. */
const PEEK_OFFSET = 6;
const PEEK_SCALE = 0.06;
const MAX_PEEKS = 2;
/** Expanded stack: gap between cards. */
const GAP = 8;
/** Enter and exit: the card slides in from 8px toward the screen edge. */
const ENTER_OFFSET = 8;

// ─── Context ──────────────────────────────────────────────────────────────────

const ToastContext = createContext<ToastContextValue | null>(null);

function generateId(): string {
  return typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `toast-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

// ─── useToast ─────────────────────────────────────────────────────────────────

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside <ToastProvider>');
  return ctx;
}

// ─── ToastCard ────────────────────────────────────────────────────────────────

interface ToastCardProps {
  toast: ToastItem;
  /** 0 = newest (the front card when collapsed). */
  index: number;
  /** Where the card sits, set by the stack. Heights come from `onHeight`. */
  layout: { y: number; scale: number; height?: number; hidden: boolean; peek: boolean };
  isTop: boolean;
  /** The auto-dismiss timer runs only while true. */
  running: boolean;
  zIndex: number;
  onHeight: (id: string, height: number) => void;
  onDismiss: () => void;
}

function ToastCard({
  toast,
  index,
  layout,
  isTop,
  running,
  zIndex,
  onHeight,
  onDismiss,
}: ToastCardProps) {
  const [visible, setVisible] = useState(false);
  const bodyRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const remainingRef = useRef(toast.duration ?? DEFAULT_DURATION);
  const startTimeRef = useRef<number | null>(null);
  const dismissedRef = useRef(false);
  const isPersist = toast.duration === 0;

  function startTimer() {
    if (isPersist || remainingRef.current <= 0 || startTimeRef.current !== null) return;
    startTimeRef.current = Date.now();
    timerRef.current = setTimeout(handleDismiss, remainingRef.current);
  }

  function pauseTimer() {
    clearTimeout(timerRef.current);
    if (startTimeRef.current !== null) {
      remainingRef.current -= Date.now() - startTimeRef.current;
      startTimeRef.current = null;
    }
  }

  function handleDismiss() {
    if (dismissedRef.current) return;
    dismissedRef.current = true;
    clearTimeout(timerRef.current);
    setVisible(false);
    setTimeout(onDismiss, EXIT_MS);
  }

  useEffect(() => {
    const raf = requestAnimationFrame(() => setVisible(true));
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(timerRef.current);
    };
  }, []);

  // Count down only while this card is in front and the stack isn't hovered or focused.
  useEffect(() => {
    if (running) startTimer();
    else pauseTimer();
    // startTimer / pauseTimer only touch refs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running]);

  // Report the card's natural height (its content plus padding) so the stack can place it.
  useEffect(() => {
    const body = bodyRef.current;
    const card = body?.parentElement;
    if (!body || !card) return;
    const measure = () => {
      const cs = getComputedStyle(card);
      onHeight(
        toast.id,
        body.offsetHeight + parseFloat(cs.paddingTop || '0') + parseFloat(cs.paddingBottom || '0'),
      );
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(body);
    return () => ro.disconnect();
  }, [toast.id, onHeight]);

  const showClose = toast.showCloseButton !== false;
  const hasActions = Array.isArray(toast.actions) && toast.actions.length > 0;
  const hasDesc =
    toast.description !== undefined && toast.description !== null && toast.description !== '';
  // Toward the screen edge: down for a bottom stack, up for a top one.
  const enter = visible ? 0 : isTop ? -ENTER_OFFSET : ENTER_OFFSET;

  return (
    <div
      className={['sds-toast', layout.peek && 'sds-toast--peek'].filter(Boolean).join(' ')}
      data-index={index}
      // A card behind the front one is a stack edge only: out of reach until the stack expands.
      aria-hidden={layout.peek || undefined}
      inert={layout.peek || undefined}
      style={{
        zIndex,
        opacity: visible && !layout.hidden ? 1 : 0,
        transform: `translateY(${layout.y + enter}px) scale(${layout.scale})`,
      }}
    >
      <div
        className="sds-toast__card"
        role="status"
        aria-live="polite"
        style={layout.height !== undefined ? { height: layout.height } : undefined}
      >
        <div className="sds-toast__body" ref={bodyRef}>
          <div className="sds-toast__header">
            <span className="sds-toast__title sds-text--subtitle-medium">{toast.title}</span>
            {showClose && (
              <button
                type="button"
                className="sds-toast__close"
                aria-label="Dismiss"
                onClick={handleDismiss}
              >
                <CloseIcon size={16} />
              </button>
            )}
          </div>

          {hasDesc && (
            <p className="sds-toast__description sds-text--content-small">{toast.description}</p>
          )}

          {hasActions && (
            <div className="sds-toast__actions">
              {toast.actions!.slice(0, 2).map((action, i) => {
                const fillStyle = action.variant ?? (i === 0 ? 'filled' : 'hollow');
                return (
                  <Button
                    key={i}
                    variant="secondary"
                    fillStyle={fillStyle}
                    size="xsmall"
                    label={action.label}
                    icon={action.icon}
                    onClick={() => {
                      action.onClick?.();
                      handleDismiss();
                    }}
                  />
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── ToastProvider ────────────────────────────────────────────────────────────

export interface ToastProviderProps {
  children: ReactNode;
  /**
   * Screen corner/edge where toasts appear.
   * @default 'bottom-end'
   */
  position?: ToastPosition;
}

export function ToastProvider({ children, position = 'bottom-end' }: ToastProviderProps) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  // Inside the open modal dialog, if any: a body portal would sit under its backdrop.
  const portalTarget = useTopLayerContainer();
  // Hovered or focused: the stack expands (with two or more toasts) and timers pause.
  const [isActive, setIsActive] = useState(false);
  const [heights, setHeights] = useState<Record<string, number>>({});

  const onHeight = useCallback((id: string, height: number) => {
    setHeights((prev) => (prev[id] === height ? prev : { ...prev, [id]: height }));
  }, []);

  const add = useCallback((options: ToastOptions): string => {
    const id = generateId();
    setToasts((prev) => [...prev, { ...options, id }]);
    return id;
  }, []);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
    setHeights(({ [id]: _gone, ...rest }) => rest);
  }, []);

  const dismissAll = useCallback(() => {
    setToasts([]);
    setHeights({});
  }, []);

  const isTop = position.startsWith('top');
  const reversed = [...toasts].reverse(); // index 0 = most recent (front)
  const isExpanded = isActive && reversed.length > 1;
  const frontHeight = reversed[0] ? heights[reversed[0].id] : undefined;
  // A bottom stack grows up the screen, a top one down.
  const dir = isTop ? 1 : -1;

  // One layout per card. Collapsed and expanded are two sets of numbers on the same
  // elements, so the CSS transitions animate every change between them.
  // In the expanded column, each card starts past the newer ones before it.
  const starts = reversed.map((_, i) =>
    reversed.slice(0, i).reduce((sum, t) => sum + (heights[t.id] ?? 0) + GAP, 0),
  );
  const layouts = reversed.map((toast, i) => {
    const height = heights[toast.id];
    if (isExpanded) return { y: dir * starts[i], scale: 1, height, hidden: false, peek: false };
    const depth = Math.min(i, MAX_PEEKS);
    return {
      y: dir * PEEK_OFFSET * depth,
      scale: 1 - PEEK_SCALE * depth,
      // Cards behind the front one take its height, so only their edge shows.
      height: i === 0 ? height : (frontHeight ?? height),
      hidden: i > MAX_PEEKS,
      peek: i > 0,
    };
  });
  const last = reversed.length - 1;
  const stackHeight = isExpanded ? starts[last] + (heights[reversed[last].id] ?? 0) : frontHeight;

  function handleBlur(e: FocusEvent<HTMLDivElement>) {
    if (!e.currentTarget.contains(e.relatedTarget as Node)) setIsActive(false);
  }

  return (
    <ToastContext.Provider value={{ add, dismiss, dismissAll }}>
      {children}
      {portalTarget &&
        createPortal(
          <div
            className={`sds-toast-region sds-toast-region--${position}`}
            aria-label="Notifications"
            aria-live="polite"
            aria-relevant="additions"
            aria-atomic="false"
          >
            {reversed.length > 0 && (
              <div
                className={[
                  'sds-toast-stack',
                  `sds-toast-stack--${isTop ? 'top' : 'bottom'}`,
                  isExpanded && 'sds-toast-stack--expanded',
                ]
                  .filter(Boolean)
                  .join(' ')}
                style={stackHeight !== undefined ? { height: stackHeight } : undefined}
                onMouseEnter={() => setIsActive(true)}
                onMouseLeave={() => setIsActive(false)}
                onFocus={() => setIsActive(true)}
                onBlur={handleBlur}
              >
                {reversed.map((toast, i) => (
                  <ToastCard
                    key={toast.id}
                    toast={toast}
                    index={i}
                    layout={layouts[i]}
                    isTop={isTop}
                    running={i === 0 && !isActive}
                    zIndex={reversed.length - i}
                    onHeight={onHeight}
                    onDismiss={() => dismiss(toast.id)}
                  />
                ))}
              </div>
            )}
          </div>,
          portalTarget,
        )}
    </ToastContext.Provider>
  );
}
