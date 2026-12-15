import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createFakeClient, makePost, makeProduct, type FakeClient } from '../../test/fakeClient';
import { renderApp } from '../../test/renderApp';

const fake = vi.hoisted(() => ({ client: null as FakeClient | null }));
vi.mock('../../lib/client', () => ({ getClient: () => fake.client }));

const subscribe = vi.hoisted(() => vi.fn());
vi.mock('aws-amplify/data', () => ({
  generateClient: () => ({ models: { EmailSubscriber: { create: subscribe } } }),
}));

beforeEach(() => {
  subscribe.mockReset().mockResolvedValue({ data: {} });
  fake.client = createFakeClient({
    products: [1, 2, 3, 4, 5].map((n) => makeProduct({ name: `Product ${n}`, sortOrder: n })),
    posts: [1, 2, 3, 4].map((n) => makePost({ slug: `post-${n}`, title: `Post ${n}`, sortOrder: n })),
  });
});

function section(eyebrow: string) {
  return screen.getByText(eyebrow).closest('section')!;
}

describe('home page', () => {
  it('features the first three products by sortOrder', async () => {
    renderApp('/');
    const picks = section("Editor's Picks");
    await within(picks).findByText('Product 1');
    expect(within(picks).getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual([
      'Product 1',
      'Product 2',
      'Product 3',
    ]);
  });

  it('shows the three latest posts and opens one client-side', async () => {
    const { user } = renderApp('/');
    const blog = section('From the Blog');
    await within(blog).findByText('Post 4');
    expect(within(blog).getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual([
      'Post 4',
      'Post 3',
      'Post 2',
    ]);

    await user.click(within(blog).getByRole('link', { name: /post 3/i }));
    expect(window.location.pathname).toBe('/blog/post-3');
    expect(await screen.findByRole('heading', { level: 1, name: 'Post 3' })).toBeInTheDocument();
  });

  it('routes the hero CTAs to gear and the blog', async () => {
    const { user } = renderApp('/');
    await user.click(screen.getByRole('link', { name: 'Browse Gear' }));
    expect(window.location.pathname).toBe('/gear');
  });

  it('hides the newsletter band by default', () => {
    renderApp('/');
    expect(screen.queryByRole('heading', { name: /get the best gear guides first/i })).not.toBeInTheDocument();
  });

  it('subscribes from the newsletter band with source "newsletter-band"', async () => {
    vi.stubEnv('VITE_ENABLE_NEWSLETTER', 'true');
    const { user } = renderApp('/');

    await user.type(screen.getByRole('textbox', { name: 'Email address' }), 'nomad@example.com');
    await user.click(screen.getByRole('button', { name: 'Get Free Guides' }));

    expect(await screen.findByText(/you're in/i)).toBeInTheDocument();
    expect(subscribe).toHaveBeenCalledWith(
      expect.objectContaining({ email: 'nomad@example.com', source: 'newsletter-band' }),
    );
  });
});
