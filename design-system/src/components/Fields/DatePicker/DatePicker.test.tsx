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

  it("Home / End move to the week's start and end; Page Up / Down by month, with Shift by year", async () => {
    const user = userEvent.setup();
    // Wed 15 April 2026
    render(<DatePicker label="Due" defaultValue={{ year: 2026, month: 4, day: 15 }} />);
    await user.click(screen.getByRole('button', { name: /Due/ }));
    const cell = await screen.findByRole('button', { name: '15 April 2026' });
    cell.focus();
    const focused = () => document.activeElement?.getAttribute('aria-label');
    await user.keyboard('{Home}');
    await waitFor(() => expect(focused()).toBe('12 April 2026'));
    await user.keyboard('{End}');
    await waitFor(() => expect(focused()).toBe('18 April 2026'));
    await user.keyboard('{PageDown}');
    await waitFor(() => expect(focused()).toBe('18 May 2026'));
    await user.keyboard('{Shift>}{PageUp}{/Shift}');
    await waitFor(() => expect(focused()).toBe('18 May 2025'));
  });
});
