import { useEffect, useId, useRef, useState } from 'react';
import type { CSSProperties, HTMLAttributes, ReactNode } from 'react';
import { Checkbox } from '../../Inputs/Checkbox/Checkbox';
import { ArrowDownwardIcon, ArrowUpwardIcon, UnfoldMoreIcon } from '../../../icons';
import { ScrollArea } from '../../Enhancers/ScrollArea/ScrollArea';
import { Tooltip } from '../../Enhancers/Tooltip/Tooltip';
import './Table.css';

export type TableSize = 'medium' | 'small';

// ─── Table ────────────────────────────────────────────────────────────────────

export interface TableProps {
  /** `TableHead` and `TableBody`. */
  children: ReactNode;
  /** Row density: `medium` 44px rows, `small` 36px rows. @default 'medium' */
  size?: TableSize;
  /**
   * Describes the table for screen readers and names its scroll region. Shown above the table
   * unless `hideCaption` is set. Give every table a caption or an `aria-label`.
   */
  caption?: ReactNode;
  /** Keep the caption for screen readers only. @default false */
  hideCaption?: boolean;
  /** Accessible name when there's no caption. */
  'aria-label'?: string;
  /**
   * `fixed` sizes columns from the header widths instead of their content, so `truncate` cells
   * cut off with an ellipsis instead of widening the table.
   * @default 'auto'
   */
  layout?: 'auto' | 'fixed';
  className?: string;
}

/**
 * Tabular data, such as the props tables in the docs. Compose it from `TableHead`,
 * `TableBody`, `TableRow`, `TableHeaderCell` and `TableCell`. When the table is wider than its
 * container it scrolls sideways, and the scroll area becomes focusable so keyboard users can
 * scroll it too.
 */
export function Table({
  children,
  size = 'medium',
  caption,
  hideCaption = false,
  'aria-label': ariaLabel,
  layout = 'auto',
  className,
}: TableProps) {
  const captionId = useId();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [scrollable, setScrollable] = useState(false);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const check = () => setScrollable(el.scrollWidth > el.clientWidth + 1);
    check();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(check);
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    return () => ro.disconnect();
  }, []);

  return (
    // Scrolls sideways in a ScrollArea, with the system scrollbar inset from the corners.
    <ScrollArea
      orientation="horizontal"
      horizontalTrackInset={16}
      className={['sds-table', `sds-table--${size}`, className].filter(Boolean).join(' ')}
      viewportRef={scrollRef}
      viewportClassName="sds-table__scroller"
      // Only a table that overflows needs a tab stop and a region to scroll (WCAG 2.1.1).
      tabIndex={scrollable ? 0 : undefined}
      role={scrollable ? 'region' : undefined}
      aria-labelledby={scrollable && caption ? captionId : undefined}
      aria-label={scrollable && !caption ? ariaLabel : undefined}
    >
      <table
        className={['sds-table__table', layout === 'fixed' && 'sds-table__table--fixed']
          .filter(Boolean)
          .join(' ')}
        aria-label={caption ? undefined : ariaLabel}
      >
        {caption && (
          <caption
            id={captionId}
            className={[
              'sds-table__caption',
              'sds-text--subtitle-medium',
              hideCaption && 'sds-table__sr-only',
            ]
              .filter(Boolean)
              .join(' ')}
          >
            {caption}
          </caption>
        )}
        {children}
      </table>
    </ScrollArea>
  );
}

// ─── Sections ─────────────────────────────────────────────────────────────────

export interface TableSectionProps {
  children: ReactNode;
  className?: string;
}

/** The header row group (`thead`). Leave it out for key/value lists. */
export function TableHead({ children, className }: TableSectionProps) {
  return (
    <thead className={['sds-table__head', className].filter(Boolean).join(' ')}>{children}</thead>
  );
}

/** The body row group (`tbody`). */
export function TableBody({ children, className }: TableSectionProps) {
  return (
    <tbody className={['sds-table__body', className].filter(Boolean).join(' ')}>{children}</tbody>
  );
}

