import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, PointerEvent as ReactPointerEvent, ReactNode } from 'react';
import { Button } from '../../Actions/Button/Button';
import { Tabs, TabList, Tab, TabPanel } from '../../Navigation/Tabs/Tabs';
import { CheckIcon, ContentCopyIcon } from '../../../icons';
import './CodeBlock.css';

// ─── Types ────────────────────────────────────────────────────────────────────

export type CodeBlockVariant = 'default' | 'error';

export interface CodeBlockTab {
  /** Unique key for the tab. */
  value: string;
  /** Tab label, such as `npm`, `pnpm` or `yarn`. */
  label: string;
  /** The snippet shown in this tab. */
  code: string;
  /** Language passed to `renderCode` and set as `data-language`. */
  language?: string;
}

export interface CodeBlockProps {
  /** The snippet. Ignored when `tabs` is set. */
  code?: string;
  /** Language of `code`, passed to `renderCode` and set as `data-language`. */
  language?: string;
  /**
   * Equivalent snippets to switch between (Figma Header=Tabs), such as package managers.
   * Takes precedence over `code` and `title`.
   */
  tabs?: CodeBlockTab[];
  /** Initially selected tab for uncontrolled use. Defaults to the first tab. */
  defaultTab?: string;
  /** Selected tab, for controlled use (for example to sync every block on a page). */
  tab?: string;
  /** Called when the user picks another tab. */
  onTabChange?: (value: string) => void;
  /** File name or caption shown in the header (Figma Header=Title). */
  title?: string;
  /** Show line numbers in a gutter. Screen readers skip them. @default false */
  showLineNumbers?: boolean;
  /**
   * `error` tints the block for errors and failed output, such as a stack trace. Name it in
   * the `title` (for example "Error") so the meaning doesn't rely on colour.
   * @default 'default'
   */
  variant?: CodeBlockVariant;
  /**
   * Read `code` as a unified diff: lines starting with `+` are added, `-` removed, and a
   * space (or nothing) unchanged. Added and removed lines get a tint and a `+`/`−` marker;
   * markers aren't copied or selected. The copy button copies the new version: unchanged
   * and added lines, without markers.
   * @default false
   */
  diff?: boolean;
  /** Read before an added line by screen readers. Translate it. @default 'Added' */
  addedLabel?: string;
  /** Read before a removed line by screen readers. Translate it. @default 'Removed' */
  removedLabel?: string;
  /**
   * Cap the code area's height, such as `320` (px) or `'20rem'`. Taller code scrolls inside
   * the block, line numbers with it. No cap by default.
   */
  maxHeight?: CSSProperties['maxHeight'];
  /** Show the copy button. @default true */
  copyable?: boolean;
  /** Copy button label and tooltip. Translate it with the rest of your UI. @default 'Copy code' */
  copyLabel?: string;
  /** Label and screen reader announcement after copying. @default 'Copied' */
  copiedLabel?: string;
  /** Announced when the clipboard can't be written. @default 'Copy failed' */
  copyFailedLabel?: string;
  /**
   * Render the snippet yourself, for syntax highlighting (for example Shiki's output). Return
   * the highlighted lines; the block keeps its own layout, gutter and copy button. The copy
   * button always copies the raw `code` string (for `diff`, the new version). With `diff`,
   * it receives the code without markers; return an array with one node per line to keep
   * the highlighting, otherwise the lines render as plain text.
   */
  renderCode?: (code: string, language: string | undefined) => ReactNode;
  /**
   * Accessible name for the scrollable code area. Defaults to `title`, then the tab label,
   * then 'Code'.
   */
  'aria-label'?: string;
  className?: string;
}

// ─── Copy button ──────────────────────────────────────────────────────────────

const COPIED_RESET_MS = 2000;

function CopyButton({
  text,
  copyLabel,
  copiedLabel,
  copyFailedLabel,
}: {
  text: string;
  copyLabel: string;
  copiedLabel: string;
  copyFailedLabel: string;
}) {
  const [status, setStatus] = useState<'idle' | 'copied' | 'failed'>('idle');
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async () => {
    clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText(text);
      setStatus('copied');
    } catch {
      setStatus('failed');
    }
    timer.current = setTimeout(() => setStatus('idle'), COPIED_RESET_MS);
  };

  return (
    <>
      <Button
        variant="secondary"
        fillStyle="ghost"
        size="xsmall"
        className="sds-code-block__copy"
        label={
          status === 'copied' ? copiedLabel : status === 'failed' ? copyFailedLabel : copyLabel
        }
        showLabel={false}
        // Confirm the result in the tooltip, including on touch screens with no hover.
        tooltipOpen={status === 'idle' ? undefined : true}
        icon={status === 'copied' ? <CheckIcon size={20} /> : <ContentCopyIcon size={20} />}
        onClick={copy}
      />
      {/* Announces the result; the button's own name change isn't reliably read out. */}
      <span className="sds-code-block__sr-only" role="status">
        {status === 'copied' ? copiedLabel : status === 'failed' ? copyFailedLabel : ''}
      </span>
    </>
  );
}

