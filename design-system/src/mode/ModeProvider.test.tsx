import { act } from 'react';
import { renderToString } from 'react-dom/server';
import { hydrateRoot } from 'react-dom/client';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ModeProvider } from './ModeProvider';
import { useMode } from './useMode';

// ─── A controllable prefers-color-scheme (jsdom has no matchMedia) ───────────

let systemDark = false;
const mqListeners = new Set<() => void>();
function setSystemDark(dark: boolean) {
  systemDark = dark;
  mqListeners.forEach((l) => l());
}

beforeEach(() => {
  systemDark = false;
  mqListeners.clear();
  localStorage.clear();
  document.documentElement.classList.remove('dark');
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({
      get matches() {
        return query.includes('dark') && systemDark;
      },
      media: query,
      addEventListener: (_: string, l: () => void) => mqListeners.add(l),
      removeEventListener: (_: string, l: () => void) => mqListeners.delete(l),
    })),
  );
});

// Hydrated roots and their containers, cleaned up even when a test fails.
const hydrated: { root: ReturnType<typeof hydrateRoot>; container: HTMLElement }[] = [];

afterEach(() => {
  for (const { root, container } of hydrated.splice(0)) {
    act(() => root.unmount());
    container.remove();
  }
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

/** Renders on the "server", lets `beforeHydrate` change the browser state, then hydrates. */
async function serverRenderThenHydrate(beforeHydrate: () => void) {
  const tree = (
    <ModeProvider>
      <Probe />
    </ModeProvider>
  );
  const html = renderToString(tree);
  beforeHydrate();
  const container = document.createElement('div');
  container.innerHTML = html;
  document.body.append(container);
  const recoverable = vi.fn();
  const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
  await act(async () => {
    hydrated.push({
      root: hydrateRoot(container, tree, { onRecoverableError: recoverable }),
      container,
    });
  });
  return { html, container, recoverable, consoleError };
}

function Probe() {
  const { mode, resolvedMode, toggleMode } = useMode();
  return (
    <button type="button" onClick={toggleMode} data-mode={mode}>
      {resolvedMode}
    </button>
  );
}

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('ModeProvider', () => {
  it('hydrates without a mismatch, then shows the stored mode', async () => {
    // Server: no storage, no OS preference. Browser: the visitor chose dark earlier.
    const { html, container, recoverable, consoleError } = await serverRenderThenHydrate(() =>
      localStorage.setItem('sds-mode', 'dark'),
    );
    expect(html).toContain('light');
    expect(recoverable).not.toHaveBeenCalled();
    expect(consoleError).not.toHaveBeenCalled();
    expect(container.querySelector('button')).toHaveTextContent('dark');
    expect(document.documentElement).toHaveClass('dark');
  });

  it('hydrates without a mismatch when the OS prefers dark', async () => {
    const { container, recoverable } = await serverRenderThenHydrate(() => {
      systemDark = true;
    });
    expect(recoverable).not.toHaveBeenCalled();
    expect(container.querySelector('button')).toHaveTextContent('dark');
  });

  it('follows the OS preference in system mode, label included', () => {
    render(
      <ModeProvider>
        <Probe />
      </ModeProvider>,
    );
    expect(screen.getByRole('button')).toHaveTextContent('light');
    act(() => setSystemDark(true));
    expect(screen.getByRole('button')).toHaveTextContent('dark');
    expect(document.documentElement).toHaveClass('dark');
  });

  it('toggles to an explicit mode and stores it', async () => {
    render(
      <ModeProvider>
        <Probe />
      </ModeProvider>,
    );
    await userEvent.click(screen.getByRole('button'));
    expect(screen.getByRole('button')).toHaveTextContent('dark');
    expect(screen.getByRole('button')).toHaveAttribute('data-mode', 'dark');
    expect(localStorage.getItem('sds-mode')).toBe('dark');
  });

  it('lets defaultMode win over the stored mode', () => {
    localStorage.setItem('sds-mode', 'dark');
    render(
      <ModeProvider defaultMode="light">
        <Probe />
      </ModeProvider>,
    );
    expect(screen.getByRole('button')).toHaveTextContent('light');
  });

  it('migrates the pre-rename storage key', () => {
    localStorage.setItem('sds-theme', 'dark');
    render(
      <ModeProvider>
        <Probe />
      </ModeProvider>,
    );
    expect(screen.getByRole('button')).toHaveTextContent('dark');
    expect(localStorage.getItem('sds-mode')).toBe('dark');
    expect(localStorage.getItem('sds-theme')).toBeNull();
  });
});
