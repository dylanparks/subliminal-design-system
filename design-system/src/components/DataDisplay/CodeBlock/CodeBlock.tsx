import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Button } from '../../Actions/Button/Button';
import { Tabs, TabList, Tab, TabPanel } from '../../Navigation/Tabs/Tabs';
import { CheckIcon, ContentCopyIcon } from '../../../icons';
import './CodeBlock.css';

// ─── Types ────────────────────────────────────────────────────────────────────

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
   * button always copies the raw `code` string.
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

// ─── Body ─────────────────────────────────────────────────────────────────────

function CodeBody({
  code,
  language,
  label,
  showLineNumbers,
  renderCode,
  copy,
}: {
  code: string;
  language?: string;
  label: string;
  showLineNumbers: boolean;
  renderCode?: CodeBlockProps['renderCode'];
  copy: ReactNode;
}) {
  const lineCount = code.replace(/\n$/, '').split('\n').length;

  return (
    // The body follows the page, so the copy button sits at its end edge. The code (with its
    // line numbers) reads left to right in every language and never mirrors.
    <div className="sds-code-block__body">
      <div className="sds-code-block__code" dir="ltr">
        {showLineNumbers && (
          <div className="sds-code-block__gutter sds-text--code-medium" aria-hidden="true">
            {Array.from({ length: lineCount }, (_, i) => (
              <span key={i}>{i + 1}</span>
            ))}
          </div>
        )}
        {/* Focusable so keyboard users can scroll long lines (WCAG 2.1.1, axe scrollable-region-focusable). */}
        <pre
          className="sds-code-block__pre sds-text--code-medium"
          // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a named, scrollable region must be keyboard-reachable
          tabIndex={0}
          role="region"
          aria-label={label}
          data-language={language}
        >
          <code>{renderCode ? renderCode(code, language) : code}</code>
        </pre>
      </div>
      {copy}
    </div>
  );
}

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
  const classes = ['sds-code-block', `sds-code-block--header-${header}`, className]
    .filter(Boolean)
    .join(' ');

  const copyFor = (text: string) =>
    copyable ? (
      <CopyButton
        text={text}
        copyLabel={copyLabel}
        copiedLabel={copiedLabel}
        copyFailedLabel={copyFailedLabel}
      />
    ) : null;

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
                showLineNumbers={showLineNumbers}
                renderCode={renderCode}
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
        showLineNumbers={showLineNumbers}
        renderCode={renderCode}
        copy={title ? null : copyFor(code)}
      />
    </div>
  );
}
