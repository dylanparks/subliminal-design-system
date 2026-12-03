import type { ReactNode } from 'react';
import './StatusLight.css';

// ─── Types ────────────────────────────────────────────────────────────────────

/** `'informative'` is deprecated: use `'informational'`. */
export type StatusLightStatus =
  | 'default'
  | 'error'
  | 'success'
  | 'warning'
  | 'informational'
  | 'informative'
  | 'disabled';

/** @deprecated Use `StatusLightStatus`. */
export type StatusLightVariant = StatusLightStatus;

export type StatusLightPosition =
  | 'top-start'
  | 'top-end'
  | 'bottom-start'
  | 'bottom-end';

export interface StatusLightProps {
  /** The element the status dot anchors to. */
  children:  ReactNode;
  /** Color of the status dot. @default 'default' */
  status?:   StatusLightStatus;
  /** @deprecated Use `status`. */
  variant?:  StatusLightStatus;
  /** Corner at which to anchor the dot. @default 'bottom-end' */
  position?: StatusLightPosition;
  /** Accessible label for the dot (read by screen readers). */
  label?:    string;
}

// ─── Component ────────────────────────────────────────────────────────────────

export function StatusLight({
  children,
  status,
  variant,
  position = 'bottom-end',
  label,
}: StatusLightProps) {
  const raw = status ?? variant ?? 'default';
  const resolvedStatus = raw === 'informative' ? 'informational' : raw;
  return (
    <span className="sds-status-light">
      {children}
      <span
        className={[
          'sds-status-light__dot',
          `sds-status-light__dot--${resolvedStatus}`,
          `sds-status-light__dot--${position}`,
        ].join(' ')}
        aria-label={label}
        role={label ? 'img' : undefined}
        aria-hidden={label ? undefined : true}
      />
    </span>
  );
}
