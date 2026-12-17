import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Heart, Scale, Star, ZoomIn } from 'lucide-react';
import {
  useMyOrdersQuery,
  useProductQuery,
  useProductReviewsQuery,
  useProductsQuery,
  useSessionQuery,
} from '../hooks/useQueries';
import { apiRequest, ApiClientError } from '../lib/api';
import { formatDateManila, formatPhp } from '../lib/money';
import { getGalleryAlt, resolveImageSrc } from '../lib/images';
import { useShopStore } from '../stores/useShopStore';
import { useToastStore } from '../stores/useToastStore';
import { VariantPicker } from '../features/catalog/VariantPicker';
import { ProductCard } from '../features/catalog/ProductCard';
import { Button } from '../components/ui/Button';
import { QuantityStepper } from '../components/ui/Stepper';
import { Modal } from '../components/ui/Dialog';
import { TextareaField } from '../components/ui/Field';
import { ErrorState, Skeleton } from '../components/ui/Feedback';

export function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const { data: product, isLoading, isError, refetch } = useProductQuery(slug);
  const { data: reviewsRes } = useProductReviewsQuery(slug);
  const { data: session } = useSessionQuery();
  const { data: myOrdersRes } = useMyOrdersQuery(Boolean(session?.user));

  const { data: relatedRes } = useProductsQuery(
    product ? { category: product.category, limit: 8 } : { limit: 1 },
  );

  const recentSlugs = useShopStore((s) => s.recent);
  const addRecent = useShopStore((s) => s.addRecent);
  const addToBag = useShopStore((s) => s.addToBag);
  const startBuyNow = useShopStore((s) => s.startBuyNow);
  const wishlist = useShopStore((s) => s.wishlist);
  const toggleWishlist = useShopStore((s) => s.toggleWishlist);
  const compare = useShopStore((s) => s.compare);
  const toggleCompare = useShopStore((s) => s.toggleCompare);
  const openAuthDrawer = useShopStore((s) => s.openAuthDrawer);
  const pushToast = useToastStore((s) => s.push);

  const otherRecentSlugs = recentSlugs.filter((s) => s !== slug).slice(0, 4).join(',');
  const { data: recentRes } = useProductsQuery(
    otherRecentSlugs ? { slugs: otherRecentSlugs, limit: 8 } : { limit: 1 },
  );

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [selectedSku, setSelectedSku] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const [variantError, setVariantError] = useState<string | undefined>();

  // Review form state
  const [reviewOrderRef, setReviewOrderRef] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [reviewBusy, setReviewBusy] = useState(false);
  const [reviewError, setReviewError] = useState<string | undefined>();
  const [reviewSubmitted, setReviewSubmitted] = useState(false);

  useEffect(() => {
    if (!product) return;
    document.title = `${product.name} • MÉLORA Beauty`;
    addRecent(product.slug);
    setActiveImageIdx(0);
    setSelectedSku(product.variants.length === 1 ? product.variants[0]!.sku : null);
    setQty(1);
    setVariantError(undefined);
  }, [product, addRecent]);

  if (isLoading) {
    return (
      <div className="container-melora py-12 grid grid-cols-1 gap-10 lg:grid-cols-2">
        <Skeleton className="aspect-[4/5] w-full" />
        <div className="space-y-4">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-12 w-3/4" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      </div>
    );
  }

  if (isError || !product) {
    return (
      <div className="container-melora py-12">
        <ErrorState
          title="Product not found"
          message="This item may be archived or the link may be incorrect."
          onRetry={() => void refetch()}
        />
      </div>
    );
  }

  const selectedVariant = product.variants.find((v) => v.sku === selectedSku) ?? null;
  const maxQty = selectedVariant ? Math.min(10, Math.max(1, selectedVariant.stock)) : 10;
  const isSaved = wishlist.includes(product.slug);
  const isCompared = compare.includes(product.slug);
  const currentImg = resolveImageSrc(product.images[activeImageIdx] ?? product.images[0]);

  const related = (relatedRes?.data ?? []).filter((p) => p.slug !== product.slug).slice(0, 4);
  const recentlyViewed = otherRecentSlugs
    ? (recentRes?.data ?? []).filter((p) => p.slug !== product.slug).slice(0, 4)
    : [];
  const reviews = reviewsRes?.data ?? [];

  const completedOrders = (myOrdersRes?.data ?? []).filter((o) => o.status === 'completed');

  function ensureSelection(): boolean {
    if (!selectedVariant) {
      setVariantError('Please select a shade or finish before continuing.');
      return false;
    }
    if (selectedVariant.stock <= 0) {
      setVariantError(`${selectedVariant.label} is sold out and cannot be added.`);
      return false;
    }
    setVariantError(undefined);
    return true;
  }

  function handleAddToBag() {
    if (!product || !ensureSelection() || !selectedVariant) return;
    const res = addToBag(
      { sku: selectedVariant.sku, productSlug: product.slug, qty },
      selectedVariant.stock,
    );
    pushToast({
      tone: 'success',
      message: res.clamped
        ? `Added ${product.name} (${selectedVariant.label}). Quantity capped at ${res.mergedQty}.`
        : `Added ${qty} × ${product.name} (${selectedVariant.label}) to your bag.`,
    });
  }

  function handleBuyNow() {
    if (!product || !ensureSelection() || !selectedVariant) return;
    startBuyNow({ sku: selectedVariant.sku, productSlug: product.slug, qty });
    navigate('/checkout?mode=buy-now');
  }

  async function handleSubmitReview(e: React.FormEvent) {
    e.preventDefault();
    if (!product) return;
    setReviewError(undefined);
    const chosenRef = reviewOrderRef || completedOrders[0]?.reference || '';
    if (!chosenRef) {
      setReviewError('You need a completed order containing this item to submit a review.');
      return;
    }
    setReviewBusy(true);
    try {
      await apiRequest(`/products/${encodeURIComponent(product.slug)}/reviews`, {
        method: 'POST',
        body: { orderReference: chosenRef, rating: reviewRating, text: reviewText },
      });
      setReviewSubmitted(true);
      setReviewText('');
      await qc.invalidateQueries({ queryKey: ['product-reviews', product.slug] });
      pushToast({
        tone: 'success',
        message: 'Thank you! Your review was submitted and is awaiting administrator approval.',
      });
    } catch (err) {
      setReviewError(err instanceof ApiClientError ? err.message : 'Unable to submit review.');
    } finally {
      setReviewBusy(false);
    }
  }

  return (
    <div className="container-melora py-8 md:py-14">
      <nav aria-label="Breadcrumb" className="mb-6 text-[13px] text-[var(--ink-muted)]">
        <Link to="/" className="hover:text-[var(--wine)]">
          Home
        </Link>
        <span className="mx-2">/</span>
        <Link to={`/shop?category=${encodeURIComponent(product.category)}`} className="hover:text-[var(--wine)] capitalize">
          {product.category}
        </Link>
        <span className="mx-2">/</span>
        <span className="text-[var(--ink)]">{product.name}</span>
      </nav>

      {/* Main Product Split */}
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        {/* Gallery */}
        <div className="lg:col-span-6 space-y-4">
          <div className="relative overflow-hidden rounded-[20px] bg-[var(--blush-soft)] aspect-[4/5]">
            <img
              src={currentImg}
              alt={getGalleryAlt(product.name, product.alt, activeImageIdx)}
              className="h-full w-full object-cover"
            />
            <button
              type="button"
              aria-label="Zoom full image"
              onClick={() => setZoomOpen(true)}
              className="absolute bottom-4 right-4 flex h-11 items-center gap-2 rounded-full bg-[var(--paper)]/95 px-4 text-[13px] font-medium text-[var(--ink)] shadow-sm hover:bg-[var(--paper)] cursor-pointer"
            >
              <ZoomIn className="h-4 w-4" aria-hidden="true" />
              <span>Zoom</span>
            </button>
          </div>

          <div className="flex items-center justify-between gap-4">
            <div className="flex gap-3">
              {product.images.map((img, idx) => (
                <button
                  key={`${img}-${idx}`}
                  type="button"
                  aria-label={`View photo ${idx + 1} of ${product.images.length}`}
                  aria-pressed={idx === activeImageIdx}
                  onClick={() => setActiveImageIdx(idx)}
                  className={`h-20 w-16 overflow-hidden rounded-[10px] border-2 cursor-pointer ${
                    idx === activeImageIdx ? 'border-[var(--ink)]' : 'border-transparent opacity-75 hover:opacity-100'
                  }`}
                >
                  <img
                    src={resolveImageSrc(img)}
                    alt={getGalleryAlt(product.name, product.alt, idx)}
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
            <p className="m-0 text-[12px] text-[var(--ink-muted)] text-right">
              Illustrative product &amp; texture imagery
            </p>
          </div>
        </div>

        {/* Details & Controls */}
        <div className="lg:col-span-6 lg:pl-6 space-y-6">
          <div>
            <p className="label-eyebrow m-0">
              {product.brand} · {product.kind}
            </p>
            <h1 className="mt-2 mb-0 text-[clamp(34px,4vw,52px)] leading-tight">{product.name}</h1>

            <div className="mt-3 flex flex-wrap items-center gap-4">
              <span className="text-[24px] font-medium tabular-nums text-[var(--ink)]">
                {formatPhp(product.priceCentavos)}
              </span>
              {product.ratingCount && product.ratingCount > 0 && product.ratingAverage !== null ? (
                <span className="inline-flex items-center gap-1.5 text-[14px] text-[var(--ink-muted)]">
                  <Star className="h-4 w-4 fill-[var(--gold)] text-[var(--gold)]" aria-hidden="true" />
                  <strong className="text-[var(--ink)]">{product.ratingAverage}</strong>
                  <span>({product.ratingCount} approved)</span>
                </span>
              ) : (
                <span className="text-[13px] text-[var(--ink-muted)]">No approved reviews yet</span>
              )}
            </div>
          </div>

          <dl className="grid grid-cols-3 gap-3 border-y border-[var(--rule)] py-4 text-[14px] m-0">
            <div>
              <dt className="text-[11px] uppercase tracking-[0.14em] text-[var(--ink-muted)]">Type</dt>
              <dd className="m-0 mt-1 font-medium text-[var(--ink)]">{product.kind}</dd>
            </div>
            <div>
              <dt className="text-[11px] uppercase tracking-[0.14em] text-[var(--ink-muted)]">Finish</dt>
              <dd className="m-0 mt-1 font-medium text-[var(--ink)]">{product.finish}</dd>
            </div>
            <div>
              <dt className="text-[11px] uppercase tracking-[0.14em] text-[var(--ink-muted)]">Size</dt>
              <dd className="m-0 mt-1 font-medium text-[var(--ink)]">{product.size}</dd>
            </div>
          </dl>

          <p className="m-0 text-[16px] leading-relaxed text-[var(--ink-muted)]">{product.description}</p>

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

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <QuantityStepper
              value={qty}
              max={maxQty}
              disabled={selectedVariant?.stock === 0}
              onChange={setQty}
            />
            <button
              type="button"
              aria-pressed={isSaved}
              onClick={() => {
                const added = toggleWishlist(product.slug);
                pushToast({ message: added ? 'Saved to favorites.' : 'Removed from favorites.' });
              }}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[var(--rule-strong)] bg-[var(--paper)] px-4 text-[14px] hover:border-[var(--ink)] cursor-pointer"
            >
              <Heart
                className={`h-4 w-4 ${isSaved ? 'fill-[var(--wine)] text-[var(--wine)]' : ''}`}
                aria-hidden="true"
              />
              <span>{isSaved ? 'Saved' : 'Save'}</span>
            </button>
            <button
              type="button"
              aria-pressed={isCompared}
              onClick={() => {
                const res = toggleCompare(product.slug);
                pushToast({
                  message: res.limitReached
                    ? 'Compare list is full (max 3).'
                    : res.added
                      ? 'Added to comparison.'
                      : 'Removed from comparison.',
                });
              }}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[var(--rule-strong)] bg-[var(--paper)] px-4 text-[14px] hover:border-[var(--ink)] cursor-pointer"
            >
              <Scale className="h-4 w-4" aria-hidden="true" />
              <span>{isCompared ? 'Comparing' : 'Compare'}</span>
            </button>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <Button
              className="flex-1 min-w-[180px]"
              disabled={selectedVariant?.stock === 0}
              onClick={handleAddToBag}
            >
              Add to bag
            </Button>
            <Button
              variant="secondary"
              className="flex-1 min-w-[150px]"
              disabled={selectedVariant?.stock === 0}
              onClick={handleBuyNow}
            >
              Buy now
            </Button>
          </div>

          <p className="m-0 rounded-[14px] bg-[var(--blush-soft)]/70 px-4 py-3 text-[13px] text-[var(--ink-muted)]">
            Standard delivery is ₱85 (free on orders ₱1,500+) or free store pickup. Apply PETAL50 or GLOW10 in your bag.
          </p>
        </div>
      </div>

      {/* Approved Reviews Section */}
      <section aria-labelledby="reviews-heading" className="mt-16 pt-12 border-t border-[var(--rule)]">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-5">
            <h2 id="reviews-heading" className="m-0 text-[34px]">
              Customer reviews
            </h2>
            {reviews.length === 0 ? (
              <p className="text-[15px] text-[var(--ink-muted)]">
                No reviews for this product yet. Verified reviews from completed orders appear here once published.
              </p>
            ) : (
              <ul className="list-none p-0 m-0 space-y-4">
                {reviews.map((rev) => (
                  <li
                    key={rev.id}
                    className="rounded-[16px] border border-[var(--rule)] bg-[var(--paper)] p-5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-[var(--ink)]">{rev.authorName}</span>
                      <span className="text-[12px] text-[var(--ink-muted)]">
                        {formatDateManila(rev.createdAt)}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center gap-1" aria-label={`${rev.rating} out of 5 stars`}>
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={`h-4 w-4 ${
                            i < rev.rating
                              ? 'fill-[var(--gold)] text-[var(--gold)]'
                              : 'text-[var(--rule-strong)]'
                          }`}
                          aria-hidden="true"
                        />
                      ))}
                    </div>
                    <p className="mt-3 mb-0 text-[15px] leading-relaxed text-[var(--ink-muted)]">
                      {rev.text}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-[20px] border border-[var(--rule)] bg-[var(--paper)] p-6">
              <h3 className="m-0 font-display text-[26px]">Write a review</h3>
              {!session?.user ? (
                <p className="mt-3 text-[14px] text-[var(--ink-muted)]">
                  <button
                    type="button"
                    onClick={() => openAuthDrawer('login', `/product/${product.slug}`)}
                    className="font-medium text-[var(--wine)] underline underline-offset-4 cursor-pointer"
                  >
                    Sign in
                  </button>{' '}
                  after completing an order for this item to leave a review.
                </p>
              ) : completedOrders.length === 0 ? (
                <p className="mt-3 text-[14px] text-[var(--ink-muted)]">
                  Reviews unlock once one of your orders containing this product reaches <strong>completed</strong> status.
                </p>
              ) : reviewSubmitted ? (
                <p role="status" className="mt-3 text-[14px] text-[var(--success)] font-medium">
                  Your review is pending administrator approval.
                </p>
              ) : (
                <form onSubmit={handleSubmitReview} className="mt-4 space-y-4">
                  <div>
                    <label htmlFor="review-order-select" className="block text-[13px] font-medium mb-1">
                      Completed order reference
                    </label>
                    <select
                      id="review-order-select"
                      value={reviewOrderRef || completedOrders[0]?.reference || ''}
                      onChange={(e) => setReviewOrderRef(e.target.value)}
                      className="min-h-[44px] w-full rounded-[12px] border border-[var(--rule-strong)] bg-[var(--paper)] px-3 text-[14px]"
                    >
                      {completedOrders.map((o) => (
                        <option key={o.reference} value={o.reference}>
                          {o.reference}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <span className="block text-[13px] font-medium mb-1.5">Rating</span>
                    <div className="flex gap-1.5">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          aria-label={`${star} star${star > 1 ? 's' : ''}`}
                          aria-pressed={reviewRating === star}
                          onClick={() => setReviewRating(star)}
                          className={`flex h-10 w-10 items-center justify-center rounded-full border cursor-pointer ${
                            star <= reviewRating
                              ? 'border-[var(--gold)] bg-[var(--blush-soft)] text-[var(--ink)]'
                              : 'border-[var(--rule)] bg-[var(--paper)] text-[var(--ink-muted)]'
                          }`}
                        >
                          <Star
                            className={`h-4 w-4 ${star <= reviewRating ? 'fill-[var(--gold)] text-[var(--gold)]' : ''}`}
                            aria-hidden="true"
                          />
                        </button>
                      ))}
                    </div>
                  </div>

                  <TextareaField
                    label="Your note"
                    required
                    minLength={5}
                    maxLength={800}
                    value={reviewText}
                    onChange={(e) => setReviewText(e.target.value)}
                    placeholder="Share your thoughts on the shade, texture, or finish…"
                    error={reviewError}
                  />

                  <Button type="submit" busy={reviewBusy} busyLabel="Submitting…">
                    Submit review for approval
                  </Button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Same-category recommendations */}
      {related.length > 0 && (
        <section aria-labelledby="related-heading" className="mt-16 pt-12 border-t border-[var(--rule)]">
          <h2 id="related-heading" className="m-0 text-[34px]">
            More in this collection
          </h2>
          <div className="mt-8 grid grid-cols-2 gap-5 md:grid-cols-4">
            {related.map((item) => (
              <ProductCard key={item.slug} product={item} />
            ))}
          </div>
        </section>
      )}

      {/* Recently viewed */}
      {recentlyViewed.length > 0 && (
        <section aria-labelledby="recent-heading" className="mt-16 pt-12 border-t border-[var(--rule)]">
          <h2 id="recent-heading" className="m-0 text-[30px]">
            Recently viewed
          </h2>
          <div className="mt-8 grid grid-cols-2 gap-5 md:grid-cols-4">
            {recentlyViewed.map((item) => (
              <ProductCard key={item.slug} product={item} />
            ))}
          </div>
        </section>
      )}

      {/* Full-image Zoom Modal */}
      <Modal
        open={zoomOpen}
        onOpenChange={setZoomOpen}
        title={product.name}
        description={`${product.brand} · ${product.finish}`}
      >
        <img
          src={currentImg}
          alt={getGalleryAlt(product.name, product.alt, activeImageIdx)}
          className="mx-auto max-h-[72dvh] w-auto rounded-[12px] object-contain"
        />
      </Modal>
    </div>
  );
}
