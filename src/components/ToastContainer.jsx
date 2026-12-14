import React from 'react';
import { X } from 'lucide-react';
import { useStore } from '../lib/store.jsx';

export function ToastContainer() {
  const { toasts, dismissToast } = useStore();

  return (
    <div className="toast-stack" aria-live="polite" aria-atomic="true">
      {toasts.map((toast) => (
        <div key={toast.id} className={`toast toast-${toast.type}`} role="status">
          <span>{toast.message}</span>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => dismissToast(toast.id)}
            aria-label="Dismiss notification"
            style={{ minWidth: 32, minHeight: 32, padding: 0 }}
          >
            <X size={15} strokeWidth={1.5} />
          </button>
        </div>
      ))}
    </div>
  );
}
