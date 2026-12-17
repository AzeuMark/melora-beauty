import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  CreditCard,
  LayoutDashboard,
  LogOut,
  PackageCheck,
  Printer,
  ShoppingBag,
  Truck,
} from 'lucide-react';
import {
  useLogout,
  useMyOrderDetailQuery,
  useMyOrdersQuery,
  useSessionQuery,
} from '../hooks/useQueries';
import { formatDateManila, formatPhp } from '../lib/money';
import { Button } from '../components/ui/Button';
import { ErrorState, Skeleton, StatusPill } from '../components/ui/Feedback';
import { OrderActivityLog, OrderProgressTracker } from '../components/ui/OrderTimeline';
import { DepthCardReveal, LUXURY_EASE } from '../components/ui/MotionPrimitives';
import { MeloraMonogram } from '../components/brand/MeloraLogo';

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'M';
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ''}${parts[parts.length - 1]![0] ?? ''}`.toUpperCase();
}

export function AccountPage() {
  const navigate = useNavigate();
  const { data: session } = useSessionQuery();
  const logout = useLogout();
  const [page, setPage] = useState(1);
  const [loggingOut, setLoggingOut] = useState(false);

  const user = session?.user ?? null;
  const { data: ordersRes, isLoading, isError, refetch } = useMyOrdersQuery(Boolean(user), page);

  useEffect(() => {
    document.title = 'My Account • MÉLORA Beauty';
  }, []);

  if (!user) return null;

  const orders = ordersRes?.data ?? [];
  const meta = ordersRes?.meta ?? { page: 1, limit: 12, total: 0, pages: 1 };
  const completedCount = orders.filter((o) => o.status === 'completed').length;
  const activeCount = orders.filter(
    (o) => o.status !== 'completed' && o.status !== 'cancelled',
  ).length;

  return (
    <div className="pb-20 overflow-x-clip">
      {/* Editorial Member Hero */}
      <section className="editorial-backdrop border-b border-[var(--rule)] py-12 md:py-16">
        <img src="/images/banners/skin-ritual.jpg" alt="" aria-hidden="true" className="editorial-backdrop-img" />
        <div aria-hidden="true" className="absolute inset-0 -z-10" style={{ background: 'var(--hero-scrim)' }} />

        <div className="container-melora relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: LUXURY_EASE }}
            className="glass-panel rounded-[28px] p-7 sm:p-10 flex flex-wrap items-center justify-between gap-6"
          >
            <div className="flex items-center gap-4 sm:gap-5">
              <div className="btn-primary-contrast flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[var(--ink)] font-display text-[26px] font-semibold text-[var(--ivory)] shadow-md">
                {getInitials(user.name)}
              </div>
              <div>
                <span className="label-eyebrow text-[var(--wine)]">
                  {user.role === 'admin' ? 'Administrator account' : 'Member account'}
                </span>
                <h1 className="mt-1 mb-0 text-[clamp(32px,4.5vw,48px)] leading-tight">
                  Hello, {user.name}
                </h1>
                <p className="mt-1 mb-0 text-[14px] text-[var(--ink-muted)]">{user.email}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {user.role === 'admin' && (
                <Link
                  to="/admin"
                  className="btn-primary-contrast inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[var(--ink)] px-5 text-[14px] font-medium text-[var(--ivory)] no-underline hover:bg-[var(--wine)]"
                >
                  <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                  Open Admin Workspace
                </Link>
              )}
              <Link
                to="/track"
                className="glass-pill inline-flex min-h-[44px] items-center rounded-full px-5 text-[14px] font-medium text-[var(--ink)] no-underline hover:border-[var(--ink)]"
              >
                Track an order
              </Link>
              <Button
                variant="secondary"
                size="sm"
                busy={loggingOut}
                busyLabel="Signing out…"
                onClick={async () => {
                  setLoggingOut(true);
                  await logout();
                  navigate('/', { replace: true });
                }}
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Sign out
              </Button>
            </div>
          </motion.div>
        </div>
      </section>

      <div className="container-melora pt-10 space-y-10">
        {/* Account Overview Stats */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[
            { label: 'Total orders', value: String(meta.total), icon: ShoppingBag },
            { label: 'In progress', value: String(activeCount), icon: Truck },
            { label: 'Completed', value: String(completedCount), icon: PackageCheck },
          ].map((stat, idx) => {
            const Icon = stat.icon;
            return (
              <DepthCardReveal key={stat.label} delay={idx * 0.06}>
                <div className="glass-panel rounded-[22px] p-5 sm:p-6 flex items-center justify-between gap-4">
                  <div>
                    <span className="label-eyebrow">{stat.label}</span>
                    <p className="m-0 mt-1.5 font-display text-[36px] leading-none tabular-nums text-[var(--ink)]">
                      {stat.value}
                    </p>
                  </div>
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--blush-soft)] text-[var(--wine)] border border-[var(--rule)]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                </div>
              </DepthCardReveal>
            );
          })}
        </div>

        {/* Orders List */}
        <section aria-labelledby="orders-heading" className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-3 pb-4 border-b border-[var(--rule)]">
            <div>
              <span className="label-eyebrow text-[var(--wine)]">Order history</span>
              <h2 id="orders-heading" className="m-0 mt-1 font-display text-[34px]">
                Your orders
              </h2>
            </div>
            <Link
              to="/shop"
              className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[var(--wine)] no-underline hover:underline underline-offset-4"
            >
              Shop collection
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          {isError ? (
            <ErrorState onRetry={() => void refetch()} />
          ) : isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-24 w-full rounded-[20px]" />
              <Skeleton className="h-24 w-full rounded-[20px]" />
            </div>
          ) : orders.length === 0 ? (
            <div className="glass-panel rounded-[26px] p-10 text-center space-y-4">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[var(--blush-soft)] text-[var(--wine)] border border-[var(--rule)]">
                <ShoppingBag className="h-6 w-6" aria-hidden="true" />
              </div>
              <h3 className="m-0 font-display text-[30px]">No orders yet</h3>
              <p className="m-0 text-[15px] text-[var(--ink-muted)]">
                You have not placed any orders yet. Explore our signature shades to begin.
              </p>
              <div className="pt-2">
                <Link
                  to="/shop"
                  className="btn-primary-contrast inline-flex min-h-[48px] items-center gap-2 rounded-full bg-[var(--ink)] px-7 text-[15px] font-medium text-[var(--ivory)] no-underline hover:bg-[var(--wine)]"
                >
                  Explore the collection
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-3.5">
              {orders.map((o) => (
                <Link
                  key={o.reference}
                  to={`/account/orders/${encodeURIComponent(o.reference)}`}
                  className="glass-card group flex flex-wrap items-center justify-between gap-4 rounded-[22px] p-5 sm:p-6 no-underline"
                >
                  <div className="flex items-start gap-4 min-w-0">
                    <div className="hidden sm:flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] bg-[var(--blush-soft)] text-[var(--wine)] border border-[var(--rule)]">
                      <ShoppingBag className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="m-0 font-mono text-[14px] sm:text-[15px] font-semibold text-[var(--ink)] break-all group-hover:text-[var(--wine)] transition-colors">
                        {o.reference}
                      </p>
                      <p className="m-0 mt-1 text-[13px] text-[var(--ink-muted)]">
                        {formatDateManila(o.createdAt)} · {o.itemCount} item{o.itemCount > 1 ? 's' : ''} ·{' '}
                        <span className="capitalize">{o.fulfillment}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <StatusPill status={o.status} />
                    <span className="text-[17px] font-semibold tabular-nums text-[var(--ink)]">
                      {formatPhp(o.totals.totalCentavos)}
                    </span>
                    <span className="glass-pill flex h-9 w-9 items-center justify-center rounded-full text-[var(--ink-muted)] group-hover:text-[var(--wine)] group-hover:border-[var(--wine)]">
                      <ChevronRight
                        className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </span>
                  </div>
                </Link>
              ))}

              {meta.pages > 1 && (
                <div className="flex items-center justify-center gap-3 pt-4">
                  <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                    Previous
                  </Button>
                  <span className="text-[14px] text-[var(--ink-muted)] tabular-nums">
                    Page {page} of {meta.pages}
                  </span>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={page >= meta.pages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next
                  </Button>
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export function AccountOrderDetailPage() {
  const { reference } = useParams<{ reference: string }>();
  const { data: session } = useSessionQuery();
  const { data: order, isLoading, isError, refetch } = useMyOrderDetailQuery(
    reference,
    Boolean(session?.user),
  );

  useEffect(() => {
    document.title = reference ? `Order ${reference} • MÉLORA Beauty` : 'Order Receipt • MÉLORA Beauty';
  }, [reference]);

  if (isLoading) {
    return (
      <div className="container-melora py-12 max-w-4xl space-y-4">
        <Skeleton className="h-12 w-64 rounded-[16px]" />
        <Skeleton className="h-72 w-full rounded-[24px]" />
      </div>
    );
  }

  if (isError || !order) {
    return (
      <div className="container-melora py-12 max-w-2xl">
        <ErrorState
          title="Receipt unavailable"
          message="We could not open this order receipt."
          onRetry={() => void refetch()}
        />
      </div>
    );
  }

  return (
    <div className="pb-20 overflow-x-clip">
      {/* Header Banner */}
      <section className="no-print editorial-backdrop border-b border-[var(--rule)] py-10 md:py-14">
        <img src="/images/lifestyle/ritual.jpg" alt="" aria-hidden="true" className="editorial-backdrop-img" />
        <div aria-hidden="true" className="absolute inset-0 -z-10" style={{ background: 'var(--hero-scrim)' }} />

        <div className="container-melora relative z-10 max-w-4xl">
          <div className="glass-panel rounded-[26px] p-6 sm:p-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <Link
                to="/account"
                className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--wine)] no-underline hover:underline underline-offset-4"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Back to my account
              </Link>
              <div className="mt-3">
                <span className="label-eyebrow text-[var(--wine)]">Order receipt</span>
                <h1 className="mt-1 mb-0 font-mono text-[20px] sm:text-[26px] break-all text-[var(--ink)]">
                  {order.reference}
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <StatusPill status={order.status} />
              <Button variant="secondary" size="sm" onClick={() => window.print()}>
                <Printer className="h-4 w-4" aria-hidden="true" />
                Print receipt
              </Button>
            </div>
          </div>
        </div>
      </section>

      <div className="container-melora pt-8 max-w-4xl space-y-6">
        <div className="no-print">
          <OrderProgressTracker status={order.status} fulfillment={order.fulfillment} />
        </div>

        <div className="glass-panel rounded-[28px] p-6 sm:p-10 space-y-7">
          {/* Printable brand header */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[var(--rule)]">
            <div className="flex items-center gap-3">
              <MeloraMonogram size={40} />
              <div>
                <p className="m-0 font-display text-[22px] text-[var(--ink)]">MÉLORA Beauty</p>
                <p className="m-0 font-mono text-[12px] text-[var(--ink-muted)]">{order.reference}</p>
              </div>
            </div>
            <div className="text-right text-[13px] text-[var(--ink-muted)]">
              <p className="m-0">Placed {formatDateManila(order.createdAt)}</p>
            </div>
          </div>

          {/* Metadata Tiles */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="rounded-[16px] border border-[var(--rule)] bg-[var(--ivory)] p-4">
              <span className="label-eyebrow flex items-center gap-1.5">
                <Truck className="h-3.5 w-3.5 text-[var(--wine)]" aria-hidden="true" />
                Fulfillment
              </span>
              <p className="m-0 mt-1 text-[14px] font-semibold capitalize text-[var(--ink)]">
                {order.fulfillment === 'pickup' ? 'Store pickup' : 'Standard delivery'}
              </p>
            </div>
            <div className="rounded-[16px] border border-[var(--rule)] bg-[var(--ivory)] p-4">
              <span className="label-eyebrow flex items-center gap-1.5">
                <CreditCard className="h-3.5 w-3.5 text-[var(--wine)]" aria-hidden="true" />
                Payment method
              </span>
              <p className="m-0 mt-1 text-[14px] font-semibold uppercase text-[var(--ink)]">
                {order.method}
              </p>
            </div>
          </div>

          {/* Items */}
          <div>
            <h2 className="m-0 font-display text-[24px]">Items ordered</h2>
            <ul className="mt-3 list-none p-0 m-0 divide-y divide-[var(--rule)] border-y border-[var(--rule)]">
              {order.items.map((item) => (
                <li key={item.sku} className="py-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="m-0 font-medium text-[15px] text-[var(--ink)]">{item.name}</p>
                    <p className="m-0 mt-0.5 text-[13px] text-[var(--ink-muted)]">
                      {item.brand} · {item.label} ({item.sku}) × {item.qty} @ {formatPhp(item.unitCentavos)}
                    </p>
                    {order.status === 'completed' && (
                      <Link
                        to={`/product/${item.productSlug}`}
                        className="no-print mt-1.5 inline-flex items-center gap-1 text-[13px] font-medium text-[var(--wine)] underline underline-offset-4"
                      >
                        Write a product review →
                      </Link>
                    )}
                  </div>
                  <span className="font-semibold tabular-nums text-[var(--ink)]">
                    {formatPhp(item.lineCentavos)}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {/* Totals */}
          <dl className="m-0 rounded-[20px] border border-[var(--rule)] bg-[var(--ivory)] p-5 space-y-2.5 text-[15px]">
            <div className="flex justify-between">
              <dt className="text-[var(--ink-muted)]">Subtotal</dt>
              <dd className="m-0 font-medium tabular-nums">{formatPhp(order.totals.subtotalCentavos)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[var(--ink-muted)]">
                Discount {order.voucherCode ? `(${order.voucherCode})` : ''}
              </dt>
              <dd className="m-0 font-medium tabular-nums text-[var(--success)]">
                {order.totals.discountCentavos > 0 ? `−${formatPhp(order.totals.discountCentavos)}` : '₱0'}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[var(--ink-muted)]">
                {order.fulfillment === 'pickup' ? 'Store pickup' : 'Standard delivery'}
              </dt>
              <dd className="m-0 font-medium tabular-nums">
                {order.totals.shippingCentavos === 0 ? 'Free' : formatPhp(order.totals.shippingCentavos)}
              </dd>
            </div>
            <div className="flex justify-between border-t border-[var(--rule)] pt-3.5 text-[19px] font-semibold text-[var(--ink)]">
              <dt>Order total</dt>
              <dd className="m-0 tabular-nums">{formatPhp(order.totals.totalCentavos)}</dd>
            </div>
          </dl>

          {/* Activity Timeline */}
          <div className="pt-4 border-t border-[var(--rule)]">
            <h2 className="m-0 mb-4 font-display text-[24px]">Status timeline</h2>
            <OrderActivityLog history={order.history} />
          </div>
        </div>
      </div>
    </div>
  );
}
