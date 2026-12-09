export function EmptyState({ title = 'The desk is quiet for now.', children = 'Check back shortly, or browse the latest from the sports desk.' }) {
  return <section className="state-panel" aria-labelledby="empty-state-title"><p className="kicker">No stories yet</p><h2 id="empty-state-title">{title}</h2><p>{children}</p></section>;
}

export function ErrorState({ onRetry, message = "We couldn't bring this page in. Give it another try." }) {
  return <section className="state-panel error-state" role="alert"><p>{message}</p>{onRetry && <button type="button" className="button button-secondary" onClick={onRetry}>Try again</button>}</section>;
}
