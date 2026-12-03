import './ToggleIndicator.css';

// ─── Types ────────────────────────────────────────────────────────────────────

export type ToggleIndicatorSize = 'medium' | 'large';

export interface ToggleIndicatorProps {
  /** Whether the toggle is on. @default false */
  checked?: boolean;
  /** Visual size. @default 'large' */
  size?: ToggleIndicatorSize;
  /**
   * Inverts the color scheme for use on media/image backgrounds.
   * @default false
   */
  isStatic?: boolean;
  /** @deprecated Use `isStatic`. */
  onMedia?: boolean;
  /** Renders the disabled visual appearance */
  disabled?: boolean;
  /** Additional className forwarded to the track element */
  className?: string;
}

// ─── ToggleIndicator ──────────────────────────────────────────────────────────

/**
 * Purely visual toggle track and thumb.
 * Always rendered `aria-hidden` — accessible state is communicated by the
 * parent's native `<input type="checkbox" role="switch">`.
 *
 * Interactive states (hover, pressed, focus ring) are driven by CSS selectors
 * from the parent Toggle component's stylesheet.
 */
export function ToggleIndicator({
  checked = false,
  size = 'large',
  isStatic,
  onMedia,
  disabled = false,
  className,
}: ToggleIndicatorProps) {
  const isOnMedia = isStatic ?? onMedia ?? false;
  const classes = [
    'sds-toggle-indicator',
    size === 'medium' && 'sds-toggle-indicator--medium',
    checked           && 'sds-toggle-indicator--checked',
    isOnMedia         && 'sds-toggle-indicator--on-media',
    disabled          && 'sds-toggle-indicator--disabled',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <span className={classes} aria-hidden="true">
      <span className="sds-toggle-indicator__thumb" />
    </span>
  );
}
