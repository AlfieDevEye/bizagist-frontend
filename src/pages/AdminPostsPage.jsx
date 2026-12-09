import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  deleteAdminPost,
  getAdminCategories,
  getAdminPosts,
  updatePostFeatured,
  updatePostStatus,
} from '../api/admin';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { AdminTableSkeleton } from '../components/Skeletons';
import { EmptyState, ErrorState } from '../components/StateComponents';
import { Pagination } from '../components/Pagination';
import { FormField } from '../components/FormField';
import { useToast } from '../context/ToastContext';
import { usePageMeta } from '../hooks/usePageMeta';

const DELETE_STORY_COPY = "Its likes will go with it. This can't be undone.";

function updatedDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(date);
}

function PostActions({ post, pending, onStatus, onFeatured, onDelete }) {
  return (
    <div className="admin-row-actions">
      <Link
        className="admin-action-link"
        to={`/admin/posts/${encodeURIComponent(post.id)}/edit`}
        aria-disabled={pending}
        tabIndex={pending ? -1 : undefined}
      >
        Edit
      </Link>
      <button type="button" className="admin-action-button" onClick={() => onStatus(post)} disabled={pending}>
        {post.status === 'published' ? 'Unpublish' : 'Publish'}
      </button>
      <button
        type="button"
        className="admin-action-button"
        onClick={() => onFeatured(post)}
        disabled={pending || post.status !== 'published'}
      >
        {post.featured ? 'Unfeature' : 'Feature'}
      </button>
      <button type="button" className="admin-action-button admin-delete-trigger" onClick={(event) => onDelete(post, event.currentTarget)} disabled={pending}>
        Delete
      </button>
    </div>
  );
}

function PostRow({ post, pending, onStatus, onFeatured, onDelete }) {
  const actions = (
    <PostActions post={post} pending={pending} onStatus={onStatus} onFeatured={onFeatured} onDelete={onDelete} />
  );
  return (
    <tr className="admin-post-table-row">
      <th scope="row"><Link to={`/admin/posts/${encodeURIComponent(post.id)}/edit`}>{post.title}</Link></th>
      <td>{post.category?.name || 'Uncategorised'}</td>
      <td><span className={`admin-status-badge admin-status-${post.status}`}>{post.status === 'published' ? 'PUBLISHED' : 'DRAFT'}</span></td>
      <td><span className="admin-featured-label">{post.featured ? 'FEATURED' : 'Not featured'}</span></td>
      <td>{updatedDate(post.updatedAt)}</td>
      <td>{actions}</td>
    </tr>
  );
}

function AdminPostCard({ post, pending, onStatus, onFeatured, onDelete }) {
  return (
    <article className="admin-post-card">
      <dl>
        <div><dt>Title</dt><dd><Link to={`/admin/posts/${encodeURIComponent(post.id)}/edit`}>{post.title}</Link></dd></div>
        <div><dt>Category</dt><dd>{post.category?.name || 'Uncategorised'}</dd></div>
        <div><dt>Status</dt><dd><span className={`admin-status-badge admin-status-${post.status}`}>{post.status === 'published' ? 'PUBLISHED' : 'DRAFT'}</span></dd></div>
        <div><dt>Featured</dt><dd>{post.featured ? 'FEATURED' : 'Not featured'}</dd></div>
        <div><dt>Updated</dt><dd>{updatedDate(post.updatedAt)}</dd></div>
      </dl>
      <PostActions post={post} pending={pending} onStatus={onStatus} onFeatured={onFeatured} onDelete={onDelete} />
    </article>
  );
}

