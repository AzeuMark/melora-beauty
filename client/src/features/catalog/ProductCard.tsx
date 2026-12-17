import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, ChevronRight, Eye, Heart, Scale } from 'lucide-react';
import type { Product } from '../../lib/api';
import { formatPhp, LOW_STOCK_THRESHOLD } from '../../lib/money';
import { getGalleryAlt, resolveImageSrc } from '../../lib/images';
import { useShopStore } from '../../stores/useShopStore';
import { useToastStore } from '../../stores/useToastStore';
import { LUXURY_EASE } from '../../components/ui/MotionPrimitives';

interface ProductCardProps {
  product: Product;
  showCompare?: boolean;
}

export function ProductCard({ product, showCompare = true }: ProductCardProps) {
  const wishlist = useShopStore((s) => s.wishlist);
  const compare = useShopStore((s) => s.compare);
  const toggleWishlist = useShopStore((s) => s.toggleWishlist);
  const toggleCompare = useShopStore((s) => s.toggleCompare);
  const openQuickView = useShopStore((s) => s.openQuickView);
  const pushToast = useToastStore((s) => s.push);

  const images = product.images.length > 0 ? product.images : ['/images/showcase/cream.jpg'];
  const [imgIdx, setImgIdx] = useState(0);
  const [direction, setDirection] = useState(1);
  const touchStartX = useRef<number | null>(null);

  const isSaved = wishlist.includes(product.slug);
  const isCompared = compare.includes(product.slug);
  const totalStock = product.variants.reduce((sum, v) => sum + v.stock, 0);
  const hasLowStock = product.variants.some((v) => v.stock > 0 && v.stock <= LOW_STOCK_THRESHOLD);
  const allSoldOut = totalStock <= 0;

  function stepImage(delta: number, e?: React.MouseEvent) {
    e?.preventDefault();
    e?.stopPropagation();
    if (images.length <= 1) return;
    setDirection(delta);
    setImgIdx((prev) => (prev + delta + images.length) % images.length);
  }

  return (
    <motion.article
      whileHover={{ y: -5 }}
      transition={{ duration: 0.28, ease: LUXURY_EASE }}
      className="glass-card group flex h-full flex-col rounded-[22px] p-3 sm:p-3.5"
    >
      {/* Inner Card Photo Carousel */}
      <div
        onTouchStart={(e) => {
          touchStartX.current = e.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(e) => {
          if (touchStartX.current === null || images.length <= 1) return;
          const dx = (e.changedTouches[0]?.clientX ?? touchStartX.current) - touchStartX.current;
          if (Math.abs(dx) > 35) {
            stepImage(dx < 0 ? 1 : -1);
          }
          touchStartX.current = null;
        }}
        className="relative aspect-[4/5] w-full overflow-hidden rounded-[16px] bg-[var(--blush-soft)]"
      >
        <Link to={`/product/${product.slug}`} className="block h-full w-full relative">
          <AnimatePresence initial={false} mode="popLayout" custom={direction}>
            <motion.img
              key={`${product.slug}-${imgIdx}`}
              src={resolveImageSrc(images[imgIdx])}
              alt={getGalleryAlt(product.name, product.alt, imgIdx)}
              loading="lazy"
              custom={direction}
              initial={{ opacity: 0, x: direction * 28, scale: 1.03 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: direction * -28 }}
              transition={{ duration: 0.34, ease: LUXURY_EASE }}
              className="product-card-img absolute inset-0 h-full w-full object-cover"
            />
          </AnimatePresence>
        </Link>

        {/* Top-left glass stock badge */}
        <div className="pointer-events-none absolute left-2.5 top-2.5 z-10 flex flex-col gap-1">
          {allSoldOut ? (
            <span className="rounded-full bg-[var(--ink)]/90 px-2.5 py-1 text-[11px] font-medium uppercase tracking-wider text-[var(--ivory)] backdrop-blur-md">
              Sold out
            </span>
          ) : hasLowStock ? (
            <span className="glass-pill rounded-full px-2.5 py-1 text-[11px] font-medium uppercase tracking-wider text-[var(--wine)]">
              Low stock
            </span>
          ) : null}
        </div>

        {/* Top-right floating glass favorite button */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.85 }}
          aria-pressed={isSaved}
          aria-label={isSaved ? `Remove ${product.name} from favorites` : `Save ${product.name} to favorites`}
          onClick={() => {
            const added = toggleWishlist(product.slug);
            pushToast({
              message: added ? `Saved ${product.name} to favorites.` : `Removed ${product.name} from favorites.`,
            });
          }}
          className="glass-pill absolute right-2.5 top-2.5 z-10 flex h-9 w-9 items-center justify-center rounded-full text-[var(--ink)] shadow-sm hover:border-[var(--ink)] cursor-pointer"
        >
          <Heart
            className={`h-4 w-4 transition-transform ${isSaved ? 'fill-[var(--wine)] text-[var(--wine)] scale-110' : ''}`}
            aria-hidden="true"
          />
        </motion.button>

        {/* Inner Carousel Arrows + Dots (when product has 2+ images) */}
        {images.length > 1 && (
          <>
            <button
              type="button"
              aria-label={`Previous photo of ${product.name}`}
              onClick={(e) => stepImage(-1, e)}
              className="glass-pill absolute left-2 top-1/2 z-10 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full text-[var(--ink)] opacity-90 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100 transition-opacity cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label={`Next photo of ${product.name}`}
              onClick={(e) => stepImage(1, e)}
              className="glass-pill absolute right-2 top-1/2 z-10 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full text-[var(--ink)] opacity-90 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100 transition-opacity cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>

            <div className="absolute bottom-2.5 left-1/2 z-10 -translate-x-1/2 flex items-center gap-1.5 rounded-full bg-black/30 px-2.5 py-1 backdrop-blur-md">
              {images.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  aria-label={`Photo ${i + 1} of ${images.length} for ${product.name}`}
                  aria-pressed={i === imgIdx}
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setDirection(i > imgIdx ? 1 : -1);
                    setImgIdx(i);
                  }}
                  className={`h-1.5 rounded-full transition-all cursor-pointer ${
                    i === imgIdx ? 'w-4 bg-white' : 'w-1.5 bg-white/55 hover:bg-white/80'
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {/* Caption */}
      <div className="mt-3.5 flex flex-1 flex-col px-1">
        <p className="m-0 text-[11px] uppercase tracking-[0.14em] text-[var(--ink-muted)]">
          {product.brand} · {product.kind}
        </p>
        <h3 className="mt-1 mb-0 font-display text-[21px] sm:text-[23px] leading-snug text-[var(--ink)]">
          <Link to={`/product/${product.slug}`} className="no-underline hover:text-[var(--wine)]">
            {product.name}
          </Link>
        </h3>

        <div className="mt-2 flex items-center justify-between gap-2">
          <span className="text-[15px] font-semibold tabular-nums text-[var(--ink)]">
            {formatPhp(product.priceCentavos)}
          </span>
          <div className="flex items-center gap-1" aria-hidden="true">
            {product.variants.slice(0, 5).map((v) =>
              v.hex ? (
                <span
                  key={v.sku}
                  title={`${v.label}${v.stock === 0 ? ' (Sold out)' : ''}`}
                  className={`inline-block h-3.5 w-3.5 rounded-full border border-black/20 shadow-xs ${
                    v.stock === 0 ? 'opacity-35' : ''
                  }`}
                  style={{ backgroundColor: v.hex }}
                />
              ) : null,
            )}
          </div>
        </div>

        {/* Always-visible glass Quick View & Compare row */}
        <div className="mt-auto pt-3.5 flex items-center gap-2">
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={() => openQuickView(product.slug)}
            className="glass-pill inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-full px-3 text-[13px] font-medium text-[var(--ink)] hover:border-[var(--ink)] hover:bg-[var(--blush-soft)] transition-colors cursor-pointer"
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Quick view</span>
          </motion.button>
          {showCompare && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.92 }}
              aria-pressed={isCompared}
              aria-label={isCompared ? `Remove ${product.name} from compare` : `Compare ${product.name}`}
              onClick={() => {
                const res = toggleCompare(product.slug);
                if (res.limitReached) {
                  pushToast({
                    tone: 'info',
                    message: 'You can compare up to 3 items at once. Visit Compare to swap one out.',
                  });
                } else {
                  pushToast({
                    message: res.added
                      ? `Added ${product.name} to comparison.`
                      : `Removed ${product.name} from comparison.`,
                  });
                }
              }}
              className={`flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-full border transition-colors cursor-pointer ${
                isCompared
                  ? 'btn-primary-contrast border-[var(--ink)] bg-[var(--ink)] text-[var(--ivory)]'
                  : 'glass-pill text-[var(--ink)] hover:border-[var(--ink)]'
              }`}
            >
              <Scale className="h-3.5 w-3.5" aria-hidden="true" />
            </motion.button>
          )}
        </div>
      </div>
    </motion.article>
  );
}
