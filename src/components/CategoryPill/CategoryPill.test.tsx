import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { CategoryPill } from './CategoryPill';

describe('CategoryPill', () => {
  it('marks the active pill', () => {
    const { rerender } = render(<CategoryPill>Chargers</CategoryPill>);
    expect(screen.getByRole('button', { name: 'Chargers' })).not.toHaveClass('is-active');
    rerender(<CategoryPill active>Chargers</CategoryPill>);
    expect(screen.getByRole('button', { name: 'Chargers' })).toHaveClass('is-active');
  });

  it('calls onClick', async () => {
    const onClick = vi.fn();
    render(<CategoryPill onClick={onClick}>All</CategoryPill>);
    await userEvent.click(screen.getByRole('button', { name: 'All' }));
    expect(onClick).toHaveBeenCalledOnce();
  });
});
