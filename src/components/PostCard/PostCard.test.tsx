import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { PostCard } from './PostCard';

const base = { title: 'USB-C Cable Ratings', category: 'Power', excerpt: 'Not all cables are equal.' };

describe('PostCard', () => {
  it('renders as a link with title, excerpt and meta', () => {
    render(<PostCard {...base} href="/blog/usb-c" date="Sept 1, 2026" readTime="5 min read" />);
    const link = screen.getByRole('link');
    expect(link).toHaveAttribute('href', '/blog/usb-c');
    expect(screen.getByRole('heading', { level: 3, name: base.title })).toBeInTheDocument();
    expect(screen.getByText(base.excerpt)).toBeInTheDocument();
    expect(screen.getByText('Sept 1, 2026')).toBeInTheDocument();
    expect(screen.getByText('5 min read')).toBeInTheDocument();
  });

  it('omits date and read time when not given', () => {
    const { container } = render(<PostCard {...base} />);
    expect(container.querySelectorAll('.post-card-meta span')).toHaveLength(1);
  });

  it('uses a decorative image when given, otherwise a category fallback', () => {
    const { container, rerender } = render(<PostCard {...base} />);
    expect(container.querySelector('.post-card-media-fallback')).toHaveTextContent('Power');

    rerender(<PostCard {...base} image="https://example.com/hero.jpg" />);
    const img = container.querySelector('img');
    expect(img).toHaveAttribute('src', 'https://example.com/hero.jpg');
    expect(img).toHaveAttribute('alt', '');
    expect(container.querySelector('.post-card-media-fallback')).toBeNull();
  });

  it('applies the row layout class', () => {
    render(<PostCard {...base} href="/blog/x" layout="row" />);
    expect(screen.getByRole('link')).toHaveClass('post-card', 'post-card-row');
  });

  it('calls onClick', async () => {
    const onClick = vi.fn((e: React.MouseEvent) => e.preventDefault());
    render(<PostCard {...base} href="/blog/x" onClick={onClick} />);
    await userEvent.click(screen.getByRole('link'));
    expect(onClick).toHaveBeenCalledOnce();
  });
});
