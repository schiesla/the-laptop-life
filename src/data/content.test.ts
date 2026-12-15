/**
 * Content integrity checks for src/data/published.ts and drafts.ts — the
 * source scripts/seed.mjs loads into every environment. Catches mistakes
 * before they're seeded: duplicate slugs, broken internal links, missing
 * affiliate tags, dates the SEO component can't parse, etc.
 */
import { describe, expect, it } from 'vitest';
import type { ContentPost } from './contentTypes';
import { draftPosts, draftProducts } from './drafts';
import { publishedPosts, publishedProducts } from './published';

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const READ_TIME = /^\d+ min read$/;

function anchors(html: string) {
  return [...html.matchAll(/<a\s[^>]*>/g)].map(([tag]) => {
    const attr = (name: string) => tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];
    return { tag, href: attr('href') ?? '', rel: (attr('rel') ?? '').split(/\s+/), target: attr('target') };
  });
}

function checkPost(post: ContentPost) {
  expect(post.slug, 'slug must be kebab-case').toMatch(SLUG);
  expect(post.title.trim()).not.toBe('');
  expect(post.excerpt.trim()).not.toBe('');
  expect(post.category.trim()).not.toBe('');
  expect(post.body.trim()).not.toBe('');
  expect(post.readTime).toMatch(READ_TIME);
  expect(Number.isNaN(new Date(post.date).getTime()), `unparseable date "${post.date}"`).toBe(false);
  expect(Number.isInteger(post.sortOrder)).toBe(true);
  if (post.image) {
    expect(post.image).toMatch(/^https:\/\//);
    expect(post.imageAlt?.trim(), 'image needs alt text').toBeTruthy();
  }

  for (const a of anchors(post.body)) {
    if (a.href.startsWith('/')) continue; // internal links checked separately
    expect(a.href, a.tag).toMatch(/^https:\/\//);
    if (a.target === '_blank') expect(a.rel, a.tag).toEqual(expect.arrayContaining(['noopener']));
    if (/amazon\./.test(a.href)) {
      expect(a.href, `Amazon link missing affiliate tag: ${a.href}`).toMatch(/[?&]tag=[\w-]+/);
      expect(a.rel, a.tag).toEqual(expect.arrayContaining(['nofollow', 'sponsored']));
    }
  }
}

describe('published posts', () => {
  it('have unique slugs', () => {
    const slugs = publishedPosts.map((p) => p.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it.each(publishedPosts.map((p) => [p.slug, p] as const))('%s is well-formed', (_slug, post) => {
    expect(post.published).toBe(true);
    checkPost(post);
  });

  it('only link internally to other published posts', () => {
    const slugs = new Set(publishedPosts.map((p) => p.slug));
    const broken = publishedPosts.flatMap((p) =>
      anchors(p.body)
        .map((a) => a.href.match(/^\/blog\/([^/?#]+)/)?.[1])
        .filter((s): s is string => !!s && !slugs.has(s))
        .map((s) => `${p.slug} → /blog/${s}`),
    );
    expect(broken).toEqual([]);
  });

  it('carry the affiliate disclosure when they contain affiliate links', () => {
    const missing = publishedPosts
      .filter((p) => anchors(p.body).some((a) => a.rel.includes('sponsored')))
      .filter((p) => !p.body.includes('post-disclosure'))
      .map((p) => p.slug);
    expect(missing).toEqual([]);
  });
});

describe('draft posts', () => {
  it('do not reuse a published slug', () => {
    const published = new Set(publishedPosts.map((p) => p.slug));
    expect(draftPosts.map((p) => p.slug).filter((s) => published.has(s))).toEqual([]);
  });

  it.each(draftPosts.map((p) => [p.slug, p] as const))('%s is well-formed', (_slug, post) => {
    checkPost(post);
  });
});

describe('products', () => {
  const all = [...publishedProducts, ...draftProducts];

  it('have unique names', () => {
    const names = all.map((p) => p.name);
    expect(new Set(names).size).toBe(names.length);
  });

  it.each(all.map((p) => [p.name, p] as const))('%s is well-formed', (_name, product) => {
    expect(product.name.trim()).not.toBe('');
    expect(product.category.trim()).not.toBe('');
    expect(product.price).toMatch(/^\$\d[\d,]*(\.\d{2})?$/);
    expect(product.affiliateUrl).toMatch(/^https:\/\//);
    if (/amazon\./.test(product.affiliateUrl)) expect(product.affiliateUrl).toMatch(/[?&]tag=[\w-]+/);
    expect(Number.isInteger(product.sortOrder)).toBe(true);
  });
});