// ─── Diff ─────────────────────────────────────────────────────────────────────

type DiffKind = 'added' | 'removed' | 'context';

interface DiffLine {
  kind: DiffKind;
  text: string;
}

/** Splits a unified diff into lines without their `+` / `-` / space prefix. */
function parseDiff(code: string): DiffLine[] {
  return code
    .replace(/\n$/, '')
    .split('\n')
    .map((line): DiffLine => {
      if (line.startsWith('+')) return { kind: 'added', text: line.slice(1) };
      if (line.startsWith('-')) return { kind: 'removed', text: line.slice(1) };
      return { kind: 'context', text: line.startsWith(' ') ? line.slice(1) : line };
    });
}

/** What the copy button copies: the code, or for a diff its new version. */
const copyText = (code: string, diff: boolean) =>
  diff
    ? parseDiff(code)
        .filter((l) => l.kind !== 'removed')
        .map((l) => l.text)
        .join('\n')
    : code;

const MARKER: Record<DiffKind, string> = { added: '+', removed: '\u2212', context: ' ' };

// ─── Body ─────────────────────────────────────────────────────────────────────

interface CodeBodyProps {
  code: string;
  language?: string;
  label: string;
  showLineNumbers: boolean;
  diff: boolean;
  addedLabel: string;
  removedLabel: string;
  maxHeight?: CSSProperties['maxHeight'];
  renderCode?: CodeBlockProps['renderCode'];
  copy: ReactNode;
}

function CodeBody({
  code,
  language,
  label,
  showLineNumbers,
  diff,
  addedLabel,
  removedLabel,
  maxHeight,
  renderCode,
  copy,
}: CodeBodyProps) {
  const lines = diff ? parseDiff(code) : null;
  const lineCount = lines ? lines.length : code.replace(/\n$/, '').split('\n').length;

  let content: ReactNode;
  if (lines) {
    const plain = lines.map((l) => l.text).join('\n');
    const rendered = renderCode?.(plain, language);
    const perLine = Array.isArray(rendered) && rendered.length === lines.length ? rendered : null;
    content = lines.map((l, i) => (
      <span key={i} className={`sds-code-block__line sds-code-block__line--${l.kind}`}>
        {l.kind !== 'context' && (
          <span className="sds-code-block__sr-only">
            {l.kind === 'added' ? addedLabel : removedLabel}:{' '}
          </span>
        )}
        <span className="sds-code-block__marker" aria-hidden="true">
          {MARKER[l.kind]}
        </span>
        {perLine ? perLine[i] : l.text}
      </span>
    ));
  } else {
    content = renderCode ? renderCode(code, language) : code;
  }

  return (
    // The body follows the page, so the copy button sits at its end edge. The code (with its
    // line numbers) reads left to right in every language and never mirrors.
    <div className="sds-code-block__body">
      <CodeScroller label={label} language={language} maxHeight={maxHeight}>
        {showLineNumbers && (
          <div className="sds-code-block__gutter sds-text--code-medium" aria-hidden="true">
            {Array.from({ length: lineCount }, (_, i) => (
              <span
                key={i}
                className={lines ? `sds-code-block__line--${lines[i].kind}` : undefined}
              >
                {i + 1}
              </span>
            ))}
          </div>
        )}
        <pre className="sds-code-block__pre sds-text--code-medium">
          <code>{content}</code>
        </pre>
      </CodeScroller>
      {copy}
    </div>
  );
}

// ─── Scroller ─────────────────────────────────────────────────────────────────
// Same scrollbar as Menu and TimePicker: the native one is hidden and a 12px track with a
// 6px pill takes its place, with Menu's cursors (pointer on the track, grab / grabbing on
// the thumb). Native cursors can't be styled. Code scrolls on both axes, so there's a
// track per axis. Keyboard (the region is focusable), wheel and touch scrolling stay native.

