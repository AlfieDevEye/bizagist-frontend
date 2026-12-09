import { useEffect, useRef } from 'react';

const FOCUSABLE = 'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function ConfirmDialog({
  kicker = 'Confirm deletion',
  title,
  description,
  confirmLabel = 'Delete',
  busy = false,
  returnFocus,
  onCancel,
  onConfirm,
}) {
  const dialogRef = useRef(null);
  const callbacksRef = useRef({ onCancel, onConfirm, busy });
  const returnFocusRef = useRef(returnFocus);
  callbacksRef.current = { onCancel, onConfirm, busy };
  returnFocusRef.current = returnFocus;

  useEffect(() => {
    const previousFocus = document.activeElement;
    const dialog = dialogRef.current;
    const cancelButton = dialog?.querySelector('[data-dialog-cancel]');
    (cancelButton || dialog)?.focus();

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        if (!callbacksRef.current.busy) callbacksRef.current.onCancel();
        return;
      }
      if (event.key !== 'Tab') return;

      const focusable = [...dialog.querySelectorAll(FOCUSABLE)];
      if (focusable.length === 0) {
        event.preventDefault();
        dialog.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !dialog.contains(document.activeElement))) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      const focusTarget = returnFocusRef.current || previousFocus;
      if (focusTarget?.isConnected) focusTarget.focus();
      else document.querySelector('main h1')?.focus();
    };
  }, []);

  return (
    <div className="confirm-dialog-backdrop">
      <section
        className="confirm-dialog"
        ref={dialogRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        aria-describedby="confirm-dialog-description"
        tabIndex="-1"
      >
        <p className="kicker">{kicker}</p>
        <h2 id="confirm-dialog-title">{title}</h2>
        <p id="confirm-dialog-description">{description}</p>
        <div className="confirm-dialog-actions">
          <button type="button" className="button button-secondary" data-dialog-cancel onClick={onCancel} disabled={busy}>Cancel</button>
          <button type="button" className="button button-danger" onClick={onConfirm} disabled={busy}>{busy ? 'Deleting…' : confirmLabel}</button>
        </div>
      </section>
    </div>
  );
}
