import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiClient, normalizeApiError } from '../api/client';
import { AuthContext, AuthProvider, useAuth } from '../context/AuthContext';
import { ThemeProvider } from '../context/ThemeContext';
import { ToastProvider } from '../context/ToastContext';
import { ToastRegion } from '../components/ToastRegion';
import { Masthead } from '../components/Masthead';
import { PublicLayout } from '../layouts/PublicLayout';
import { ProtectedRoute } from '../routes/ProtectedRoute';
import { AdminRoute } from '../routes/AdminRoute';
import { AppRoutesForTests } from '../App';

const originalAdapter = apiClient.defaults.adapter;

vi.mock('../api/categories', () => ({
  getCategories: vi.fn().mockResolvedValue([
    { name: 'Football', slug: 'football', group: 'sport' },
    { name: 'Nigeria', slug: 'nigeria', group: 'general' },
  ]),
}));

afterEach(() => {
  apiClient.defaults.adapter = originalAdapter;
  vi.unstubAllEnvs();
});

function LocationText() {
  const location = useLocation();
  return <output data-testid="location">{location.pathname}{location.search}</output>;
}

function AuthSummary() {
  const { user } = useAuth();
  return <span>{user ? user.name : 'Anonymous'}</span>;
}

function renderRoutes(initialEntry = '/', isDevelopment) {
  return render(
    <ThemeProvider>
      <ToastProvider>
        <AuthContext.Provider value={{ user: null, isAdmin: false, loading: false, logout: vi.fn(), refresh: vi.fn() }}>
          <MemoryRouter initialEntries={[initialEntry]}>
            <AppRoutesForTests isDevelopment={isDevelopment} />
          </MemoryRouter>
        </AuthContext.Provider>
      </ToastProvider>
    </ThemeProvider>,
  );
}

describe('Frontend API client', () => {
  it('adds the CSRF header to mutations and leaves GET requests alone', async () => {
    const requests = [];
    apiClient.defaults.adapter = async (config) => {
      requests.push({ method: config.method, csrf: config.headers.get('X-Bizagist-Request') });
      return { data: {}, status: 200, statusText: 'OK', headers: {}, config };
    };
    await apiClient.get('/categories');
    await apiClient.post('/auth/logout');
    expect(requests).toEqual([{ method: 'get', csrf: undefined }, { method: 'post', csrf: '1' }]);
  });

  it('normalizes the standard Backend error shape', () => {
    expect(normalizeApiError({ response: { status: 422, data: { error: { code: 'INVALID_INPUT', message: 'Check the fields.', fields: [{ field: 'email', message: 'Invalid.' }] } } } })).toEqual({
      code: 'INVALID_INPUT', message: 'Check the fields.', fields: [{ field: 'email', message: 'Invalid.' }], status: 422,
    });
  });

  it('/auth/me 401 produces an anonymous user and no toast', async () => {
    apiClient.defaults.adapter = async (config) => {
      throw { config, response: { status: 401, data: { error: { code: 'UNAUTHORIZED', message: 'Authentication required.' } } } };
    };
    render(<ToastProvider><AuthProvider><AuthSummary /><ToastRegion /></AuthProvider></ToastProvider>);
    expect(await screen.findByText('Anonymous')).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
  });
});

describe('shell navigation and accessibility', () => {
  it('redirects protected and admin routes to login with the requested return path', async () => {
    const value = { user: null, isAdmin: false, loading: false };
    render(<AuthContext.Provider value={value}><MemoryRouter initialEntries={['/admin/posts?status=draft']}><Routes>
      <Route path="/admin/*" element={<ProtectedRoute><AdminRoute><p>Private</p></AdminRoute></ProtectedRoute>} />
      <Route path="/login" element={<LocationText />} />
    </Routes></MemoryRouter></AuthContext.Provider>);
    await waitFor(() => expect(screen.getByTestId('location').textContent).toContain('returnTo=%2Fadmin%2Fposts%3Fstatus%3Ddraft'));

    const readerValue = { user: { role: 'reader' }, isAdmin: false, loading: false };
    render(<AuthContext.Provider value={readerValue}><MemoryRouter initialEntries={['/admin/posts']}><Routes>
      <Route path="/admin/*" element={<AdminRoute><p>Admin only</p></AdminRoute>} />
      <Route path="/login" element={<LocationText />} />
    </Routes></MemoryRouter></AuthContext.Provider>);
    await waitFor(() => expect(screen.getAllByTestId('location').at(-1).textContent).toContain('returnTo=%2Fadmin%2Fposts'));
  });

  it('moves focus to the new route heading and includes a working skip link', async () => {
    renderRoutes('/');
    const skip = screen.getByRole('link', { name: 'Skip to main content' });
    expect(skip.getAttribute('href')).toBe('#main-content');
    expect(document.getElementById('main-content')).not.toBeNull();
    expect(document.getElementById('main-content').getAttribute('tabindex')).toBe('-1');
    fireEvent.click(screen.getByRole('link', { name: 'Search' }));
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Search Bizagist' })));
  });

  it('uses polite success and assertive urgent toast live regions', () => {
    const { container } = render(<ToastProvider><ToastRegion /></ToastProvider>);
    expect(container.querySelector('[aria-live="polite"]')).not.toBeNull();
    expect(container.querySelector('[aria-live="assertive"]')).not.toBeNull();
  });

  it('loads real category groups and toggles the mobile menu with aria-expanded', async () => {
    render(
      <ThemeProvider>
        <ToastProvider>
          <AuthContext.Provider value={{ user: null, isAdmin: false, loading: false, logout: vi.fn(), refresh: vi.fn() }}>
            <MemoryRouter><Masthead /></MemoryRouter>
          </AuthContext.Provider>
        </ToastProvider>
      </ThemeProvider>,
    );
    expect(await screen.findByRole('link', { name: 'Football' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Nigeria' })).toBeTruthy();
    const menu = screen.getByRole('button', { name: 'Menu' });
    expect(menu.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(menu);
    expect(screen.getByRole('button', { name: 'Close menu' }).getAttribute('aria-expanded')).toBe('true');
  });

  it('does not mount the development states route in production mode', async () => {
    renderRoutes('/__dev/states', false);
    expect(await screen.findByRole('heading', { name: 'This story has left the newsroom.' })).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Shared interface states' })).toBeNull();
  });
});
