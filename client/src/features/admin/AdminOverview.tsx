import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { AlertTriangle, ArrowRight, Calendar, PackageCheck, ShoppingBag, TrendingUp } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { formatPhp } from '../../lib/money';
import type { AdminMetrics } from './AdminWorkspace';
import { Button } from '../../components/ui/Button';
import { ErrorState, Skeleton, StatusPill } from '../../components/ui/Feedback';

interface InventoryRow {
  productSlug: string;
  productName: string;
  sku: string;
  label: string;
  stock: number;
  productVersion: number;
}

export function AdminOverview() {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const qs = new URLSearchParams();
  if (from) qs.set('from', from);
  if (to) qs.set('to', to);

  const { data: metrics, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin', 'metrics', from, to],
    queryFn: async () =>
      (await apiRequest<AdminMetrics>(`/admin/metrics${qs.toString() ? `?${qs}` : ''}`)).data,
  });

  const { data: lowStock = [] } = useQuery({
    queryKey: ['admin', 'inventory-low'],
    queryFn: async () => (await apiRequest<InventoryRow[]>('/admin/inventory?lowOnly=true')).data,
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 w-56 rounded-[14px]" />
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          <Skeleton className="h-32 rounded-[22px]" />
          <Skeleton className="h-32 rounded-[22px]" />
          <Skeleton className="h-32 rounded-[22px]" />
          <Skeleton className="h-32 rounded-[22px]" />
        </div>
      </div>
    );
  }

  if (isError || !metrics) {
    return <ErrorState onRetry={() => void refetch()} />;
  }

  const totalOrders = Object.values(metrics.orderCounts).reduce((a, b) => a + b, 0);

  return (
    <div className="space-y-7">
      {/* Header + Date Filter */}
      <div className="glass-panel rounded-[24px] p-6 sm:p-7 flex flex-wrap items-end justify-between gap-5">
        <div>
          <span className="label-eyebrow text-[var(--wine)]">Store performance</span>
          <h1 className="m-0 mt-1 text-[34px] sm:text-[42px]">Overview</h1>
          <p className="m-0 mt-1 text-[14px] text-[var(--ink-muted)]">
            Revenue reflects <strong>completed</strong> orders in Asia/Manila local dates.
          </p>
        </div>

        <div className="flex flex-wrap items-end gap-2.5">
          <div>
            <label htmlFor="m-from" className="mb-1 flex items-center gap-1 text-[11px] font-medium uppercase tracking-wider text-[var(--ink-muted)]">
              <Calendar className="h-3 w-3" aria-hidden="true" />
              From
            </label>
            <input
              id="m-from"
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className="min-h-[42px] rounded-full border border-[var(--rule-strong)] bg-[var(--ivory)] px-4 text-[13px] text-[var(--ink)]"
            />
          </div>
          <div>
            <label htmlFor="m-to" className="mb-1 flex items-center gap-1 text-[11px] font-medium uppercase tracking-wider text-[var(--ink-muted)]">
              <Calendar className="h-3 w-3" aria-hidden="true" />
              To
            </label>
            <input
              id="m-to"
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="min-h-[42px] rounded-full border border-[var(--rule-strong)] bg-[var(--ivory)] px-4 text-[13px] text-[var(--ink)]"
            />
          </div>
          {(from || to) && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setFrom('');
                setTo('');
              }}
            >
              Reset
            </Button>
          )}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Completed revenue', value: formatPhp(metrics.completedValueCentavos), icon: TrendingUp },
          { label: 'Completed orders', value: String(metrics.orderCounts.completed ?? 0), icon: PackageCheck },
          { label: 'Total orders', value: String(totalOrders), icon: ShoppingBag },
          { label: 'Low stock SKUs (≤5)', value: String(metrics.lowStockCount), icon: AlertTriangle },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="glass-panel rounded-[22px] p-5 flex items-start justify-between gap-3 transition-transform duration-200 hover:-translate-y-0.5"
            >
              <div className="min-w-0">
                <p className="m-0 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-muted)]">
                  {card.label}
                </p>
                <p className="m-0 mt-2 font-display text-[32px] font-semibold leading-none tabular-nums text-[var(--ink)] truncate">
                  {card.value}
                </p>
              </div>
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--blush-soft)] text-[var(--wine)] border border-[var(--rule)]">
                <Icon className="h-4 w-4" aria-hidden="true" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Orders by status */}
      <section className="glass-panel rounded-[24px] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <h2 className="m-0 font-display text-[26px]">Orders by status</h2>
          <Link
            to="/admin/orders"
            className="inline-flex items-center gap-1 text-[13px] font-medium text-[var(--wine)] no-underline hover:underline underline-offset-4"
          >
            Manage orders
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-6">
          {Object.entries(metrics.orderCounts).map(([status, count]) => (
            <div
              key={status}
              className="rounded-[18px] bg-[var(--ivory)] p-4 text-center border border-[var(--rule)] flex flex-col items-center gap-2"
            >
              <StatusPill status={status} />
              <p className="m-0 font-display text-[28px] font-semibold leading-none tabular-nums text-[var(--ink)]">
                {count}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Sales Chart + Structured Table */}
      <section className="glass-panel rounded-[24px] p-6 space-y-6">
        <div>
          <h2 className="m-0 font-display text-[26px]">Completed sales by day</h2>
          <p className="m-0 mt-0.5 text-[13px] text-[var(--ink-muted)]">
            Daily revenue breakdown in Philippine Pesos (Asia/Manila).
          </p>
        </div>

        {metrics.byDay.length === 0 ? (
          <div className="rounded-[18px] border border-dashed border-[var(--rule-strong)] bg-[var(--ivory)]/50 p-8 text-center">
            <p className="m-0 text-[14px] text-[var(--ink-muted)]">
              No completed orders in this date range yet. Complete an order under Orders to populate sales charts and bestseller rankings.
            </p>
          </div>
        ) : (
          <>
            <div className="h-64 w-full" aria-hidden="true">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={metrics.byDay.map((d) => ({
                    date: d.date,
                    pesos: d.valueCentavos / 100,
                    orders: d.orders,
                  }))}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--rule)" />
                  <XAxis dataKey="date" tick={{ fontSize: 12, fill: 'var(--ink-muted)' }} stroke="var(--rule)" />
                  <YAxis tick={{ fontSize: 12, fill: 'var(--ink-muted)' }} stroke="var(--rule)" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--paper)',
                      borderColor: 'var(--rule-strong)',
                      borderRadius: '14px',
                      color: 'var(--ink)',
                    }}
                    formatter={(val: number) => formatPhp(Math.round(val * 100))}
                  />
                  <Bar dataKey="pesos" fill="var(--wine)" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="overflow-x-auto rounded-[18px] border border-[var(--rule)]">
              <table className="w-full border-collapse text-[14px]">
                <thead>
                  <tr className="border-b border-[var(--rule)] bg-[var(--ivory)]/80 text-left text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-muted)]">
                    <th className="px-4 py-3">Date (Manila)</th>
                    <th className="px-4 py-3">Completed orders</th>
                    <th className="px-4 py-3 text-right">Revenue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--rule)]">
                  {metrics.byDay.map((d) => (
                    <tr key={d.date} className="hover:bg-[var(--blush-soft)]/35 transition-colors">
                      <td className="px-4 py-3 font-medium text-[var(--ink)]">{d.date}</td>
                      <td className="px-4 py-3 tabular-nums text-[var(--ink-muted)]">{d.orders}</td>
                      <td className="px-4 py-3 text-right tabular-nums font-semibold text-[var(--ink)]">
                        {formatPhp(d.valueCentavos)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      {/* Top SKUs & Low Stock */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <section className="glass-panel rounded-[24px] overflow-hidden flex flex-col">
          <div className="p-6 pb-4">
            <h2 className="m-0 font-display text-[26px]">Top completed SKUs</h2>
          </div>
          {metrics.topSkus.length === 0 ? (
            <p className="px-6 pb-6 m-0 text-[14px] text-[var(--ink-muted)]">No completed SKU sales yet.</p>
          ) : (
            <div className="overflow-x-auto border-t border-[var(--rule)]">
              <table className="w-full border-collapse text-[13px]">
                <thead>
                  <tr className="border-b border-[var(--rule)] bg-[var(--ivory)]/80 text-left text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-muted)]">
                    <th className="px-4 py-3">SKU</th>
                    <th className="px-4 py-3">Product</th>
                    <th className="px-4 py-3 text-right">Qty</th>
                    <th className="px-4 py-3 text-right">Revenue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--rule)]">
                  {metrics.topSkus.map((t) => (
                    <tr key={t.sku} className="hover:bg-[var(--blush-soft)]/35 transition-colors">
                      <td className="px-4 py-3 font-mono text-[12px] text-[var(--wine)]">{t.sku}</td>
                      <td className="px-4 py-3">
                        <span className="font-medium text-[var(--ink)]">{t.name}</span>{' '}
                        <span className="text-[var(--ink-muted)]">({t.label})</span>
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">{t.qty}</td>
                      <td className="px-4 py-3 text-right tabular-nums font-semibold">
                        {formatPhp(t.valueCentavos)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="glass-panel rounded-[24px] overflow-hidden flex flex-col">
          <div className="p-6 pb-4 flex items-center justify-between gap-2">
            <h2 className="m-0 font-display text-[26px]">Low &amp; out-of-stock SKUs</h2>
            <Link
              to="/admin/inventory"
              className="inline-flex items-center gap-1 text-[13px] font-medium text-[var(--wine)] no-underline hover:underline underline-offset-4"
            >
              Manage stock
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
          {lowStock.length === 0 ? (
            <p className="px-6 pb-6 m-0 text-[14px] text-[var(--ink-muted)]">
              All SKUs have more than 5 units in stock.
            </p>
          ) : (
            <div className="overflow-x-auto border-t border-[var(--rule)]">
              <table className="w-full border-collapse text-[13px]">
                <thead>
                  <tr className="border-b border-[var(--rule)] bg-[var(--ivory)]/80 text-left text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--ink-muted)]">
                    <th className="px-4 py-3">Product &amp; Shade</th>
                    <th className="px-4 py-3 text-right">Stock</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--rule)]">
                  {lowStock.map((row) => (
                    <tr key={row.sku} className="hover:bg-[var(--blush-soft)]/35 transition-colors">
                      <td className="px-4 py-3">
                        <p className="m-0 font-medium text-[var(--ink)]">{row.productName}</p>
                        <p className="m-0 text-[12px] text-[var(--ink-muted)]">
                          {row.label} · <span className="font-mono">{row.sku}</span>
                        </p>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <span
                          className={`inline-flex rounded-full px-3 py-1 text-[12px] font-semibold tabular-nums ${
                            row.stock === 0
                              ? 'bg-[var(--error-bg)] text-[var(--error)]'
                              : 'bg-[var(--blush-soft)] text-[var(--wine)] border border-[var(--rule)]'
                          }`}
                        >
                          {row.stock === 0 ? 'Sold out (0)' : `${row.stock} left`}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
