import './Tag.css';

// ─── Types ────────────────────────────────────────────────────────────────────

export type TagStatus    = 'primary' | 'neutral' | 'informational' | 'success' | 'warning' | 'error';
/** @deprecated Use `TagStatus`. */
export type TagType      = TagStatus;
export type TagSize      = 'large' | 'small';
/** `'solid'` and `'outline'` are deprecated: use `'filled'` and `'hollow'`. */
export type TagFillStyle = 'filled' | 'hollow' | 'solid' | 'outline';

export interface TagProps {
  label: string;
  /** @default 'large' */
  size?: TagSize;
  /** @default 'filled' */
  fillStyle?: TagFillStyle;
  /** @default 'primary' */
  status?: TagStatus;
  /** @deprecated Use `status`. */
  type?: TagStatus;
  /** Decorative icon — rendered at `iconPosition` side of the label */
  icon?: React.ReactNode;
  /** @default 'start' */
  iconPosition?: 'start' | 'end';
  /** On-media variant — white-on-translucent for use on dark backgrounds */
  isStatic?: boolean;
  role?: React.AriaRole;
  'aria-label'?: string;
  className?: string;
}

// ─── Tag ──────────────────────────────────────────────────────────────────────

export function Tag({
  label,
  size         = 'large',
  fillStyle    = 'filled',
  status,
  type,
  icon,
  iconPosition = 'start',
  isStatic     = false,
  role,
  'aria-label': ariaLabel,
  className,
}: TagProps) {
  const resolvedStatus = status ?? type ?? 'primary';
  const resolvedFill   = fillStyle === 'solid' ? 'filled' : fillStyle === 'outline' ? 'hollow' : fillStyle;
  const rootClasses = [
    'sds-tag',
    'sds-text--subtitle-small',
    `sds-tag--${size}`,
    `sds-tag--${resolvedFill}`,
    `sds-tag--${resolvedStatus}`,
    isStatic          && 'sds-tag--static',
    icon && iconPosition === 'start' && 'sds-tag--icon-start',
    icon && iconPosition === 'end'   && 'sds-tag--icon-end',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const iconNode = icon ? (
    <span className="sds-tag__icon" aria-hidden="true">{icon}</span>
  ) : null;

  return (
    <span className={rootClasses} role={role} aria-label={ariaLabel}>
      {icon && iconPosition === 'start' && iconNode}
      <span className="sds-tag__label">{label}</span>
      {icon && iconPosition === 'end' && iconNode}
    </span>
  );
}
