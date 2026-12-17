import { Check, Package, PackageCheck, ShoppingBag, Truck, XCircle } from 'lucide-react';
import { formatDateManila } from '../../lib/money';
import type { OrderReceipt } from '../../lib/api';

interface OrderTimelineProps {
  status: OrderReceipt['status'];
  fulfillment: 'delivery' | 'pickup';
  history?: Array<{ status: string; at: string; reason?: string | null }>;
}

export function OrderProgressTracker({ status, fulfillment }: Omit<OrderTimelineProps, 'history'>) {
  const isCancelled = status === 'cancelled';

  const steps =
    fulfillment === 'pickup'
      ? [
          { id: 'placed', label: 'Placed', icon: ShoppingBag },
          { id: 'confirmed', label: 'Confirmed', icon: Check },
          { id: 'ready', label: 'Ready for pickup', icon: Package },
          { id: 'completed', label: 'Completed', icon: PackageCheck },
        ]
      : [
          { id: 'placed', label: 'Placed', icon: ShoppingBag },
          { id: 'confirmed', label: 'Confirmed', icon: Check },
          { id: 'dispatched', label: 'Dispatched', icon: Truck },
          { id: 'completed', label: 'Completed', icon: PackageCheck },
        ];

  const activeIdx = steps.findIndex((s) => s.id === status);
  const progressIdx = activeIdx >= 0 ? activeIdx : 0;

  if (isCancelled) {
    return (
      <div className="rounded-[18px] border border-[var(--error)] bg-[var(--error-bg)] p-4 flex items-center gap-3 text-[var(--error)]">
        <XCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
        <div>
          <p className="m-0 text-[14px] font-semibold">Order cancelled</p>
          <p className="m-0 text-[13px] opacity-90">
            This order was cancelled and its reserved stock has been returned to inventory.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-[20px] border border-[var(--rule)] bg-[var(--ivory)]/75 p-5 sm:p-6">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 relative">
        {steps.map((step, idx) => {
          const Icon = step.icon;
          const reached = idx <= progressIdx;
          const current = idx === progressIdx;
          return (
            <div key={step.id} className="relative flex flex-col items-start sm:items-center sm:text-center gap-2">
              {idx < steps.length - 1 && (
                <div
                  aria-hidden="true"
                  className={`hidden sm:block absolute top-5 left-[calc(50%+24px)] right-[calc(-50%+24px)] h-[2px] rounded-full transition-colors ${
                    idx < progressIdx ? 'bg-[var(--wine)]' : 'bg-[var(--rule-strong)]'
                  }`}
                />
              )}
              <div
                className={`relative z-10 flex h-10 w-10 items-center justify-center rounded-full border transition-all ${
                  current
                    ? 'btn-primary-contrast border-[var(--wine)] bg-[var(--wine)] text-[var(--ivory)] shadow-md ring-4 ring-[var(--blush-soft)]'
                    : reached
                      ? 'btn-primary-contrast border-[var(--ink)] bg-[var(--ink)] text-[var(--ivory)]'
                      : 'border-[var(--rule-strong)] bg-[var(--paper)] text-[var(--ink-muted)]'
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <p
                  className={`m-0 text-[13px] font-medium ${
                    reached ? 'text-[var(--ink)]' : 'text-[var(--ink-muted)]'
                  }`}
                >
                  {step.label}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function OrderActivityLog({
  history,
}: {
  history: Array<{ status: string; at: string; reason?: string | null }>;
}) {
  return (
    <ol className="m-0 list-none p-0 space-y-4">
      {history.map((ev, idx) => {
        const isLatest = idx === history.length - 1;
        return (
          <li key={`${ev.status}-${idx}`} className="relative flex items-start gap-3.5 pl-1">
            <div className="flex flex-col items-center">
              <span
                className={`mt-1.5 h-2.5 w-2.5 rounded-full shrink-0 ${
                  isLatest
                    ? 'bg-[var(--wine)] ring-4 ring-[var(--blush-soft)]'
                    : 'bg-[var(--gold)]'
                }`}
              />
              {idx < history.length - 1 && (
                <span aria-hidden="true" className="mt-1 w-px flex-1 min-h-[24px] bg-[var(--rule-strong)]" />
              )}
            </div>
            <div className="pb-1">
              <p className="m-0 text-[14px] font-semibold capitalize text-[var(--ink)]">{ev.status}</p>
              <p className="m-0 text-[12px] text-[var(--ink-muted)]">{formatDateManila(ev.at)}</p>
              {ev.reason && (
                <p className="m-0 mt-1 text-[12px] text-[var(--ink-muted)] italic">Note: {ev.reason}</p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
