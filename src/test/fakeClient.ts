/**
 * In-memory stand-in for the Amplify Data client returned by `getClient()`
 * (src/lib/client.ts). Implements only the calls the app makes, with the same
 * `{ data }` response shape and the `eq` filters the hooks pass.
 *
 * Usage in a test file:
 *   const fake = vi.hoisted(() => ({ client: null as FakeClient | null }));
 *   vi.mock('../lib/client', () => ({ getClient: () => fake.client }));
 *   beforeEach(() => { fake.client = createFakeClient({ posts: [makePost()] }); });
 */
import { vi } from 'vitest';
import type { Schema } from '../../amplify/data/resource';

export type PostRecord = Schema['Post']['type'];
export type ProductRecord = Schema['Product']['type'];

let seq = 0;
const nextId = (prefix: string) => `${prefix}-${++seq}`;
const timestamps = { createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' };

export function makePost(overrides: Partial<PostRecord> = {}): PostRecord {
  const id = overrides.id ?? nextId('post');
  return {
    id,
    slug: `slug-${id}`,
    title: `Title ${id}`,
    excerpt: `Excerpt for ${id}`,
    category: 'Power',
    date: 'September 1, 2026',
    readTime: '5 min read',
    emoji: null,
    image: null,
    imageAlt: null,
    body: `<p>Body of ${id}</p>`,
    published: true,
    sortOrder: 0,
    ...timestamps,
    ...overrides,
  };
}

export function makeProduct(overrides: Partial<ProductRecord> = {}): ProductRecord {
  const id = overrides.id ?? nextId('product');
  return {
    id,
    name: `Product ${id}`,
    category: 'Chargers',
    price: '$49.99',
    description: `Description for ${id}`,
    emoji: null,
    affiliateUrl: `https://www.amazon.com/dp/${id}?tag=test-20`,
    badge: null,
    published: true,
    sortOrder: 0,
    ...timestamps,
    ...overrides,
  };
}

type EqFilter = Record<string, { eq: unknown } | undefined>;

function applyFilter<T extends object>(rows: T[], filter?: EqFilter): T[] {
  if (!filter) return rows;
  return rows.filter((row) =>
    Object.entries(filter).every(([field, cond]) => !cond || (row as Record<string, unknown>)[field] === cond.eq),
  );
}

export interface FakeClientOptions {
  posts?: PostRecord[];
  products?: ProductRecord[];
  /** Make every list() reject with this error. */
  listError?: Error;
}

export function createFakeClient({ posts = [], products = [], listError }: FakeClientOptions = {}) {
  const list = <T extends object>(rows: T[]) =>
    vi.fn(async (opts?: { filter?: EqFilter }) => {
      if (listError) throw listError;
      return { data: applyFilter(rows, opts?.filter), errors: undefined };
    });

  return {
    models: {
      Post: { list: list(posts) },
      Product: { list: list(products) },
    },
  };
}

export type FakeClient = ReturnType<typeof createFakeClient>;
