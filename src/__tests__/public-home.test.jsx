import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { HomePage } from '../pages/HomePage';
import { CoverImage } from '../components/CoverImage';
import { Masthead } from '../components/Masthead';
import { getPosts } from '../api/posts';
import { AuthContext } from '../context/AuthContext';
import { ThemeProvider } from '../context/ThemeContext';
import { ToastProvider } from '../context/ToastContext';

vi.mock('../api/posts', () => ({
  getPosts: vi.fn(),
}));

vi.mock('../api/categories', () => ({
  getCategories: vi.fn().mockResolvedValue([
    { name: 'Football', slug: 'football', group: 'sport' },
    { name: 'Nigeria', slug: 'nigeria', group: 'general' },
  ]),
}));

const post = (overrides = {}) => ({
  id: overrides.id || 'post-1',
  slug: overrides.slug || 'lead-story',
  title: overrides.title || 'Lead story headline',
  excerpt: 'A clear editorial summary.',
  coverImage: null,
  coverImageAlt: 'A sports cover',
  author: { name: 'Editor Isaac' },
  category: { name: 'Football', slug: 'football' },
  publishedAt: '2026-12-01T10:00:00.000Z',
  readTimeMinutes: 4,
  ...overrides,
});

function LocationText() {
  const location = useLocation();
  return <output data-testid="location">{location.pathname}{location.search}</output>;
}

beforeEach(() => {
  vi.clearAllMocks();
});

function renderMasthead(initialEntries = ['/']) {
  return render(
    <ThemeProvider>
      <ToastProvider>
        <AuthContext.Provider value={{ user: null, isAdmin: false, loading: false, logout: vi.fn(), refresh: vi.fn() }}>
          <MemoryRouter initialEntries={initialEntries}>
            <Masthead />
            <LocationText />
          </MemoryRouter>
        </AuthContext.Provider>
      </ToastProvider>
    </ThemeProvider>,
  );
}

function getSearchToggle() {
  return document.querySelector('.masthead-search-toggle');
}

describe('public home page', () => {
  it('shows the featured lead once and trending stories numbered', async () => {
    getPosts.mockImplementation((params) => {
      if (params.featured) return Promise.resolve({ items: [post()], pagination: { page: 1, limit: 1, total: 1, totalPages: 1 } });
      if (params.sort === 'popular') return Promise.resolve({ items: [post({ id: 'trend-1', slug: 'trend-1', title: 'First trend' }), post({ id: 'trend-2', slug: 'trend-2', title: 'Second trend' })], pagination: { page: 1, limit: 5, total: 2, totalPages: 1 } });
      return Promise.resolve({ items: [post(), post({ id: 'secondary-1', slug: 'secondary-1', title: 'Secondary story' })], pagination: { page: 1, limit: 6, total: 2, totalPages: 1 } });
    });

    render(<MemoryRouter><HomePage /></MemoryRouter>);
    expect(screen.getByText('Sports first. Stories that stay with you.')).toBeTruthy();
    expect(await screen.findByRole('heading', { name: 'Lead story headline' })).toBeTruthy();
    expect(screen.getAllByText('Lead story headline')).toHaveLength(1);
    expect(screen.getByText('01')).toBeTruthy();
    expect(screen.getByText('02')).toBeTruthy();
    const lead = document.querySelector('.lead-story');
    expect(lead.children[0].className).toContain('category-label');
    expect(lead.children[1].className).toContain('cover-image-frame');
    expect(lead.querySelector('.lead-story-copy').firstElementChild.tagName).toBe('H2');
  });

  it('renders skeleton before content', async () => {
    getPosts.mockImplementation(() => new Promise((resolve) => window.setTimeout(() => resolve({ items: [post()], pagination: { page: 1, limit: 6, total: 1, totalPages: 1 } }), 20)));
    render(<MemoryRouter><HomePage /></MemoryRouter>);
    expect(document.querySelector('.feed-skeleton')).not.toBeNull();
    expect(await screen.findByRole('heading', { name: 'Lead story headline' })).toBeTruthy();
  });

  it('shows the empty state when there are no posts', async () => {
    getPosts.mockResolvedValue({ items: [], pagination: { page: 1, limit: 6, total: 0, totalPages: 0 } });
    render(<MemoryRouter><HomePage /></MemoryRouter>);
    expect(await screen.findByRole('heading', { name: 'The desk is quiet for now.' })).toBeTruthy();
  });

  it('shows an error state and retries successfully', async () => {
    getPosts.mockRejectedValueOnce({ code: 'NETWORK_ERROR', message: 'No server.' }).mockResolvedValue({ items: [post()], pagination: { page: 1, limit: 6, total: 1, totalPages: 1 } });
    render(<MemoryRouter><HomePage /></MemoryRouter>);
    expect(await screen.findByRole('alert')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('heading', { name: 'Lead story headline' })).toBeTruthy();
  });

  it('updates the URL when latest pagination changes', async () => {
    getPosts.mockImplementation((params) => {
      if (params.featured) return Promise.resolve({ items: [], pagination: { page: 1, limit: 1, total: 0, totalPages: 0 } });
      if (params.sort === 'popular') return Promise.resolve({ items: [], pagination: { page: 1, limit: 5, total: 0, totalPages: 0 } });
      return Promise.resolve({
        items: [post({ id: `page-${params.page}-lead`, slug: `page-${params.page}-lead`, title: `Page ${params.page} story` })],
        pagination: { page: params.page, limit: 6, total: 12, totalPages: 2 },
      });
    });

    render(
      <MemoryRouter initialEntries={['/?page=1']}>
        <HomePage />
        <LocationText />
      </MemoryRouter>,
    );
    await screen.findByRole('heading', { name: 'Page 1 story' });
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    await waitFor(() => expect(screen.getByTestId('location').textContent).toBe('/?page=2'));
  });
});

