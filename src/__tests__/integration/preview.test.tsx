import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createFakeClient, type FakeClient } from '../../test/fakeClient';
import { renderApp } from '../../test/renderApp';

const fake = vi.hoisted(() => ({ client: null as FakeClient | null }));
vi.mock('../../lib/client', () => ({ getClient: () => fake.client }));

// Fixed drafts so these tests don't depend on whatever is in drafts.ts today.
vi.mock('../../data/drafts', () => ({
  draftPosts: [
    {
      slug: 'draft-one',
      title: 'Draft One',
      excerpt: 'x',
      category: 'Productivity',
      date: 'September 16, 2026',
      readTime: '6 min read',
      image: 'https://example.com/d.jpg',
      imageAlt: 'draft hero',
      published: true,
      sortOrder: 100,
      body: '<h2>Draft Section</h2><p>Draft body.</p>',
    },
  ],
  draftProducts: [
    {
      name: 'Draft Notebook',
      category: 'Analog',
      price: '$24.99',
      description: 'A5 dot grid',
      affiliateUrl: 'https://www.amazon.com/dp/X?tag=t-20',
      badge: null,
      published: true,
      sortOrder: 1,
    },
  ],
}));

beforeEach(() => {
  fake.client = createFakeClient();
});

describe('draft preview (dev only)', () => {
  it('lists draft posts and products', () => {
    renderApp('/preview');
    expect(screen.getByRole('link', { name: 'Draft One' })).toHaveAttribute('href', '/preview/draft-one');
    expect(screen.getByRole('heading', { level: 3, name: 'Draft Notebook' })).toBeInTheDocument();
  });

  it('renders a draft with the published post layout, without hitting the backend', async () => {
    const { user } = renderApp('/preview');
    await user.click(screen.getByRole('link', { name: 'Draft One' }));

    expect(screen.getByRole('heading', { level: 1, name: 'Draft One' })).toBeInTheDocument();
    expect(screen.getByRole('article')).toHaveClass('blog-post');
    expect(screen.getByRole('img', { name: 'draft hero' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Draft Section' })).toBeInTheDocument();
    expect(fake.client!.models.Post.list).not.toHaveBeenCalled();
  });

  it('redirects unknown draft slugs back to the index', () => {
    renderApp('/preview/nope');
    expect(window.location.pathname).toBe('/preview');
    expect(screen.getByRole('heading', { level: 1, name: 'Draft posts' })).toBeInTheDocument();
  });
});
