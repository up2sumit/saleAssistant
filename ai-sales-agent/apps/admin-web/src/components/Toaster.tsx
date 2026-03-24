'use client';
import { useToast } from '@/hooks/useToast';

const typeStyles = {
  success: {
    bg: 'var(--color-success-bg, #f0fdf4)',
    border: 'var(--color-success-border, #bbf7d0)',
    text: 'var(--color-success, #16a34a)',
  },
  error: {
    bg: 'var(--color-danger-bg, #fef2f2)',
    border: 'var(--color-danger-border, #fecaca)',
    text: 'var(--color-danger, #dc2626)',
  },
  info: {
    bg: 'var(--color-surface)',
    border: 'var(--color-border)',
    text: 'var(--color-text-primary)',
  },
};

export function Toaster() {
  const { toasts, dismiss } = useToast();

  return (
    <div
      aria-live="polite"
      aria-label="Notifications"
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none"
    >
      {toasts.map(t => {
        const s = typeStyles[t.type];
        return (
          <div
            key={t.id}
            role="alert"
            className="flex items-start gap-3 px-4 py-3 rounded-lg shadow-lg text-sm pointer-events-auto"
            style={{ background: s.bg, border: `1px solid ${s.border}`, color: s.text }}
          >
            <span className="flex-1">{t.message}</span>
            <button
              onClick={() => dismiss(t.id)}
              aria-label="Dismiss notification"
              className="shrink-0 opacity-60 hover:opacity-100 transition-opacity"
            >
              <span aria-hidden="true">✕</span>
            </button>
          </div>
        );
      })}
    </div>
  );
}
