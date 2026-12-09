import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getPosts } from '../api/posts';
import { CompactStory } from '../components/StoryCards';
import { EmptyState, ErrorState } from '../components/StateComponents';
import { FeedSkeleton } from '../components/Skeletons';
import { Pagination } from '../components/Pagination';
import { useAsync } from '../hooks/useAsync';
import { usePageMeta } from '../hooks/usePageMeta';

function validPage(value) {
  const parsed = Number.parseInt(value || '1', 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : 1;
}

export function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get('q')?.trim() || '';
  const page = validPage(searchParams.get('page'));
  const [input, setInput] = useState(query);
  const request = useAsync(
    () => query ? getPosts({ q: query, page, limit: 10 }) : Promise.resolve(null),
    [query, page],
  );

  useEffect(() => setInput(query), [query]);
  usePageMeta('Search — Bizagist', 'Search sports stories and analysis from Bizagist.');

  const submitSearch = (event) => {
    event.preventDefault();
    const nextParams = new URLSearchParams(searchParams);
    const nextQuery = input.trim();
    if (nextQuery) nextParams.set('q', nextQuery);
    else nextParams.delete('q');
    nextParams.delete('page');
    setSearchParams(nextParams);
  };

  const changePage = (nextPage) => {
    const nextParams = new URLSearchParams(searchParams);
    if (nextPage === 1) nextParams.delete('page');
    else nextParams.set('page', String(nextPage));
    setSearchParams(nextParams);
  };

  return (
    <section className="search-shell">
      <p className="kicker">The archive</p>
      <h1 tabIndex="-1">Search Bizagist</h1>
      <form className="editorial-search-form" role="search" onSubmit={submitSearch}>
        <label htmlFor="search-query">Search stories</label>
        <div className="editorial-search-controls">
          <input
            id="search-query"
            name="q"
            type="search"
            value={input}
            onChange={(event) => setInput(event.target.value)}
          />
          <button type="submit" className="button button-primary">Search</button>
        </div>
      </form>

      {!query ? (
        <p className="page-intro search-prompt">Try a team, league, player, or topic.</p>
      ) : request.loading ? (
        <div aria-busy="true"><FeedSkeleton /></div>
      ) : request.error ? (
        <ErrorState onRetry={request.retry} />
      ) : request.data?.items?.length ? (
        <>
          <div className="section-heading search-results-heading">
            <div><p className="kicker">Search results</p><h2>Stories matching “{query}”</h2></div>
            <span className="section-rule" />
          </div>
          <div className="latest-list">
            {request.data.items.map((post) => <CompactStory key={post.id || post.slug} post={post} />)}
          </div>
          <Pagination
            page={request.data.pagination.page}
            totalPages={request.data.pagination.totalPages}
            onPageChange={changePage}
            label="Search results pages"
          />
        </>
      ) : (
        <EmptyState title="No match for that search.">
          Try a team, league, player, or a shorter phrase.
        </EmptyState>
      )}
    </section>
  );
}
