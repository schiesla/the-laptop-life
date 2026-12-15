import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Button } from './Button';

describe('Button', () => {
  it('renders a <button> with default variant and size classes', () => {
    render(<Button>Go</Button>);
    const btn = screen.getByRole('button', { name: 'Go' });
    expect(btn).toHaveClass('button', 'button-primary', 'button-md');
  });

  it('renders an <a> when given an href', () => {
    render(<Button href="https://example.com">Deal</Button>);
    expect(screen.getByRole('link', { name: 'Deal' })).toHaveAttribute('href', 'https://example.com');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('applies the inverse class only to the outline variant', () => {
    const { rerender } = render(<Button variant="outline" inverse>X</Button>);
    expect(screen.getByRole('button')).toHaveClass('button-inverse');
    rerender(<Button variant="solid" inverse>X</Button>);
    expect(screen.getByRole('button')).not.toHaveClass('button-inverse');
  });

  it('calls onClick when enabled', async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Go</Button>);
    await userEvent.click(screen.getByRole('button'));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('is disabled and ignores clicks when disabled', async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick} disabled>Go</Button>);
    const btn = screen.getByRole('button');
    expect(btn).toBeDisabled();
    expect(btn).toHaveClass('is-disabled');
    await userEvent.click(btn);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('does not call onClick on a disabled link', async () => {
    const onClick = vi.fn((e: React.MouseEvent) => e.preventDefault());
    render(<Button href="#" onClick={onClick} disabled>Go</Button>);
    await userEvent.click(screen.getByRole('link'));
    expect(onClick).not.toHaveBeenCalled();
  });
});
