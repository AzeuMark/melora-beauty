import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  AlertCircle,
  ArrowRight,
  ShoppingBag,
  Store,
  Tag,
  Trash2,
  Truck,
  Undo2,
} from 'lucide-react';
import { useShopStore } from '../stores/useShopStore';
import { useProductsQuery } from '../hooks/useQueries';
import { apiRequest, ApiClientError, type QuoteResponse } from '../lib/api';
import { formatPhp, FREE_SHIPPING_THRESHOLD_CENTAVOS } from '../lib/money';
import { resolveImageSrc } from '../lib/images';
import { Button } from '../components/ui/Button';
import { QuantityStepper } from '../components/ui/Stepper';
import { LUXURY_EASE } from '../components/ui/MotionPrimitives';

export function CartPage() {
  const navigate = useNavigate();
  const bag = useShopStore((s) => s.bag);
  const updateBagQty = useShopStore((s) => s.updateBagQty);
  const removeFromBag = useShopStore((s) => s.removeFromBag);
  const lastRemovedLine = useShopStore((s) => s.lastRemovedLine);
  const undoRemoveFromBag = useShopStore((s) => s.undoRemoveFromBag);

  const [fulfillment, setFulfillment] = useState<'delivery' | 'pickup'>('delivery');
  const [voucherInput, setVoucherInput] = useState('');
  const [appliedVoucher, setAppliedVoucher] = useState<string>('');
  const [quote, setQuote] = useState<QuoteResponse | null>(null);
  const [quoteBusy, setQuoteBusy] = useState(false);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [voucherError, setVoucherError] = useState<string | null>(null);

  const uniqueSlugs = Array.from(new Set(bag.map((b) => b.productSlug))).join(',');
  const { data: liveRes } = useProductsQuery(uniqueSlugs ? { slugs: uniqueSlugs, limit: 24 } : { limit: 1 });
  const liveProducts = uniqueSlugs ? (liveRes?.data ?? []) : [];

  useEffect(() => {
    document.title = 'Your Bag • MÉLORA Beauty';
  }, []);

  const fetchQuote = useCallback(
    async (nextFulfillment: 'delivery' | 'pickup', code: string) => {
      if (bag.length === 0) {
        setQuote(null);
        return;
      }
      setQuoteBusy(true);
      setQuoteError(null);
      setVoucherError(null);
      try {
        const res = await apiRequest<QuoteResponse>('/quotes', {
          method: 'POST',
          body: {
            items: bag.map((b) => ({ sku: b.sku, qty: b.qty })),
            fulfillment: nextFulfillment,
            ...(code ? { voucherCode: code } : {}),
          },
        });
        setQuote(res.data);
        setAppliedVoucher(res.data.voucherCode ?? '');
      } catch (err) {
        if (err instanceof ApiClientError) {
          if (err.code === 'VOUCHER_INVALID') {
            setVoucherError(err.message);
            setAppliedVoucher('');
          } else {
            setQuoteError(err.message);
          }
        } else {
          setQuoteError('We couldn’t reach the shop. Your bag is still here. Try again.');
        }
      } finally {
        setQuoteBusy(false);
      }
    },
    [bag],
  );

  useEffect(() => {
    void fetchQuote(fulfillment, appliedVoucher);
  }, [bag, fulfillment, appliedVoucher, fetchQuote]);

  const rows = bag.map((line) => {
    const product = liveProducts.find((p) => p.slug === line.productSlug);
    const variant = product?.variants.find((v) => v.sku === line.sku);
    const unavailable = !product || !variant || variant.stock <= 0;
    const stockShort = Boolean(variant && variant.stock > 0 && line.qty > variant.stock);
    return { line, product, variant, unavailable, stockShort };
  });

  const hasBlockers = rows.some((r) => r.unavailable || r.stockShort);
  const totalQty = bag.reduce((sum, i) => sum + i.qty, 0);
  const progressPct = quote
    ? Math.min(100, Math.round((quote.totals.subtotalCentavos / FREE_SHIPPING_THRESHOLD_CENTAVOS) * 100))
    : 0;

  return (
    <div className="pb-20 overflow-x-clip">
      {/* Atmospheric Editorial Header */}
      <section className="editorial-backdrop border-b border-[var(--rule)] py-12 md:py-16">
        <img src="/images/showcase/cream.jpg" alt="" aria-hidden="true" className="editorial-backdrop-img" />
        <div aria-hidden="true" className="absolute inset-0 -z-10" style={{ background: 'var(--hero-scrim)' }} />

        <div className="container-melora relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: LUXURY_EASE }}
            className="glass-panel rounded-[28px] p-7 sm:p-10 flex flex-wrap items-end justify-between gap-6"
          >
            <div>
              <span className="label-eyebrow text-[var(--wine)]">Shopping bag &amp; live quote</span>
              <h1 className="mt-2 mb-0 text-[clamp(36px,5vw,56px)]">Your bag</h1>
              <p className="mt-2 mb-0 text-[15px] text-[var(--ink-muted)]">
                {totalQty > 0
                  ? `${totalQty} item${totalQty > 1 ? 's' : ''} ready for checkout.`
                  : 'Curate your everyday edit with transparent peso totals.'}
              </p>
            </div>

            <Link
              to="/shop"
              className="glass-pill inline-flex min-h-[46px] items-center gap-2 rounded-full px-6 text-[14px] font-medium text-[var(--ink)] no-underline hover:border-[var(--ink)]"
            >
              Continue shopping
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </motion.div>
        </div>
      </section>

      <div className="container-melora pt-8">
        {lastRemovedLine && (
          <div
            role="status"
            className="glass-panel mb-6 flex items-center justify-between gap-3 rounded-[18px] px-5 py-3.5 text-[14px]"
          >
            <span>Removed item from your bag.</span>
            <button
              type="button"
              onClick={undoRemoveFromBag}
              className="inline-flex items-center gap-1.5 font-medium text-[var(--wine)] underline underline-offset-4 cursor-pointer"
            >
              <Undo2 className="h-4 w-4" aria-hidden="true" />
              Undo removal
            </button>
          </div>
        )}

        {bag.length === 0 ? (
          <div className="glass-panel mx-auto max-w-xl rounded-[28px] p-10 sm:p-12 text-center space-y-4">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[var(--blush-soft)] text-[var(--wine)] border border-[var(--rule)]">
              <ShoppingBag className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2 className="m-0 font-display text-[32px]">Your bag is empty.</h2>
            <p className="m-0 text-[15px] text-[var(--ink-muted)]">
              Explore the collection to find your next favorite shade or ritual staple.
            </p>
            <div className="pt-3">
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
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
            {/* Bag Items */}
            <div className="lg:col-span-7 space-y-4">
              {quoteError && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-[18px] border border-[var(--error)] bg-[var(--error-bg)] p-4 text-[14px] text-[var(--error)]"
                >
                  <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{quoteError}</span>
                </div>
              )}

              <div className="glass-panel rounded-[26px] px-5 sm:px-7">
                <ul className="list-none p-0 m-0 divide-y divide-[var(--rule)]">
                  {rows.map(({ line, product, variant, unavailable, stockShort }) => (
                    <li key={line.sku} className="py-6 flex gap-4 sm:gap-5">
                      <Link to={product ? `/product/${product.slug}` : '/shop'} className="shrink-0">
                        <img
                          src={resolveImageSrc(product?.images[0])}
                          alt={product?.alt ?? line.productSlug}
                          className="h-32 w-24 rounded-[16px] object-cover bg-[var(--blush-soft)] border border-[var(--rule)]"
                        />
                      </Link>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="m-0 text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--ink-muted)]">
                              {product?.brand ?? 'MÉLORA Beauty'} · {line.sku}
                            </p>
                            <h2 className="m-0 mt-0.5 font-display text-[24px] leading-snug">
                              {product ? (
                                <Link
                                  to={`/product/${product.slug}`}
                                  className="no-underline text-[var(--ink)] hover:text-[var(--wine)] transition-colors"
                                >
                                  {product.name}
                                </Link>
                              ) : (
                                line.productSlug
                              )}
                            </h2>
                            <p className="m-0 mt-1 flex items-center gap-2 text-[13px] text-[var(--ink-muted)]">
                              {variant?.hex && (
                                <span
                                  className="inline-block h-3.5 w-3.5 rounded-full border border-black/15"
                                  style={{ backgroundColor: variant.hex }}
                                />
                              )}
                              <span>
                                {variant?.label ?? line.sku}
                                {product ? ` · ${formatPhp(product.priceCentavos)} each` : ''}
                              </span>
                            </p>
                          </div>
                          <button
                            type="button"
                            aria-label={`Remove ${product?.name ?? line.sku}`}
                            onClick={() => removeFromBag(line.sku)}
                            className="flex h-10 w-10 items-center justify-center rounded-full text-[var(--ink-muted)] hover:bg-[var(--blush-soft)] hover:text-[var(--error)] cursor-pointer transition-colors"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>

                        {unavailable && (
                          <p role="alert" className="mt-2 text-[13px] text-[var(--error)] font-medium">
                            This item is archived or sold out. Remove it before checking out.
                          </p>
                        )}

                        {stockShort && variant && (
                          <div role="alert" className="mt-2 flex flex-wrap items-center gap-3 text-[13px] text-[var(--error)]">
                            <span>Only {variant.stock} left in stock.</span>
                            <button
                              type="button"
                              onClick={() => updateBagQty(line.sku, variant.stock, variant.stock)}
                              className="font-semibold underline underline-offset-4 cursor-pointer"
                            >
                              Adjust to {variant.stock}
                            </button>
                          </div>
                        )}

                        <div className="mt-4 flex items-center justify-between gap-3">
                          <QuantityStepper
                            value={line.qty}
                            max={variant ? Math.min(10, Math.max(1, variant.stock)) : 10}
                            disabled={unavailable}
                            label={`Quantity for ${product?.name ?? line.sku}`}
                            onChange={(next) => updateBagQty(line.sku, next, variant?.stock)}
                          />
                          {product && (
                            <span className="text-[17px] font-semibold tabular-nums text-[var(--ink)]">
                              {formatPhp(product.priceCentavos * line.qty)}
                            </span>
                          )}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Summary Panel */}
            <aside className="lg:col-span-5">
              <div className="glass-panel rounded-[26px] p-6 sm:p-7 space-y-6 sticky top-24">
                <h2 className="m-0 font-display text-[28px]">Order summary</h2>

                <div role="radiogroup" aria-label="Fulfillment method" className="grid grid-cols-2 gap-3">
                  {(
                    [
                      { id: 'delivery' as const, label: 'Standard delivery', sub: '₱85 · Free ₱1,500+', icon: Truck },
                      { id: 'pickup' as const, label: 'Store pickup', sub: 'Always free', icon: Store },
                    ] as const
                  ).map((opt) => {
                    const Icon = opt.icon;
                    const active = fulfillment === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => setFulfillment(opt.id)}
                        className={`rounded-[16px] border p-3.5 text-left cursor-pointer transition-all ${
                          active
                            ? 'border-[var(--wine)] bg-[var(--blush-soft)] shadow-[0_0_0_1px_var(--wine)]'
                            : 'border-[var(--rule-strong)] bg-[var(--paper)]/75 hover:border-[var(--ink)]'
                        }`}
                      >
                        <Icon className="h-4 w-4 text-[var(--wine)] mb-1.5" aria-hidden="true" />
                        <span className="block text-[14px] font-semibold text-[var(--ink)]">{opt.label}</span>
                        <span className="block text-[12px] text-[var(--ink-muted)]">{opt.sub}</span>
                      </button>
                    );
                  })}
                </div>

                {fulfillment === 'delivery' && quote && (
                  <div className="rounded-[16px] bg-[var(--ivory)] p-4 border border-[var(--rule)]">
                    <div className="flex items-center justify-between gap-2 text-[13px]">
                      <span className="font-medium text-[var(--ink)]">
                        {quote.remainingForFreeShippingCentavos === 0
                          ? 'Free standard delivery unlocked!'
                          : `Add ${formatPhp(quote.remainingForFreeShippingCentavos)} more for free delivery.`}
                      </span>
                      <span className="text-[12px] font-semibold tabular-nums text-[var(--wine)]">
                        {progressPct}%
                      </span>
                    </div>
                    <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[var(--rule)]">
                      <div
                        className="h-full rounded-full bg-[var(--wine)] transition-all duration-300"
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                  </div>
                )}

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const clean = voucherInput.trim().toUpperCase();
                    if (!clean) return;
                    void fetchQuote(fulfillment, clean);
                  }}
                  className="space-y-2.5"
                >
                  <label htmlFor="cart-voucher" className="block text-[13px] font-medium text-[var(--ink)]">
                    Voucher code (try PETAL50 or GLOW10)
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="cart-voucher"
                      type="text"
                      value={voucherInput}
                      onChange={(e) => setVoucherInput(e.target.value)}
                      placeholder="PETAL50 or GLOW10"
                      className="min-h-[46px] flex-1 rounded-full border border-[var(--rule-strong)] bg-[var(--ivory)] px-4 text-[14px] uppercase tracking-wider text-[var(--ink)]"
                    />
                    <Button type="submit" variant="secondary" size="sm" busy={quoteBusy}>
                      Apply
                    </Button>
                  </div>

                  {!appliedVoucher && (
                    <div className="flex flex-wrap items-center gap-2">
                      {['PETAL50', 'GLOW10'].map((code) => (
                        <button
                          key={code}
                          type="button"
                          onClick={() => {
                            setVoucherInput(code);
                            void fetchQuote(fulfillment, code);
                          }}
                          className="inline-flex items-center gap-1 rounded-full border border-[var(--rule-strong)] bg-[var(--ivory)] px-3 py-1 text-[11px] font-mono font-semibold text-[var(--wine)] hover:border-[var(--wine)] cursor-pointer"
                        >
                          <Tag className="h-3 w-3" aria-hidden="true" />
                          {code}
                        </button>
                      ))}
                    </div>
                  )}

                  {appliedVoucher && (
                    <div className="flex items-center justify-between rounded-[12px] bg-[var(--success-bg)] px-3.5 py-2 text-[13px] text-[var(--success)]">
                      <span className="inline-flex items-center gap-1.5 font-semibold">
                        <Tag className="h-3.5 w-3.5" aria-hidden="true" />
                        {appliedVoucher} applied
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setVoucherInput('');
                          setAppliedVoucher('');
                        }}
                        className="underline underline-offset-4 cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  )}
                  {voucherError && (
                    <p role="alert" className="m-0 text-[13px] text-[var(--error)]">
                      {voucherError}
                    </p>
                  )}
                </form>

                {quote && (
                  <dl className="m-0 space-y-2.5 border-t border-[var(--rule)] pt-4 text-[15px]">
                    <div className="flex justify-between">
                      <dt className="text-[var(--ink-muted)]">Subtotal</dt>
                      <dd className="m-0 tabular-nums font-medium">{formatPhp(quote.totals.subtotalCentavos)}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-[var(--ink-muted)]">Voucher savings</dt>
                      <dd className="m-0 tabular-nums font-medium text-[var(--success)]">
                        {quote.totals.discountCentavos > 0
                          ? `−${formatPhp(quote.totals.discountCentavos)}`
                          : '₱0'}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-[var(--ink-muted)]">
                        {fulfillment === 'pickup' ? 'Store pickup' : 'Standard delivery'}
                      </dt>
                      <dd className="m-0 tabular-nums font-medium">
                        {quote.totals.shippingCentavos === 0 ? 'Free' : formatPhp(quote.totals.shippingCentavos)}
                      </dd>
                    </div>
                    <div className="flex justify-between border-t border-[var(--rule)] pt-3.5 text-[19px] font-semibold text-[var(--ink)]">
                      <dt>Estimated total</dt>
                      <dd className="m-0 tabular-nums">{formatPhp(quote.totals.totalCentavos)}</dd>
                    </div>
                  </dl>
                )}

                <Button
                  className="w-full"
                  disabled={hasBlockers || quoteBusy || !quote}
                  onClick={() =>
                    navigate('/checkout', {
                      state: { fulfillment, voucherCode: appliedVoucher },
                    })
                  }
                >
                  Continue to checkout
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
