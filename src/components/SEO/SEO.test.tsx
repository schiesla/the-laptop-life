import { render, waitFor } from '@testing-library/react';
import { HelmetProvider } from 'react-helmet-async';
import { describe, expect, it } from 'vitest';
import SEO from './SEO';

const DOMAIN = 'https://www.the-laptop-life.com';

function renderSEO(props: React.ComponentProps<typeof SEO>) {
  return render(
    <HelmetProvider>
      <SEO {...props} />
    </HelmetProvider>,
  );
}

const meta = (selector: string) => document.head.querySelector(selector)?.getAttribute('content');
// React 19 hoists <title>/<meta>/<link> into <head>, but Helmet's JSON-LD
// <script>s render inline where <SEO> is mounted — so search the whole document.
const jsonLd = () =>
  [...document.querySelectorAll('script[type="application/ld+json"]')].map((s) => JSON.parse(s.textContent ?? ''));

describe('SEO', () => {
  it('uses the site defaults when given no title or description', async () => {
    renderSEO({ path: '/' });
    await waitFor(() => expect(document.title).toBe('The Laptop Life — When anywhere is your office'));
    expect(meta('meta[name="description"]')).toMatch(/^Honest gear reviews/);
    expect(document.head.querySelector('link[rel="canonical"]')).toHaveAttribute('href', `${DOMAIN}/`);
    expect(meta('meta[property="og:type"]')).toBe('website');
  });

  it('builds the page title, canonical URL and social tags from props', async () => {
    renderSEO({ title: 'Best Gear', description: 'Desc', path: '/gear', image: 'https://img/x.jpg' });
    await waitFor(() => expect(document.title).toBe('Best Gear | The Laptop Life'));
    expect(meta('meta[name="description"]')).toBe('Desc');
    expect(meta('meta[property="og:url"]')).toBe(`${DOMAIN}/gear`);
    expect(meta('meta[property="og:image"]')).toBe('https://img/x.jpg');
    expect(meta('meta[name="twitter:image"]')).toBe('https://img/x.jpg');
  });

  it('always includes Organization and WebSite structured data', async () => {
    renderSEO({ path: '/about' });
    await waitFor(() => expect(jsonLd().map((d) => d['@type'])).toEqual(['Organization', 'WebSite']));
  });

  it('adds BlogPosting structured data for articles with a date', async () => {
    renderSEO({
      title: 'Post',
      description: 'About power',
      path: '/blog/post',
      type: 'article',
      image: 'https://img/hero.jpg',
      datePublished: 'September 11, 2026',
    });
    await waitFor(() => expect(jsonLd()).toHaveLength(3));
    const article = jsonLd().find((d) => d['@type'] === 'BlogPosting');
    expect(article).toMatchObject({
      headline: 'Post',
      description: 'About power',
      image: ['https://img/hero.jpg'],
      mainEntityOfPage: { '@id': `${DOMAIN}/blog/post` },
    });
    expect(new Date(article.datePublished).getFullYear()).toBe(2026);
  });

  it('skips BlogPosting data when the article has no date', async () => {
    renderSEO({ title: 'Post', path: '/blog/post', type: 'article' });
    await waitFor(() => expect(meta('meta[property="og:type"]')).toBe('article'));
    expect(jsonLd().some((d) => d['@type'] === 'BlogPosting')).toBe(false);
  });
});