interface Thumb {
  size: number;
  offset: number;
}

/** Menu's values: 24px minimum thumb (WCAG 2.5.8 target size), 4px inset at each end. */
const MIN_THUMB = 24;
const TRACK_INSET = 4;
/** The horizontal track is inset by the code area's 16px padding, so it lines up with the
    code rather than running into the block's rounded corners. Matches CodeBlock.css. */
const X_TRACK_MARGIN = 16;

type Axis = 'x' | 'y';

/** Length of an axis's track: the visible size, less the horizontal track's margins. */
const trackLength = (el: HTMLElement, axis: Axis) =>
  axis === 'x' ? el.clientWidth - X_TRACK_MARGIN * 2 : el.clientHeight;

function thumbFor(
  scrollSize: number,
  clientSize: number,
  scrollPos: number,
  trackSize: number,
): Thumb | null {
  if (scrollSize <= clientSize + 1) return null;
  const track = trackSize - TRACK_INSET * 2;
  const size = Math.max((clientSize / scrollSize) * track, MIN_THUMB);
  const range = track - size;
  return { size, offset: TRACK_INSET + (scrollPos / (scrollSize - clientSize)) * range };
}

function CodeScroller({
  label,
  language,
  maxHeight,
  children,
}: {
  label: string;
  language?: string;
  maxHeight?: CSSProperties['maxHeight'];
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [bars, setBars] = useState<{ x: Thumb | null; y: Thumb | null }>({ x: null, y: null });
  // Edges with more code beyond them, which fade out.
  const [fades, setFades] = useState({ top: false, bottom: false, left: false, right: false });

  const update = () => {
    const el = ref.current;
    if (!el) return;
    setBars({
      x: thumbFor(el.scrollWidth, el.clientWidth, el.scrollLeft, trackLength(el, 'x')),
      y: thumbFor(el.scrollHeight, el.clientHeight, el.scrollTop, trackLength(el, 'y')),
    });
    setFades({
      top: el.scrollTop > 0,
      bottom: el.scrollTop + el.clientHeight < el.scrollHeight - 1,
      left: el.scrollLeft > 0,
      right: el.scrollLeft + el.clientWidth < el.scrollWidth - 1,
    });
  };

  // Re-measure when the block or its code changes size (fires once on observe, too).
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => update());
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.lastElementChild ?? el.firstElementChild);
    return () => ro.disconnect();
  }, []);

  const scrollRange = (el: HTMLDivElement, axis: Axis) =>
    axis === 'x' ? el.scrollWidth - el.clientWidth : el.scrollHeight - el.clientHeight;
  const trackRange = (el: HTMLDivElement, axis: Axis, thumb: Thumb) =>
    trackLength(el, axis) - TRACK_INSET * 2 - thumb.size;

  // Drag the thumb: pointer capture keeps the drag going outside the track.
  const onThumbPointerDown = (axis: Axis) => (e: ReactPointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    const thumb = bars[axis];
    if (!el || !thumb) return;
    e.preventDefault();
    e.stopPropagation();
    const start = axis === 'x' ? e.clientX : e.clientY;
    const startScroll = axis === 'x' ? el.scrollLeft : el.scrollTop;
    const ratio = scrollRange(el, axis) / Math.max(trackRange(el, axis, thumb), 1);
    const target = e.currentTarget;
    target.setPointerCapture(e.pointerId);
    const move = (ev: PointerEvent) => {
      const delta = ((axis === 'x' ? ev.clientX : ev.clientY) - start) * ratio;
      if (axis === 'x') el.scrollLeft = startScroll + delta;
      else el.scrollTop = startScroll + delta;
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

  // Click the track: jump there, as Menu does.
  const onTrackPointerDown = (axis: Axis) => (e: ReactPointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio =
      axis === 'x' ? (e.clientX - rect.left) / rect.width : (e.clientY - rect.top) / rect.height;
    const behavior = prefersReducedMotion() ? 'auto' : 'smooth';
    if (axis === 'x') el.scrollTo({ left: ratio * scrollRange(el, axis), behavior });
    else el.scrollTo({ top: ratio * scrollRange(el, axis), behavior });
  };

  const track = (axis: Axis, thumb: Thumb) => (
    <div
      className={`sds-code-block__scrollbar sds-code-block__scrollbar--${axis}`}
      aria-hidden="true"
      onPointerDown={onTrackPointerDown(axis)}
    >
      <div
        className="sds-code-block__scrollbar-indicator"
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
    <div className="sds-code-block__scroller" dir="ltr">
      {/* One scroll area for line numbers and code, so they stay aligned. Focusable so
          keyboard users can scroll it (WCAG 2.1.1, axe scrollable-region-focusable). */}
      <div
        ref={ref}
        className={
          fades.left
            ? 'sds-code-block__code sds-code-block__code--scrolled'
            : 'sds-code-block__code'
        }
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a named, scrollable region must be keyboard-reachable
        tabIndex={0}
        role="region"
        aria-label={label}
        data-language={language}
        style={maxHeight !== undefined ? { maxHeight } : undefined}
        onScroll={update}
      >
        {children}
      </div>
      {/* Code scrolls into the padding and fades out at any edge with more beyond it. */}
      {(['top', 'bottom', 'left', 'right'] as const).map((edge) => (
        <span
          key={edge}
          className={[
            'sds-code-block__fade',
            `sds-code-block__fade--${edge}`,
            fades[edge] && 'sds-code-block__fade--visible',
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

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ─── CodeBlock ────────────────────────────────────────────────────────────────

/**
 * Multi-line code with an optional title or tabs header, line numbers and a copy button.
 * Syntax colours come from `renderCode` (for example Shiki); the library doesn't bundle a
 * highlighter.
 */
export function CodeBlock({
  code = '',
  language,
  tabs,
  defaultTab,
  tab,
  onTabChange,
  title,
  showLineNumbers = false,
  variant = 'default',
  diff = false,
  addedLabel = 'Added',
  removedLabel = 'Removed',
  maxHeight,
  copyable = true,
  copyLabel = 'Copy code',
  copiedLabel = 'Copied',
  copyFailedLabel = 'Copy failed',
  renderCode,
  'aria-label': ariaLabel,
  className,
}: CodeBlockProps) {
  const hasTabs = Boolean(tabs && tabs.length > 0);
  const [uncontrolledTab, setUncontrolledTab] = useState(defaultTab ?? tabs?.[0]?.value ?? '');
  const activeTab = tab ?? uncontrolledTab;
  const activeSnippet = tabs?.find((t) => t.value === activeTab) ?? tabs?.[0];

  const header = hasTabs ? 'tabs' : title ? 'title' : 'none';
  const classes = [
    'sds-code-block',
    `sds-code-block--header-${header}`,
    variant === 'error' && 'sds-code-block--error',
    diff && 'sds-code-block--diff',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const copyFor = (text: string) =>
    copyable ? (
      <CopyButton
        text={copyText(text, diff)}
        copyLabel={copyLabel}
        copiedLabel={copiedLabel}
        copyFailedLabel={copyFailedLabel}
      />
    ) : null;

  const bodyProps = {
    showLineNumbers,
    diff,
    addedLabel,
    removedLabel,
    maxHeight,
    renderCode,
  };

  if (hasTabs && tabs) {
    const handleChange = (value: string) => {
      if (tab === undefined) setUncontrolledTab(value);
      onTabChange?.(value);
    };
    return (
      <div className={classes}>
        <Tabs value={activeSnippet?.value} onChange={handleChange}>
          <div className="sds-code-block__header">
            <TabList aria-label={ariaLabel ?? 'Code examples'}>
              {tabs.map((t) => (
                <Tab key={t.value} value={t.value}>
                  {t.label}
                </Tab>
              ))}
            </TabList>
            <span className="sds-code-block__spacer" />
            {copyFor(activeSnippet?.code ?? '')}
          </div>
          {tabs.map((t) => (
            <TabPanel key={t.value} value={t.value}>
              <CodeBody
                code={t.code}
                language={t.language}
                label={t.label}
                {...bodyProps}
                copy={null}
              />
            </TabPanel>
          ))}
        </Tabs>
      </div>
    );
  }

  return (
    <div className={classes}>
      {title && (
        <div className="sds-code-block__header">
          {/* Starts on the page's start edge; bdi keeps a Latin file name reading correctly. */}
          <span className="sds-code-block__title sds-text--code-small">
            <bdi>{title}</bdi>
          </span>
          {copyFor(code)}
        </div>
      )}
      <CodeBody
        code={code}
        language={language}
        label={ariaLabel ?? title ?? 'Code'}
        {...bodyProps}
        copy={title ? null : copyFor(code)}
      />
    </div>
  );
}
