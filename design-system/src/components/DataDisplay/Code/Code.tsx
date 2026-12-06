import type { HTMLAttributes, ReactNode } from 'react';
import './Code.css';

// ─── Types ────────────────────────────────────────────────────────────────────

export type CodeSize = 'medium' | 'small';

export interface CodeProps extends HTMLAttributes<HTMLElement> {
  /** The code: a prop name, value, file name or short expression. */
  children: ReactNode;
  /**
   * Match the surrounding text: `medium` next to 16px copy, `small` next to 14px copy.
   * @default 'medium'
   */
  size?: CodeSize;
}

// ─── Code ─────────────────────────────────────────────────────────────────────

/**
 * Inline code inside body text. Renders a `<code>` element, which stays left-to-right inside
 * right-to-left text. For multi-line code use `CodeBlock`.
 */
export function Code({ children, size = 'medium', className, ...rest }: CodeProps) {
  return (
    <code
      dir="ltr"
      {...rest}
      className={['sds-code', `sds-text--code-${size}`, className].filter(Boolean).join(' ')}
    >
      {children}
    </code>
  );
}
