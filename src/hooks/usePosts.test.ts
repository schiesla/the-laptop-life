import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createFakeClient, makePost, type FakeClient } from '../test/fakeClient';
import { usePost, usePosts } from './usePosts';

const fake = vi.hoisted(() => ({ client: null as FakeClient | null }));
vi.mock('../lib/client', () => ({ getClient: () => fake.client }));

beforeEach(() => {
  fake.client = createFakeClient();
});

describe('usePosts', () => {
  it('starts loading, then returns published posts sorted by sortOrder descending', async () => {
    fake.client = createFakeClient({
      posts: [
        makePost({ slug: 'low', sortOrder: 10 }),
        makePost({ slug: 'high', sortOrder: 90 }),
        makePost({ slug: 'mid', sortOrder: 50 }),
      ],
    });
    const { result } = renderHook(() => usePosts());
    expect(result.current.loading).toBe(true);

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.posts.map((p) => p.slug)).toEqual(['high', 'mid', 'low']);
    expect(result.current.error).toBeNull();
  });

  it('asks the backend for published posts only', async () => {
    fake.client = createFakeClient({
      posts: [makePost({ slug: 'live' }), makePost({ slug: 'hidden', published: false })],
    });
    const { result } = renderHook(() => usePosts());
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(fake.client.models.Post.list).toHaveBeenCalledWith({ filter: { published: { eq: true } } });
    expect(result.current.posts.map((p) => p.slug)).toEqual(['live']);
  });

  it('normalizes nullable fields to safe defaults', async () => {
    fake.client = createFakeClient({
      posts: [
        makePost({
          slug: 'sparse',
          excerpt: null,
          category: null,
          date: null,
          readTime: null,
          image: null,
          imageAlt: null,
          body: null,
          sortOrder: null,
        }),
      ],
    });
    const { result } = renderHook(() => usePosts());
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.posts[0]).toMatchObject({
      slug: 'sparse',
      excerpt: '',
      category: '',
      date: '',
      readTime: '',
      image: undefined,
      imageAlt: undefined,
      body: '',
      sortOrder: 0,
    });
  });

  it('exposes errors and stops loading', async () => {
    const boom = new Error('network down');
    fake.client = createFakeClient({ listError: boom });
    const { result } = renderHook(() => usePosts());

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.error).toBe(boom);
    expect(result.current.posts).toEqual([]);
  });
});

describe('usePost', () => {
  it('returns the post matching the slug', async () => {
    fake.client = createFakeClient({
      posts: [makePost({ slug: 'a', title: 'A' }), makePost({ slug: 'b', title: 'B' })],
    });
    const { result } = renderHook(() => usePost('b'));
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(fake.client.models.Post.list).toHaveBeenCalledWith({ filter: { slug: { eq: 'b' } } });
    expect(result.current.post?.title).toBe('B');
  });

  it('returns null when no post matches', async () => {
    fake.client = createFakeClient({ posts: [makePost({ slug: 'a' })] });
    const { result } = renderHook(() => usePost('missing'));
    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.post).toBeNull();
    expect(result.current.error).toBeNull();
  });

  it('refetches when the slug changes', async () => {
    fake.client = createFakeClient({
      posts: [makePost({ slug: 'a', title: 'A' }), makePost({ slug: 'b', title: 'B' })],
    });
    const { result, rerender } = renderHook(({ slug }) => usePost(slug), { initialProps: { slug: 'a' } });
    await waitFor(() => expect(result.current.post?.title).toBe('A'));

    rerender({ slug: 'b' });
    await waitFor(() => expect(result.current.post?.title).toBe('B'));
    expect(fake.client.models.Post.list).toHaveBeenCalledTimes(2);
  });

  it('does not query when there is no slug', () => {
    renderHook(() => usePost(undefined));
    expect(fake.client!.models.Post.list).not.toHaveBeenCalled();
  });
});
