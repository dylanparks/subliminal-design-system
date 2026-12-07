import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { TimePicker } from './TimePicker';

describe('TimePicker — clearing by keyboard', () => {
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
});
