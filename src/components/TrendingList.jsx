import { Link } from 'react-router-dom';

export function TrendingList({ items = [] }) {
  if (!items.length) return null;
  return (
    <aside className="trending-rail" aria-labelledby="trending-heading">
      <div className="section-heading trending-heading">
        <div><p className="kicker">Popular now</p><h2 id="trending-heading">Trending</h2></div>
      </div>
      <ol className="trending-list">
        {items.slice(0, 5).map((post) => (
          <li key={post.id || post.slug}>
            <span className="trending-number" aria-hidden="true">{String(items.indexOf(post) + 1).padStart(2, '0')}</span>
            <Link to={`/posts/${post.slug}`}>{post.title}</Link>
          </li>
        ))}
      </ol>
    </aside>
  );
}
