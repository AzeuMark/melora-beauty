import { Link } from 'react-router-dom';
import { AlertCircle, ShoppingBag, Trash2, Undo2 } from 'lucide-react';
import { Drawer } from '../../components/ui/Dialog';
import { QuantityStepper } from '../../components/ui/Stepper';
import { useShopStore } from '../../stores/useShopStore';
import { useProductsQuery } from '../../hooks/useQueries';
import { formatPhp, FREE_SHIPPING_THRESHOLD_CENTAVOS } from '../../lib/money';
import { resolveImageSrc } from '../../lib/images';

export function BagDrawer() {
  const open = useShopStore((s) => s.bagDrawerOpen);
  const closeBagDrawer = useShopStore((s) => s.closeBagDrawer);
  const bag = useShopStore((s) => s.bag);
  const updateBagQty = useShopStore((s) => s.updateBagQty);
  const removeFromBag = useShopStore((s) => s.removeFromBag);
  const lastRemovedLine = useShopStore((s) => s.lastRemovedLine);
  const undoRemoveFromBag = useShopStore((s) => s.undoRemoveFromBag);

  const uniqueSlugs = Array.from(new Set(bag.map((b) => b.productSlug))).join(',');
  const { data: liveRes } = useProductsQuery(uniqueSlugs ? { slugs: uniqueSlugs, limit: 24 } : { limit: 1 });
  const liveProducts = uniqueSlugs ? (liveRes?.data ?? []) : [];

  const rows = bag.map((line) => {
    const product = liveProducts.find((p) => p.slug === line.productSlug);
    const variant = product?.variants.find((v) => v.sku === line.sku);
    const unavailable = !product || !variant || variant.stock <= 0;
    const stockShort = Boolean(variant && variant.stock > 0 && line.qty > variant.stock);
    return { line, product, variant, unavailable, stockShort };
  });

  const subtotalCentavos = rows.reduce(
    (sum, r) => sum + (r.product && !r.unavailable ? r.product.priceCentavos * r.line.qty : 0),
    0,
  );
  const remaining = Math.max(0, FREE_SHIPPING_THRESHOLD_CENTAVOS - subtotalCentavos);
  const progressPct = Math.min(100, Math.round((subtotalCentavos / FREE_SHIPPING_THRESHOLD_CENTAVOS) * 100));

  return (
    <Drawer open={open} onOpenChange={(o) => !o && closeBagDrawer()} title="Your bag" side="right">
      {lastRemovedLine && (
        <div
          role="status"
          className="mb-4 flex items-center justify-between gap-2 rounded-[12px] border border-[var(--rule-strong)] bg-[var(--ivory)] px-3.5 py-2.5 text-[13px]"
        >
          <span>Removed item from bag.</span>
          <button
            type="button"
            onClick={undoRemoveFromBag}
            className="inline-flex items-center gap-1 font-medium text-[var(--wine)] underline underline-offset-4 cursor-pointer"
          >
            <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
            Undo
          </button>
        </div>
      )}

      {bag.length === 0 ? (
        <div className="py-12 text-center">
          <ShoppingBag className="mx-auto h-10 w-10 text-[var(--rose)]" aria-hidden="true" />
          <p className="mt-4 font-display text-[26px] text-[var(--ink)]">
            Your bag is empty.
          </p>
          <p className="mt-1 text-[14px] text-[var(--ink-muted)]">
            Your bag is empty. Explore the collection.
          </p>
          <div className="mt-6">
            <Link
              to="/shop"
              onClick={closeBagDrawer}
              className="inline-flex min-h-[48px] items-center justify-center rounded-full bg-[var(--ink)] px-7 text-[15px] font-medium text-[var(--ivory)] no-underline hover:bg-[var(--wine)]"
            >
              Explore the collection
            </Link>
          </div>
        </div>
      ) : (
        <div className="flex h-full flex-col justify-between gap-6">
          <div className="space-y-4">
            {/* Free shipping progress */}
            <div className="rounded-[14px] bg-[var(--ivory)] p-3.5 border border-[var(--rule)]">
              <p className="m-0 text-[13px] text-[var(--ink)]">
                {remaining === 0
                  ? 'Your order qualifies for free standard delivery!'
                  : `Add ${formatPhp(remaining)} more for free standard delivery (₱1,500 threshold).`}
              </p>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--rule)]">
                <div
                  className="h-full bg-[var(--wine)] transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            <ul className="list-none p-0 m-0 divide-y divide-[var(--rule)]">
              {rows.map(({ line, product, variant, unavailable, stockShort }) => (
                <li key={line.sku} className="py-4 flex gap-3.5">
                  <img
                    src={resolveImageSrc(product?.images[0])}
                    alt={product?.alt ?? line.productSlug}
                    className="h-20 w-16 rounded-[10px] object-cover bg-[var(--blush-soft)] shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="m-0 font-display text-[19px] leading-snug text-[var(--ink)]">
                          {product ? (
                            <Link
                              to={`/product/${product.slug}`}
                              onClick={closeBagDrawer}
                              className="no-underline hover:text-[var(--wine)]"
                            >
                              {product.name}
                            </Link>
                          ) : (
                            line.productSlug
                          )}
                        </p>
                        <p className="m-0 text-[13px] text-[var(--ink-muted)]">
                          {variant ? variant.label : line.sku}
                        </p>
                      </div>
                      <button
                        type="button"
                        aria-label={`Remove ${product?.name ?? line.sku}`}
                        onClick={() => removeFromBag(line.sku)}
                        className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--ink-muted)] hover:bg-[var(--blush-soft)] hover:text-[var(--error)] cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>

                    {unavailable && (
                      <p role="alert" className="mt-1 flex items-center gap-1 text-[12px] text-[var(--error)]">
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        Unavailable or archived. Remove before checkout.
                      </p>
                    )}

                    {stockShort && variant && (
                      <p role="alert" className="mt-1 flex items-center gap-1 text-[12px] text-[var(--error)]">
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        Only {variant.stock} left. Reduce quantity.
                      </p>
                    )}

                    <div className="mt-2.5 flex items-center justify-between gap-2">
                      <QuantityStepper
                        value={line.qty}
                        max={variant ? Math.min(10, Math.max(1, variant.stock)) : 10}
                        disabled={unavailable}
                        label={`Quantity for ${product?.name ?? line.sku}`}
                        onChange={(next) => updateBagQty(line.sku, next, variant?.stock)}
                      />
                      {product && (
                        <span className="text-[14px] font-medium tabular-nums text-[var(--ink)]">
                          {formatPhp(product.priceCentavos * line.qty)}
                        </span>
                      )}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="border-t border-[var(--rule)] pt-4 space-y-3">
            <div className="flex items-center justify-between text-[16px] font-medium">
              <span>Estimated subtotal</span>
              <span className="tabular-nums">{formatPhp(subtotalCentavos)}</span>
            </div>
            <p className="m-0 text-[12px] text-[var(--ink-muted)]">
              Vouchers (PETAL50, GLOW10) and shipping/pickup are confirmed on the bag and checkout screens.
            </p>
            <div className="flex flex-col gap-2">
              <Link
                to="/checkout"
                onClick={closeBagDrawer}
                className="btn-primary-contrast inline-flex min-h-[48px] w-full items-center justify-center rounded-full bg-[var(--ink)] px-6 text-[15px] font-medium text-[var(--ivory)] no-underline hover:bg-[var(--wine)]"
              >
                Proceed to checkout
              </Link>
              <Link
                to="/cart"
                onClick={closeBagDrawer}
                className="inline-flex min-h-[44px] w-full items-center justify-center rounded-full border border-[var(--rule-strong)] px-6 text-[14px] font-medium text-[var(--ink)] no-underline hover:bg-[var(--ivory)]"
              >
                Review full bag &amp; vouchers
              </Link>
            </div>
          </div>
        </div>
      )}
    </Drawer>
  );
}
