import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { ThemeProvider } from '../context/ThemeContext';
import { ToastProvider } from '../context/ToastContext';
import { Masthead } from '../components/Masthead';
import { ThemeToggle } from '../components/ThemeToggle';
import { AdminLayout } from '../layouts/AdminLayout';

vi.mock('../api/categories', () => ({
  getCategories: vi.fn().mockResolvedValue([]),
}));

function setupMatchMedia(initialMatches) {
  const listeners = new Set();
  const preference = {
    matches: initialMatches,
    addEventListener: vi.fn((event, listener) => {
      if (event === 'change') listeners.add(listener);
    }),
    removeEventListener: vi.fn((event, listener) => {
      if (event === 'change') listeners.delete(listener);
    }),
    addListener: vi.fn((listener) => listeners.add(listener)),
    removeListener: vi.fn((listener) => listeners.delete(listener)),
  };
  const matchMedia = vi.fn(() => preference);
  vi.stubGlobal('matchMedia', matchMedia);
  return {
    matchMedia,
    change(matches) {
      preference.matches = matches;
      listeners.forEach((listener) => listener({ matches }));
    },
  };
}

function renderThemeToggle() {
  return render(<ThemeProvider><ThemeToggle /></ThemeProvider>);
}

beforeEach(() => {
  window.localStorage.clear();
  delete document.documentElement.dataset.theme;
  const themeColor = document.createElement('meta');
  themeColor.name = 'theme-color';
  themeColor.content = '#F3EEE3';
  document.head.append(themeColor);
});

afterEach(() => {
  cleanup();
  document.querySelector('meta[name="theme-color"]')?.remove();
  delete document.documentElement.dataset.theme;
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('theme selection', () => {
  it('switches the document theme, accessible action label, pressed state, and meta theme color', () => {
    renderThemeToggle();
    const toggle = screen.getByRole('button', { name: 'Switch to dark mode' });

    expect(toggle.getAttribute('aria-pressed')).toBe('false');
    expect(toggle.getAttribute('class')).toContain('theme-toggle');
    fireEvent.click(toggle);

    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(screen.getByRole('button', { name: 'Switch to light mode' }).getAttribute('aria-pressed')).toBe('true');
    expect(document.querySelector('meta[name="theme-color"]').content).toBe('#0D0D26');
    expect(window.localStorage.getItem('bizagist-theme')).toBe('dark');
  });

  it('uses the saved choice instead of the system preference', () => {
    window.localStorage.setItem('bizagist-theme', 'light');
    const system = setupMatchMedia(true);
    renderThemeToggle();

    expect(document.documentElement.dataset.theme).toBe('light');
    expect(screen.getByRole('button', { name: 'Switch to dark mode' }).getAttribute('aria-pressed')).toBe('false');
    expect(system.matchMedia).not.toHaveBeenCalled();
  });

  it('follows the system preference on first visit and listens for later changes', async () => {
    const system = setupMatchMedia(true);
    renderThemeToggle();
    expect(document.documentElement.dataset.theme).toBe('dark');

    system.change(false);
    await waitFor(() => expect(document.documentElement.dataset.theme).toBe('light'));
  });

  it('continues working when localStorage access fails', () => {
    setupMatchMedia(false);
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('Storage unavailable');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('Storage unavailable');
    });
    renderThemeToggle();

    expect(document.documentElement.dataset.theme).toBe('light');
    fireEvent.click(screen.getByRole('button', { name: 'Switch to dark mode' }));
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(screen.getByRole('button', { name: 'Switch to light mode' })).toBeTruthy();
  });

  it('renders the theme action in the public and admin mastheads', () => {
    const anonymousAuth = { user: null, isAdmin: false, loading: false, logout: vi.fn(), refresh: vi.fn() };
    const publicView = render(
      <ThemeProvider>
        <ToastProvider>
          <AuthContext.Provider value={anonymousAuth}>
            <MemoryRouter><Masthead /></MemoryRouter>
          </AuthContext.Provider>
        </ToastProvider>
      </ThemeProvider>,
    );
    expect(screen.getByRole('button', { name: 'Switch to dark mode' })).toBeTruthy();
    publicView.unmount();

    render(
      <ThemeProvider>
        <ToastProvider>
          <AuthContext.Provider value={{ ...anonymousAuth, user: { name: 'Editor' } }}>
            <MemoryRouter><AdminLayout /></MemoryRouter>
          </AuthContext.Provider>
        </ToastProvider>
      </ThemeProvider>,
    );
    expect(screen.getByRole('button', { name: 'Switch to dark mode' })).toBeTruthy();
  });
});
