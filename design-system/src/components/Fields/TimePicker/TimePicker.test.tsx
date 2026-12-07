import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { TimePicker } from './TimePicker';

describe('TimePicker — keyboard', () => {
  it('the clear button is a tab stop only while it shows', () => {
    const { rerender } = render(<TimePicker label="Start" value={null} onChange={() => {}} />);
    const clear = screen.getByLabelText('Clear time', { selector: 'button' });
    expect(clear).toHaveAttribute('tabindex', '-1');
    expect(clear).toHaveAttribute('aria-hidden', 'true');
    rerender(<TimePicker label="Start" value={{ hour: 9, minute: 30 }} onChange={() => {}} />);
    expect(screen.getByRole('button', { name: 'Clear time' })).not.toHaveAttribute('tabindex');
  });

  it('Delete on the field clears it', () => {
    const onChange = vi.fn();
    render(<TimePicker label="Start" value={{ hour: 9, minute: 30 }} onChange={onChange} />);
    fireEvent.keyDown(screen.getByRole('button', { name: /Start/ }), { key: 'Delete' });
    expect(onChange).toHaveBeenCalledWith(null);
  });

  it('Tab cycles through the open picker; Home / End pick the first / last item', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<TimePicker label="Start" value={{ hour: 9, minute: 30 }} onChange={onChange} />);
    await user.click(screen.getByRole('button', { name: /Start/ }));
    const hour = await screen.findByRole('listbox', { name: 'Hour' });
    const selected = () => hour.querySelector<HTMLElement>('[aria-selected="true"]')!;
    selected().focus();
    await user.tab({ shift: true });
    // Wrapped round to the last column, still inside the picker
    expect(screen.getByRole('dialog')).toContainElement(document.activeElement as HTMLElement);
    expect(hour).not.toContainElement(document.activeElement as HTMLElement);
    await user.tab();
    expect(hour).toContainElement(document.activeElement as HTMLElement);
    await user.keyboard('{End}');
    await waitFor(() =>
      expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ minute: 30 })),
    );
    const last = onChange.mock.lastCall![0];
    await user.keyboard('{Home}');
    await waitFor(() => expect(onChange.mock.lastCall![0].hour).not.toBe(last.hour));
  });
});
