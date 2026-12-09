export function FormField({ id, label, hint, error, children }) {
  return (
    <div className="form-field">
      <label htmlFor={id}>{label}</label>
      {children}
      {hint && <p className="field-hint" id={`${id}-hint`}>{hint}</p>}
      {error && <p className="field-error" id={`${id}-error`} role="alert">{error}</p>}
    </div>
  );
}

export function getFieldDescriptionIds(id, hasHint, hasError) {
  return [
    hasHint && `${id}-hint`,
    hasError && `${id}-error`,
  ].filter(Boolean).join(' ') || undefined;
}
