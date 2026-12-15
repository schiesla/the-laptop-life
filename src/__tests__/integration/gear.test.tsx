import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createFakeClient, makeProduct, type FakeClient } from '../../test/fakeClient';
import { renderApp } from '../../test/renderApp';

const fake = vi.hoisted(() => ({ client: null as FakeClient | null }));
vi.mock('../../lib/client', () => ({ getClient: () => fake.client }));

const products = [
  makeProduct({ name: 'Power Bank 20K', category: 'Power', price: '$59.99', sortOrder: 1 }),
  makeProduct({ name: 'Aluminum Stand', category: 'Stands', price: '$29.99', sortOrder: 2, badge: "Editor's Pick" }),
  makeProduct({ name: 'GaN Charger', category: 'Power', price: '$115.99', sortOrder: 3 }),
  makeProduct({ name: 'Folding Keyboard', category: 'Keyboards', price: '$1,049.00', sortOrder: 4 }),
  makeProduct({ name: 'Hidden Thing', category: 'Secret', price: '$1.00', published: false }),
];

beforeEach(() => {
  fake.client = createFakeClient({ products });
});

const cardNames = () => screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent);

async function loaded() {
  await screen.findAllByRole('heading', { level: 3 });
}

describe('gear page', () => {
  it("lists published products with Editor's Picks first by default", async () => {
    renderApp('/gear');
    await loaded();
    expect(cardNames()).toEqual(['Aluminum Stand', 'Power Bank 20K', 'GaN Charger', 'Folding Keyboard']);
    expect(screen.queryByText('Hidden Thing')).not.toBeInTheDocument();
  });

  it('builds category pills from the products, in first-seen order', async () => {
    renderApp('/gear');
    await loaded();
    const pills = within(screen.getByText('All').parentElement!).getAllByRole('button');
    expect(pills.map((b) => b.textContent)).toEqual(['All', 'Power', 'Stands', 'Keyboards']);
    expect(screen.getByRole('button', { name: 'All' })).toHaveClass('is-active');
  });

  it('filters by category and back to All', async () => {
    const { user } = renderApp('/gear');
    await loaded();

    await user.click(screen.getByRole('button', { name: 'Power' }));
    expect(cardNames()).toEqual(['Power Bank 20K', 'GaN Charger']);
    expect(screen.getByRole('button', { name: 'Power' })).toHaveClass('is-active');

    await user.click(screen.getByRole('button', { name: 'All' }));
    expect(cardNames()).toHaveLength(4);
  });

  it.each([
    ['name', ['Aluminum Stand', 'Folding Keyboard', 'GaN Charger', 'Power Bank 20K']],
    ['price-asc', ['Aluminum Stand', 'Power Bank 20K', 'GaN Charger', 'Folding Keyboard']],
    ['price-desc', ['Folding Keyboard', 'GaN Charger', 'Power Bank 20K', 'Aluminum Stand']],
  ])('sorts by %s', async (option, expected) => {
    const { user } = renderApp('/gear');
    await loaded();
    await user.selectOptions(screen.getByRole('combobox', { name: 'Sort by' }), option);
    expect(cardNames()).toEqual(expected);
  });

  it('keeps the sort while filtering', async () => {
    const { user } = renderApp('/gear');
    await loaded();
    await user.selectOptions(screen.getByRole('combobox', { name: 'Sort by' }), 'price-desc');
    await user.click(screen.getByRole('button', { name: 'Power' }));
    expect(cardNames()).toEqual(['GaN Charger', 'Power Bank 20K']);
  });

  it('links every card to its affiliate URL', async () => {
    renderApp('/gear');
    await loaded();
    const hrefs = screen.getAllByRole('link', { name: /view deal/i }).map((a) => a.getAttribute('href'));
    expect(hrefs).toHaveLength(4);
    for (const href of hrefs) expect(href).toMatch(/^https:\/\/www\.amazon\.com\/dp\/.+\?tag=/);
  });

  it('shows skeletons while loading', () => {
    fake.client!.models.Product.list.mockReturnValue(new Promise(() => {}));
    const { container } = renderApp('/gear');
    expect(container.querySelectorAll('.skeleton')).toHaveLength(6);
    expect(screen.queryByRole('heading', { level: 3 })).not.toBeInTheDocument();
  });
});
