import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createMemoryRouter, RouterProvider, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createAdminPost,
  getAdminPost,
  updateAdminPost,
  updatePostFeatured,
  updatePostStatus,
  uploadAdminImage,
} from '../api/admin';
import { getCategories } from '../api/categories';
import { ToastProvider } from '../context/ToastContext';
import { ToastRegion } from '../components/ToastRegion';
import AdminPostEditorPage from '../pages/AdminPostEditorPage';

vi.mock('../api/admin', () => ({
  createAdminPost: vi.fn(),
  getAdminPost: vi.fn(),
  updateAdminPost: vi.fn(),
  updatePostFeatured: vi.fn(),
  updatePostStatus: vi.fn(),
  uploadAdminImage: vi.fn(),
}));

vi.mock('../api/categories', () => ({
  getCategories: vi.fn(),
}));

const category = { id: '0123456789abcdef01234567', name: 'Football', slug: 'football', group: 'sport' };

const editablePost = {
  id: 'post-1',
  title: 'Existing story',
  slug: 'existing-story',
  excerpt: 'A story excerpt.',
  category: { name: 'Football', slug: 'football', group: 'sport' },
  tags: ['npfl'],
  content: '# Existing content',
  coverImage: null,
  coverImageAlt: null,
  status: 'draft',
  featured: false,
};

function LocationText() {
  const location = useLocation();
  return <output data-testid="location">{location.pathname}</output>;
}

function renderEditor(path = '/admin/posts/new') {
  const router = createMemoryRouter([
    { path: '/admin/posts/new', element: <AdminPostEditorPage mode="create" /> },
    { path: '/admin/posts/:id/edit', element: <AdminPostEditorPage mode="edit" /> },
    { path: '/admin/posts', element: <><h1>Posts list</h1><LocationText /></> },
  ], { initialEntries: [path] });
  const view = render(
    <ToastProvider>
      <RouterProvider router={router} />
      <ToastRegion />
    </ToastProvider>,
  );
  return { router, ...view };
}

async function fillRequiredFields() {
  fireEvent.change(await screen.findByRole('textbox', { name: 'Title' }), { target: { value: 'A new story' } });
  fireEvent.change(screen.getByRole('textbox', { name: 'Excerpt' }), { target: { value: 'A concise summary.' } });
  fireEvent.change(screen.getByRole('combobox', { name: 'Category' }), { target: { value: category.id } });
  fireEvent.change(screen.getByRole('textbox', { name: 'Markdown content' }), { target: { value: '# Story body' } });
}

beforeEach(() => {
  vi.clearAllMocks();
  getCategories.mockResolvedValue([category]);
  getAdminPost.mockResolvedValue({ post: editablePost });
  createAdminPost.mockResolvedValue({ post: { id: 'post-new', slug: 'a-new-story' } });
  updateAdminPost.mockResolvedValue({ post: editablePost, slugChangedWarning: false });
  updatePostFeatured.mockResolvedValue({ post: editablePost });
  updatePostStatus.mockResolvedValue({ post: editablePost });
  uploadAdminImage.mockResolvedValue({
    url: 'https://res.cloudinary.com/bizagist/image/upload/bizagist/posts/cover.png',
    publicId: 'private-cloudinary-id',
    width: 1200,
    height: 675,
  });
});

