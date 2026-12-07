import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { DatePicker } from './DatePicker';

describe('DatePicker — clearing by keyboard', () => {
  it('the clear button is a tab stop only while it shows', () => {
    const { rerender } = render(<DatePicker label="Due" value={null} onChange={() => {}} />);
    const clear = screen.getByLabelText('Clear date', { selector: 'button' });
    expect(clear).toHaveAttribute('tabindex', '-1');
    rerender(
      <DatePicker label="Due" value={{ year: 2026, month: 4, day: 11 }} onChange={() => {}} />,
    );
    expect(screen.getByRole('button', { name: 'Clear date' })).not.toHaveAttribute('tabindex');
  });

  it('Backspace on the field clears it', () => {
    const onChange = vi.fn();
    render(
      <DatePicker label="Due" value={{ year: 2026, month: 4, day: 11 }} onChange={onChange} />,
    );
    fireEvent.keyDown(screen.getByRole('button', { name: /Due/ }), { key: 'Backspace' });
    expect(onChange).toHaveBeenCalledWith(null);
  });

  it('Tab cycles through the open calendar instead of closing it', async () => {
    const user = userEvent.setup();
    render(<DatePicker label="Due" defaultValue={{ year: 2026, month: 4, day: 11 }} />);
    await user.click(screen.getByRole('button', { name: /Due/ }));
    const dialog = await screen.findByRole('dialog');
    const prev = screen.getByRole('button', { name: 'Previous month' });
    prev.focus();
    await user.tab({ shift: true });
    await waitFor(() => expect(dialog).toContainElement(document.activeElement as HTMLElement));
    expect(document.activeElement).not.toBe(prev);
    await user.tab();
    expect(prev).toHaveFocus();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
});
