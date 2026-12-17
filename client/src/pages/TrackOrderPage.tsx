import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, ArrowRight, PackageSearch, Receipt, Truck } from 'lucide-react';
import { apiRequest, ApiClientError, type TrackOrderResponse } from '../lib/api';
import { formatPhp } from '../lib/money';
import { Button } from '../components/ui/Button';
import { InputField } from '../components/ui/Field';
import { StatusPill } from '../components/ui/Feedback';
import { OrderActivityLog, OrderProgressTracker } from '../components/ui/OrderTimeline';
import { LUXURY_EASE } from '../components/ui/MotionPrimitives';
import { useSessionQuery } from '../hooks/useQueries';
import { useShopStore } from '../stores/useShopStore';

export function TrackOrderPage() {
  const [searchParams] = useSearchParams();
  const { data: session } = useSessionQuery();
  const openAuthDrawer = useShopStore((s) => s.openAuthDrawer);

  const [reference, setReference] = useState(searchParams.get('ref') ?? '');
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TrackOrderResponse | null>(null);

  useEffect(() => {
    document.title = 'Track Order • MÉLORA Beauty';
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setResult(null);
    setBusy(true);
    try {
      const res = await apiRequest<TrackOrderResponse>('/orders/track', {
        method: 'POST',
        body: { reference: reference.trim(), email: email.trim() },
      });
      setResult(res.data);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'We could not find an order matching that reference and email.',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="pb-20 overflow-x-clip">
      {/* Atmospheric Header */}
      <section className="editorial-backdrop border-b border-[var(--rule)] py-12 md:py-16">
        <img src="/images/showcase/powder.jpg" alt="" aria-hidden="true" className="editorial-backdrop-img" />
        <div aria-hidden="true" className="absolute inset-0 -z-10" style={{ background: 'var(--hero-scrim)' }} />

        <div className="container-melora max-w-4xl relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: LUXURY_EASE }}
            className="glass-panel rounded-[28px] p-7 sm:p-10 flex flex-wrap items-end justify-between gap-6"
          >
            <div>
              <span className="label-eyebrow text-[var(--wine)]">Order status</span>
              <h1 className="mt-2 mb-0 text-[clamp(36px,5vw,56px)]">Track your order</h1>
              <p className="mt-2 m-0 max-w-lg text-[15px] text-[var(--ink-muted)]">
                Enter your order reference and email address to view live status milestones and totals.
              </p>
            </div>

            {session?.user ? (
              <Link
                to="/account"
                className="glass-pill inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 text-[13px] font-medium text-[var(--ink)] no-underline hover:border-[var(--ink)]"
              >
                View all my orders
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => openAuthDrawer('login', '/account')}
                className="glass-pill inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 text-[13px] font-medium text-[var(--ink)] hover:border-[var(--ink)] cursor-pointer"
              >
                Sign in to view history
              </button>
            )}
          </motion.div>
        </div>
      </section>

      <div className="container-melora pt-10 max-w-4xl">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
          {/* Lookup Form */}
          <form
            onSubmit={(e) => void handleSubmit(e)}
            className="glass-panel lg:col-span-5 rounded-[26px] p-6 sm:p-7 space-y-5"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--blush-soft)] text-[var(--wine)] border border-[var(--rule)]">
                <PackageSearch className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <h2 className="m-0 font-display text-[24px]">Lookup details</h2>
                <p className="m-0 text-[12px] text-[var(--ink-muted)]">Instant real-time tracking</p>
              </div>
            </div>

            <InputField
              label="Order reference"
              required
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder="MLR-..."
            />
            <InputField
              label="Email used at checkout"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-[14px] border border-[var(--error)] bg-[var(--error-bg)] p-3.5 text-[13px] text-[var(--error)]"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <Button type="submit" className="w-full" busy={busy} busyLabel="Looking up…">
              Look up status
            </Button>
          </form>

          {/* Results / Empty State Panel */}
          <div className="lg:col-span-7">
            <AnimatePresence mode="wait">
              {result ? (
                <motion.section
                  key={result.reference}
                  aria-live="polite"
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.35, ease: LUXURY_EASE }}
                  className="glass-panel rounded-[26px] p-6 sm:p-8 space-y-6"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[var(--rule)]">
                    <div>
                      <span className="label-eyebrow text-[var(--wine)]">Order reference</span>
                      <p className="m-0 mt-1 font-mono text-[15px] sm:text-[16px] font-semibold break-all text-[var(--ink)]">
                        {result.reference}
                      </p>
                    </div>
                    <StatusPill status={result.status} />
                  </div>

                  {/* Visual Milestone Stepper */}
                  <OrderProgressTracker status={result.status} fulfillment={result.fulfillment} />

                  {/* Summary Metrics */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="rounded-[16px] border border-[var(--rule)] bg-[var(--ivory)] p-4">
                      <span className="label-eyebrow flex items-center gap-1.5">
                        <Truck className="h-3.5 w-3.5 text-[var(--wine)]" aria-hidden="true" />
                        Fulfillment
                      </span>
                      <p className="m-0 mt-1 text-[15px] font-semibold capitalize text-[var(--ink)]">
                        {result.fulfillment === 'pickup' ? 'Store pickup' : 'Standard delivery'}
                      </p>
                    </div>
                    <div className="rounded-[16px] border border-[var(--rule)] bg-[var(--ivory)] p-4">
                      <span className="label-eyebrow flex items-center gap-1.5">
                        <Receipt className="h-3.5 w-3.5 text-[var(--wine)]" aria-hidden="true" />
                        Order total
                      </span>
                      <p className="m-0 mt-1 text-[18px] font-semibold tabular-nums text-[var(--ink)]">
                        {formatPhp(result.totalCentavos)}
                      </p>
                    </div>
                  </div>

                  {/* Activity Log */}
                  <div className="border-t border-[var(--rule)] pt-5">
                    <h2 className="m-0 mb-4 font-display text-[24px]">Status timeline</h2>
                    <OrderActivityLog history={result.history} />
                  </div>
                </motion.section>
              ) : (
                <motion.div
                  key="track-placeholder"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="glass-panel rounded-[26px] p-8 sm:p-10 text-center space-y-4"
                >
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-[var(--rule)] bg-[var(--ivory)] text-[var(--wine)]">
                    <Truck className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <h2 className="m-0 font-display text-[28px]">Live milestone tracking</h2>
                  <p className="m-0 mx-auto max-w-md text-[14px] leading-relaxed text-[var(--ink-muted)]">
                    Your order status updates immediately as our team confirms, packs, dispatches, or prepares
                    your items for counter pickup.
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}