describe('Masthead mobile menu', () => {
  it('starts closed, exposes its state, and closes after a category link is selected', async () => {
    renderMasthead();
    const menu = screen.getByRole('button', { name: 'Menu' });
    const navigation = document.getElementById('category-navigation');
    expect(menu.getAttribute('aria-expanded')).toBe('false');
    expect(navigation.classList.contains('is-open')).toBe(false);

    fireEvent.click(menu);
    expect(screen.getByRole('button', { name: 'Close menu' }).getAttribute('aria-expanded')).toBe('true');
    expect(navigation.classList.contains('is-open')).toBe(true);

    fireEvent.click(await screen.findByRole('link', { name: 'Football' }));
    expect(screen.getByRole('button', { name: 'Menu' }).getAttribute('aria-expanded')).toBe('false');
    expect(navigation.classList.contains('is-open')).toBe(false);
  });

  it('opens the labelled search input and moves focus to it', () => {
    renderMasthead();
    const toggle = getSearchToggle();
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(toggle.getAttribute('aria-controls')).toBe('masthead-search-form');

    fireEvent.click(toggle);
    const input = document.getElementById('masthead-search');
    expect(input.getAttribute('aria-label')).toBeNull();
    expect(input.labels[0].textContent).toBe('Search stories');
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(document.activeElement).toBe(input);
  });

  it('navigates with an encoded query and closes after submit', async () => {
    renderMasthead();
    fireEvent.click(getSearchToggle());
    fireEvent.change(document.getElementById('masthead-search'), { target: { value: 'Nigeria & Ghana' } });
    fireEvent.submit(document.getElementById('masthead-search-form'));

    await waitFor(() => expect(screen.getByTestId('location').textContent).toBe('/search?q=Nigeria%20%26%20Ghana'));
    expect(getSearchToggle().getAttribute('aria-expanded')).toBe('false');
  });

  it('does not navigate when the search input is empty or whitespace-only', () => {
    renderMasthead();
    fireEvent.click(getSearchToggle());
    const input = document.getElementById('masthead-search');
    fireEvent.change(input, { target: { value: '   ' } });
    fireEvent.submit(document.getElementById('masthead-search-form'));

    expect(screen.getByTestId('location').textContent).toBe('/');
    expect(getSearchToggle().getAttribute('aria-expanded')).toBe('true');
  });

  it('closes on Escape and returns focus to the search icon', () => {
    renderMasthead();
    const toggle = getSearchToggle();
    fireEvent.click(toggle);
    fireEvent.keyDown(document.getElementById('masthead-search'), { key: 'Escape' });

    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(toggle);
  });

  it('closes when clicking outside the search form', () => {
    renderMasthead();
    const toggle = getSearchToggle();
    fireEvent.click(toggle);
    fireEvent.click(document.body);

    expect(toggle.getAttribute('aria-expanded')).toBe('false');
  });

  it('prefills the input from the current search URL when opened', () => {
    renderMasthead(['/search?q=Arsenal%20vs%20Chelsea']);
    fireEvent.click(getSearchToggle());

    expect(document.getElementById('masthead-search').value).toBe('Arsenal vs Chelsea');
  });

  it('closes the search form after a route change', async () => {
    renderMasthead();
    const toggle = getSearchToggle();
    fireEvent.click(toggle);
    fireEvent.click(await screen.findByRole('link', { name: 'Football' }));

    await waitFor(() => expect(screen.getByTestId('location').textContent).toBe('/categories/football'));
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
  });
});

describe('CoverImage', () => {
  it('uses the fallback when no cover exists', () => {
    render(<MemoryRouter><CoverImage coverImage={null} category="Football" /></MemoryRouter>);
    expect(screen.getByRole('img', { name: 'Football story cover placeholder' })).toBeTruthy();
  });

  it('uses the fallback after an image error', () => {
    render(<CoverImage coverImage="/cover.jpg" category="Basketball" />);
    fireEvent.error(screen.getByRole('img'));
    expect(screen.getByRole('img', { name: 'Basketball story cover placeholder' })).toBeTruthy();
  });
});
