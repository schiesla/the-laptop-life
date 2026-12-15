import { describe, expect, it } from 'vitest';
import { EDITORS_PICK, parsePrice, sortProducts } from './sortProducts';

describe('parsePrice', () => {
  it.each([
    ['$59.99', 59.99],
    ['$1,299.00', 1299],
    ['USD 25', 25],
    ['  $8 ', 8],
  ])('parses %j as %d', (input, expected) => {
    expect(parsePrice(input)).toBe(expected);
  });

  it.each([null, undefined, '', 'Free', 'TBD'])('treats %j as 0', (input) => {
    expect(parsePrice(input)).toBe(0);
  });
});

describe('sortProducts', () => {
  const products = [
    { name: 'Charlie', price: '$30.00', badge: null },
    { name: 'alpha', price: '$1,200.00', badge: EDITORS_PICK },
    { name: 'Bravo', price: '$5.50', badge: 'New' },
    { name: 'Delta', price: 'See site', badge: EDITORS_PICK },
  ];
  const names = (list: { name: string }[]) => list.map((p) => p.name);

  it('does not mutate the input', () => {
    const before = names(products);
    sortProducts(products, 'name');
    expect(names(products)).toEqual(before);
  });

  it('sorts by name, case-insensitively', () => {
    expect(names(sortProducts(products, 'name'))).toEqual(['alpha', 'Bravo', 'Charlie', 'Delta']);
  });

  it('sorts by price ascending, with unparseable prices first', () => {
    expect(names(sortProducts(products, 'price-asc'))).toEqual(['Delta', 'Bravo', 'Charlie', 'alpha']);
  });

  it('sorts by price descending', () => {
    expect(names(sortProducts(products, 'price-desc'))).toEqual(['alpha', 'Charlie', 'Bravo', 'Delta']);
  });

  it("'featured' puts Editor's Picks first and keeps the original order otherwise", () => {
    expect(names(sortProducts(products, 'featured'))).toEqual(['alpha', 'Delta', 'Charlie', 'Bravo']);
  });
});
