import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getCategories } from '../api/categories';
import { getPosts } from '../api/posts';
import { AuthContext } from '../context/AuthContext';
import { ThemeProvider } from '../context/ThemeContext';
import { ToastProvider } from '../context/ToastContext';
import { TrendingTicker } from '../components/TrendingTicker';
import { PublicLayout } from '../layouts/PublicLayout';

vi.mock('../api/categories', () => ({ getCategories: vi.fn() }));
vi.mock('../api/posts', () => ({ getPosts: vi.fn() }));

const story = (overrides = {}) => ({
  id: 'post-1',
  slug: 'test-story',
  title: 'A popular story headline',
  category: { name: 'Football' },
  ...overrides,
});

function renderTicker() {
  return render(<MemoryRouter><TrendingTicker /></MemoryRouter>);
}

beforeEach(() => {
  vi.clearAllMocks();
  getCategories.mockResolvedValue([]);
});

afterEach(() => {
  delete window.matchMedia;
});

describe('trending ticker', () => {
  it('loads items from the popular endpoint', async () => {
    getPosts.mockResolvedValue({ items: [story()] });
    renderTicker();
    const region = await screen.findByRole('region', { name: 'Trending news' });
    expect(getPosts).toHaveBeenCalledWith({ sort: 'popular', limit: 8 });
    expect(screen.getByRole('link', { name: 'Football: A popular story headline' }).getAttribute('href')).toBe('/posts/test-story');
    expect(region.hasAttribute('aria-live')).toBe(false);
  });

  it('falls back to latest when popular returns no stories', async () => {
    getPosts
      .mockResolvedValueOnce({ items: [] })
      .mockResolvedValueOnce({ items: [story({ slug: 'latest-story', title: 'Latest story' })] });
    renderTicker();
    expect(await screen.findByRole('link', { name: 'Football: Latest story' })).toBeTruthy();
    expect(getPosts).toHaveBeenNthCalledWith(1, { sort: 'popular', limit: 8 });
    expect(getPosts).toHaveBeenNthCalledWith(2, { sort: 'latest', limit: 8 });
  });

  it('renders nothing when the popular request fails', async () => {
    getPosts.mockRejectedValue(new Error('Unavailable'));
    const { container } = renderTicker();
    await waitFor(() => expect(getPosts).toHaveBeenCalledWith({ sort: 'popular', limit: 8 }));
    await waitFor(() => expect(container.firstChild).toBeNull());
  });

  it('renders nothing when latest has no stories and truncates long headlines', async () => {
    getPosts
      .mockResolvedValueOnce({ items: [] })
      .mockResolvedValueOnce({ items: [] });
    const empty = renderTicker();
    await waitFor(() => expect(getPosts).toHaveBeenCalledTimes(2));
    expect(empty.container.firstChild).toBeNull();
    empty.unmount();

    getPosts.mockReset().mockResolvedValue({ items: [story({ title: 'x'.repeat(61) })] });
    renderTicker();
    const tickerLink = await screen.findByRole('link');
    expect(tickerLink.getAttribute('aria-label')).toBe(`Football: ${'x'.repeat(60)}…`);
    expect(document.querySelector('.trending-ticker-track').style.getPropertyValue('--ticker-duration')).toBe('6s');
  });

  it('hides the duplicate copy from assistive technology and tab order', async () => {
    getPosts.mockResolvedValue({ items: [story()] });
    const { container } = renderTicker();
    await screen.findByRole('region', { name: 'Trending news' });
    const duplicate = container.querySelector('.trending-ticker-sequence.is-duplicate');
    expect(duplicate.getAttribute('aria-hidden')).toBe('true');
    expect(duplicate.querySelector('a').getAttribute('tabindex')).toBe('-1');
  });

  it('shows only the Trending News label with no controls', async () => {
    getPosts.mockResolvedValue({ items: [story()] });
    renderTicker();
    await screen.findByRole('region', { name: 'Trending news' });
    expect(screen.getByText('Trending News')).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('pauses while the pointer hovers over the track', async () => {
    getPosts.mockResolvedValue({ items: [story()] });
    const { container } = renderTicker();
    await screen.findByRole('region', { name: 'Trending news' });
    const viewport = container.querySelector('.trending-ticker-viewport');
    const track = container.querySelector('.trending-ticker-track');

    fireEvent.pointerEnter(viewport, { pointerType: 'mouse' });
    expect(track.classList.contains('is-hovered')).toBe(true);
    fireEvent.pointerLeave(viewport);
    expect(track.classList.contains('is-hovered')).toBe(false);
  });

  it('pauses while keyboard focus is inside the track', async () => {
    getPosts.mockResolvedValue({ items: [story()] });
    const { container } = renderTicker();
    await screen.findByRole('region', { name: 'Trending news' });
    const link = screen.getByRole('link', { name: 'Football: A popular story headline' });
    const track = container.querySelector('.trending-ticker-track');

    fireEvent.focus(link);
    expect(track.classList.contains('is-focus-within')).toBe(true);
    fireEvent.blur(link, { relatedTarget: document.body });
    expect(track.classList.contains('is-focus-within')).toBe(false);
  });

  it('pauses on pointerdown and resumes on pointerup or pointercancel', async () => {
    getPosts.mockResolvedValue({ items: [story()] });
    const { container } = renderTicker();
    await screen.findByRole('region', { name: 'Trending news' });
    const viewport = container.querySelector('.trending-ticker-viewport');
    const track = container.querySelector('.trending-ticker-track');

    fireEvent.pointerDown(viewport, { pointerType: 'touch' });
    expect(track.classList.contains('is-pointer-down')).toBe(true);
    fireEvent.pointerUp(viewport);
    expect(track.classList.contains('is-pointer-down')).toBe(false);
    fireEvent.pointerDown(viewport, { pointerType: 'touch' });
    fireEvent.pointerCancel(viewport);
    expect(track.classList.contains('is-pointer-down')).toBe(false);
  });

  it('removes the duplicate and provides a static scrollable row for reduced motion', async () => {
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: vi.fn().mockReturnValue({
        matches: true,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      }),
    });
    getPosts.mockResolvedValue({ items: [story()] });
    const { container } = renderTicker();
    await screen.findByRole('region', { name: 'Trending news' });
    expect(container.querySelector('.trending-ticker.is-reduced-motion')).not.toBeNull();
    expect(container.querySelector('.trending-ticker-sequence.is-duplicate')).toBeNull();
    expect(container.querySelector('.trending-ticker-viewport.is-scrollable')).not.toBeNull();
    expect(screen.getByText('Trending News')).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('replaces the reserved match-day strip in the public layout', async () => {
    getPosts.mockResolvedValue({ items: [story()] });
    render(
      <ThemeProvider>
        <ToastProvider>
          <AuthContext.Provider value={{ user: null, isAdmin: false, loading: false, logout: vi.fn(), refresh: vi.fn() }}>
            <MemoryRouter><PublicLayout /></MemoryRouter>
          </AuthContext.Provider>
        </ToastProvider>
      </ThemeProvider>,
    );
    expect(await screen.findByRole('region', { name: 'Trending news' })).toBeTruthy();
    expect(screen.queryByText(/Match day|Reserved for a future editorial strip/i)).toBeNull();
  });
});
