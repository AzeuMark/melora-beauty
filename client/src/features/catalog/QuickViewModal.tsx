import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { Modal } from '../../components/ui/Dialog';
import { Button } from '../../components/ui/Button';
import { QuantityStepper } from '../../components/ui/Stepper';
import { Skeleton, ErrorState } from '../../components/ui/Feedback';
import { VariantPicker } from './VariantPicker';
import { useProductQuery } from '../../hooks/useQueries';
import { useShopStore } from '../../stores/useShopStore';
import { useToastStore } from '../../stores/useToastStore';
import { formatPhp } from '../../lib/money';
import { resolveImageSrc } from '../../lib/images';

export function QuickViewModal() {
  const navigate = useNavigate();
  const slug = useShopStore((s) => s.quickViewSlug);
  const closeQuickView = useShopStore((s) => s.closeQuickView);
  const addToBag = useShopStore((s) => s.addToBag);
  const startBuyNow = useShopStore((s) => s.startBuyNow);
  const wishlist = useShopStore((s) => s.wishlist);
  const toggleWishlist = useShopStore((s) => s.toggleWishlist);
  const pushToast = useToastStore((s) => s.push);

  const { data: product, isLoading, isError, refetch } = useProductQuery(slug ?? undefined);

  const [selectedSku, setSelectedSku] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const [variantError, setVariantError] = useState<string | undefined>();

  useEffect(() => {
    if (!product) {
      setSelectedSku(null);
      setQty(1);
      setVariantError(undefined);
      return;
    }
    // Single-option items default automatically; multi-option require deliberate selection
    if (product.variants.length === 1) {
      setSelectedSku(product.variants[0]!.sku);
    } else {
      setSelectedSku(null);
    }
    setQty(1);
    setVariantError(undefined);
  }, [product]);

  const selectedVariant = product?.variants.find((v) => v.sku === selectedSku) ?? null;
  const maxQty = selectedVariant ? Math.min(10, Math.max(1, selectedVariant.stock)) : 10;
  const isSaved = product ? wishlist.includes(product.slug) : false;

  function ensureValidSelection(): boolean {
    if (!selectedVariant) {
      setVariantError('Please select a shade or finish first.');
      return false;
    }
    if (selectedVariant.stock <= 0) {
      setVariantError(`${selectedVariant.label} is currently sold out.`);
      return false;
    }
    setVariantError(undefined);
    return true;
  }

  function handleAddToBag() {
    if (!product || !ensureValidSelection() || !selectedVariant) return;
    const res = addToBag(
      { sku: selectedVariant.sku, productSlug: product.slug, qty },
      selectedVariant.stock,
    );
    closeQuickView();
    pushToast({
      tone: 'success',
      message: res.clamped
        ? `Added ${product.name} (${selectedVariant.label}). Quantity capped at ${res.mergedQty}.`
        : `Added ${product.name} (${selectedVariant.label}) to your bag.`,
    });
  }

  function handleBuyNow() {
    if (!product || !ensureValidSelection() || !selectedVariant) return;
    startBuyNow({ sku: selectedVariant.sku, productSlug: product.slug, qty });
    closeQuickView();
    navigate('/checkout?mode=buy-now');
  }

  return (
    <Modal
      open={Boolean(slug)}
      onOpenChange={(open) => {
        if (!open) closeQuickView();
      }}
      title={product ? product.name : 'Quick view'}
      hideTitle
    >
      {isLoading ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <Skeleton className="aspect-[4/5] w-full" />
          <div className="space-y-4 py-4">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-10 w-3/4" />
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        </div>
      ) : isError || !product ? (
        <ErrorState onRetry={() => void refetch()} />
      ) : (
        <div className="grid grid-cols-1 gap-7 md:grid-cols-2">
          <div className="flex flex-col gap-2">
            <div className="aspect-[4/5] w-full overflow-hidden rounded-[16px] bg-[var(--blush-soft)]">
              <img
                src={resolveImageSrc(product.images[0])}
                alt={product.alt}
                className="h-full w-full object-cover"
              />
            </div>
            <p className="m-0 text-[12px] text-[var(--ink-muted)]">
              {product.brand} · {product.finish}
            </p>
          </div>

          <div className="flex flex-col justify-between gap-5">
            <div className="space-y-4">
              <div>
                <p className="label-eyebrow m-0">
                  {product.brand} · {product.kind}
                </p>
                <h2 className="mt-1 mb-0 font-display text-[32px] leading-tight text-[var(--ink)]">
                  {product.name}
                </h2>
                <p className="mt-2 text-[20px] font-medium tabular-nums text-[var(--ink)]">
                  {formatPhp(product.priceCentavos)}
                  <span className="ml-2 text-[13px] font-normal text-[var(--ink-muted)]">
                    {product.size} · {product.finish}
                  </span>
                </p>
              </div>

              <p className="m-0 text-[15px] text-[var(--ink-muted)] leading-relaxed">
                {product.description}
              </p>

              <VariantPicker
                variants={product.variants}
                selectedSku={selectedSku}
                onSelect={(v) => {
                  setSelectedSku(v.sku);
                  setQty((prev) => Math.min(prev, Math.min(10, Math.max(1, v.stock))));
                  setVariantError(undefined);
                }}
                error={variantError}
              />

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <QuantityStepper
                  value={qty}
                  max={maxQty}
                  disabled={selectedVariant?.stock === 0}
                  onChange={setQty}
                />
                <button
                  type="button"
                  aria-pressed={isSaved}
                  onClick={() => toggleWishlist(product.slug)}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[var(--rule-strong)] bg-[var(--paper)] px-4 text-[14px] text-[var(--ink)] hover:border-[var(--ink)] cursor-pointer"
                >
                  <Heart
                    className={`h-4 w-4 ${isSaved ? 'fill-[var(--wine)] text-[var(--wine)]' : ''}`}
                    aria-hidden="true"
                  />
                  <span>{isSaved ? 'Saved' : 'Save'}</span>
                </button>
              </div>
            </div>

            <div className="space-y-2.5 pt-2 border-t border-[var(--rule)]">
              <div className="flex flex-wrap gap-2.5">
                <Button
                  className="flex-1"
                  disabled={selectedVariant?.stock === 0}
                  onClick={handleAddToBag}
                >
                  Add to bag
                </Button>
                <Button
                  variant="secondary"
                  disabled={selectedVariant?.stock === 0}
                  onClick={handleBuyNow}
                >
                  Buy now
                </Button>
              </div>
              <Link
                to={`/product/${product.slug}`}
                onClick={closeQuickView}
                className="block pt-1 text-center text-[14px] text-[var(--wine)] underline underline-offset-4"
              >
                View full details, texture study &amp; reviews
              </Link>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
