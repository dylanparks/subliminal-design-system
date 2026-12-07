import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { Slider } from './Slider';

describe('Slider — semantics', () => {
  it('renders a group named by its label', () => {
    render(<Slider label="Volume" defaultValue={40} />);
    expect(screen.getByRole('group', { name: 'Volume' })).toBeInTheDocument();
  });

  it('marks the group aria-disabled when disabled', () => {
    render(<Slider label="Volume" defaultValue={40} disabled />);
    expect(screen.getByRole('group', { name: 'Volume' })).toHaveAttribute('aria-disabled', 'true');
  });

  it('does not set aria-disabled when enabled', () => {
    render(<Slider label="Volume" defaultValue={40} />);
    expect(screen.getByRole('group', { name: 'Volume' })).not.toHaveAttribute('aria-disabled');
  });
});
