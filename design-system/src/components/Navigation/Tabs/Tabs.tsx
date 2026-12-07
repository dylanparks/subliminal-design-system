import {
  createContext,
  useCallback,
  useContext,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import './Tabs.css';

// ─── Context ──────────────────────────────────────────────────────────────────

interface TabsContextValue {
  activeValue: string;
  setActiveValue: (value: string) => void;
  isStatic: boolean;
  instanceId: string;
  /** Values of the TabPanels currently mounted, so a Tab only points aria-controls at a real panel. */
  panels: ReadonlySet<string>;
  registerPanel: (value: string) => () => void;
}

const TabsContext = /* @__PURE__ */ createContext<TabsContextValue | null>(null);

function useTabsContext() {
  const ctx = useContext(TabsContext);
  if (!ctx) throw new Error('<Tab> and <TabPanel> must be inside <Tabs>');
  return ctx;
}

// ─── Types ────────────────────────────────────────────────────────────────────

export interface TabsProps {
  /** Controlled active tab value */
  value?: string;
  /** Initial active tab value for uncontrolled usage */
  defaultValue?: string;
  /** Called when the active tab changes */
  onChange?: (value: string) => void;
  children: React.ReactNode;
  className?: string;
  /**
   * Static variant — for use on dark or gradient backgrounds.
   * Switches the color palette to white-based interactive tokens.
   * @default false
   */
  isStatic?: boolean;
  /** @deprecated Use `isStatic`. */
  propStatic?: boolean;
}

export interface TabListProps {
  children: React.ReactNode;
  className?: string;
  /** Accessible name for the tab list */
  'aria-label'?: string;
  /** Alternative to `aria-label` — ID of an element that labels the tab list */
  'aria-labelledby'?: string;
}

export interface TabProps {
  /** Unique value that identifies this tab and its associated panel */
  value: string;
  /** Tab label text */
  children?: React.ReactNode;
  /** Optional leading icon (above the label when both are present) */
  icon?: React.ReactNode;
  disabled?: boolean;
  className?: string;
  /**
   * Accessible name for the tab. Required for icon-only tabs (no `children`), which otherwise
   * have no name for screen readers.
   */
  'aria-label'?: string;
}

export interface TabPanelProps {
  /** Must match the `value` of the corresponding `<Tab>` */
  value: string;
  children: React.ReactNode;
  className?: string;
  /**
   * The panel is a tab stop by default, so keyboard users can reach content with nothing
   * focusable in it. Pass `-1` when the panel's content has its own first tab stop, so Tab
   * doesn't stop twice on the same content.
   * @default 0
   */
  tabIndex?: 0 | -1;
}

// ─── Tabs ─────────────────────────────────────────────────────────────────────

export function Tabs({
  value: controlledValue,
  defaultValue = '',
  onChange,
  children,
  className,
  isStatic: isStaticProp,
  propStatic,
}: TabsProps) {
  const isStatic = isStaticProp ?? propStatic ?? false;
  const instanceId = useId();
  const [internalValue, setInternalValue] = useState(defaultValue);
  const isControlled = controlledValue !== undefined;
  const activeValue = isControlled ? controlledValue : internalValue;
  const [panels, setPanels] = useState<ReadonlySet<string>>(() => new Set());

  const registerPanel = useCallback((value: string) => {
    setPanels((prev) => (prev.has(value) ? prev : new Set(prev).add(value)));
    return () =>
      setPanels((prev) => {
        if (!prev.has(value)) return prev;
        const next = new Set(prev);
        next.delete(value);
        return next;
      });
  }, []);

  function setActiveValue(next: string) {
    if (!isControlled) setInternalValue(next);
    onChange?.(next);
  }

  return (
    <TabsContext.Provider
      value={{ activeValue, setActiveValue, isStatic, instanceId, panels, registerPanel }}
    >
      <div className={['sds-tabs', className].filter(Boolean).join(' ')}>{children}</div>
    </TabsContext.Provider>
  );
}

// ─── TabList ──────────────────────────────────────────────────────────────────

export function TabList({
  children,
  className,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledby,
}: TabListProps) {
  const { isStatic, activeValue } = useTabsContext();
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const list = ref.current;
    if (!list) return;
    const activeTab = list.querySelector<HTMLButtonElement>('[aria-selected="true"]');
    if (activeTab) {
      list.style.setProperty('--indicator-left', `${activeTab.offsetLeft}px`);
      list.style.setProperty('--indicator-width', `${activeTab.offsetWidth}px`);
    } else {
      list.style.setProperty('--indicator-width', '0px');
    }
  }, [activeValue]);

  function handleKeyDown(e: React.KeyboardEvent) {
    if (!ref.current) return;
    const tabs = Array.from(
      ref.current.querySelectorAll<HTMLButtonElement>('[role="tab"]:not([disabled])'),
    );
    const idx = tabs.indexOf(document.activeElement as HTMLButtonElement);
    if (idx === -1) return;

    let next = -1;
    if (e.key === 'ArrowRight') next = (idx + 1) % tabs.length;
    else if (e.key === 'ArrowLeft') next = (idx - 1 + tabs.length) % tabs.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = tabs.length - 1;

    if (next !== -1) {
      e.preventDefault();
      tabs[next].focus();
      tabs[next].click();
    }
  }

  return (
    // eslint-disable-next-line jsx-a11y/interactive-supports-focus -- roving tabindex: the selected tab is the tab stop, not the tablist
    <div
      ref={ref}
      role="tablist"
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledby}
      className={['sds-tab-list', isStatic && 'sds-tab-list--static', className]
        .filter(Boolean)
        .join(' ')}
      onKeyDown={handleKeyDown}
    >
      {children}
      <span className="sds-tab-list__indicator" aria-hidden="true" />
    </div>
  );
}

