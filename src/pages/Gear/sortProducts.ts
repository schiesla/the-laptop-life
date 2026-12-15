export type SortOption = 'featured' | 'name' | 'price-asc' | 'price-desc';

export const EDITORS_PICK = "Editor's Pick";

/** "$1,299.99" → 1299.99. Missing or unparseable prices sort as 0. */
export function parsePrice(price: string | null | undefined): number {
  if (!price) return 0;
  const n = parseFloat(price.replace(/[^0-9.]/g, ''));
  return Number.isNaN(n) ? 0 : n;
}

interface Sortable {
  name: string;
  price: string;
  badge?: string | null;
}

/** Returns a new array; 'featured' floats Editor's Picks to the top and otherwise keeps input order. */
export function sortProducts<T extends Sortable>(products: readonly T[], sort: SortOption): T[] {
  return [...products].sort((a, b) => {
    switch (sort) {
      case 'name':
        return a.name.localeCompare(b.name);
      case 'price-asc':
        return parsePrice(a.price) - parsePrice(b.price);
      case 'price-desc':
        return parsePrice(b.price) - parsePrice(a.price);
      default: {
        const aPick = a.badge === EDITORS_PICK ? 0 : 1;
        const bPick = b.badge === EDITORS_PICK ? 0 : 1;
        return aPick - bPick;
      }
    }
  });
}
