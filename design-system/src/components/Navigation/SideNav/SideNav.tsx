import { useId, useState } from 'react';
import type { AnchorHTMLAttributes, MouseEventHandler, ReactElement, ReactNode, Ref } from 'react';
import { KeyboardArrowDownIcon } from '../../../icons';
import { ScrollArea } from '../../Enhancers/ScrollArea/ScrollArea';
import './SideNav.css';

// ─── SideNav ──────────────────────────────────────────────────────────────────

export interface SideNavProps {
  /** `SideNavGroup`s, or `SideNavItem`s wrapped in one untitled group. */
  children: ReactNode;
  /**
   * Accessible name for the navigation landmark. Give each `nav` on a page a different name.
   * @default 'Side navigation'
   */
  'aria-label'?: string;
  /** Alternative to `aria-label`: the ID of an element that names the navigation. */
  'aria-labelledby'?: string;
  className?: string;
}

/**
 * Vertical navigation for documentation and app sidebars: a `nav` landmark holding titled,
 * optionally collapsible groups of links. Inside a `Drawer` it drops its own width and border.
 */
export function SideNav({
  children,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledby,
  className,
}: SideNavProps) {
  return (
    <nav
      className={['sds-side-nav', className].filter(Boolean).join(' ')}
      aria-label={ariaLabelledby ? undefined : (ariaLabel ?? 'Side navigation')}
      aria-labelledby={ariaLabelledby}
    >
      <ScrollArea className="sds-side-nav__scroll-area" viewportClassName="sds-side-nav__groups">
        {children}
      </ScrollArea>
    </nav>
  );
}

// ─── SideNavGroup ─────────────────────────────────────────────────────────────

export interface SideNavGroupProps {
  /** `SideNavItem`s. */
  children: ReactNode;
  /** Group title. Omit for an untitled group. */
  title?: string;
  /** Let the group open and close from its title. Needs a `title`. @default false */
  collapsible?: boolean;
  /** Open state, for controlled use. */
  open?: boolean;
  /** Initial open state for uncontrolled use. @default true */
  defaultOpen?: boolean;
  /** Called when the user opens or closes the group. */
  onOpenChange?: (open: boolean) => void;
  className?: string;
}

export function SideNavGroup({
  children,
  title,
  collapsible = false,
  open: controlledOpen,
  defaultOpen = true,
  onOpenChange,
  className,
}: SideNavGroupProps) {
  const uid = useId();
  const titleId = `${uid}title`;
  const listId = `${uid}list`;
  const [uncontrolledOpen, setUncontrolledOpen] = useState(defaultOpen);
  const canCollapse = collapsible && Boolean(title);
  const open = canCollapse ? (controlledOpen ?? uncontrolledOpen) : true;

  const toggle = () => {
    const next = !open;
    if (controlledOpen === undefined) setUncontrolledOpen(next);
    onOpenChange?.(next);
  };

  return (
    <div
      className={['sds-side-nav-group', open && 'sds-side-nav-group--open', className]
        .filter(Boolean)
        .join(' ')}
    >
      {title &&
        (canCollapse ? (
          <button
            type="button"
            id={titleId}
            className="sds-side-nav-group__header sds-side-nav-group__header--button"
            aria-expanded={open}
            aria-controls={listId}
            onClick={toggle}
          >
            <span className="sds-side-nav-group__title sds-text--subtitle-medium">{title}</span>
            <span className="sds-side-nav-group__chevron" aria-hidden="true">
              <KeyboardArrowDownIcon size={20} />
            </span>
          </button>
        ) : (
          <div id={titleId} className="sds-side-nav-group__header">
            <span className="sds-side-nav-group__title sds-text--subtitle-medium">{title}</span>
          </div>
        ))}
      {/* Closed groups are inert: their links leave the tab order and the accessibility tree. */}
      <div className="sds-side-nav-group__panel" inert={!open}>
        <div className="sds-side-nav-group__panel-inner">
          <ul
            id={listId}
            className="sds-side-nav-group__list"
            aria-labelledby={title ? titleId : undefined}
          >
            {children}
          </ul>
        </div>
      </div>
    </div>
  );
}

// ─── SideNavItem ──────────────────────────────────────────────────────────────

export type SideNavItemLevel = 1 | 2;

/** Props `SideNavItem` passes to `render`. Spread them onto your router's link element. */
export interface SideNavItemRenderProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  ref?: Ref<HTMLAnchorElement>;
  className: string;
  children: ReactNode;
}

export interface SideNavItemProps {
  /** Item label. */
  children: ReactNode;
  /** Destination. Renders a link; without it (and without `render`) the item is a button. */
  href?: string;
  /** Called on activation. With no `href`, the item renders as a `<button>`. */
  onClick?: MouseEventHandler<HTMLElement>;
  /** The current page. Sets `aria-current="page"` and the selected style. @default false */
  selected?: boolean;
  /** Leading 20px icon. Decorative: hidden from screen readers. */
  icon?: ReactNode;
  /** `2` indents the item under the level 1 item above it. @default 1 */
  level?: SideNavItemLevel;
  /**
   * Render your router's link with the item's props and styles:
   * `render={(props) => <NextLink {...props} href="/docs/button" />}`.
   */
  render?: (props: SideNavItemRenderProps) => ReactElement;
  className?: string;
}

export function SideNavItem({
  children,
  href,
  onClick,
  selected = false,
  icon,
  level = 1,
  render,
  className,
}: SideNavItemProps) {
  const classes = [
    'sds-side-nav-item',
    `sds-side-nav-item--level-${level}`,
    selected && 'sds-side-nav-item--selected',
    selected ? 'sds-text--subtitle-small' : 'sds-text--content-small',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const content = (
    <>
      {icon && (
        <span className="sds-side-nav-item__icon" aria-hidden="true">
          {icon}
        </span>
      )}
      <span className="sds-side-nav-item__label">{children}</span>
    </>
  );

  let element: ReactElement;
  if (render || href !== undefined) {
    const anchorProps: Omit<SideNavItemRenderProps, 'children'> = {
      href,
      className: classes,
      'aria-current': selected ? 'page' : undefined,
      onClick: onClick as MouseEventHandler<HTMLAnchorElement> | undefined,
    };
    element = render ? (
      render({ ...anchorProps, children: content })
    ) : (
      <a {...anchorProps}>{content}</a>
    );
  } else {
    element = (
      <button
        type="button"
        className={classes}
        aria-current={selected ? 'page' : undefined}
        onClick={onClick}
      >
        {content}
      </button>
    );
  }

  return <li className="sds-side-nav__list-item">{element}</li>;
}
