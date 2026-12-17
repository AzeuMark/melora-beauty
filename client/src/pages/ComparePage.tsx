import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowRight, Scale, ShoppingBag, X } from 'lucide-react';
import { useShopStore } from '../stores/useShopStore';
import { useProductsQuery } from '../hooks/useQueries';
import { Button } from '../components/ui/Button';
import { LUXURY_EASE } from '../components/ui/MotionPrimitives';
import { formatPhp } from '../lib/money';
import { resolveImageSrc } from '../lib/images';

export function ComparePage() {
  const compare = useShopStore((s) => s.compare);
  const removeCompare = useShopStore((s) => s.removeCompare);
  const clearCompare = useShopStore((s) => s.clearCompare);
  const openQuickView = useShopStore((s) => s.openQuickView);

  const slugParam = compare.slice(0, 3).join(',');
  const { data } = useProductsQuery(slugParam ? { slugs: slugParam, limit: 3 } : { limit: 1 });
  const products = slugParam ? (data?.data ?? []) : [];

  useEffect(() => {
    document.title = 'Compare Products • MÉLORA Beauty';
  }, []);

  return (
    <div className="pb-20 overflow-x-clip">
      <section className="editorial-backdrop border-b border-[var(--rule)] py-12 md:py-16">
        <img src="/images/showcase/blend.jpg" alt="" aria-hidden="true" className="editorial-backdrop-img" />
        <div aria-hidden="true" className="absolute inset-0 -z-10" style={{ background: 'var(--hero-scrim)' }} />

        <div className="container-melora relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: LUXURY_EASE }}
            className="glass-panel rounded-[28px] p-7 sm:p-10 flex flex-wrap items-end justify-between gap-6"
          >
            <div>
              <span className="label-eyebrow text-[var(--wine)]">Side-by-side beauty counter</span>
              <h1 className="mt-2 mb-0 text-[clamp(36px,5vw,56px)]">Compare products</h1>
              <p className="mt-2 mb-0 text-[15px] text-[var(--ink-muted)]">
                Evaluate finishes, shade ranges, sizes, and prices side by side.
              </p>
            </div>
            {products.length > 0 && (
              <Button variant="secondary" size="sm" onClick={clearCompare}>
                Clear comparison
              </Button>
            )}
          </motion.div>
        </div>
      </section>

      <div className="container-melora pt-10">
        {products.length < 2 ? (
          <div className="glass-panel mx-auto max-w-xl rounded-[28px] p-10 sm:p-12 text-center space-y-4">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[var(--blush-soft)] text-[var(--wine)] border border-[var(--rule)]">
              <Scale className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2 className="m-0 font-display text-[32px]">
              {products.length === 1 ? 'Pick one more item to compare' : 'Choose 2 or 3 items to compare'}
            </h2>
            <p className="m-0 text-[15px] text-[var(--ink-muted)]">
              Tap the scale icon on any product card to compare price, finish, size, shades, and stock side by side.
            </p>
            <div className="pt-3">
              <Link
                to="/shop"
                className="btn-primary-contrast inline-flex min-h-[48px] items-center gap-2 rounded-full bg-[var(--ink)] px-7 text-[15px] font-medium text-[var(--ivory)] no-underline hover:bg-[var(--wine)]"
              >
                Browse the collection
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        ) : (
          <div className="glass-panel rounded-[26px] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] border-collapse">
                <thead>
                  <tr className="border-b border-[var(--rule)] bg-[var(--ivory)]/55">
                    <th className="p-5 text-left text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--ink-muted)] w-40 align-bottom">
                      Attribute
                    </th>
                    {products.map((p) => (
                      <th key={p.slug} className="p-5 text-left align-top">
                        <div className="flex justify-end">
                          <button
                            type="button"
                            aria-label={`Remove ${p.name} from comparison`}
                            onClick={() => removeCompare(p.slug)}
                            className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--ink-muted)] hover:bg-[var(--blush-soft)] hover:text-[var(--ink)] cursor-pointer"
                          >
                            <X className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                        <img
                          src={resolveImageSrc(p.images[0])}
                          alt={p.alt}
                          className="mt-1 aspect-[4/5] w-40 rounded-[16px] object-cover bg-[var(--blush-soft)] border border-[var(--rule)]"
                        />
                        <p className="mt-3 mb-0 font-display text-[23px] font-normal text-[var(--ink)]">
                          <Link to={`/product/${p.slug}`} className="no-underline hover:text-[var(--wine)]">
                            {p.name}
                          </Link>
                        </p>
                        <Button size="sm" className="mt-3" onClick={() => openQuickView(p.slug)}>
                          <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
                          Choose shade
                        </Button>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--rule)] text-[14px]">
                  <tr>
                    <th className="p-4 pl-5 text-left font-medium text-[var(--ink-muted)]">Price</th>
                    {products.map((p) => (
                      <td key={p.slug} className="p-4 text-[16px] font-semibold tabular-nums text-[var(--ink)]">
                        {formatPhp(p.priceCentavos)}
                      </td>
                    ))}
                  </tr>
                  <tr className="bg-[var(--ivory)]/35">
                    <th className="p-4 pl-5 text-left font-medium text-[var(--ink-muted)]">Brand</th>
                    {products.map((p) => (
                      <td key={p.slug} className="p-4 text-[var(--ink)]">
                        {p.brand}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th className="p-4 pl-5 text-left font-medium text-[var(--ink-muted)]">Type</th>
                    {products.map((p) => (
                      <td key={p.slug} className="p-4 text-[var(--ink)]">
                        {p.kind}
                      </td>
                    ))}
                  </tr>
                  <tr className="bg-[var(--ivory)]/35">
                    <th className="p-4 pl-5 text-left font-medium text-[var(--ink-muted)]">Finish</th>
                    {products.map((p) => (
                      <td key={p.slug} className="p-4 text-[var(--ink)]">
                        {p.finish}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <th className="p-4 pl-5 text-left font-medium text-[var(--ink-muted)]">Size</th>
                    {products.map((p) => (
                      <td key={p.slug} className="p-4 text-[var(--ink)]">
                        {p.size}
                      </td>
                    ))}
                  </tr>
                  <tr className="bg-[var(--ivory)]/35">
                    <th className="p-4 pl-5 text-left font-medium text-[var(--ink-muted)] align-top">
                      Shades &amp; stock
                    </th>
                    {products.map((p) => (
                      <td key={p.slug} className="p-4 align-top">
                        <ul className="list-none p-0 m-0 space-y-2">
                          {p.variants.map((v) => (
                            <li key={v.sku} className="flex items-center gap-2">
                              {v.hex && (
                                <span
                                  className="inline-block h-3.5 w-3.5 rounded-full border border-black/15 shrink-0"
                                  style={{ backgroundColor: v.hex }}
                                />
                              )}
                              <span className="text-[var(--ink)]">{v.label}</span>
                              <span className="text-[12px] text-[var(--ink-muted)]">
                                ({v.stock > 0 ? `${v.stock} left` : 'Sold out'})
                              </span>
                            </li>
                          ))}
                        </ul>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
