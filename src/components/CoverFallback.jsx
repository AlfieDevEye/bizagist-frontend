export function CoverFallback({ category = 'Bizagist story', className = '' }) {
  return (
    <div className={`cover-fallback ${className}`.trim()} role="img" aria-label={`${category} story cover placeholder`}>
      <span className="cover-rule" aria-hidden="true" />
      <span className="cover-kicker">{category}</span>
    </div>
  );
}
