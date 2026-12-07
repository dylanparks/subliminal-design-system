import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { CodeBlock } from './CodeBlock';
import { Code } from '../Code/Code';

const snippet = 'import { Button } from \'subliminal-design-system\';\n\n<Button label="Save" />\n';

describe('Code', () => {
  it('renders a left-to-right <code> with the size class', () => {
    render(<Code size="small">size</Code>);
    const el = screen.getByText('size');
    expect(el.tagName).toBe('CODE');
    expect(el).toHaveAttribute('dir', 'ltr');
    expect(el).toHaveClass('sds-code', 'sds-text--code-small');
  });
});

describe('CodeBlock', () => {
  let writeText: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    writeText = vi.fn().mockResolvedValue(undefined);
  });

  // userEvent.setup() installs its own clipboard, so stub ours after it.
  const setupUser = () => {
    const user = userEvent.setup();
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    return user;
  };

  it('renders the code in a focusable, labelled, left-to-right region', () => {
    render(<CodeBlock code={snippet} language="tsx" />);
    const region = screen.getByRole('region', { name: 'Code' });
    expect(region).toHaveAttribute('tabindex', '0');
    expect(region).toHaveAttribute('data-language', 'tsx');
    expect(region.textContent).toBe(snippet);
    expect(region.closest('.sds-code-block__scroller')).toHaveAttribute('dir', 'ltr');
    // The body and header follow the page, so the copy button sits on its end edge.
    expect(region.closest('.sds-code-block__body')).not.toHaveAttribute('dir');
  });

  it('shows line numbers hidden from screen readers', () => {
    const { container } = render(<CodeBlock code={snippet} showLineNumbers />);
    const gutter = container.querySelector('.sds-code-block__gutter')!;
    expect(gutter).toHaveAttribute('aria-hidden', 'true');
    // The trailing newline doesn't add an empty line.
    expect(gutter.children).toHaveLength(3);
  });

  it('lets the title follow the page direction, isolating its own text', () => {
    render(<CodeBlock code={snippet} title="الطرفية" />);
    const title = screen.getByText('الطرفية');
    expect(title.tagName).toBe('BDI');
    expect(title.closest('.sds-code-block__title')).not.toHaveAttribute('dir');
  });

  it('uses the title as the header and the region name', () => {
    render(<CodeBlock code={snippet} title="Save.tsx" />);
    expect(screen.getByText('Save.tsx').closest('.sds-code-block__title')).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Save.tsx' })).toBeInTheDocument();
  });

  it('copies the raw code and announces it', async () => {
    const user = setupUser();
    render(<CodeBlock code={snippet} renderCode={(c) => <mark>{c.length}</mark>} />);
    await user.click(screen.getByRole('button', { name: 'Copy code' }));
    expect(writeText).toHaveBeenCalledWith(snippet);
    expect(await screen.findByRole('status')).toHaveTextContent('Copied');
    expect(screen.getByRole('button', { name: 'Copied' })).toBeInTheDocument();
  });

  it('confirms the copy in a tooltip, even without hover or focus (touch)', async () => {
    setupUser();
    render(<CodeBlock code={snippet} />);
    fireEvent.click(screen.getByRole('button', { name: 'Copy code' }));
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Copied');
  });

  it('announces a failed copy', async () => {
    writeText.mockRejectedValue(new Error('denied'));
    const user = setupUser();
    render(<CodeBlock code={snippet} copyFailedLabel="No se pudo copiar" />);
    await user.click(screen.getByRole('button', { name: 'Copy code' }));
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('No se pudo copiar'));
  });

  it('hides the copy button when copyable is false', () => {
    render(<CodeBlock code={snippet} copyable={false} />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('renders highlighted output from renderCode', () => {
    render(
      <CodeBlock code="a" language="ts" renderCode={(c, lang) => <span>{`${lang}:${c}`}</span>} />,
    );
    expect(screen.getByText('ts:a')).toBeInTheDocument();
  });

  it('switches tabs and copies the active snippet', async () => {
    const user = setupUser();
    const onTabChange = vi.fn();
    render(
      <CodeBlock
        onTabChange={onTabChange}
        tabs={[
          { value: 'npm', label: 'npm', code: 'npm i sds' },
          { value: 'pnpm', label: 'pnpm', code: 'pnpm add sds' },
        ]}
      />,
    );
    expect(screen.getByRole('tab', { name: 'npm' })).toHaveAttribute('aria-selected', 'true');
    await user.click(screen.getByRole('tab', { name: 'pnpm' }));
    expect(onTabChange).toHaveBeenCalledWith('pnpm');
    await user.click(screen.getByRole('button', { name: 'Copy code' }));
    expect(writeText).toHaveBeenCalledWith('pnpm add sds');
  });

  it('tabs: Tab stops once on the code, not on its panel too', () => {
    render(
      <CodeBlock
        tabs={[
          { value: 'npm', label: 'npm', code: 'npm i sds' },
          { value: 'pnpm', label: 'pnpm', code: 'pnpm add sds' },
        ]}
      />,
    );
    expect(screen.getByRole('tabpanel')).toHaveAttribute('tabindex', '-1');
    expect(screen.getByRole('region', { name: 'npm' })).toHaveAttribute('tabindex', '0');
  });

  describe('variants', () => {
    const diff = [' const a = 1;', '-const b = 2;', '+const b = 3;', ''].join('\n');

    it('applies the error variant', () => {
      const { container } = render(
        <CodeBlock code="TypeError: x is undefined" title="Error" variant="error" />,
      );
      expect(container.firstElementChild).toHaveClass('sds-code-block--error');
    });

    it('renders a diff with hidden markers and spoken labels', () => {
      const { container } = render(
        <CodeBlock
          code={diff}
          diff
          showLineNumbers
          addedLabel="Añadida"
          removedLabel="Eliminada"
        />,
      );
      const lines = container.querySelectorAll('.sds-code-block__pre .sds-code-block__line');
      expect(lines).toHaveLength(3);
      expect(lines[1]).toHaveClass('sds-code-block__line--removed');
      expect(lines[2]).toHaveClass('sds-code-block__line--added');
      expect(lines[2]).toHaveTextContent('Añadida: +const b = 3;');
      expect(lines[1].querySelector('.sds-code-block__marker')).toHaveAttribute(
        'aria-hidden',
        'true',
      );
      expect(lines[1].querySelector('.sds-code-block__marker')).toHaveTextContent('−');
      // Context lines lose their one-space prefix.
      expect(lines[0]).toHaveTextContent(/^const a = 1;$/);
      const gutter = container.querySelectorAll('.sds-code-block__gutter span');
      expect(gutter[2]).toHaveClass('sds-code-block__line--added');
    });

    it('copies the new version of a diff, without markers', async () => {
      const user = setupUser();
      render(<CodeBlock code={diff} diff />);
      await user.click(screen.getByRole('button', { name: 'Copy code' }));
      expect(writeText).toHaveBeenCalledWith(['const a = 1;', 'const b = 3;'].join('\n'));
    });

    it('passes per-line highlighting through for a diff', () => {
      render(
        <CodeBlock
          code={diff}
          diff
          renderCode={(code) => code.split('\n').map((l, i) => <mark key={i}>{l}</mark>)}
        />,
      );
      expect(screen.getAllByText(/const/, { selector: 'mark' })).toHaveLength(3);
    });

    it('caps the scroll region with maxHeight', () => {
      render(<CodeBlock code={snippet} maxHeight={120} />);
      expect(screen.getByRole('region', { name: 'Code' })).toHaveStyle({ maxHeight: '120px' });
    });
  });
});
