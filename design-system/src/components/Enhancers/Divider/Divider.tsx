import './Divider.css';

// ─── Types ────────────────────────────────────────────────────────────────────

export type DividerOrientation = 'horizontal' | 'vertical';

export interface DividerProps {
  /** @default 'horizontal' */
  orientation?: DividerOrientation;
  /** White-palette variant for dark or gradient backgrounds. @default false */
  isStatic?: boolean;
  /** @deprecated Use `isStatic`. */
  propStatic?: boolean;
  /** Additional className forwarded to the root element */
  className?: string;
}

// ─── Divider ──────────────────────────────────────────────────────────────────

export function Divider({
  orientation = 'horizontal',
  isStatic: isStaticProp,
  propStatic,
  className,
}: DividerProps) {
  const isStatic = isStaticProp ?? propStatic ?? false;
  const classes = [
    'sds-divider',
    orientation === 'vertical' && 'sds-divider--vertical',
    isStatic && 'sds-divider--static',
    className,
  ].filter(Boolean).join(' ');

  return (
    <div
      role="separator"
      aria-orientation={orientation}
      className={classes}
    />
  );
}
