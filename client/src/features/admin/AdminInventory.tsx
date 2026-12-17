import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { apiRequest, ApiClientError } from '../../lib/api';
import { Button } from '../../components/ui/Button';
import { InputField } from '../../components/ui/Field';
import { CheckboxField } from '../../components/ui/Checkbox';
import { Modal } from '../../components/ui/Dialog';
import { ErrorState, Skeleton } from '../../components/ui/Feedback';
import { useToastStore } from '../../stores/useToastStore';

interface InventoryRow {
  productSlug: string;
  productName: string;
  productActive: boolean;
  sku: string;
  label: string;
  hex: string | null;
  stock: number;
  active: boolean;
  productVersion: number;
}

export function AdminInventory() {
  const qc = useQueryClient();
  const pushToast = useToastStore((s) => s.push);

  const [lowOnly, setLowOnly] = useState(false);
  const [q, setQ] = useState('');
  const [selected, setSelected] = useState<InventoryRow | null>(null);
  const [nextStock, setNextStock] = useState('0');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const qs = new URLSearchParams();
  if (lowOnly) qs.set('lowOnly', 'true');
  if (q.trim()) qs.set('q', q.trim());

  const { data: rows = [], isLoading, isError, refetch } = useQuery({
    queryKey: ['admin', 'inventory', lowOnly, q],
    queryFn: async () => (await apiRequest<InventoryRow[]>(`/admin/inventory?${qs}`)).data,
  });

  async function handleAdjust(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) return;
    setBusy(true);
    setError(null);
    try {
      await apiRequest(`/admin/inventory/${encodeURIComponent(selected.sku)}`, {
        method: 'PATCH',
        body: {
          stock: Number(nextStock),
          version: selected.productVersion,
          reason: reason.trim(),
        },
      });
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['admin', 'inventory'] }),
        qc.invalidateQueries({ queryKey: ['admin', 'metrics'] }),
        qc.invalidateQueries({ queryKey: ['admin', 'metrics-badges'] }),
        qc.invalidateQueries({ queryKey: ['products'] }),
        qc.invalidateQueries({ queryKey: ['product', selected.productSlug] }),
      ]);
      pushToast({ tone: 'success', message: `Updated ${selected.sku} stock to ${nextStock}.` });
      setSelected(null);
      setReason('');
    } catch (err) {
      if (err instanceof ApiClientError && err.code === 'VERSION_CONFLICT') {
        await refetch();
      }
      setError(err instanceof ApiClientError ? err.message : 'Unable to adjust stock.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="glass-panel rounded-[24px] p-6 sm:p-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="label-eyebrow text-[var(--wine)]">Stock control</span>
          <h1 className="m-0 mt-1 text-[34px] sm:text-[42px]">Inventory by SKU</h1>
          <p className="m-0 mt-1 text-[14px] text-[var(--ink-muted)]">
            Every stock adjustment records an audit entry with optimistic version checking.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Filter SKUs"
              placeholder="Search product, SKU, or shade…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className="min-h-[44px] w-full rounded-full border border-[var(--rule-strong)] bg-[var(--ivory)] pl-10 pr-4 text-[14px] text-[var(--ink)]"
            />
          </div>
          <CheckboxField label="Low stock only (≤5)" checked={lowOnly} onChange={setLowOnly} />
        </div>
      </div>

      {isError ? (
        <ErrorState onRetry={() => void refetch()} />
      ) : isLoading ? (
        <Skeleton className="h-64 w-full rounded-[24px]" />
      ) : rows.length === 0 ? (
        <div className="glass-panel rounded-[24px] p-10 text-center text-[15px] text-[var(--ink-muted)]">
          No SKUs match these filters.
        </div>
      ) : (
        <div className="glass-panel rounded-[24px] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-[14px]">
              <thead>
                <tr className="border-b border-[var(--rule)] bg-[var(--ivory)]/80 text-left text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-muted)]">
                  <th className="px-5 py-3.5">Product &amp; Shade</th>
                  <th className="px-4 py-3.5">SKU</th>
                  <th className="px-4 py-3.5 text-right">Stock</th>
                  <th className="px-5 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--rule)]">
                {rows.map((row) => (
                  <tr key={row.sku} className="hover:bg-[var(--blush-soft)]/35 transition-colors">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        {row.hex ? (
                          <span
                            className="h-5 w-5 rounded-full border border-black/15 shrink-0"
                            style={{ backgroundColor: row.hex }}
                          />
                        ) : (
                          <span className="h-5 w-5 rounded-full border border-[var(--rule-strong)] bg-[var(--ivory)] shrink-0" />
                        )}
                        <div>
                          <p className="m-0 font-medium text-[var(--ink)]">{row.productName}</p>
                          <p className="m-0 text-[12px] text-[var(--ink-muted)]">{row.label}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-[12px] text-[var(--ink-muted)]">
                      {row.sku}
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <span
                        className={`inline-flex rounded-full px-3 py-1 text-[12px] font-semibold tabular-nums ${
                          row.stock === 0
                            ? 'bg-[var(--error-bg)] text-[var(--error)]'
                            : row.stock <= 5
                              ? 'bg-[var(--blush-soft)] text-[var(--wine)] border border-[var(--rule)]'
                              : 'bg-[var(--success-bg)] text-[var(--success)]'
                        }`}
                      >
                        {row.stock} units
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          setSelected(row);
                          setNextStock(String(row.stock));
                          setReason('');
                          setError(null);
                        }}
                      >
                        Adjust
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={Boolean(selected)}
        onOpenChange={(o) => !o && setSelected(null)}
        title={selected ? `Adjust stock • ${selected.sku}` : 'Adjust stock'}
        maxWidthClass="max-w-[460px]"
      >
        {selected && (
          <form onSubmit={(e) => void handleAdjust(e)} className="space-y-4">
            <p className="m-0 text-[14px] text-[var(--ink-muted)]">
              {selected.productName} ({selected.label}) — current stock: <strong>{selected.stock}</strong>
            </p>
            <InputField
              label="New stock quantity"
              type="number"
              min={0}
              max={99999}
              required
              value={nextStock}
              onChange={(e) => setNextStock(e.target.value)}
            />
            <InputField
              label="Adjustment reason"
              required
              minLength={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Monthly inventory restock"
            />
            {error && (
              <p role="alert" className="m-0 text-[13px] text-[var(--error)]">
                {error}
              </p>
            )}
            <div className="flex justify-end gap-3 pt-2">
              <Button variant="secondary" onClick={() => setSelected(null)}>
                Cancel
              </Button>
              <Button type="submit" busy={busy} busyLabel="Updating…">
                Save stock
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
