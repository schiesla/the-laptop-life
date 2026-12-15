import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createFakeClient, makeProduct, type FakeClient } from '../test/fakeClient';
import { useProducts } from './useProducts';

const fake = vi.hoisted(() => ({ client: null as FakeClient | null }));
vi.mock('../lib/client', () => ({ getClient: () => fake.client }));

beforeEach(() => {
  fake.client = createFakeClient();
});

describe('useProducts', () => {
  it('returns published products sorted by sortOrder ascending', async () => {
    fake.client = createFakeClient({
      products: [
        makeProduct({ name: 'Third', sortOrder: 30 }),
        makeProduct({ name: 'First', sortOrder: 1 }),
        makeProduct({ name: 'Hidden', sortOrder: 0, published: false }),
        makeProduct({ name: 'Second', sortOrder: 2 }),
      ],
    });
    const { result } = renderHook(() => useProducts());
    expect(result.current.loading).toBe(true);

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(fake.client.models.Product.list).toHaveBeenCalledWith({ filter: { published: { eq: true } } });
    expect(result.current.products.map((p) => p.name)).toEqual(['First', 'Second', 'Third']);
  });

  it('normalizes nullable fields to safe defaults', async () => {
    fake.client = createFakeClient({
      products: [
        makeProduct({
          name: 'Sparse',
          category: null,
          price: null,
          description: null,
          affiliateUrl: null,
          badge: null,
          sortOrder: null,
        }),
      ],
    });
    const { result } = renderHook(() => useProducts());
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.products[0]).toMatchObject({
      name: 'Sparse',
      category: '',
      price: '',
      description: '',
      affiliateUrl: '',
      badge: undefined,
      sortOrder: 0,
    });
  });

  it('exposes errors and stops loading', async () => {
    const boom = new Error('Not Authorized');
    fake.client = createFakeClient({ listError: boom });
    const { result } = renderHook(() => useProducts());

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.error).toBe(boom);
    expect(result.current.products).toEqual([]);
  });
});
