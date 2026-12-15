import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ProductCard } from './ProductCard';

const base = {
  name: 'Anker Prime 160W',
  category: 'Chargers',
  price: '$115.99',
  description: 'Three ports, live display.',
};

describe('ProductCard', () => {
  it('renders name, category, price and description', () => {
    render(<ProductCard {...base} />);
    expect(screen.getByRole('heading', { level: 3, name: base.name })).toBeInTheDocument();
    expect(screen.getByText(base.price)).toBeInTheDocument();
    expect(screen.getByText(base.description)).toBeInTheDocument();
    // Category shows in the meta row and as the media fallback when there's no image.
    expect(screen.getAllByText(base.category)).toHaveLength(2);
  });

  it('links the deal button to the affiliate URL with sponsored rel attributes', () => {
    const href = 'https://www.amazon.com/dp/B000?tag=test-20';
    render(<ProductCard {...base} href={href} />);
    const link = screen.getByRole('link', { name: /view deal/i });
    expect(link).toHaveAttribute('href', href);
    expect(link.getAttribute('rel')?.split(' ')).toEqual(
      expect.arrayContaining(['nofollow', 'sponsored', 'noopener', 'noreferrer']),
    );
  });

  it('renders a button instead of a link when there is no href', async () => {
    const onView = vi.fn();
    render(<ProductCard {...base} onView={onView} />);
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /view deal/i }));
    expect(onView).toHaveBeenCalledOnce();
  });

  it('shows a badge only when one is given', () => {
    const { rerender } = render(<ProductCard {...base} badge={null} />);
    expect(screen.queryByText("Editor's Pick")).not.toBeInTheDocument();
    rerender(<ProductCard {...base} badge="Editor's Pick" />);
    expect(screen.getByText("Editor's Pick")).toBeInTheDocument();
  });

  it('shows the image with the product name as alt text when given', () => {
    render(<ProductCard {...base} image="https://example.com/x.jpg" />);
    expect(screen.getByRole('img', { name: base.name })).toHaveAttribute('src', 'https://example.com/x.jpg');
    expect(screen.getAllByText(base.category)).toHaveLength(1);
  });
});
