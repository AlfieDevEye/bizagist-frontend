import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createAdminCategory,
  deleteAdminCategory,
  deleteAdminPost,
  getAdminCategories,
  getAdminPosts,
  updateAdminCategory,
  updatePostFeatured,
  updatePostStatus,
} from '../api/admin';
import { AuthContext } from '../context/AuthContext';
import { ThemeProvider } from '../context/ThemeContext';
import { ToastProvider } from '../context/ToastContext';
import { ToastRegion } from '../components/ToastRegion';
import { AdminCategoriesPage } from '../pages/AdminCategoriesPage';
import { AdminPostsPage } from '../pages/AdminPostsPage';
import { AdminLayout } from '../layouts/AdminLayout';

vi.mock('../api/admin', () => ({
  createAdminCategory: vi.fn(),
  deleteAdminCategory: vi.fn(),
  deleteAdminPost: vi.fn(),
  getAdminCategories: vi.fn(),
  getAdminPosts: vi.fn(),
  updateAdminCategory: vi.fn(),
  updatePostFeatured: vi.fn(),
  updatePostStatus: vi.fn(),
}));

const draftPost = {
  id: 'draft-1',
  title: 'A draft story',
  category: { name: 'Football', slug: 'football' },
  status: 'draft',
  featured: false,
  updatedAt: '2026-12-01T10:00:00.000Z',
};

const category = {
  id: 'category-1',
  name: 'Football',
  slug: 'football',
  group: 'sport',
  description: 'Stories from the football desk.',
};

function LocationText() {
  const location = useLocation();
  return <output data-testid="location">{location.pathname}{location.search}</output>;
}

function renderAdmin(element, path = '/admin/posts', authValue = null) {
  return render(
    <ThemeProvider>
      <ToastProvider>
        {authValue ? (
          <AuthContext.Provider value={authValue}>
            <MemoryRouter initialEntries={[path]}>
              {element}
              <LocationText />
            </MemoryRouter>
          </AuthContext.Provider>
        ) : (
          <MemoryRouter initialEntries={[path]}>
            {element}
            <LocationText />
          </MemoryRouter>
        )}
        <ToastRegion />
      </ToastProvider>
    </ThemeProvider>,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  getAdminPosts.mockResolvedValue({
    items: [draftPost],
    pagination: { page: 1, limit: 10, total: 1, totalPages: 1 },
  });
  getAdminCategories.mockResolvedValue([category]);
  updatePostStatus.mockResolvedValue({ post: { ...draftPost, status: 'published' } });
  updatePostFeatured.mockResolvedValue({ post: { ...draftPost, featured: true } });
  deleteAdminPost.mockResolvedValue(undefined);
  createAdminCategory.mockResolvedValue({ category });
  updateAdminCategory.mockResolvedValue({ category });
  deleteAdminCategory.mockResolvedValue(undefined);
});

describe('admin post desk', () => {
  it('renders the post list with status and featured text', async () => {
    renderAdmin(<AdminPostsPage />);
    expect(await screen.findAllByRole('link', { name: 'A draft story' })).toHaveLength(2);
    expect(screen.getAllByText('DRAFT')).toHaveLength(2);
    expect(screen.getAllByText('Not featured')).toHaveLength(3);
    expect(screen.getByRole('columnheader', { name: 'Updated' })).toBeTruthy();
  });

  it('updates filters in the URL', async () => {
    renderAdmin(<AdminPostsPage />);
    await screen.findAllByRole('link', { name: 'A draft story' });

    fireEvent.change(screen.getByRole('combobox', { name: 'Status' }), { target: { value: 'draft' } });
    await waitFor(() => expect(screen.getByTestId('location').textContent).toBe('/admin/posts?status=draft'));
    fireEvent.change(screen.getByRole('combobox', { name: 'Category' }), { target: { value: 'football' } });
    await waitFor(() => expect(screen.getByTestId('location').textContent).toBe('/admin/posts?status=draft&category=football'));
    fireEvent.change(screen.getByRole('searchbox', { name: 'Search stories' }), { target: { value: 'cup final' } });
    await waitFor(() => expect(screen.getByTestId('location').textContent).toContain('q=cup+final'));
    await waitFor(() => expect(getAdminPosts).toHaveBeenLastCalledWith(expect.objectContaining({
      status: 'draft',
      category: 'football',
      q: 'cup final',
    })));
  });

  it('publishes a draft and disables featuring for drafts', async () => {
    renderAdmin(<AdminPostsPage />);
    await screen.findAllByRole('link', { name: 'A draft story' });
    expect(screen.getAllByRole('button', { name: 'Feature' }).every((button) => button.disabled)).toBe(true);
    fireEvent.click(screen.getAllByRole('button', { name: 'Publish' })[0]);
    await waitFor(() => expect(updatePostStatus).toHaveBeenCalledWith('draft-1', 'published'));
    expect(await screen.findByText('Story published.')).toBeTruthy();
  });

  it('requires confirmation before deleting and Escape cancels without deleting', async () => {
    renderAdmin(<AdminPostsPage />);
    await screen.findAllByRole('link', { name: 'A draft story' });
    const deleteTrigger = screen.getAllByRole('button', { name: 'Delete' })[0];
    fireEvent.click(deleteTrigger);
    expect(screen.getByRole('alertdialog')).toBeTruthy();
    expect(screen.getByText("Its likes will go with it. This can't be undone.")).toBeTruthy();
    fireEvent.keyDown(document, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
    expect(deleteAdminPost).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(deleteTrigger);
  });
});

describe('admin category desk', () => {
  it('shows the Backend conflict message when category deletion returns 409', async () => {
    deleteAdminCategory.mockRejectedValue({
      status: 409,
      message: 'Category has posts and cannot be deleted.',
    });
    renderAdmin(<AdminCategoriesPage />, '/admin/categories');
    fireEvent.click(await screen.findByRole('button', { name: 'Delete' }));
    fireEvent.click(screen.getByRole('button', { name: 'Delete category' }));
    await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('Category has posts and cannot be deleted.'));
  });

  it('shows a duplicate category name as an inline field error', async () => {
    createAdminCategory.mockRejectedValue({
      status: 409,
      message: 'A category with this name already exists.',
    });
    renderAdmin(<AdminCategoriesPage />, '/admin/categories');
    fireEvent.change(await screen.findByRole('textbox', { name: 'Category name' }), { target: { value: 'Football' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add category' }));
    expect(await screen.findByText('A category with this name already exists.')).toBeTruthy();
    expect(screen.getByRole('textbox', { name: 'Category name' }).getAttribute('aria-invalid')).toBe('true');
  });
});

describe('admin shell', () => {
  it('includes the admin navigation and signs out to the public site', async () => {
    const logout = vi.fn().mockResolvedValue(null);
    renderAdmin(<AdminLayout />, '/admin/posts', {
      user: { name: 'Editor' },
      isAdmin: true,
      loading: false,
      logout,
    });
    expect(screen.getByRole('link', { name: 'Bizagist Admin' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Posts' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Categories' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'New story' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    await waitFor(() => expect(logout).toHaveBeenCalled());
    await waitFor(() => expect(screen.getByTestId('location').textContent).toBe('/'));
  });
});
