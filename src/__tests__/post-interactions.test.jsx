import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createComment, deleteComment, getComments, getPost } from '../api/posts';
import { CommentsSection } from '../components/CommentsSection';
import { LoginPage } from '../pages/LoginPage';
import { PostPage } from '../pages/PostPage';
import { RegisterPage } from '../pages/RegisterPage';
import { AuthContext } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import { ToastRegion } from '../components/ToastRegion';

vi.mock('../api/posts', () => ({
  createComment: vi.fn(),
  deleteComment: vi.fn(),
  getComments: vi.fn(),
  getPost: vi.fn(),
  getCategoryPosts: vi.fn(),
  getPosts: vi.fn(),
  likePost: vi.fn(),
  unlikePost: vi.fn(),
}));

const story = (overrides = {}) => ({
  id: 'post-id',
  slug: 'test-story',
  title: 'A story to share',
  excerpt: 'A useful story summary.',
  content: 'The plain article text.',
  author: { name: 'Editor' },
  category: { name: 'Football', slug: 'football', group: 'sport' },
  tags: [],
  coverImage: null,
  coverImageAlt: null,
  publishedAt: '2026-12-01T10:00:00.000Z',
  readTimeMinutes: 5,
  likeCount: 3,
  likedByMe: false,
  commentCount: 2,
  ...overrides,
});

function LocationText() {
  const location = useLocation();
  return (
    <output
      data-testid="location"
      data-notice={location.state?.notice || ''}
      data-state={location.state ? JSON.stringify(location.state) : ''}
    >
      {location.pathname}{location.search}{location.hash}
    </output>
  );
}

function renderPost({ user = null, path = '/posts/test-story', post = story() } = {}) {
  getPost.mockResolvedValue({ post, related: [] });
  return render(
    <ToastProvider>
      <AuthContext.Provider value={{ user, loading: false, refresh: vi.fn(), logout: vi.fn() }}>
        <MemoryRouter initialEntries={[path]}>
          <Routes>
            <Route path="/posts/:slug" element={<PostPage />} />
            <Route path="/login" element={<LoginPage />} />
          </Routes>
          <LocationText />
        </MemoryRouter>
      </AuthContext.Provider>
      <ToastRegion />
    </ToastProvider>,
  );
}

function renderComments({ user = { name: 'Reader', role: 'reader' }, count = 2 } = {}) {
  const onCountChange = vi.fn();
  render(
    <ToastProvider>
      <AuthContext.Provider value={{ user }}>
        <MemoryRouter initialEntries={['/posts/test-story']}>
          <Routes>
            <Route path="/posts/:slug" element={<CommentsSection postId="post-id" commentCount={count} onCountChange={onCountChange} />} />
            <Route path="/login" element={<LoginPage />} />
          </Routes>
          <LocationText />
        </MemoryRouter>
      </AuthContext.Provider>
      <ToastRegion />
    </ToastProvider>,
  );
  return { onCountChange };
}

const comment = (overrides = {}) => ({
  id: 'comment-1',
  body: 'A reader comment',
  createdAt: '2026-12-07T10:00:00.000Z',
  author: { name: 'Reader Name' },
  canDelete: false,
  ...overrides,
});

beforeEach(() => {
  vi.clearAllMocks();
  getComments.mockResolvedValue({ items: [], pagination: { page: 1, totalPages: 1 } });
});

afterEach(() => {
  delete window.navigator.share;
  delete window.navigator.clipboard;
});

