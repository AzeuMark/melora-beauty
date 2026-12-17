import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowRight, Heart, ShoppingBag, Trash2 } from 'lucide-react';
import { useShopStore } from '../stores/useShopStore';
import { useProductsQuery } from '../hooks/useQueries';
import { Button } from '../components/ui/Button';
import { DepthCardReveal, LUXURY_EASE } from '../components/ui/MotionPrimitives';
import { resolveImageSrc } from '../lib/images';
import { formatPhp } from '../lib/money';

export function WishlistPage() {
  const wishlist = useShopStore((s) => s.wishlist);
  const toggleWishlist = useShopStore((s) => s.toggleWishlist);
  const openQuickView = useShopStore((s) => s.openQuickView);

  const slugParam = wishlist.slice(0, 24).join(',');
  const { data } = useProductsQuery(slugParam ? { slugs: slugParam, limit: 24 } : { limit: 1 });
  const products = slugParam ? (data?.data ?? []) : [];

  useEffect(() => {
    document.title = 'Favorites • MÉLORA Beauty';
  }, []);

  return (
    <div className="pb-20 overflow-x-clip">
      {/* Atmospheric Editorial Hero */}
      <section className="editorial-backdrop border-b border-[var(--rule)] py-12 md:py-16">
        <img src="/images/showcase/pigment.jpg" alt="" aria-hidden="true" className="editorial-backdrop-img" />
        <div aria-hidden="true" className="absolute inset-0 -z-10" style={{ background: 'var(--hero-scrim)' }} />

        <div className="container-melora relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: LUXURY_EASE }}
            className="glass-panel rounded-[28px] p-7 sm:p-10 flex flex-wrap items-end justify-between gap-6"
          >
            <div>
              <span className="label-eyebrow text-[var(--wine)]">Curated shortlist</span>
              <h1 className="mt-2 mb-0 text-[clamp(36px,5vw,56px)]">Your favorites</h1>
              <p className="mt-2 mb-0 text-[15px] text-[var(--ink-muted)]">
                {products.length > 0
                  ? `${products.length} saved shade${products.length > 1 ? 's' : ''} ready whenever you are.`
                  : 'Save your favorite shades and textures to revisit them anytime.'}
              </p>
            </div>

            <Link
              to="/shop"
              className="glass-pill inline-flex min-h-[46px] items-center gap-2 rounded-full px-6 text-[14px] font-medium text-[var(--ink)] no-underline hover:border-[var(--ink)]"
            >
              Browse collection
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </motion.div>
        </div>
      </section>

      <div className="container-melora pt-10">
        {products.length === 0 ? (
          <div className="glass-panel mx-auto max-w-xl rounded-[28px] p-10 sm:p-12 text-center space-y-4">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[var(--blush-soft)] text-[var(--wine)] border border-[var(--rule)]">
              <Heart className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2 className="m-0 font-display text-[32px]">No saved items yet</h2>
            <p className="m-0 text-[15px] text-[var(--ink-muted)]">
              Tap the heart on any product card to save shades you want to compare or pick up later.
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
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {products.map((product, idx) => (
              <DepthCardReveal key={product.slug} delay={idx * 0.06}>
                <article className="glass-card group flex h-full flex-col overflow-hidden rounded-[24px]">
                  <div className="relative aspect-[4/5] w-full overflow-hidden bg-[var(--blush-soft)] border-b border-[var(--rule)]">
                    <Link to={`/product/${product.slug}`} className="block h-full w-full">
                      <img
                        src={resolveImageSrc(product.images[0])}
                        alt={product.alt}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                      />
                    </Link>

                    <button
                      type="button"
                      aria-label={`Remove ${product.name} from favorites`}
                      onClick={() => toggleWishlist(product.slug)}
                      className="glass-pill absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full text-[var(--ink)] hover:text-[var(--error)] hover:border-[var(--error)] cursor-pointer transition-colors"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="flex flex-1 flex-col justify-between gap-4 p-5">
                    <div>
                      <p className="m-0 text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--ink-muted)]">
                        {product.brand} · {product.finish}
                      </p>
                      <h2 className="m-0 mt-1 font-display text-[24px] leading-snug">
                        <Link
                          to={`/product/${product.slug}`}
                          className="no-underline text-[var(--ink)] hover:text-[var(--wine)] transition-colors"
                        >
                          {product.name}
                        </Link>
                      </h2>
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <span className="text-[16px] font-semibold tabular-nums text-[var(--ink)]">
                          {formatPhp(product.priceCentavos)}
                        </span>
                        {product.variants.some((v) => v.hex) && (
                          <div className="flex items-center gap-1" aria-hidden="true">
                            {product.variants
                              .filter((v) => v.hex)
                              .slice(0, 4)
                              .map((v) => (
                                <span
                                  key={v.sku}
                                  className="h-3.5 w-3.5 rounded-full border border-black/15"
                                  style={{ backgroundColor: v.hex! }}
                                />
                              ))}
                          </div>
                        )}
                      </div>
                    </div>

                    <Button
                      size="sm"
                      className="w-full"
                      onClick={() => openQuickView(product.slug)}
                    >
                      <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                      Choose shade
                    </Button>
                  </div>
                </article>
              </DepthCardReveal>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
