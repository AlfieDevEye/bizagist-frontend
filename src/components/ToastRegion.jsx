import { useEffect, useState } from 'react';
import { useToast } from '../context/ToastContext';

const TOAST_DURATION = 5000;

export function ToastRegion() {
  const { toasts, dismissToast } = useToast();
  const polite = toasts.filter((toast) => toast.priority !== 'urgent');
  const urgent = toasts.filter((toast) => toast.priority === 'urgent');

  return (
    <div className="toast-stack" aria-label="Notifications">
      <div className="toast-region" aria-live="polite" aria-atomic="false">
        {polite.map((toast) => <Toast key={toast.id} toast={toast} dismiss={dismissToast} />)}
      </div>
      <div className="toast-region" aria-live="assertive" aria-atomic="false">
        {urgent.map((toast) => <Toast key={toast.id} toast={toast} dismiss={dismissToast} />)}
      </div>
    </div>
  );
}

function Toast({ toast, dismiss }) {
  const [pointerInside, setPointerInside] = useState(false);
  const [focusInside, setFocusInside] = useState(false);

  useEffect(() => {
    if (pointerInside || focusInside) return undefined;
    const timerId = window.setTimeout(() => dismiss(toast.id), TOAST_DURATION);
    return () => window.clearTimeout(timerId);
  }, [dismiss, focusInside, pointerInside, toast.id]);

  return (
    <div
      className={`toast-message toast-${toast.priority}`}
      role={toast.priority === 'urgent' ? 'alert' : 'status'}
      onPointerEnter={() => setPointerInside(true)}
      onPointerLeave={() => setPointerInside(false)}
      onFocusCapture={() => setFocusInside(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocusInside(false);
      }}
    >
      <p>{toast.message}</p>
      <button type="button" className="toast-close" aria-label="Dismiss notification" onClick={() => dismiss(toast.id)}>×</button>
    </div>
  );
}