// ─── Row ──────────────────────────────────────────────────────────────────────

export interface TableRowProps extends HTMLAttributes<HTMLTableRowElement> {
  children: ReactNode;
  /**
   * Selected style. Pair it with a `TableSelectCell` so the state is announced; the
   * highlight alone isn't. @default false
   */
  selected?: boolean;
}

export function TableRow({ children, selected = false, className, ...rest }: TableRowProps) {
  return (
    <tr
      {...rest}
      className={['sds-table__row', selected && 'sds-table__row--selected', className]
        .filter(Boolean)
        .join(' ')}
    >
      {children}
    </tr>
  );
}

// ─── Header cell ──────────────────────────────────────────────────────────────

export type TableAlign = 'start' | 'end';
export type TableSortDirection = 'none' | 'ascending' | 'descending';

export interface TableHeaderCellProps {
  children: ReactNode;
  /** `end` for numbers and actions. @default 'start' */
  align?: TableAlign;
  /**
   * Makes the column sortable. `none`: sortable, not sorted yet; `ascending`/`descending`: the
   * active sort, announced through `aria-sort`. Leave it out for a column that can't be sorted.
   */
  sortDirection?: TableSortDirection;
  /** Called when the user activates a sortable header. Work out the next direction yourself. */
  onSort?: () => void;
  /** Column width, such as `160` or `'25%'`. Used by `layout="fixed"`. */
  width?: CSSProperties['width'];
  className?: string;
}

const SORT_ICON = {
  none: UnfoldMoreIcon,
  ascending: ArrowUpwardIcon,
  descending: ArrowDownwardIcon,
} as const;

