import { useSearchParams } from 'react-router-dom';
import { getPosts } from '../api/posts';
import { useAsync } from '../hooks/useAsync';
import { usePageMeta } from '../hooks/usePageMeta';
import { FeedSkeleton } from '../components/Skeletons';
import { EmptyState, ErrorState } from '../components/StateComponents';
import { LeadStory, SecondaryStory, CompactStory } from '../components/StoryCards';
import { TrendingList } from '../components/TrendingList';

function uniquePosts(posts = [], excluded = []) {
  const excludedIds = new Set(excluded.map((post) => post?.id || post?.slug).filter(Boolean));
  const seen = new Set();
  return posts.filter((post) => {
    const key = post?.id || post?.slug;
    if (!key || excludedIds.has(key) || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function HomePage() {
  usePageMeta(
    'Bizagist — Sports first, stories with a Nigerian point of view',
    'Sports analysis, explainers, and Nigerian news from Bizagist.',
  );

  const [searchParams, setSearchParams] = useSearchParams();
  const parsedPage = Number.parseInt(searchParams.get('page') || '1', 10);
  const page = Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  const featuredRequest = useAsync(() => getPosts({ featured: true, limit: 1 }), []);
  const latestRequest = useAsync(() => getPosts({ page, limit: 6, sort: 'latest' }), [page]);
  const trendingRequest = useAsync(() => getPosts({ sort: 'popular', limit: 5 }), []);

  const loading = featuredRequest.loading || latestRequest.loading || trendingRequest.loading;
  const failedRequest = featuredRequest.error || latestRequest.error || trendingRequest.error;

  const retry = () => {
    if (featuredRequest.error) featuredRequest.retry();
    if (latestRequest.error) latestRequest.retry();
    if (trendingRequest.error) trendingRequest.retry();
  };

  if (loading) {
    return (
      <div className="home-shell" aria-busy="true">
        <p className="kicker section-kicker">The newsroom</p>
        <h1 tabIndex="-1">Sports first. Stories that stay with you.</h1>
        <FeedSkeleton />
      </div>
    );
  }

  if (failedRequest) {
    return <ErrorState onRetry={retry} />;
  }

  const featuredItems = featuredRequest.data?.items || [];
  const latestItems = latestRequest.data?.items || [];
  const featuredPost = featuredItems[0] || latestItems[0] || null;

  if (!featuredPost) {
    return (
      <div className="home-shell">
        <p className="kicker section-kicker">The newsroom</p>
        <h1 tabIndex="-1">Sports first. Stories that stay with you.</h1>
        <EmptyState />
      </div>
    );
  }

  const secondary = uniquePosts(latestItems, [featuredPost]).slice(0, 3);
  const latestPosts = uniquePosts(latestItems, [featuredPost, ...secondary]);
  const pagination = latestRequest.data?.pagination;
  const trending = trendingRequest.data?.items || [];

  const changePage = (nextPage) => {
    const nextParams = new URLSearchParams(searchParams);
    if (nextPage === 1) nextParams.delete('page');
    else nextParams.set('page', String(nextPage));
    setSearchParams(nextParams);
  };

  return (
    <div className="home-shell">
      <p className="kicker section-kicker">The newsroom</p>
      <h1 tabIndex="-1">Sports first. Stories that stay with you.</h1>
      <p className="page-intro">A sharp Nigerian point of view on sport, culture, and the stories around them.</p>

      <section className="home-top-grid" aria-label="Top stories">
        <LeadStory post={featuredPost} />
        <TrendingList items={trending} />
      </section>

      {secondary.length > 0 && (
        <section className="shell-section" aria-labelledby="secondary-heading">
          <div className="section-heading">
            <div><p className="kicker">Across the desks</p><h2 id="secondary-heading">Secondary stories</h2></div>
            <span className="section-rule" />
          </div>
          <div className="secondary-grid">
            {secondary.map((post) => <SecondaryStory key={post.id || post.slug} post={post} />)}
          </div>
        </section>
      )}

      <section className="shell-section latest-section" aria-labelledby="latest-heading">
        <div className="section-heading">
          <div><p className="kicker">The latest</p><h2 id="latest-heading">Latest stories</h2></div>
          <span className="section-rule" />
        </div>
        {latestPosts.length > 0 ? (
          <div className="latest-list">
            {latestPosts.map((post) => <CompactStory key={post.id || post.slug} post={post} />)}
          </div>
        ) : (
          <EmptyState title="No more stories on this desk." />
        )}
        {pagination && pagination.totalPages > 1 && (
          <nav className="pagination" aria-label="Latest stories pages">
            <button type="button" className="button button-secondary" disabled={page <= 1} onClick={() => changePage(page - 1)}>
              Previous
            </button>
            <span>Page {pagination.page} of {pagination.totalPages}</span>
            <button type="button" className="button button-secondary" disabled={page >= pagination.totalPages} onClick={() => changePage(page + 1)}>
              Next
            </button>
          </nav>
        )}
      </section>
    </div>
  );
}
