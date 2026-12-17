import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { apiRequest, ApiClientError, type OrderReceipt } from '../../lib/api';
import { formatDateManila, formatPhp } from '../../lib/money';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Dialog';
import { InputField } from '../../components/ui/Field';
import { ErrorState, Skeleton, StatusPill } from '../../components/ui/Feedback';
import { OrderActivityLog, OrderProgressTracker } from '../../components/ui/OrderTimeline';
import { useToastStore } from '../../stores/useToastStore';

interface OrderSummaryRow {
  reference: string;
  status: OrderReceipt['status'];
  fulfillment: 'delivery' | 'pickup';
  method: 'cod' | 'gcash' | 'card';
  itemCount: number;
  totals: OrderReceipt['totals'];
  version: number;
  allowedNextStatuses: string[];
  createdAt: string;
  updatedAt: string;
}

const ORDER_STATUSES = ['', 'placed', 'confirmed', 'dispatched', 'ready', 'completed', 'cancelled'] as const;

export function AdminOrders() {
  const qc = useQueryClient();
  const pushToast = useToastStore((s) => s.push);

  const [statusFilter, setStatusFilter] = useState('');
  const [q, setQ] = useState('');
  const [selectedRef, setSelectedRef] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [busyStatus, setBusyStatus] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const qs = new URLSearchParams({ limit: '30' });
  if (statusFilter) qs.set('status', statusFilter);
  if (q.trim()) qs.set('q', q.trim());

  const { data: listRes, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin', 'orders', statusFilter, q],
    queryFn: async () => apiRequest<OrderSummaryRow[]>(`/admin/orders?${qs}`),
  });

  const { data: detail, refetch: refetchDetail } = useQuery({
    queryKey: ['admin', 'order-detail', selectedRef],
    queryFn: async () =>
      (await apiRequest<OrderReceipt>(`/admin/orders/${encodeURIComponent(selectedRef!)}`)).data,
    enabled: Boolean(selectedRef),
  });

  async function applyTransition(nextStatus: string, reason?: string) {
    if (!detail) return;
    setBusyStatus(true);
    setActionError(null);
    try {
      await apiRequest(`/admin/orders/${encodeURIComponent(detail.reference)}/status`, {
        method: 'PATCH',
        body: {
          status: nextStatus,
          version: detail.version ?? 0,
          ...(reason ? { reason } : {}),
        },
      });
      setConfirmCancel(false);
      setCancelReason('');
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['admin', 'orders'] }),
        qc.invalidateQueries({ queryKey: ['admin', 'metrics'] }),
        qc.invalidateQueries({ queryKey: ['admin', 'metrics-badges'] }),
        qc.invalidateQueries({ queryKey: ['admin', 'inventory'] }),
        refetchDetail(),
      ]);
      pushToast({ tone: 'success', message: `Order ${detail.reference} moved to ${nextStatus}.` });
    } catch (err) {
      setActionError(err instanceof ApiClientError ? err.message : 'Unable to update order status.');
    } finally {
      setBusyStatus(false);
    }
  }

  const orders = listRes?.data ?? [];

  return (
    <div className="space-y-6">
      <div className="glass-panel rounded-[24px] p-6 sm:p-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="label-eyebrow text-[var(--wine)]">Order management</span>
          <h1 className="m-0 mt-1 text-[34px] sm:text-[42px]">Orders</h1>
          <p className="m-0 mt-1 text-[14px] text-[var(--ink-muted)]">
            Inspect full order details, advance fulfillment statuses, or cancel with automatic stock restoration.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search
            className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Filter orders by reference or SKU"
            placeholder="Search reference or SKU…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="min-h-[44px] w-full rounded-full border border-[var(--rule-strong)] bg-[var(--ivory)] pl-10 pr-4 text-[14px] text-[var(--ink)]"
          />
        </div>
      </div>

      {/* Status Filter Pills */}
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by order status">
        {ORDER_STATUSES.map((s) => {
          const active = statusFilter === s;
          return (
            <button
              key={s || 'all'}
              type="button"
              aria-pressed={active}
              onClick={() => setStatusFilter(s)}
              className={`min-h-[38px] rounded-full border px-4 text-[13px] font-medium capitalize cursor-pointer transition-all ${
                active
                  ? 'btn-primary-contrast border-[var(--ink)] bg-[var(--ink)] text-[var(--ivory)] shadow-sm'
                  : 'border-[var(--rule-strong)] bg-[var(--paper)]/80 text-[var(--ink)] hover:border-[var(--ink)]'
              }`}
            >
              {s || 'All statuses'}
            </button>
          );
        })}
      </div>

      {isError ? (
        <ErrorState onRetry={() => void refetch()} />
      ) : isLoading ? (
        <Skeleton className="h-56 w-full rounded-[24px]" />
      ) : orders.length === 0 ? (
        <div className="glass-panel rounded-[24px] p-10 text-center text-[15px] text-[var(--ink-muted)]">
          No orders match these filters.
        </div>
      ) : (
        <div className="glass-panel rounded-[24px] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-[14px]">
              <thead>
                <tr className="border-b border-[var(--rule)] bg-[var(--ivory)]/80 text-left text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-muted)]">
                  <th className="px-5 py-3.5">Order Reference</th>
                  <th className="px-4 py-3.5">Date</th>
                  <th className="px-4 py-3.5">Fulfillment</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Total</th>
                  <th className="px-5 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--rule)]">
                {orders.map((o) => (
                  <tr key={o.reference} className="hover:bg-[var(--blush-soft)]/35 transition-colors">
                    <td className="px-5 py-4">
                      <p className="m-0 font-mono text-[13px] font-semibold text-[var(--ink)]">
                        {o.reference}
                      </p>
                      <p className="m-0 mt-0.5 text-[12px] text-[var(--ink-muted)]">
                        {o.itemCount} unit{o.itemCount > 1 ? 's' : ''} · {o.method.toUpperCase()}
                      </p>
                    </td>
                    <td className="px-4 py-4 text-[13px] text-[var(--ink-muted)] whitespace-nowrap">
                      {formatDateManila(o.createdAt)}
                    </td>
                    <td className="px-4 py-4 capitalize text-[13px] text-[var(--ink)]">
                      {o.fulfillment}
                    </td>
                    <td className="px-4 py-4">
                      <StatusPill status={o.status} />
                    </td>
                    <td className="px-4 py-4 text-right font-semibold tabular-nums text-[var(--ink)] whitespace-nowrap">
                      {formatPhp(o.totals.totalCentavos)}
                    </td>
                    <td className="px-5 py-4 text-right whitespace-nowrap">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          setSelectedRef(o.reference);
                          setConfirmCancel(false);
                          setActionError(null);
                        }}
                      >
                        Open details
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Order Detail & Transition Modal */}
      <Modal
        open={Boolean(selectedRef)}
        onOpenChange={(o) => {
          if (!o) {
            setSelectedRef(null);
            setConfirmCancel(false);
          }
        }}
        title={detail ? `Order ${detail.reference}` : 'Order details'}
      >
        {!detail ? (
          <Skeleton className="h-48 w-full rounded-[16px]" />
        ) : (
          <div className="space-y-5 text-[14px]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rule)] pb-4">
              <StatusPill status={detail.status} />
              <span className="text-[12px] text-[var(--ink-muted)]">
                Rev. {detail.version} · {formatDateManila(detail.createdAt)}
              </span>
            </div>

            <OrderProgressTracker status={detail.status} fulfillment={detail.fulfillment} />

            {detail.customer && (
              <div className="rounded-[16px] bg-[var(--ivory)] border border-[var(--rule)] p-4">
                <span className="label-eyebrow text-[var(--wine)]">Customer contact</span>
                <p className="m-0 mt-1 font-medium text-[var(--ink)]">{detail.customer.name}</p>
                <p className="m-0 text-[13px] text-[var(--ink-muted)]">
                  {detail.customer.email} · {detail.customer.mobile}
                </p>
                {detail.address && (
                  <p className="m-0 mt-1.5 text-[13px] text-[var(--ink-muted)]">
                    {[
                      detail.address.street,
                      detail.address.barangay,
                      detail.address.city,
                      detail.address.province,
                      detail.address.region,
                      detail.address.postalCode,
                    ]
                      .filter(Boolean)
                      .join(', ')}
                  </p>
                )}
              </div>
            )}

            <div>
              <span className="label-eyebrow">Line items</span>
              <ul className="mt-2 list-none p-0 m-0 divide-y divide-[var(--rule)] border-y border-[var(--rule)]">
                {detail.items.map((i) => (
                  <li key={i.sku} className="py-2.5 flex justify-between gap-3">
                    <span>
                      <strong>{i.name}</strong> — {i.label} ({i.sku}) × {i.qty}
                    </span>
                    <span className="tabular-nums font-medium">{formatPhp(i.lineCentavos)}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-3 flex justify-between font-semibold text-[16px]">
                <span>Total ({detail.fulfillment}, {detail.method.toUpperCase()})</span>
                <span className="tabular-nums">{formatPhp(detail.totals.totalCentavos)}</span>
              </div>
            </div>

            <div>
              <span className="label-eyebrow block mb-3">Status history</span>
              <OrderActivityLog history={detail.history} />
            </div>

            {actionError && (
              <p role="alert" className="m-0 text-[var(--error)] font-medium">
                {actionError}
              </p>
            )}

            {detail.allowedNextStatuses && detail.allowedNextStatuses.length > 0 ? (
              <div className="border-t border-[var(--rule)] pt-4 space-y-3">
                <span className="label-eyebrow block">Update status</span>
                <div className="flex flex-wrap gap-2.5">
                  {detail.allowedNextStatuses
                    .filter((s) => s !== 'cancelled')
                    .map((next) => (
                      <Button
                        key={next}
                        size="sm"
                        busy={busyStatus}
                        onClick={() => void applyTransition(next)}
                      >
                        Mark as {next}
                      </Button>
                    ))}
                  {detail.allowedNextStatuses.includes('cancelled') && !confirmCancel && (
                    <Button
                      size="sm"
                      variant="danger"
                      disabled={busyStatus}
                      onClick={() => setConfirmCancel(true)}
                    >
                      Cancel order
                    </Button>
                  )}
                </div>

                {confirmCancel && (
                  <div className="rounded-[16px] border border-[var(--error)] bg-[var(--error-bg)] p-4 space-y-3">
                    <p className="m-0 font-medium text-[var(--error)]">
                      Confirm cancellation? This restores each item’s stock once and cannot be undone.
                    </p>
                    <InputField
                      label="Cancellation reason"
                      required
                      value={cancelReason}
                      onChange={(e) => setCancelReason(e.target.value)}
                      placeholder="e.g. Requested by customer"
                    />
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="danger"
                        busy={busyStatus}
                        disabled={cancelReason.trim().length < 3}
                        onClick={() => void applyTransition('cancelled', cancelReason.trim())}
                      >
                        Confirm cancel &amp; restock
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={busyStatus}
                        onClick={() => setConfirmCancel(false)}
                      >
                        Keep order
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <p className="m-0 border-t border-[var(--rule)] pt-3 text-[13px] text-[var(--ink-muted)]">
                This order is in a terminal state ({detail.status}).
              </p>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
