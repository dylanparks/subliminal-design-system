import React, {
  createContext,
  useCallback,
  useLayoutEffect,
  useState,
  useSyncExternalStore,
} from 'react';

// ─── Terminology ──────────────────────────────────────────────────────────────
//
// A MODE is a fixed system axis that every theme supports — light/dark here. A THEME is a whole
// Brand (colours, typography, radii, borders) with a user-chosen name, applied with
// `data-sds-theme` and `--sds-brand-*` variables. This provider manages the mode only.

// ─── Types ────────────────────────────────────────────────────────────────────

export type Mode = 'light' | 'dark' | 'system';
export type ResolvedMode = 'light' | 'dark';

export interface ModeContextValue {
  /** The user's stored preference: 'light', 'dark', or 'system'. */
  mode: Mode;
  /** The mode actually applied — always 'light' or 'dark'. */
  resolvedMode: ResolvedMode;
  /** Set the mode explicitly. */
  setMode: (mode: Mode) => void;
  /**
   * Toggle between light and dark. If the current resolved mode is dark,
   * switches to light, and vice versa. Always sets an explicit value
   * (never 'system') so the toggle is predictable.
   */
  toggleMode: () => void;
}

// ─── Context ──────────────────────────────────────────────────────────────────

export const ModeContext = /* @__PURE__ */ createContext<ModeContextValue | null>(null);

// ─── Helpers ──────────────────────────────────────────────────────────────────

const STORAGE_KEY = 'sds-mode';

/**
 * The key this preference was stored under before the theme/mode rename (2026-11). Read once and
 * migrated, so visitors who already picked a mode on the live site keep it. Safe to remove once
 * that's no longer a concern.
 */
const LEGACY_STORAGE_KEY = 'sds-theme';

const DARK_QUERY = '(prefers-color-scheme: dark)';

/** The OS light/dark preference as an external store, so React re-renders when it changes. */
function subscribeSystemMode(onChange: () => void) {
  if (typeof window === 'undefined' || !window.matchMedia) return () => {};
  const mq = window.matchMedia(DARK_QUERY);
  mq.addEventListener('change', onChange);
  return () => mq.removeEventListener('change', onChange);
}

const getSystemMode = (): ResolvedMode =>
  typeof window !== 'undefined' && window.matchMedia?.(DARK_QUERY).matches ? 'dark' : 'light';

/** The server can't know the OS preference, so it renders light; hydration then corrects it. */
const getServerSystemMode = (): ResolvedMode => 'light';

function applyMode(resolved: ResolvedMode) {
  document.documentElement.classList.toggle('dark', resolved === 'dark');
}

const isMode = (value: string | null): value is Mode =>
  value === 'light' || value === 'dark' || value === 'system';

function readStoredMode(): Mode {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (isMode(stored)) return stored;

    const legacy = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (isMode(legacy)) {
      localStorage.setItem(STORAGE_KEY, legacy);
      localStorage.removeItem(LEGACY_STORAGE_KEY);
      return legacy;
    }
  } catch {
    // localStorage unavailable (SSR, sandboxed iframe, etc.)
  }
  return 'system';
}

// ─── Provider ─────────────────────────────────────────────────────────────────

interface ModeProviderProps {
  children: React.ReactNode;
  /**
   * Override the default initial mode. Useful for server-side rendering or
   * Storybook where localStorage isn't the source of truth.
   */
  defaultMode?: Mode;
}

export function ModeProvider({ children, defaultMode }: ModeProviderProps) {
  // The first render must match the server's HTML (Next.js, Astro islands), so it doesn't read
  // localStorage or the OS preference directly: the stored mode is read in a layout effect, and
  // the OS preference comes from useSyncExternalStore with a server snapshot. Both settle before
  // the browser paints, so there's no flash and no hydration mismatch.
  const [mode, setModeState] = useState<Mode>(defaultMode ?? 'system');
  const systemMode = useSyncExternalStore(subscribeSystemMode, getSystemMode, getServerSystemMode);
  const resolvedMode: ResolvedMode = mode === 'system' ? systemMode : mode;

  // Read the stored preference once, on mount. An explicit defaultMode wins over storage.
  const [initialDefaultMode] = useState(defaultMode);
  useLayoutEffect(() => {
    // Deliberate: render the server's value first, then the stored one before paint, so
    // hydration matches. React re-renders once, synchronously, on mount only.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (initialDefaultMode === undefined) setModeState(readStoredMode());
  }, [initialDefaultMode]);

  // A layout effect, so the class changes before paint (it also follows OS changes in 'system').
  useLayoutEffect(() => {
    applyMode(resolvedMode);
  }, [resolvedMode]);

  const setMode = useCallback((next: Mode) => {
    setModeState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore
    }
  }, []);

  const toggleMode = useCallback(() => {
    setMode(resolvedMode === 'dark' ? 'light' : 'dark');
  }, [resolvedMode, setMode]);

  return (
    <ModeContext.Provider value={{ mode, resolvedMode, setMode, toggleMode }}>
      {children}
    </ModeContext.Provider>
  );
}
