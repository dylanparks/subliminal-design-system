import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { Drawer } from './Drawer';

// JSDOM does not implement HTMLDialogElement.showModal / close.
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = vi.fn(function (this: HTMLDialogElement) {
    this.setAttribute('open', '');
  });
  HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
    this.removeAttribute('open');
  });
});

afterEach(() => {
  vi.useRealTimers();
  vi.mocked(HTMLDialogElement.prototype.close).mockClear();
});

const noop = () => {};
const dialogOf = () => document.querySelector('dialog')!;

describe('Drawer', () => {
  it('opens as a modal dialog named by its title and described by its support text', () => {
    render(<Drawer open onClose={noop} title="Filters" description="Narrow the results" />);
    expect(HTMLDialogElement.prototype.showModal).toHaveBeenCalled();
    const dialog = screen.getByRole('dialog', { name: 'Filters' });
    expect(dialog).toHaveAccessibleDescription('Narrow the results');
    expect(screen.getByRole('heading', { name: 'Filters', level: 2 })).toBeInTheDocument();
  });

  it('defaults to the start side and medium size', () => {
    render(<Drawer open onClose={noop} title="Nav" />);
    expect(dialogOf()).toHaveClass('sds-drawer-dialog--start');
    expect(dialogOf().firstElementChild).toHaveClass('sds-drawer--start', 'sds-drawer--medium');
  });

  it('applies side and size', () => {
    render(<Drawer open onClose={noop} title="Details" side="end" size="small" />);
    expect(dialogOf()).toHaveClass('sds-drawer-dialog--end');
    expect(dialogOf().firstElementChild).toHaveClass('sds-drawer--end', 'sds-drawer--small');
  });

  it('plays the exit animation before closing the dialog', () => {
    vi.useFakeTimers();
    const { rerender } = render(<Drawer open onClose={noop} title="Nav" />);
    rerender(<Drawer open={false} onClose={noop} title="Nav" />);
    expect(dialogOf()).toHaveClass('sds-drawer-dialog--closing');
    expect(HTMLDialogElement.prototype.close).not.toHaveBeenCalled();
    act(() => {
      vi.advanceTimersByTime(250);
    });
    expect(HTMLDialogElement.prototype.close).toHaveBeenCalled();
    expect(dialogOf()).not.toHaveClass('sds-drawer-dialog--closing');
  });

  it('closes at once when the user prefers reduced motion', () => {
    const original = window.matchMedia;
    window.matchMedia = vi
      .fn()
      .mockReturnValue({ matches: true }) as unknown as typeof window.matchMedia;
    const { rerender } = render(<Drawer open onClose={noop} title="Nav" />);
    rerender(<Drawer open={false} onClose={noop} title="Nav" />);
    expect(HTMLDialogElement.prototype.close).toHaveBeenCalled();
    window.matchMedia = original;
  });

  it('returns focus to the trigger after closing', () => {
    vi.useFakeTimers();
    const trigger = document.createElement('button');
    document.body.appendChild(trigger);
    trigger.focus();
    const { rerender } = render(<Drawer open onClose={noop} title="Nav" />);
    rerender(<Drawer open={false} onClose={noop} title="Nav" />);
    act(() => {
      vi.advanceTimersByTime(250);
    });
    expect(trigger).toHaveFocus();
    trigger.remove();
  });

  it('closes from the close button, Escape and the backdrop', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<Drawer open onClose={onClose} title="Nav" closeLabel="Cerrar" />);
    await user.click(screen.getByRole('button', { name: 'Cerrar' }));
    fireEvent(dialogOf(), new Event('cancel', { cancelable: true }));
    fireEvent.click(dialogOf());
    expect(onClose).toHaveBeenCalledTimes(3);
  });

  it('ignores every close request when not dismissible', () => {
    const onClose = vi.fn();
    render(<Drawer open onClose={onClose} title="Required step" dismissible={false} />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    const cancel = new Event('cancel', { cancelable: true });
    fireEvent(dialogOf(), cancel);
    fireEvent.click(dialogOf());
    expect(cancel.defaultPrevented).toBe(true);
    expect(onClose).not.toHaveBeenCalled();
  });

  it('renders content and the default actions', async () => {
    const user = userEvent.setup();
    const onApply = vi.fn();
    render(
      <Drawer
        open
        onClose={noop}
        title="Filters"
        primaryAction={{ label: 'Apply', onClick: onApply }}
        secondaryAction={{ label: 'Reset', onClick: noop }}
      >
        <p>Content</p>
      </Drawer>,
    );
    expect(screen.getByText('Content')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Apply' }));
    expect(onApply).toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Reset' })).toBeInTheDocument();
  });

  it('cleans up and reports a close the browser made on its own', () => {
    const onClose = vi.fn();
    const trigger = document.createElement('button');
    document.body.appendChild(trigger);
    trigger.focus();
    render(<Drawer open onClose={onClose} title="Nav" />);
    dialogOf().removeAttribute('open');
    fireEvent(dialogOf(), new Event('close'));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(document.body.style.overflow).toBe('');
    expect(trigger).toHaveFocus();
    trigger.remove();
  });

  it('reopens a drawer that is not dismissible if the browser closes it', () => {
    const onClose = vi.fn();
    render(<Drawer open onClose={onClose} title="Required" dismissible={false} />);
    vi.mocked(HTMLDialogElement.prototype.showModal).mockClear();
    dialogOf().removeAttribute('open');
    fireEvent(dialogOf(), new Event('close'));
    expect(HTMLDialogElement.prototype.showModal).toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('hides the drag handle from assistive technology', () => {
    render(<Drawer open onClose={noop} title="Nav" />);
    expect(document.querySelector('.sds-drawer__handle')).toHaveAttribute('aria-hidden', 'true');
  });
});
