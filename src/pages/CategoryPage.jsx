import { Link, useSearchParams, useParams } from 'react-router-dom';
import { getCategories } from '../api/categories';
import { getCategoryPosts } from '../api/posts';
import { CompactStory, LeadStory } from '../components/StoryCards';
import { EmptyState, ErrorState } from '../components/StateComponents';
import { FeedSkeleton } from '../components/Skeletons';
import { Pagination } from '../components/Pagination';
import { useAsync } from '../hooks/useAsync';
import { usePageMeta } from '../hooks/usePageMeta';

function validPage(value) {
  const parsed = Number.parseInt(value || '1', 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : 1;
}

function CategoryNotFound() {
  return (
    <section className="not-found" role="status">
      <p className="kicker">Sports desk</p>
      <h1 tabIndex="-1">Section not found.</h1>
      <p>This section has left the newsroom. Head back to the front page and pick another.</p>
      <Link to="/" className="text-link">Back to the front page</Link>
    </section>
  );
}

export function CategoryPage() {
  const { slug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const page = validPage(searchParams.get('page'));
  const request = useAsync(async () => {
    const [categories, response] = await Promise.all([
      getCategories(),
      getCategoryPosts(slug, { page, limit: 10 }),
    ]);
    const category = categories.find((item) => item.slug === slug);
    if (!category) throw Object.assign(new Error('Category not found.'), { status: 404 });
    return { category, ...response };
  }, [slug, page]);
  const category = request.data?.category;

  usePageMeta(
    `${category?.name || 'Category'} — Bizagist`,
    category?.description || `Stories and analysis from the ${category?.name || 'sports'} desk at Bizagist.`,
  );

  const changePage = (nextPage) => {
    const nextParams = new URLSearchParams(searchParams);
    if (nextPage === 1) nextParams.delete('page');
    else nextParams.set('page', String(nextPage));
    setSearchParams(nextParams);
  };

  if (request.loading) {
    return (
      <section className="category-shell" aria-busy="true">
        <h1 tabIndex="-1">Loading stories</h1>
        <FeedSkeleton />
      </section>
    );
  }
  if (request.error?.status === 404) return <CategoryNotFound />;
  if (request.error) return <ErrorState onRetry={request.retry} />;
  if (!category) return <CategoryNotFound />;

  const items = request.data.items || [];
  const [lead, ...remaining] = items;

  return (
    <section className="category-shell">
      <p className="kicker">{category.group === 'sport' ? 'Sport' : 'General'} / {category.name}</p>
      <h1 tabIndex="-1">{category.name}</h1>
      {category.description && <p className="page-intro category-description">{category.description}</p>}
      {lead ? (
        <>
          <div className="category-lead"><LeadStory post={lead} /></div>
          {remaining.length > 0 && (
            <section className="shell-section" aria-labelledby="category-latest-heading">
              <div className="section-heading">
                <div><p className="kicker">From this desk</p><h2 id="category-latest-heading">Latest stories</h2></div>
                <span className="section-rule" />
              </div>
              <div className="latest-list">
                {remaining.map((post) => <CompactStory key={post.id || post.slug} post={post} />)}
              </div>
            </section>
          )}
        </>
      ) : (
        <EmptyState title="No stories in this section yet.">
          The next one will land here.
        </EmptyState>
      )}
      <Pagination
        page={request.data.pagination?.page || page}
        totalPages={request.data.pagination?.totalPages || 0}
        onPageChange={changePage}
        label={`${category.name} pages`}
      />
    </section>
  );
}
