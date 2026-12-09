import { AdminCategoriesPage } from './AdminCategoriesPage';
import { AdminPostsPage } from './AdminPostsPage';

export default function AdminPages({ page }) {
  if (page === 'posts') return <AdminPostsPage />;
  return <AdminCategoriesPage />;
}