// ─── Tab ─────────────────────────────────────────────────────────────────────

export function Tab({
  value,
  children,
  icon,
  disabled,
  className,
  'aria-label': ariaLabel,
}: TabProps) {
  const { activeValue, setActiveValue, isStatic, instanceId, panels } = useTabsContext();
  const isSelected = activeValue === value;
  const hasLabel = children != null;
  const hasIcon = icon != null;
  const iconOnly = hasIcon && !hasLabel;
  const withIcon = hasIcon && hasLabel;

  const tabId = `${instanceId}tab-${value}`;
  const panelId = `${instanceId}panel-${value}`;

  return (
    <button
      type="button"
      role="tab"
      id={tabId}
      aria-selected={isSelected}
      aria-label={ariaLabel}
      // Only point at the panel once it exists: a tab list without panels (e.g. one that
      // drives routing) must not reference missing IDs.
      aria-controls={panels.has(value) ? panelId : undefined}
      tabIndex={isSelected ? 0 : -1}
      disabled={disabled}
      className={[
        'sds-tab',
        isSelected && 'sds-tab--active',
        iconOnly && 'sds-tab--icon-only',
        withIcon && 'sds-tab--with-icon',
        isStatic && 'sds-tab--static',
        disabled && 'sds-tab--disabled',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      onClick={() => setActiveValue(value)}
    >
      <span className="sds-tab__content">
        {hasIcon && (
          <span className="sds-tab__icon" aria-hidden="true">
            {icon}
          </span>
        )}
        {hasLabel && <span className="sds-tab__label sds-text--interactive-small">{children}</span>}
      </span>
    </button>
  );
}

// ─── TabPanel ─────────────────────────────────────────────────────────────────

export function TabPanel({ value, children, className, tabIndex = 0 }: TabPanelProps) {
  const { activeValue, instanceId, registerPanel } = useTabsContext();
  const isActive = activeValue === value;

  useLayoutEffect(() => registerPanel(value), [registerPanel, value]);

  return (
    <div
      role="tabpanel"
      id={`${instanceId}panel-${value}`}
      aria-labelledby={`${instanceId}tab-${value}`}
      tabIndex={tabIndex}
      hidden={!isActive}
      className={['sds-tab-panel', className].filter(Boolean).join(' ')}
    >
      {children}
    </div>
  );
}