export function AdminPostsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const paramsKey = searchParams.toString();
  const [posts, setPosts] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 0 });
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [pendingId, setPendingId] = useState(null);
  const [deletingPost, setDeletingPost] = useState(null);
  const [deleteTrigger, setDeleteTrigger] = useState(null);
  const { addToast } = useToast();

  usePageMeta('Posts — Bizagist Admin', 'Manage drafts and published Bizagist stories.');

  useEffect(() => {
    let active = true;
    getAdminCategories()
      .then((items) => { if (active) setCategories(items); })
      .catch((requestError) => { if (active) addToast(requestError.message || 'Categories could not be loaded.', 'urgent'); });
    return () => { active = false; };
  }, [addToast]);

  useEffect(() => {
    let active = true;
    const query = Object.fromEntries(new URLSearchParams(paramsKey));
    query.page = query.page || '1';
    query.limit = '10';
    setLoading(true);
    setError(false);
    getAdminPosts(query)
      .then((result) => {
        if (!active) return;
        setPosts(Array.isArray(result.items) ? result.items : []);
        setPagination(result.pagination || { page: Number(query.page), totalPages: 0 });
      })
      .catch(() => { if (active) setError(true); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [paramsKey, reloadKey]);

  const setFilter = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    next.delete('page');
    setSearchParams(next, { replace: true });
  };

  const changePage = (page) => {
    const next = new URLSearchParams(searchParams);
    if (page <= 1) next.delete('page');
    else next.set('page', String(page));
    setSearchParams(next);
  };

  const performAction = useCallback(async (post, action) => {
    setPendingId(post.id);
    try {
      if (action === 'status') {
        const status = post.status === 'published' ? 'draft' : 'published';
        await updatePostStatus(post.id, status);
        addToast(`Story ${status === 'published' ? 'published' : 'unpublished'}.`, 'polite');
      } else if (action === 'featured') {
        await updatePostFeatured(post.id, !post.featured);
        addToast(post.featured ? 'Story removed from featured.' : 'Story featured.', 'polite');
      } else {
        await deleteAdminPost(post.id);
        addToast('Story deleted.', 'polite');
      }
    } catch (requestError) {
      addToast(requestError.message || 'The story could not be updated.', 'urgent');
    } finally {
      setPendingId(null);
      setReloadKey((current) => current + 1);
    }
  }, [addToast]);

  const confirmDelete = async () => {
    if (!deletingPost) return;
    await performAction(deletingPost, 'delete');
    setDeletingPost(null);
  };

  const renderActions = (post, action) => {
    if (action === 'status') performAction(post, action);
    else if (action === 'featured') performAction(post, action);
  };

  return (
    <section className="admin-page">
      <p className="kicker">Bizagist Admin</p>
      <div className="admin-page-heading">
        <h1 tabIndex="-1">Posts</h1>
        <Link className="button button-primary" to="/admin/posts/new">New story</Link>
      </div>
      <div className="admin-filters" aria-label="Filter posts">
        <FormField id="admin-status-filter" label="Status">
          <select id="admin-status-filter" value={searchParams.get('status') || ''} onChange={(event) => setFilter('status', event.target.value)}>
            <option value="">All statuses</option>
            <option value="draft">Draft</option>
            <option value="published">Published</option>
          </select>
        </FormField>
        <FormField id="admin-category-filter" label="Category">
          <select id="admin-category-filter" value={searchParams.get('category') || ''} onChange={(event) => setFilter('category', event.target.value)}>
            <option value="">All categories</option>
            {categories.map((category) => <option value={category.slug} key={category.id || category.slug}>{category.name}</option>)}
          </select>
        </FormField>
        <FormField id="admin-featured-filter" label="Featured">
          <select id="admin-featured-filter" value={searchParams.get('featured') || ''} onChange={(event) => setFilter('featured', event.target.value)}>
            <option value="">All stories</option>
            <option value="true">Featured</option>
            <option value="false">Not featured</option>
          </select>
        </FormField>
        <FormField id="admin-search-filter" label="Search stories">
          <input
            id="admin-search-filter"
            type="search"
            value={searchParams.get('q') || ''}
            onChange={(event) => setFilter('q', event.target.value)}
          />
        </FormField>
      </div>

      {loading ? <AdminTableSkeleton /> : error ? <ErrorState onRetry={() => setReloadKey((current) => current + 1)} /> : posts.length === 0 ? (
        <EmptyState title="No stories match these filters." />
      ) : (
        <>
          <div className="admin-post-table-wrap">
            <table className="admin-post-table">
              <caption className="visually-hidden">Stories in the admin desk</caption>
              <thead><tr><th scope="col">Title</th><th scope="col">Category</th><th scope="col">Status</th><th scope="col">Featured</th><th scope="col">Updated</th><th scope="col">Actions</th></tr></thead>
              <tbody>
                {posts.map((post) => (
                  <PostRow
                    key={post.id}
                    post={post}
                    pending={pendingId === post.id}
                    onStatus={(item) => renderActions(item, 'status')}
                    onFeatured={(item) => renderActions(item, 'featured')}
                    onDelete={(item, trigger) => { setDeletingPost(item); setDeleteTrigger(trigger); }}
                  />
                ))}
              </tbody>
            </table>
          </div>
          <div className="admin-post-cards">
            {posts.map((post) => (
              <AdminPostCard
                key={post.id}
                post={post}
                pending={pendingId === post.id}
                onStatus={(item) => renderActions(item, 'status')}
                onFeatured={(item) => renderActions(item, 'featured')}
                onDelete={(item, trigger) => { setDeletingPost(item); setDeleteTrigger(trigger); }}
              />
            ))}
          </div>
          <Pagination
            page={pagination.page || 1}
            totalPages={pagination.totalPages || 0}
            onPageChange={changePage}
            label="Admin post pages"
          />
        </>
      )}

      {deletingPost && (
        <ConfirmDialog
          title="Delete this story for good?"
          description={DELETE_STORY_COPY}
          confirmLabel="Delete story"
          busy={pendingId === deletingPost.id}
          returnFocus={deleteTrigger}
          onCancel={() => { setDeletingPost(null); setDeleteTrigger(null); }}
          onConfirm={confirmDelete}
        />
      )}
    </section>
  );
}
