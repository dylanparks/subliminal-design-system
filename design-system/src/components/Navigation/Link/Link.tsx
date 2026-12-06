import type { AnchorHTMLAttributes, ReactElement, ReactNode, Ref } from 'react';
import { ArrowOutwardIcon } from '../../../icons';
import './Link.css';

// ─── Types ────────────────────────────────────────────────────────────────────

export type LinkSize = 'large' | 'medium' | 'small' | 'xsmall';

/** Props `Link` passes to `render`. Spread them onto your router's link element. */
export interface LinkRenderProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  ref?: Ref<HTMLAnchorElement>;
  className: string;
  children: ReactNode;
}

export interface LinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'children'> {
  /** Link text. Keep it meaningful out of context ("Read the Button docs", not "click here"). */
  children: ReactNode;
  /** Destination URL. */
  href?: string;
  /**
   * Text size. Standalone links default to `medium`. Inline links inherit the size of the
   * surrounding text unless you set one.
   */
  size?: LinkSize;
  /**
   * Inline link inside a sentence or paragraph. Keeps the underline in every state, because
   * colour alone doesn't separate a link from body text (WCAG 1.4.1). Standalone links (nav,
   * footers, lists) are underlined only on hover and focus.
   * @default false
   */
  inline?: boolean;
  /**
   * The link leaves the site: shows an outward arrow, opens in a new tab and adds
   * `rel="noopener noreferrer"`. Screen readers hear `externalLabel` after the link text.
   * @default false
   */
  external?: boolean;
  /**
   * Text announced (not shown) after an external link's label. Translate it with the rest of
   * your UI.
   * @default '(opens in a new tab)'
   */
  externalLabel?: string;
  /**
   * White palette for dark, brand or image backgrounds.
   * @default false
   */
  isStatic?: boolean;
  /**
   * Render a different element, such as your router's link, with the Link's props and styles:
   * `render={(props) => <NextLink {...props} href="/docs" />}`.
   */
  render?: (props: LinkRenderProps) => ReactElement;
  ref?: Ref<HTMLAnchorElement>;
}

const ICON_SIZE: Record<LinkSize, number> = { large: 20, medium: 16, small: 14, xsmall: 14 };

// ─── Link ─────────────────────────────────────────────────────────────────────

export function Link({
  children,
  href,
  size,
  inline = false,
  external = false,
  externalLabel = '(opens in a new tab)',
  isStatic = false,
  render,
  className,
  target,
  rel,
  ref,
  ...rest
}: LinkProps) {
  // Standalone links always have a size; inline links inherit the paragraph's unless set.
  const resolvedSize: LinkSize | undefined = size ?? (inline ? undefined : 'medium');

  const classes = [
    'sds-link',
    inline ? 'sds-link--inline' : 'sds-link--standalone',
    resolvedSize && `sds-link--${resolvedSize}`,
    resolvedSize && `sds-text--content-${resolvedSize}`,
    isStatic && 'sds-link--static',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const relTokens = new Set((rel ?? '').split(/\s+/).filter(Boolean));
  if (external) {
    relTokens.add('noopener');
    relTokens.add('noreferrer');
  }

  const content = (
    <>
      {children}
      {external && (
        <>
          <span className="sds-link__icon" aria-hidden="true">
            <ArrowOutwardIcon size={resolvedSize ? ICON_SIZE[resolvedSize] : undefined} />
          </span>
          <span className="sds-link__sr-only"> {externalLabel}</span>
        </>
      )}
    </>
  );

  const anchorProps = {
    ...rest,
    href,
    className: classes,
    target: external ? (target ?? '_blank') : target,
    rel: relTokens.size ? [...relTokens].join(' ') : undefined,
  };

  // eslint-disable-next-line react-hooks/refs -- forwards the ref prop; nothing reads it during render
  if (render) return render({ ...anchorProps, ref, children: content });
  return (
    <a {...anchorProps} ref={ref}>
      {content}
    </a>
  );
}
