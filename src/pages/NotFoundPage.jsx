import { Link } from 'react-router-dom';
import { usePageMeta } from '../hooks/usePageMeta';

export function NotFoundPage() {
  usePageMeta('Page not found — Bizagist', 'This page is no longer in the Bizagist newsroom.');
  return <section className="not-found state-panel"><p className="kicker">404 · The newsroom</p><h1 tabIndex="-1">This story has left the newsroom.</h1><p>Head back to the front page and pick another.</p><Link to="/" className="button button-primary">Go to the front page</Link></section>;
}
