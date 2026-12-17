import { AlertCircle, CheckCircle2, Info, RefreshCw, X } from 'lucide-react';
import { useToastStore } from '../../stores/useToastStore';
import { Button } from './Button';

export function ToastViewport() {
  const { toasts, dismiss } = useToastStore();

  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="no-print fixed bottom-5 right-5 z-[70] flex w-[min(380px,calc(100vw-32px))] flex-col gap-2.5 pointer-events-none"
    >
      {toasts.map((t) => {
        const toneClasses =
          t.tone === 'error'
            ? 'border-[var(--error)] bg-[var(--error-bg)] text-[var(--error)]'
            : t.tone === 'success'
              ? 'border-[var(--success)] bg-[var(--success-bg)] text-[var(--success)]'
              : 'border-[var(--rule-strong)] bg-[var(--paper)] text-[var(--ink)]';
        return (
          <div
            key={t.id}
            role={t.tone === 'error' ? 'alert' : 'status'}
            className={`pointer-events-auto flex items-start gap-3 rounded-[14px] border px-4 py-3.5 shadow-lg ${toneClasses}`}
          >
            {t.tone === 'error' ? (
              <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
            ) : t.tone === 'success' ? (
              <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
            ) : (
              <Info className="h-5 w-5 shrink-0 mt-0.5 text-[var(--wine)]" aria-hidden="true" />
            )}
            <div className="flex-1 text-[14px] leading-snug">
              <p className="m-0">{t.message}</p>
              {t.actionLabel && t.onAction && (
                <button
                  type="button"
                  onClick={() => {
                    t.onAction?.();
                    dismiss(t.id);
                  }}
                  className="mt-1.5 text-[13px] font-semibold underline underline-offset-4 cursor-pointer"
                >
                  {t.actionLabel}
                </button>
              )}
            </div>
            <button
              type="button"
              aria-label="Dismiss notification"
              onClick={() => dismiss(t.id)}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full hover:bg-black/5 cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

export function Skeleton({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-[12px] bg-[var(--blush-soft)] ${className}`}
    />
  );
}

export function ErrorState({
  title = 'We couldn’t reach the shop.',
  message = 'We couldn’t reach the shop. Your bag is still here. Try again.',
  onRetry,
}: {
  title?: string;
  message?: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="mx-auto my-10 max-w-lg rounded-[20px] border border-[var(--rule-strong)] bg-[var(--paper)] p-8 text-center"
    >
      <AlertCircle className="mx-auto h-9 w-9 text-[var(--error)]" aria-hidden="true" />
      <h2 className="mt-4 font-display text-[30px] text-[var(--ink)]">{title}</h2>
      <p className="mt-2 text-[15px] text-[var(--ink-muted)]">{message}</p>
      {onRetry && (
        <div className="mt-6">
          <Button onClick={onRetry}>
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Try again
          </Button>
        </div>
      )}
    </div>
  );
}

export function StatusPill({ status }: { status: string }) {
  const styles: Record<string, string> = {
    placed: 'bg-[var(--pill-amber-bg)] text-[var(--pill-amber-text)] border-[var(--pill-amber-border)]',
    confirmed: 'bg-[var(--pill-violet-bg)] text-[var(--pill-violet-text)] border-[var(--pill-violet-border)]',
    dispatched: 'bg-[var(--pill-sky-bg)] text-[var(--pill-sky-text)] border-[var(--pill-sky-border)]',
    ready: 'bg-[var(--pill-sky-bg)] text-[var(--pill-sky-text)] border-[var(--pill-sky-border)]',
    completed: 'bg-[var(--success-bg)] text-[var(--success)] border-[var(--success-border)]',
    approved: 'bg-[var(--success-bg)] text-[var(--success)] border-[var(--success-border)]',
    resolved: 'bg-[var(--success-bg)] text-[var(--success)] border-[var(--success-border)]',
    active: 'bg-[var(--success-bg)] text-[var(--success)] border-[var(--success-border)]',
    cancelled: 'bg-[var(--error-bg)] text-[var(--error)] border-[var(--error-border)]',
    rejected: 'bg-[var(--error-bg)] text-[var(--error)] border-[var(--error-border)]',
    archived: 'bg-[var(--pill-neutral-bg)] text-[var(--pill-neutral-text)] border-[var(--pill-neutral-border)]',
    pending: 'bg-[var(--pill-amber-bg)] text-[var(--pill-amber-text)] border-[var(--pill-amber-border)]',
    open: 'bg-[var(--pill-amber-bg)] text-[var(--pill-amber-text)] border-[var(--pill-amber-border)]',
  };
  const cls = styles[status.toLowerCase()] ?? 'bg-[var(--blush-soft)] text-[var(--ink)] border-[var(--rule-strong)]';
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[12px] font-medium capitalize tracking-wide whitespace-nowrap ${cls}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
      {status}
    </span>
  );
}
