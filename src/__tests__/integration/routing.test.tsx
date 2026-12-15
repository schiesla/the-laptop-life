import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createFakeClient, type FakeClient } from '../../test/fakeClient';
import { renderApp } from '../../test/renderApp';

const fake = vi.hoisted(() => ({ client: null as FakeClient | null }));
vi.mock('../../lib/client', () => ({ getClient: () => fake.client }));

beforeEach(() => {
  fake.client = createFakeClient();
});

const h1 = () => screen.getByRole('heading', { level: 1 });

describe('routing', () => {
  it.each([
    ['/', /the gear that makes/i, 'The Laptop Life — When anywhere is your office'],
    ['/gear', /the mobile worker's toolkit/i, 'Best Mobile Work Gear | The Laptop Life'],
    ['/blog', /the blog/i, 'Gear Guides & Reviews | The Laptop Life'],
    ['/about', /when anywhere is your office/i, null],
    ['/privacy', /privacy policy/i, null],
    ['/terms', /terms of service/i, null],
  ])('%s renders its page', async (path, heading, title) => {
    renderApp(path);
    expect(h1()).toHaveTextContent(heading);
    if (title) await vi.waitFor(() => expect(document.title).toBe(title));
  });

  it('renders the 404 page for unknown routes', () => {
    renderApp('/nope/not-here');
    expect(h1()).toHaveTextContent("This page doesn't exist");
    expect(screen.getByRole('link', { name: 'Back to Home' })).toHaveAttribute('href', '/');
  });

  it('wraps every page in the navbar and footer', () => {
    renderApp('/terms');
    const nav = screen.getByRole('navigation');
    expect(within(nav).getAllByRole('link').map((a) => a.getAttribute('href'))).toEqual(['/', '/', '/gear', '/blog', '/about']);
    expect(screen.getByRole('contentinfo')).toHaveTextContent(/some links are affiliate links/i);
  });

  it('navigates client-side from the navbar and marks the active link', async () => {
    const { user } = renderApp('/');
    const nav = screen.getByRole('navigation');

    await user.click(within(nav).getByRole('link', { name: 'Gear' }));
    expect(window.location.pathname).toBe('/gear');
    expect(h1()).toHaveTextContent(/toolkit/i);
    expect(within(nav).getByRole('link', { name: 'Gear' })).toHaveClass('active');
    expect(within(nav).getByRole('link', { name: 'Home' })).not.toHaveClass('active');

    await user.click(within(nav).getByRole('link', { name: 'About' }));
    expect(window.location.pathname).toBe('/about');
  });

  it('navigates from the footer', async () => {
    const { user } = renderApp('/');
    await user.click(within(screen.getByRole('contentinfo')).getByRole('link', { name: 'Privacy' }));
    expect(h1()).toHaveTextContent(/privacy policy/i);
  });

  it('shows only the under-construction page when VITE_UNDER_CONSTRUCTION is on', () => {
    vi.stubEnv('VITE_UNDER_CONSTRUCTION', 'true');
    renderApp('/gear');
    expect(screen.getByText('Coming Soon')).toBeInTheDocument();
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
    expect(fake.client!.models.Product.list).not.toHaveBeenCalled();
  });
});
