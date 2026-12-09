export function FormField({ id, label, hint, error, children }) {
  return (
    <div className="form-field">
      <label htmlFor={id}>{label}</label>
      {children}
      {hint && <p className="field-hint" id={`${id}-hint`}>{hint}</p>}
      {error && (
        <p className="field-error">
          <svg aria-hidden="true" viewBox="0 0 16 16" focusable="false">
            <path d="M8 1.5 15 14H1L8 1.5Z" fill="none" stroke="currentColor" strokeLinejoin="round" />
            <path d="M8 5.2v4.1m0 2.1v.1" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.5" />
          </svg>
          <span id={`${id}-error`} role="alert">{error}</span>
        </p>
      )}
    </div>
  );
}

export function getFieldDescriptionIds(id, hasHint, hasError) {
  return [
    hasHint && `${id}-hint`,
    hasError && `${id}-error`,
  ].filter(Boolean).join(' ') || undefined;
}

export function FieldErrorSummary({ errors }) {
  if (!errors.length) return null;

  return (
    <div className="form-error-summary" role="alert">
      <p>Please check the following fields:</p>
      <ul>
        {errors.map(({ id, label, message }) => (
          <li key={id}>
            <a
              href={`#${id}`}
              onClick={(event) => {
                event.preventDefault();
                document.getElementById(id)?.focus();
              }}
            >
              {label}: {message}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
