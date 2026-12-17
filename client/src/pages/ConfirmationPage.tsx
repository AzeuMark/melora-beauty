import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Printer,
  SearchCheck,
  ShoppingBag,
  Truck,
} from 'lucide-react';
import { useShopStore } from '../stores/useShopStore';
import { useSessionQuery } from '../hooks/useQueries';
import { formatDateManila, formatPhp } from '../lib/money';
import { Button } from '../components/ui/Button';
import { StatusPill } from '../components/ui/Feedback';
import { OrderProgressTracker } from '../components/ui/OrderTimeline';
import { LUXURY_EASE } from '../components/ui/MotionPrimitives';
import { MeloraMonogram } from '../components/brand/MeloraLogo';

export function ConfirmationPage() {
  const receipt = useShopStore((s) => s.lastReceipt);
  const openAuthDrawer = useShopStore((s) => s.openAuthDrawer);
  const { data: session } = useSessionQuery();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    document.title = 'Order Confirmed • MÉLORA Beauty';
  }, []);

  async function copyRef() {
    if (!receipt) return;
    try {
      await navigator.clipboard.writeText(receipt.reference);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // clipboard fallback ignored
    }
  }

  if (!receipt) {
    return (
      <div className="editorial-backdrop min-h-[66vh] flex items-center py-16">
        <img src="/images/banners/skin-ritual.jpg" alt="" aria-hidden="true" className="editorial-backdrop-img" />
        <div aria-hidden="true" className="absolute inset-0 -z-10" style={{ background: 'var(--hero-scrim)' }} />

        <div className="container-melora relative z-10 max-w-xl text-center">
          <div className="glass-panel rounded-[28px] p-8 sm:p-11 space-y-5">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-[var(--rule)] bg-[var(--ivory)] text-[var(--wine)]">
              <SearchCheck className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <span className="label-eyebrow text-[var(--wine)]">Receipt lookup</span>
              <h1 className="mt-2 mb-0 text-[36px] sm:text-[44px]">Looking for your receipt?</h1>
              <p className="mt-3 mb-0 text-[15px] leading-relaxed text-[var(--ink-muted)]">
                For your privacy, order receipts are not cached in browser storage after a refresh. Use your
                saved reference and email to track your order, or sign in to view your account history.
              </p>
            </div>
            <div className="pt-2 flex flex-wrap justify-center gap-3">
              <Link
                to="/track"
                className="btn-primary-contrast inline-flex min-h-[48px] items-center gap-2 rounded-full bg-[var(--ink)] px-7 text-[15px] font-medium text-[var(--ivory)] no-underline hover:bg-[var(--wine)]"
              >
                Track Order
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              {session?.user ? (
                <Link
                  to="/account"
                  className="glass-pill inline-flex min-h-[48px] items-center rounded-full px-7 text-[15px] font-medium text-[var(--ink)] no-underline hover:border-[var(--ink)]"
                >
                  My Account
                </Link>
              ) : (
                <Button variant="secondary" onClick={() => openAuthDrawer('login', '/account')}>
                  Sign in to view orders
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="pb-20 overflow-x-clip">
      {/* Celebratory Editorial Banner */}
      <section className="no-print editorial-backdrop border-b border-[var(--rule)] py-12 md:py-16">
        <img src="/images/banners/first-light.jpg" alt="" aria-hidden="true" className="editorial-backdrop-img" />
        <div aria-hidden="true" className="absolute inset-0 -z-10" style={{ background: 'var(--hero-scrim)' }} />

        <div className="container-melora relative z-10 max-w-4xl">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: LUXURY_EASE }}
            className="glass-panel rounded-[28px] p-7 sm:p-10 flex flex-wrap items-center justify-between gap-6"
          >
            <div className="flex items-start gap-4">
              <motion.div
                initial={{ scale: 0.7, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 320, damping: 22, delay: 0.1 }}
                className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[var(--success-bg)] text-[var(--success)] border border-[var(--success)]/30"
              >
                <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
              </motion.div>
              <div>
                <span className="label-eyebrow text-[var(--success)]">Order confirmed</span>
                <h1 className="mt-1 mb-0 text-[34px] sm:text-[46px] leading-tight">
                  Thank you for your order
                </h1>
                <p className="mt-2 mb-0 text-[15px] text-[var(--ink-muted)] max-w-xl">
                  Your order has been received. Save your reference below to follow every status milestone.
                </p>
              </div>
            </div>

            <StatusPill status={receipt.status} />
          </motion.div>
        </div>
      </section>

      <div className="container-melora pt-8 max-w-4xl space-y-6">
        {/* Progress Tracker */}
        <div className="no-print">
          <OrderProgressTracker status={receipt.status} fulfillment={receipt.fulfillment} />
        </div>

        {/* Printable Digital Receipt Card */}
        <div className="glass-panel rounded-[28px] p-6 sm:p-10 space-y-7">
          {/* Brand + Reference Header */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[var(--rule)]">
            <div className="flex items-center gap-3.5">
              <MeloraMonogram size={42} />
              <div>
                <span className="label-eyebrow text-[var(--wine)]">Order reference</span>
                <p className="m-0 mt-0.5 font-mono text-[16px] sm:text-[18px] font-semibold break-all text-[var(--ink)]">
                  {receipt.reference}
                </p>
              </div>
            </div>

            <div className="no-print flex flex-wrap gap-2">
              <Button variant="secondary" size="sm" onClick={() => void copyRef()}>
                {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
                {copied ? 'Copied' : 'Copy reference'}
              </Button>
              <Button variant="secondary" size="sm" onClick={() => window.print()}>
                <Printer className="h-4 w-4" aria-hidden="true" />
                Print receipt
              </Button>
            </div>
          </div>

          {/* Quick Order Metadata Tiles */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="rounded-[16px] border border-[var(--rule)] bg-[var(--ivory)] p-4">
              <span className="label-eyebrow">Placed on</span>
              <p className="m-0 mt-1 text-[14px] font-medium text-[var(--ink)]">
                {formatDateManila(receipt.createdAt)}
              </p>
            </div>
            <div className="rounded-[16px] border border-[var(--rule)] bg-[var(--ivory)] p-4">
              <span className="label-eyebrow flex items-center gap-1.5">
                <Truck className="h-3.5 w-3.5 text-[var(--wine)]" aria-hidden="true" />
                Fulfillment
              </span>
              <p className="m-0 mt-1 text-[14px] font-medium capitalize text-[var(--ink)]">
                {receipt.fulfillment === 'pickup' ? 'Store pickup' : 'Standard delivery'}
              </p>
            </div>
            <div className="rounded-[16px] border border-[var(--rule)] bg-[var(--ivory)] p-4">
              <span className="label-eyebrow flex items-center gap-1.5">
                <CreditCard className="h-3.5 w-3.5 text-[var(--wine)]" aria-hidden="true" />
                Payment method
              </span>
              <p className="m-0 mt-1 text-[14px] font-medium uppercase text-[var(--ink)]">
                {receipt.method}
              </p>
            </div>
          </div>

          {/* Line Items */}
          <div>
            <h2 className="m-0 font-display text-[26px]">Items snapshot</h2>
            <ul className="mt-3 list-none p-0 m-0 divide-y divide-[var(--rule)] border-y border-[var(--rule)]">
              {receipt.items.map((item) => (
                <li key={item.sku} className="py-4 flex items-center justify-between gap-4 text-[15px]">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[var(--blush-soft)] text-[var(--wine)]">
                      <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="m-0 font-medium text-[var(--ink)]">{item.name}</p>
                      <p className="m-0 mt-0.5 text-[13px] text-[var(--ink-muted)]">
                        {item.brand} · {item.label} ({item.sku}) × {item.qty} @ {formatPhp(item.unitCentavos)}
                      </p>
                    </div>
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
              <dd className="m-0 font-medium tabular-nums">{formatPhp(receipt.totals.subtotalCentavos)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[var(--ink-muted)]">
                Discount {receipt.voucherCode ? `(${receipt.voucherCode})` : ''}
              </dt>
              <dd className="m-0 font-medium tabular-nums text-[var(--success)]">
                {receipt.totals.discountCentavos > 0 ? `−${formatPhp(receipt.totals.discountCentavos)}` : '₱0'}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[var(--ink-muted)]">
                {receipt.fulfillment === 'pickup' ? 'Store pickup' : 'Standard delivery'}
              </dt>
              <dd className="m-0 font-medium tabular-nums">
                {receipt.totals.shippingCentavos === 0 ? 'Free' : formatPhp(receipt.totals.shippingCentavos)}
              </dd>
            </div>
            <div className="flex justify-between border-t border-[var(--rule)] pt-3.5 text-[20px] font-semibold text-[var(--ink)]">
              <dt>Order total</dt>
              <dd className="m-0 tabular-nums">{formatPhp(receipt.totals.totalCentavos)}</dd>
            </div>
          </dl>

          {/* Actions */}
          <div className="no-print flex flex-wrap items-center justify-between gap-3 pt-2">
            <Link
              to={`/track?ref=${encodeURIComponent(receipt.reference)}`}
              className="btn-primary-contrast inline-flex min-h-[48px] items-center gap-2 rounded-full bg-[var(--ink)] px-7 text-[15px] font-medium text-[var(--ivory)] no-underline hover:bg-[var(--wine)]"
            >
              Track this order
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to="/shop"
              className="glass-pill inline-flex min-h-[48px] items-center rounded-full px-7 text-[15px] font-medium text-[var(--ink)] no-underline hover:border-[var(--ink)]"
            >
              Continue browsing
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
