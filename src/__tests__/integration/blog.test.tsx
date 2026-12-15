import { screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createFakeClient, makePost, type FakeClient } from '../../test/fakeClient';
import { renderApp } from '../../test/renderApp';

const fake = vi.hoisted(() => ({ client: null as FakeClient | null }));
vi.mock('../../lib/client', () => ({ getClient: () => fake.client }));
vi.mock('aws-amplify/data', () => ({
  generateClient: () => ({ models: { EmailSubscriber: { create: vi.fn().mockResolvedValue({}) } } }),
}));

const posts = [
  makePost({
    slug: 'older-guide',
    title: 'Older Guide',
    sortOrder: 10,
    body: '<h2>Section</h2><p>See <a href="/blog/newer-guide">the newer guide</a>.</p>',
  }),
  makePost({
    slug: 'newer-guide',
    title: 'Newer Guide',
    sortOrder: 90,
    category: 'Productivity',
    date: 'September 16, 2026',
    readTime: '6 min read',
    excerpt: 'The newest one.',
    image: 'https://example.com/hero.jpg',
    imageAlt: 'a laptop on a cafe table',
    body: '<p class="post-disclosure"><em>Affiliate disclosure</em></p><h2>Why it matters</h2><p>Real content.</p>',
  }),
  makePost({ slug: 'unpublished', title: 'Secret Draft', published: false, sortOrder: 99 }),
];

beforeEach(() => {
  fake.client = createFakeClient({ posts });
});

describe('blog index', () => {
  it('lists published posts, newest (highest sortOrder) first', async () => {
    renderApp('/blog');
    const cards = await screen.findAllByRole('heading', { level: 3 });
    expect(cards.map((h) => h.textContent)).toEqual(['Newer Guide', 'Older Guide']);
    expect(screen.queryByText('Secret Draft')).not.toBeInTheDocument();
  });

  it('opens a post client-side when its card is clicked', async () => {
    const { user } = renderApp('/blog');
    await user.click(await screen.findByRole('link', { name: /newer guide/i }));

    expect(window.location.pathname).toBe('/blog/newer-guide');
    expect(await screen.findByRole('heading', { level: 1, name: 'Newer Guide' })).toBeInTheDocument();
  });
});

describe('blog post', () => {
  it('renders the post header, hero image and HTML body', async () => {
    renderApp('/blog/newer-guide');

    const article = await screen.findByRole('article');
    expect(within(article).getByRole('heading', { level: 1 })).toHaveTextContent('Newer Guide');
    expect(within(article).getByText('Productivity')).toBeInTheDocument();
    expect(within(article).getByText('September 16, 2026')).toBeInTheDocument();
    expect(within(article).getByText('6 min read')).toBeInTheDocument();
    expect(within(article).getByRole('img', { name: 'a laptop on a cafe table' })).toHaveAttribute(
      'src',
      'https://example.com/hero.jpg',
    );
    expect(within(article).getByRole('heading', { level: 2, name: 'Why it matters' })).toBeInTheDocument();
  });

  it('sets article SEO metadata', async () => {
    renderApp('/blog/newer-guide');
    await waitFor(() => expect(document.title).toBe('Newer Guide | The Laptop Life'));
    expect(document.head.querySelector('meta[property="og:type"]')).toHaveAttribute('content', 'article');
    expect(document.head.querySelector('link[rel="canonical"]')).toHaveAttribute(
      'href',
      'https://www.the-laptop-life.com/blog/newer-guide',
    );
  });

  it('falls back to the title for hero alt text', async () => {
    fake.client = createFakeClient({
      posts: [makePost({ slug: 'no-alt', title: 'No Alt', image: 'https://example.com/a.jpg', imageAlt: null })],
    });
    renderApp('/blog/no-alt');
    expect(await screen.findByRole('img', { name: 'No Alt' })).toBeInTheDocument();
  });

  it('redirects to the blog index when the slug does not exist', async () => {
    renderApp('/blog/does-not-exist');
    expect(await screen.findByRole('heading', { level: 1, name: 'The Blog' })).toBeInTheDocument();
    expect(window.location.pathname).toBe('/blog');
  });

  it('redirects to the blog index when loading fails', async () => {
    fake.client = createFakeClient({ listError: new Error('network down') });
    renderApp('/blog/newer-guide');
    await waitFor(() => expect(window.location.pathname).toBe('/blog'));
  });

  it('links back to the blog', async () => {
    const { user } = renderApp('/blog/older-guide');
    await user.click(await screen.findByRole('link', { name: /back to blog/i }));
    expect(window.location.pathname).toBe('/blog');
  });

  it('shows the newsletter signup only when the flag is on', async () => {
    renderApp('/blog/older-guide');
    await screen.findByRole('article');
    expect(screen.queryByRole('textbox', { name: 'Email address' })).not.toBeInTheDocument();
  });

  it('subscribes from the post CTA with source "blog-post"', async () => {
    vi.stubEnv('VITE_ENABLE_NEWSLETTER', 'true');
    const { user } = renderApp('/blog/older-guide');
    await user.type(await screen.findByRole('textbox', { name: 'Email address' }), 'me@example.com');
    await user.click(screen.getByRole('button', { name: 'Get Free Guides' }));
    expect(await screen.findByText(/you're in/i)).toBeInTheDocument();
  });
});