describe('post actions', () => {
  it('renders the action bar between the cover and article body', async () => {
    const { container } = renderPost();
    await screen.findByRole('heading', { name: 'A story to share' });
    const article = container.querySelector('.post-shell');
    const children = [...article.children];
    expect(children.indexOf(article.querySelector('.post-actions'))).toBe(children.indexOf(article.querySelector('.article-body')) - 1);
    expect(children.indexOf(article.querySelector('.post-actions'))).toBe(children.indexOf(article.querySelector('.post-cover')) + 1);
    expect(screen.getByRole('button', { name: 'Like this story' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Comment on this story' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Share this story' })).toBeTruthy();
  });

  it.each(['Like this story', 'Comment on this story'])('routes a logged-out %s click with a one-time notice', async (name) => {
    renderPost();
    fireEvent.click(await screen.findByRole('button', { name }));
    expect(screen.getByTestId('location').textContent).toBe('/login?returnTo=%2Fposts%2Ftest-story');
    expect(await screen.findByText('Kindly login to like and comment on this post.')).toBeTruthy();
    expect(screen.getByTestId('location').dataset.state).toBe('');
  });

  it('shows and clears the login notice once on login and registration', async () => {
    for (const [path, Page, heading] of [
      ['/login', LoginPage, 'Sign in'],
      ['/register', RegisterPage, 'Create an account'],
    ]) {
      const { unmount } = render(
        <ToastProvider>
          <AuthContext.Provider value={{ user: null, loading: false, refresh: vi.fn(), logout: vi.fn() }}>
            <MemoryRouter initialEntries={[{ pathname: path, state: { notice: 'login-required' } }]}>
              <Routes>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
              </Routes>
              <LocationText />
            </MemoryRouter>
          </AuthContext.Provider>
          <ToastRegion />
        </ToastProvider>,
      );
      expect(await screen.findByRole('heading', { name: heading })).toBeTruthy();
      expect(await screen.findByText('Kindly login to like and comment on this post.')).toBeTruthy();
      await waitFor(() => expect(screen.getByTestId('location').dataset.state).toBe(''));
      expect(screen.getAllByText('Kindly login to like and comment on this post.')).toHaveLength(1);
      unmount();
    }
  });

  it('uses the native share sheet when available and opens the menu otherwise', async () => {
    const nativeShare = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(window.navigator, 'share', { configurable: true, value: nativeShare });
    const { unmount } = renderPost();
    fireEvent.click(await screen.findByRole('button', { name: 'Share this story' }));
    expect(nativeShare).toHaveBeenCalledWith({
      title: 'A story to share',
      text: 'A useful story summary.',
      url: `${window.location.origin}/posts/test-story`,
    });
    expect(screen.queryByRole('menu')).toBeNull();

    unmount();
    delete window.navigator.share;
    renderPost();
    fireEvent.click(await screen.findByRole('button', { name: 'Share this story' }));
    expect(await screen.findByRole('menu')).toBeTruthy();
    const shareButton = screen.getByRole('button', { name: 'Share this story' });
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('menu')).toBeNull();
    expect(document.activeElement).toBe(shareButton);
  });

  it('encodes share URLs and copies the post link with a toast', async () => {
    const slug = 'football & updates';
    const post = story({ slug });
    renderPost({ path: '/posts/football%20%26%20updates', post });
    fireEvent.click(await screen.findByRole('button', { name: 'Share this story' }));
    const menu = await screen.findByRole('menu');
    const xLink = screen.getByRole('menuitem', { name: 'X' });
    const xUrl = new URL(xLink.href);
    expect(xUrl.searchParams.get('url')).toBe(`${window.location.origin}/posts/${encodeURIComponent(slug)}`);
    expect(xUrl.searchParams.get('text')).toBe(post.excerpt);
    expect(new URL(screen.getByRole('menuitem', { name: 'Facebook' }).href).searchParams.get('u')).toBe(`${window.location.origin}/posts/${encodeURIComponent(slug)}`);
    expect(new URL(screen.getByRole('menuitem', { name: 'WhatsApp' }).href).searchParams.get('text')).toContain(`${window.location.origin}/posts/${encodeURIComponent(slug)}`);

    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(window.navigator, 'clipboard', { configurable: true, value: { writeText } });
    fireEvent.click(screen.getByRole('menuitem', { name: 'Copy link' }));
    expect(writeText).toHaveBeenCalledWith(`${window.location.origin}/posts/${encodeURIComponent(slug)}`);
    expect(await screen.findByText('Link copied')).toBeTruthy();
    expect(menu.isConnected).toBe(false);
  });

  it('announces when clipboard access is blocked', async () => {
    Object.defineProperty(window.navigator, 'clipboard', {
      configurable: true,
      value: { writeText: vi.fn().mockRejectedValue(new Error('blocked')) },
    });
    renderPost();
    fireEvent.click(await screen.findByRole('button', { name: 'Share this story' }));
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Copy link' }));
    expect(await screen.findByText('Unable to copy the link. Copy it from your browser address bar.')).toBeTruthy();
  });

  it('scrolls to and focuses the comment form for a signed-in reader', async () => {
    const { container } = renderPost({ user: { name: 'Reader', role: 'reader' } });
    await screen.findByRole('heading', { name: /Comments/ });
    const section = container.querySelector('#comments');
    section.scrollIntoView = vi.fn();
    fireEvent.click(await screen.findByRole('button', { name: 'Comment on this story' }));
    expect(document.activeElement).toBe(screen.getByLabelText('Your comment'));
    expect(section.scrollIntoView).toHaveBeenCalledOnce();
  });
});

