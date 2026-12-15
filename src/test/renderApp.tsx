import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HelmetProvider } from 'react-helmet-async';
import App from '../App';

/**
 * Render the whole app at `path`, the same way main.tsx does (minus
 * Amplify.configure — tests mock src/lib/client instead). App owns its
 * BrowserRouter, so the starting route comes from window.location.
 */
export function renderApp(path = '/') {
  window.history.pushState(null, '', path);
  const user = userEvent.setup();
  const utils = render(
    <HelmetProvider>
      <App />
    </HelmetProvider>,
  );
  return { user, ...utils };
}
