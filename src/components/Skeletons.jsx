function Bars({ count = 3 }) {
  return Array.from({ length: count }, (_, index) => <span className={`skeleton-bar skeleton-bar-${index + 1}`} key={index} />);
}

export function FeedSkeleton() {
  return <div className="feed-skeleton" aria-hidden="true"><span className="skeleton-label" /><div className="feed-skeleton-grid">{[0, 1, 2].map((item) => <div className="skeleton-story" key={item}><span className="skeleton-image" /><Bars /></div>)}</div></div>;
}

export function ArticleSkeleton() {
  return <div className="article-skeleton" aria-hidden="true"><span className="skeleton-label" /><Bars count={2} /><span className="skeleton-image article-skeleton-image" /><div className="article-skeleton-copy"><Bars count={6} /></div></div>;
}

export function CommentsSkeleton() {
  return <div className="comments-skeleton" aria-hidden="true">{[0, 1, 2].map((item) => <div className="comment-skeleton-item" key={item}><span className="skeleton-bar" /><span className="skeleton-bar" /><span className="skeleton-bar" /></div>)}</div>;
}

export function AdminTableSkeleton() {
  return <div className="admin-skeleton" aria-hidden="true"><div className="admin-skeleton-head"><Bars count={6} /></div>{[0, 1, 2, 3].map((item) => <div className="admin-skeleton-row" key={item}><Bars count={6} /></div>)}</div>;
}

export function AdminEditorSkeleton() {
  return (
    <div className="admin-editor-skeleton" aria-hidden="true">
      <span className="skeleton-label" />
      <Bars count={2} />
      <span className="skeleton-image" />
      <div className="admin-editor-skeleton-fields"><Bars count={8} /></div>
    </div>
  );
}
