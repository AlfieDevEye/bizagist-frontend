import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthContext } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import { getCategories } from '../api/categories';
import { getCategoryPosts, getPost, getPosts } from '../api/posts';
import { CategoryPage } from '../pages/CategoryPage';
import { PostPage } from '../pages/PostPage';
import { SearchPage } from '../pages/SearchPage';

vi.mock('../api/categories', () => ({
  getCategories: vi.fn(),
}));

vi.mock('../api/posts', () => ({
  getCategoryPosts: vi.fn(),
  getComments: vi.fn().mockResolvedValue({ items: [], pagination: { page: 1, totalPages: 1 } }),
  getPost: vi.fn(),
  getPosts: vi.fn(),
}));

const story = (overrides = {}) => ({
  id: 'story-1',
  slug: 'test-story',
  title: 'A test story',
  excerpt: 'A useful story summary.',
  content: '# Story heading\n\nA paragraph with **markdown**.',
  author: { name: 'Editor Isaac' },
  category: { name: 'Football', slug: 'football', group: 'sport' },
  tags: ['npfl'],
  coverImage: null,
  coverImageAlt: null,
  publishedAt: '2026-12-01T10:00:00.000Z',
  readTimeMinutes: 5,
  likeCount: 3,
  likedByMe: false,
  ...overrides,
});

function LocationText() {
  const location = useLocation();
  return <output data-testid="location">{location.pathname}{location.search}</output>;
}

function renderPage(path, route, element) {
  return render(
    <ToastProvider>
      <AuthContext.Provider value={{ user: null }}>
        <MemoryRouter initialEntries={[path]}>
          <Routes><Route path={route} element={element} /></Routes>
          <LocationText />
        </MemoryRouter>
      </AuthContext.Provider>
    </ToastProvider>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  getCategories.mockResolvedValue([
    { name: 'Football', slug: 'football', group: 'sport', description: 'Stories from the football desk.' },
  ]);
});

describe('post page', () => {
  it('renders Markdown, related stories, and skips raw HTML and unsafe links', async () => {
    const post = story({
      content: '# Markdown heading\n\n<script>window.compromised = true</script>\n\n<div>Raw HTML</div>\n\n[unsafe link](javascript:alert(1))',
    });
    getPost.mockResolvedValue({ post, related: [story({ id: 'related-1', slug: 'related-story', title: 'A related story' })] });
    const { container } = renderPage('/posts/test-story', '/posts/:slug', <PostPage />);

    expect(await screen.findByRole('heading', { name: 'A test story' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Markdown heading' })).toBeTruthy();
    expect(container.querySelector('.article-body script')).toBeNull();
    expect(container.querySelector('.article-body div')).toBeNull();
    expect(screen.queryByRole('link', { name: 'unsafe link' })).toBeNull();
    expect(screen.getByRole('heading', { name: 'Keep reading' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'A related story' })).toBeTruthy();
    const likeButton = screen.getByRole('button', { name: /Like/ });
    expect(likeButton.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(likeButton);
    expect(screen.getByTestId('location').textContent).toBe('/login?returnTo=%2Fposts%2Ftest-story');
  });

  it('shows a friendly not-found state for a 404 response', async () => {
    getPost.mockRejectedValue({ status: 404 });
    renderPage('/posts/missing-story', '/posts/:slug', <PostPage />);
    expect(await screen.findByRole('heading', { name: 'This story has left the newsroom.' })).toBeTruthy();
  });
});

describe('category page', () => {
  it('shows the designed empty state for a category with no stories', async () => {
    getCategoryPosts.mockResolvedValue({ items: [], pagination: { page: 1, limit: 10, total: 0, totalPages: 0 } });
    renderPage('/categories/football', '/categories/:slug', <CategoryPage />);
    expect(await screen.findByRole('heading', { name: 'No stories in this section yet.' })).toBeTruthy();
  });
});

describe('search page', () => {
  it('does not request posts for an empty query', async () => {
    renderPage('/search', '/search', <SearchPage />);
    expect(await screen.findByText('Try a team, league, player, or topic.')).toBeTruthy();
    expect(getPosts).not.toHaveBeenCalled();
  });

  it('keeps the query while pagination updates the URL', async () => {
    getPosts.mockResolvedValue({
      items: [story()],
      pagination: { page: 1, limit: 10, total: 12, totalPages: 2 },
    });
    renderPage('/search?q=football', '/search', <SearchPage />);
    expect(await screen.findByRole('link', { name: 'A test story' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    await waitFor(() => expect(screen.getByTestId('location').textContent).toBe('/search?q=football&page=2'));
  });
});
