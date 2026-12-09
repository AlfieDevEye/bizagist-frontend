import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getPosts } from '../api/posts';

function headlineText(title = '') {
  return title.length > 60 ? `${title.slice(0, 60).trimEnd()}…` : title;
}

function TickerItems({ items, duplicate = false }) {
  return (
    <ul className={`trending-ticker-sequence${duplicate ? ' is-duplicate' : ''}`} aria-hidden={duplicate ? 'true' : undefined}>
      {items.map((post, index) => (
        <li className="trending-ticker-item" key={`${post.id || post.slug}-${index}`}>
          <Link
            to={`/posts/${encodeURIComponent(post.slug)}`}
            tabIndex={duplicate ? -1 : undefined}
            aria-label={`${post.category?.name || 'Trending'}: ${headlineText(post.title)}`}
          >
            <span className="trending-ticker-category">{post.category?.name || 'Trending'}</span>
            <span className="trending-ticker-headline">{headlineText(post.title)}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function TrendingTicker() {
  const [items, setItems] = useState([]);
  const [hovered, setHovered] = useState(false);
  const [focusWithin, setFocusWithin] = useState(false);
  const [pointerDown, setPointerDown] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(
    () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || false,
  );

  useEffect(() => {
    if (!pointerDown) return undefined;

    const releasePointer = () => setPointerDown(false);
    window.addEventListener('pointerup', releasePointer);
    window.addEventListener('pointercancel', releasePointer);
    return () => {
      window.removeEventListener('pointerup', releasePointer);
      window.removeEventListener('pointercancel', releasePointer);
    };
  }, [pointerDown]);

  useEffect(() => {
    let active = true;
    const loadTicker = async () => {
      try {
        let response = await getPosts({ sort: 'popular', limit: 8 });
        let posts = Array.isArray(response?.items) ? response.items : [];
        if (posts.length === 0) {
          response = await getPosts({ sort: 'latest', limit: 8 });
          posts = Array.isArray(response?.items) ? response.items : [];
        }
        if (active) setItems(posts.filter((post) => post?.slug && post?.title));
      } catch {
        if (active) setItems([]);
      }
    };
    loadTicker();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const mediaQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!mediaQuery) return undefined;

    const updateMotionPreference = (event) => setReducedMotion(event.matches);
    updateMotionPreference(mediaQuery);
    mediaQuery.addEventListener?.('change', updateMotionPreference);
    return () => mediaQuery.removeEventListener?.('change', updateMotionPreference);
  }, []);

  if (items.length === 0) return null;

  return (
    <section className={`trending-ticker${reducedMotion ? ' is-reduced-motion' : ''}`} role="region" aria-label="Trending news">
      <div className="page-width trending-ticker-inner">
        <div className="trending-ticker-label">
          <span>Trending News</span>
        </div>
        <div
          className={`trending-ticker-viewport${reducedMotion ? ' is-scrollable' : ''}`}
          onPointerEnter={(event) => setHovered(event.pointerType !== 'touch')}
          onPointerLeave={() => setHovered(false)}
          onPointerDown={() => setPointerDown(true)}
          onPointerUp={() => setPointerDown(false)}
          onPointerCancel={() => setPointerDown(false)}
          onFocusCapture={() => setFocusWithin(true)}
          onBlurCapture={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setFocusWithin(false);
          }}
        >
          <div
            className={[
              'trending-ticker-track',
              hovered && 'is-hovered',
              focusWithin && 'is-focus-within',
              pointerDown && 'is-pointer-down',
            ].filter(Boolean).join(' ')}
            style={{ '--ticker-duration': `${items.length * 6}s` }}
          >
            <TickerItems items={items} />
            {!reducedMotion && <TickerItems items={items} duplicate />}
          </div>
        </div>
      </div>
    </section>
  );
}