describe('admin post editor', () => {
  it('creates a story with only allowed request fields and navigates to its edit route', async () => {
    const { router } = renderEditor();
    await fillRequiredFields();
    fireEvent.change(screen.getByRole('textbox', { name: 'Tags' }), { target: { value: 'NPFL' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add tag' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(createAdminPost).toHaveBeenCalledTimes(1));
    const body = createAdminPost.mock.calls[0][0];
    expect(body).toEqual({
      title: 'A new story',
      excerpt: 'A concise summary.',
      content: '# Story body',
      category: category.id,
      tags: ['npfl'],
      coverImage: null,
      coverImageAlt: null,
      status: 'draft',
    });
    expect(['author', 'readTimeMinutes', 'likeCount', 'viewCount', 'seeded', 'publicId'].some((key) => key in body)).toBe(false);
    await waitFor(() => expect(router.state.location.pathname).toBe('/admin/posts/post-new/edit'));
  });

  it('renders API field errors inline with an accessible description', async () => {
    createAdminPost.mockRejectedValue({
      status: 422,
      fields: [{ field: 'title', message: 'Choose a more descriptive title.' }],
    });
    renderEditor();
    await fillRequiredFields();
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    const titleError = await screen.findByText('Choose a more descriptive title.');
    expect(titleError.getAttribute('role')).toBe('alert');
    expect(screen.getByRole('textbox', { name: 'Title' }).getAttribute('aria-describedby')).toContain('admin-post-title-error');
  });

  it('limits tags to five and normalizes them to lowercase', async () => {
    renderEditor();
    const input = await screen.findByRole('textbox', { name: 'Tags' });
    for (const tag of ['One', 'Two', 'Three', 'Four', 'Five']) {
      fireEvent.change(input, { target: { value: tag } });
      fireEvent.click(screen.getByRole('button', { name: 'Add tag' }));
    }
    fireEvent.change(input, { target: { value: 'Six' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add tag' }));

    expect(screen.getAllByRole('button', { name: /^Remove / })).toHaveLength(5);
    expect(await screen.findByText('A story can have no more than 5 tags.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Remove one' })).toBeTruthy();
  });

  it('rejects an oversized image before calling the upload API', async () => {
    renderEditor();
    const file = new File([new Uint8Array(2 * 1024 * 1024 + 1)], 'large.png', { type: 'image/png' });
    fireEvent.change(await screen.findByLabelText('Choose image'), { target: { files: [file] } });

    expect(await screen.findByText('That image is larger than the 2 MB upload limit.')).toBeTruthy();
    expect(uploadAdminImage).not.toHaveBeenCalled();
  });

  it('uploads a cover, requires alt text, then includes the image URL and alt in the create body', async () => {
    renderEditor();
    const file = new File(['image'], 'cover.png', { type: 'image/png' });
    fireEvent.change(await screen.findByLabelText('Choose image'), { target: { files: [file] } });
    expect(await screen.findByRole('img', { name: 'Cover image preview' })).toBeTruthy();
    await fillRequiredFields();

    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('Add alternative text for this cover image.')).toBeTruthy();
    expect(createAdminPost).not.toHaveBeenCalled();

    fireEvent.change(screen.getByRole('textbox', { name: 'Cover image alternative text' }), { target: { value: 'Players celebrating a goal' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(createAdminPost).toHaveBeenCalledWith(expect.objectContaining({
      coverImage: 'https://res.cloudinary.com/bizagist/image/upload/bizagist/posts/cover.png',
      coverImageAlt: 'Players celebrating a goal',
    })));
    expect(uploadAdminImage.mock.calls[0][0]).toBe(file);
  });

  it('sends null cover fields when an existing image is removed', async () => {
    getAdminPost.mockResolvedValueOnce({
      post: { ...editablePost, coverImage: 'https://res.cloudinary.com/bizagist/image/upload/bizagist/posts/old.png', coverImageAlt: 'Old cover' },
    });
    renderEditor('/admin/posts/post-1/edit');
    fireEvent.click(await screen.findByRole('button', { name: 'Remove cover' }));
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(updateAdminPost).toHaveBeenCalledWith('post-1', expect.objectContaining({
      coverImage: null,
      coverImageAlt: null,
    })));
  });

  it('shows the published-slug warning and enables featuring only for published posts', async () => {
    getAdminPost.mockResolvedValue({
      post: { ...editablePost, status: 'published', featured: false },
    });
    renderEditor('/admin/posts/post-1/edit');
    expect(await screen.findByText('Changing the slug of a published story breaks existing links.')).toBeTruthy();
    const featureToggle = screen.getByRole('checkbox', { name: 'Feature this story' });
    expect(featureToggle.disabled).toBe(false);
    fireEvent.click(featureToggle);
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(updatePostFeatured).toHaveBeenCalledWith('post-1', true));
  });

  it('warns before unload and blocks internal navigation when the form is dirty', async () => {
    renderEditor();
    fireEvent.change(await screen.findByRole('textbox', { name: 'Title' }), { target: { value: 'Unsaved headline' } });
    const unloadEvent = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(unloadEvent);
    expect(unloadEvent.defaultPrevented).toBe(true);

    fireEvent.click(screen.getByRole('link', { name: 'Back to posts' }));
    expect(await screen.findByRole('alertdialog')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Leave page' }));
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Posts list' })).toBeTruthy());
  });

  it('previews Markdown without rendering raw HTML or unsafe links', async () => {
    const { container } = renderEditor();
    fireEvent.change(await screen.findByRole('textbox', { name: 'Markdown content' }), {
      target: { value: '# Preview heading\n\n<script>alert(1)</script>\n\n<div>Raw HTML</div>\n\n[unsafe](javascript:alert(1))' },
    });

    expect(screen.getByRole('heading', { name: 'Preview heading' })).toBeTruthy();
    expect(container.querySelector('.admin-markdown-preview script')).toBeNull();
    expect(container.querySelector('.admin-markdown-preview-content > div')).toBeNull();
    expect(screen.queryByRole('link', { name: 'unsafe' })).toBeNull();
  });

  it('shows the friendly missing-post state for an edit 404', async () => {
    getAdminPost.mockRejectedValue({ status: 404 });
    renderEditor('/admin/posts/missing/edit');
    expect(await screen.findByRole('heading', { name: 'This story has left the newsroom.' })).toBeTruthy();
  });
});
