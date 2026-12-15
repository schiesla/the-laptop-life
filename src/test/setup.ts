import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  // App uses BrowserRouter, which reads window.location — reset between tests.
  window.history.replaceState(null, '', '/');
});
