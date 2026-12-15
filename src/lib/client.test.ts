import { describe, expect, it, vi } from 'vitest';

const generateClient = vi.hoisted(() => vi.fn(() => ({ models: {} })));
vi.mock('aws-amplify/data', () => ({ generateClient }));

describe('getClient', () => {
  it('creates the client lazily, on first call only', async () => {
    const { getClient } = await import('./client');
    expect(generateClient).not.toHaveBeenCalled();

    const first = getClient();
    const second = getClient();

    expect(generateClient).toHaveBeenCalledTimes(1);
    expect(second).toBe(first);
  });
});