export function TableHeaderCell({
  children,
  align = 'start',
  sortDirection,
  onSort,
  width,
  className,
}: TableHeaderCellProps) {
  const sortable = sortDirection !== undefined;
  const sorted = sortDirection === 'ascending' || sortDirection === 'descending';
  const Icon = sortable ? SORT_ICON[sortDirection] : null;

  return (
    <th
      scope="col"
      style={width !== undefined ? { width } : undefined}
      aria-sort={sorted ? sortDirection : undefined}
      className={[
        'sds-table__header-cell',
        `sds-table__cell--align-${align}`,
        sorted && 'sds-table__header-cell--sorted',
        'sds-text--subtitle-small',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {sortable && Icon ? (
        <button type="button" className="sds-table__sort" onClick={onSort}>
          <span>{children}</span>
          <span className="sds-table__sort-icon" aria-hidden="true">
            <Icon size={16} />
          </span>
        </button>
      ) : (
        children
      )}
    </th>
  );
}

// ─── Body cell ────────────────────────────────────────────────────────────────

/** Figma Type: what the cell holds. Sets type, spacing and wrapping. */
export type TableCellType = 'text' | 'code' | 'media' | 'status' | 'actions';

export interface TableCellProps {
  children?: ReactNode;
  /** @default 'text' */
  type?: TableCellType;
  /** `end` for numbers and actions. @default 'start' */
  align?: TableAlign;
  /** Second line in a smaller, quieter style (text cells). */
  meta?: ReactNode;
  /** Leading 20px icon (text cells). Decorative: hidden from screen readers. */
  icon?: ReactNode;
  /**
   * Keep the content on one line and cut it off with an ellipsis. Needs a column width:
   * `layout="fixed"` on the Table, or `width` on the header. Long values are still available
   * to screen readers, and as a tooltip when the content is a string. @default false
   */
  truncate?: boolean;
  /** Render as a row header (`th scope="row"`), for the cell that names its row. @default false */
  rowHeader?: boolean;
  className?: string;
}

/**
 * Lets a long path or URL in a tooltip wrap after each `/` or backslash, so its lines end at the
 * separators ("design-system/src/" … ) rather than inside a word ("design-"). Zero-width spaces
 * change nothing visible, and this tooltip is hidden from screen readers.
 */
const breakAtSeparators = (text: string) => text.replace(/([/\\])(?=\S)/g, '$1\u200B');

/**
 * A cell's main line. Cut off with an ellipsis, it shows its full text in a tooltip on hover
 * and on focus, and becomes a tab stop so keyboard users can reach it. Screen readers already
 * get the full text, so the tooltip isn't announced again.
 */
function CellPrimary({
  className,
  truncate,
  children,
}: {
  className: string;
  truncate: boolean;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  // The full text while it's cut off, else ''.
  const [clippedText, setClippedText] = useState('');

  useEffect(() => {
    const el = ref.current;
    if (!truncate || !el) return;
    const check = () =>
      setClippedText(el.scrollWidth > el.clientWidth + 1 ? (el.textContent ?? '') : '');
    check();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(check);
    ro.observe(el);
    return () => ro.disconnect();
  }, [truncate, children]);

  // Always wrapped, so the cell isn't remounted when it starts or stops being cut off.
  return (
    <Tooltip content={breakAtSeparators(clippedText)} describe={false} disabled={!clippedText}>
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- cut-off text is a tab stop so keyboard users can open its tooltip */}
      <div ref={ref} className={className} tabIndex={clippedText ? 0 : undefined}>
        {children}
      </div>
    </Tooltip>
  );
}

export function TableCell({
  children,
  type = 'text',
  align = 'start',
  meta,
  icon,
  truncate = false,
  rowHeader = false,
  className,
}: TableCellProps) {
  const classes = [
    'sds-table__cell',
    `sds-table__cell--${type}`,
    `sds-table__cell--align-${align}`,
    truncate && 'sds-table__cell--truncate',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const isText = type === 'text' || type === 'code';

  const content = isText ? (
    <div className="sds-table__cell-content">
      {icon && type === 'text' && (
        <span className="sds-table__cell-icon" aria-hidden="true">
          {icon}
        </span>
      )}
      <div className="sds-table__cell-text">
        <CellPrimary
          className={`sds-table__cell-primary ${type === 'code' ? 'sds-text--code-medium' : 'sds-text--content-small'}`}
          truncate={truncate}
        >
          {children}
        </CellPrimary>
        {meta && type === 'text' && (
          <div className="sds-table__cell-meta sds-text--content-xsmall">{meta}</div>
        )}
      </div>
    </div>
  ) : (
    <div className="sds-table__cell-content">{children}</div>
  );

  return rowHeader ? (
    <th scope="row" className={classes}>
      {content}
    </th>
  ) : (
    <td className={classes}>{content}</td>
  );
}

// ─── Selection cells ──────────────────────────────────────────────────────────

export interface TableSelectCellProps {
  /** Whether the row is selected. */
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** Accessible name, such as "Select Marcus Lee". Hidden visually. */
  label: string;
  disabled?: boolean;
}

/** Row checkbox (Figma Cell Type=Selection). Pair with `selected` on the row. */
export function TableSelectCell({ checked, onChange, label, disabled }: TableSelectCellProps) {
  return (
    <td className="sds-table__cell sds-table__cell--selection">
      <Checkbox size="medium" checked={checked} onChange={onChange} disabled={disabled}>
        <span className="sds-table__sr-only">{label}</span>
      </Checkbox>
    </td>
  );
}

export interface TableSelectAllCellProps {
  /** Every row is selected. */
  checked: boolean;
  /** Some rows are selected: shows the partial state. */
  indeterminate?: boolean;
  onChange: (checked: boolean) => void;
  /** Accessible name. @default 'Select all rows' */
  label?: string;
  disabled?: boolean;
}

/** Select-all checkbox for the header row (Figma Header Cell Type=Selection). */
export function TableSelectAllCell({
  checked,
  indeterminate = false,
  onChange,
  label = 'Select all rows',
  disabled,
}: TableSelectAllCellProps) {
  return (
    <th scope="col" className="sds-table__header-cell sds-table__cell--selection">
      <Checkbox
        size="medium"
        checked={checked}
        indeterminate={indeterminate}
        onChange={onChange}
        disabled={disabled}
      >
        <span className="sds-table__sr-only">{label}</span>
      </Checkbox>
    </th>
  );
}
