import { CoverFallback } from '../components/CoverFallback';
import { ErrorState, EmptyState } from '../components/StateComponents';
import { AdminTableSkeleton, ArticleSkeleton, FeedSkeleton } from '../components/Skeletons';
import { useToast } from '../context/ToastContext';
import { usePageMeta } from '../hooks/usePageMeta';

export default function DevStatesPage() {
  const { addToast } = useToast();
  usePageMeta('UI states — Bizagist development', 'Development preview of Bizagist shared interface states.');
  return <section className="dev-states"><p className="kicker">Development preview</p><h1 tabIndex="-1">Shared interface states</h1><div className="dev-grid"><div><h2>Feed</h2><FeedSkeleton /></div><div><h2>Article</h2><ArticleSkeleton /></div><div><h2>Admin table</h2><AdminTableSkeleton /></div></div><EmptyState /><ErrorState onRetry={() => addToast('Retry requested.', 'polite')} /><CoverFallback category="Football explainer" /><div className="dev-toast-buttons"><button className="button button-primary" onClick={() => addToast('Your preference has been saved.', 'polite')}>Show success toast</button><button className="button button-secondary" onClick={() => addToast("We couldn't bring this page in. Give it another try.", 'urgent')}>Show urgent error</button></div><p>Use the skip link above to jump to this main content.</p></section>;
}
