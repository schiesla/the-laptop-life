import { describe, expect, it, vi } from 'vitest';
import useEnvVariables from './useEnvVariables';

describe('useEnvVariables', () => {
  it('is false for both flags when unset', () => {
    vi.stubEnv('VITE_UNDER_CONSTRUCTION', undefined);
    vi.stubEnv('VITE_ENABLE_NEWSLETTER', undefined);
    expect(useEnvVariables()).toEqual({ UNDER_CONSTRUCTION: false, ENABLE_NEWSLETTER: false });
  });

  it("is true only for the exact string 'true'", () => {
    vi.stubEnv('VITE_UNDER_CONSTRUCTION', 'true');
    vi.stubEnv('VITE_ENABLE_NEWSLETTER', 'TRUE');
    expect(useEnvVariables()).toEqual({ UNDER_CONSTRUCTION: true, ENABLE_NEWSLETTER: false });
  });

  it.each(['1', 'yes', 'false', ''])('treats %j as false', (value) => {
    vi.stubEnv('VITE_ENABLE_NEWSLETTER', value);
    expect(useEnvVariables().ENABLE_NEWSLETTER).toBe(false);
  });
});