describe('comments', () => {
  it('validates the maximum length and disables the submit button while pending', async () => {
    let finishCreate;
    createComment.mockImplementation(() => new Promise((resolve) => { finishCreate = resolve; }));
    renderComments();
    const textarea = await screen.findByLabelText('Your comment');
    const submit = screen.getByRole('button', { name: 'Post comment' });
    expect(submit.disabled).toBe(true);
    fireEvent.change(textarea, { target: { value: 'x'.repeat(1001) } });
    expect(screen.getByText('1001/1000')).toBeTruthy();
    expect(screen.getByText('Comments must be 1000 characters or fewer.')).toBeTruthy();
    expect(submit.disabled).toBe(true);

    fireEvent.change(textarea, { target: { value: 'A useful comment' } });
    fireEvent.click(submit);
    expect(screen.getByRole('button', { name: 'Posting…' }).disabled).toBe(true);
    finishCreate({ comment: comment({ id: 'comment-new', body: 'A useful comment' }), commentCount: 3 });
    expect(await screen.findByText('A useful comment')).toBeTruthy();
  });

  it('shows a 429 message and inserts a successful comment at the top', async () => {
    createComment.mockRejectedValueOnce({ status: 429 });
    const { container } = renderPost({ user: { name: 'Reader', role: 'reader' } });
    const textarea = await screen.findByLabelText('Your comment');
    fireEvent.change(textarea, { target: { value: 'Rate limited' } });
    fireEvent.click(screen.getByRole('button', { name: 'Post comment' }));
    expect(await screen.findByText('Too many comments, try again in a minute.')).toBeTruthy();

    createComment.mockResolvedValueOnce({ comment: comment({ id: 'newest', body: 'A new comment' }), commentCount: 3 });
    fireEvent.change(textarea, { target: { value: 'A new comment' } });
    fireEvent.click(screen.getByRole('button', { name: 'Post comment' }));
    expect(await screen.findByText('A new comment')).toBeTruthy();
    expect(screen.getByText('Reader Name')).toBeTruthy();
    expect(container.querySelector('.post-action-item:nth-child(2) .post-action-label').textContent).toContain('3');
    expect(textarea.value).toBe('');
  });

  it('renders comment bodies as plain text and shows delete only when allowed, after confirmation', async () => {
    getComments.mockResolvedValue({
      items: [
        comment({ id: 'allowed', canDelete: true, body: '<script>alert(1)</script>' }),
        comment({ id: 'not-allowed', canDelete: false, body: 'Another comment' }),
      ],
      pagination: { page: 1, totalPages: 1 },
    });
    deleteComment.mockResolvedValue({ commentCount: 1 });
    renderComments();
    expect(await screen.findByText('<script>alert(1)</script>')).toBeTruthy();
    expect(document.querySelector('.comment-body script')).toBeNull();
    const deleteButton = screen.getByRole('button', { name: 'Delete' });
    expect(screen.getAllByRole('button', { name: 'Delete' })).toHaveLength(1);
    fireEvent.click(deleteButton);
    expect(await screen.findByRole('alertdialog')).toBeTruthy();
    expect(deleteComment).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Delete comment' }));
    await waitFor(() => expect(deleteComment).toHaveBeenCalledWith('allowed'));
    await waitFor(() => expect(screen.queryByText('<script>alert(1)</script>')).toBeNull());
  });

  it('appends comments from the next page', async () => {
    getComments
      .mockResolvedValueOnce({ items: [comment({ id: 'first', body: 'First page' })], pagination: { page: 1, totalPages: 2 } })
      .mockResolvedValueOnce({ items: [comment({ id: 'second', body: 'Second page' })], pagination: { page: 2, totalPages: 2 } });
    renderComments();
    expect(await screen.findByText('First page')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Load more' }));
    expect(await screen.findByText('Second page')).toBeTruthy();
    expect(screen.getByText('First page')).toBeTruthy();
  });

  it('links signed-out readers to login with a comment return hash and notice', async () => {
    renderComments({ user: null });
    fireEvent.click(await screen.findByRole('link', { name: 'Sign in to comment' }));
    expect(screen.getByTestId('location').textContent).toBe('/login?returnTo=%2Fposts%2Ftest-story%23comments');
    expect(await screen.findByText('Kindly login to like and comment on this post.')).toBeTruthy();
  });
});
