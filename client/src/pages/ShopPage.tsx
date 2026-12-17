import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { SlidersHorizontal, X } from 'lucide-react';
import { useCategoriesQuery, useProductsQuery } from '../hooks/useQueries';
import { ProductCard } from '../features/catalog/ProductCard';
import { Button } from '../components/ui/Button';
import { SelectField } from '../components/ui/Select';
import { CheckboxField } from '../components/ui/Checkbox';
import { Drawer } from '../components/ui/Dialog';
import { ErrorState, Skeleton } from '../components/ui/Feedback';
import { LUXURY_EASE, Reveal } from '../components/ui/MotionPrimitives';
import { formatPhp } from '../lib/money';
import { useShopStore } from '../stores/useShopStore';

const SORT_OPTIONS = [
  { value: 'featured', label: 'Featured' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'newest', label: 'Newest' },
  { value: 'bestsellers', label: 'Bestsellers' },
];

const BRAND_OPTIONS = ['', 'MÉLORA Beauty', 'rhode', 'Rare Beauty'];

export function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: categories = [] } = useCategoriesQuery();
  const compareCount = useShopStore((s) => s.compare.length);

  const q = searchParams.get('q') ?? '';
  const category = searchParams.get('category') ?? '';
  const brand = searchParams.get('brand') ?? '';
  const inStock = searchParams.get('inStock') === 'true';
  const featured = searchParams.get('featured') === 'true';
  const sort = searchParams.get('sort') ?? 'featured';
  const minCentavos = searchParams.get('minCentavos') ?? '';
  const maxCentavos = searchParams.get('maxCentavos') ?? '';
  const page = Math.max(1, Number(searchParams.get('page')) || 1);

  const [localQ, setLocalQ] = useState(q);
  const [minPesos, setMinPesos] = useState(minCentavos ? String(Number(minCentavos) / 100) : '');
  const [maxPesos, setMaxPesos] = useState(maxCentavos ? String(Number(maxCentavos) / 100) : '');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  useEffect(() => {
    setLocalQ(q);
  }, [q]);

  useEffect(() => {
    setMinPesos(minCentavos ? String(Number(minCentavos) / 100) : '');
    setMaxPesos(maxCentavos ? String(Number(maxCentavos) / 100) : '');
  }, [minCentavos, maxCentavos]);

  const activeCategoryObj = categories.find((c) => c.slug === category);

  useEffect(() => {
    document.title = activeCategoryObj
      ? `${activeCategoryObj.name} • Shop • MÉLORA Beauty`
      : 'Shop the Collection • MÉLORA Beauty';
  }, [activeCategoryObj]);

  const { data, isLoading, isError, refetch } = useProductsQuery({
    q: q || undefined,
    category: category || undefined,
    brand: brand || undefined,
    inStock: inStock || undefined,
    featured: featured || undefined,
    sort,
    minCentavos: minCentavos || undefined,
    maxCentavos: maxCentavos || undefined,
    page,
    limit: 12,
  });

  function updateParams(updates: Record<string, string | null>, resetPage = true) {
    const next = new URLSearchParams(searchParams);
    for (const [k, v] of Object.entries(updates)) {
      if (v === null || v === '') next.delete(k);
      else next.set(k, v);
    }
    if (resetPage) next.delete('page');
    setSearchParams(next);
  }

  function applyPriceRange() {
    const minVal = minPesos.trim() ? Math.max(0, Math.round(Number(minPesos) * 100)) : null;
    const maxVal = maxPesos.trim() ? Math.max(0, Math.round(Number(maxPesos) * 100)) : null;
    updateParams({
      minCentavos: minVal !== null && !Number.isNaN(minVal) ? String(minVal) : null,
      maxCentavos: maxVal !== null && !Number.isNaN(maxVal) ? String(maxVal) : null,
    });
  }

  function resetAllFilters() {
    setLocalQ('');
    setMinPesos('');
    setMaxPesos('');
    setSearchParams(new URLSearchParams());
  }

  const products = data?.data ?? [];
  const meta = data?.meta ?? { page: 1, limit: 12, total: 0, pages: 1 };

  const activeChips: Array<{ label: string; onRemove: () => void }> = [];
  if (q) activeChips.push({ label: `Search: “${q}”`, onRemove: () => updateParams({ q: null }) });
  if (category) {
    activeChips.push({
      label: `Category: ${activeCategoryObj?.name ?? category}`,
      onRemove: () => updateParams({ category: null }),
    });
  }
  if (brand) activeChips.push({ label: `Brand: ${brand}`, onRemove: () => updateParams({ brand: null }) });
  if (inStock) activeChips.push({ label: 'In stock only', onRemove: () => updateParams({ inStock: null }) });
  if (featured) activeChips.push({ label: 'Featured edit', onRemove: () => updateParams({ featured: null }) });
  if (minCentavos || maxCentavos) {
    const minTxt = minCentavos ? formatPhp(Number(minCentavos)) : '₱0';
    const maxTxt = maxCentavos ? formatPhp(Number(maxCentavos)) : 'Any';
    activeChips.push({
      label: `Price: ${minTxt} – ${maxTxt}`,
      onRemove: () => updateParams({ minCentavos: null, maxCentavos: null }),
    });
  }

  const filterControls = (
    <div className="space-y-6">
      <div>
        <span className="text-[13px] font-medium text-[var(--ink)]">Brand</span>
        <div className="mt-2 flex flex-wrap gap-2">
          {BRAND_OPTIONS.map((b) => {
            const active = brand === b;
            return (
              <button
                key={b || 'all'}
                type="button"
                aria-pressed={active}
                onClick={() => updateParams({ brand: b || null })}
                className={`min-h-[38px] rounded-full border px-3.5 text-[13px] cursor-pointer transition-colors ${
                  active
                    ? 'btn-primary-contrast border-[var(--ink)] bg-[var(--ink)] text-[var(--ivory)]'
                    : 'border-[var(--rule-strong)] bg-[var(--paper)] text-[var(--ink)] hover:border-[var(--ink)]'
                }`}
              >
                {b || 'All brands'}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <span className="text-[13px] font-medium text-[var(--ink)]">Price range (PHP)</span>
        <div className="mt-2 flex items-center gap-2">
          <input
            type="number"
            min={0}
            aria-label="Minimum price in pesos"
            placeholder="Min ₱"
            value={minPesos}
            onChange={(e) => setMinPesos(e.target.value)}
            className="min-h-[44px] w-28 rounded-[10px] border border-[var(--rule-strong)] bg-[var(--paper)] px-3 text-[15px]"
          />
          <span className="text-[var(--ink-muted)]">–</span>
          <input
            type="number"
            min={0}
            aria-label="Maximum price in pesos"
            placeholder="Max ₱"
            value={maxPesos}
            onChange={(e) => setMaxPesos(e.target.value)}
            className="min-h-[44px] w-28 rounded-[10px] border border-[var(--rule-strong)] bg-[var(--paper)] px-3 text-[15px]"
          />
          <Button size="sm" variant="secondary" onClick={applyPriceRange}>
            Apply
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-1">
        <CheckboxField
          label="In stock only"
          checked={inStock}
          onChange={(checked) => updateParams({ inStock: checked ? 'true' : null })}
        />
        <CheckboxField
          label="The MÉLORA Edit (Featured)"
          checked={featured}
          onChange={(checked) => updateParams({ featured: checked ? 'true' : null })}
        />
      </div>
    </div>
  );

  const heroBannerImg = activeCategoryObj?.image ?? '/images/lifestyle/shelf.jpg';

  return (
    <div className="pb-16">
      {/* Modern Editorial Shop Hero with Atmospheric Background & Frosted Glass Bar */}
      <section className="editorial-backdrop border-b border-[var(--rule)] py-12 md:py-16">
        <img
          src={heroBannerImg}
          alt=""
          aria-hidden="true"
          className="editorial-backdrop-img"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10"
          style={{ background: 'var(--hero-scrim)' }}
        />

        <div className="container-melora relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: LUXURY_EASE }}
            className="glass-panel rounded-[26px] p-6 sm:p-8 md:p-10 flex flex-wrap items-end justify-between gap-6"
          >
            <div>
              <span className="label-eyebrow text-[var(--wine)]">
                {activeCategoryObj ? `${activeCategoryObj.name} edit` : '24-item curated assortment'}
              </span>
              <h1 className="mt-2 mb-0 text-[clamp(38px,5vw,64px)]">
                {activeCategoryObj ? activeCategoryObj.name : 'The collection'}
              </h1>
              <p className="mt-2 mb-0 max-w-lg text-[15px] text-[var(--ink-muted)]">
                Swipe any card to preview product &amp; texture studies, filter by shade or price, and explore every finish.
              </p>
            </div>

            <form
              role="search"
              onSubmit={(e) => {
                e.preventDefault();
                updateParams({ q: localQ.trim() || null });
              }}
              className="flex w-full sm:w-auto items-center gap-2"
            >
              <label htmlFor="shop-search" className="sr-only">
                Search products by name, brand, or shade
              </label>
              <input
                id="shop-search"
                type="search"
                value={localQ}
                onChange={(e) => setLocalQ(e.target.value)}
                placeholder="Search name, brand, or shade…"
                className="min-h-[48px] w-full sm:w-[270px] rounded-full border border-[var(--rule-strong)] bg-[var(--paper)]/90 px-5 text-[15px] text-[var(--ink)]"
              />
              <Button type="submit" size="sm">
                Search
              </Button>
            </form>
          </motion.div>
        </div>
      </section>

      <div className="container-melora pt-8">
        {/* Glass Filter & Category Toolbar */}
        <Reveal className="glass-panel rounded-[20px] p-4 flex flex-wrap items-center justify-between gap-4">
          <div role="group" aria-label="Filter by category" className="flex flex-wrap gap-2">
            <button
              type="button"
              aria-pressed={!category}
              onClick={() => updateParams({ category: null })}
              className={`min-h-[40px] rounded-full border px-4 text-[14px] font-medium cursor-pointer transition-all ${
                !category
                  ? 'btn-primary-contrast border-[var(--ink)] bg-[var(--ink)] text-[var(--ivory)] shadow-sm'
                  : 'border-[var(--rule-strong)] bg-[var(--paper)]/80 text-[var(--ink)] hover:border-[var(--ink)]'
              }`}
            >
              All
            </button>
            {categories.map((cat) => {
              const active = category === cat.slug;
              return (
                <button
                  key={cat.slug}
                  type="button"
                  aria-pressed={active}
                  onClick={() => updateParams({ category: cat.slug })}
                  className={`min-h-[40px] rounded-full border px-4 text-[14px] font-medium cursor-pointer transition-all ${
                    active
                      ? 'btn-primary-contrast border-[var(--ink)] bg-[var(--ink)] text-[var(--ivory)] shadow-sm'
                      : 'border-[var(--rule-strong)] bg-[var(--paper)]/80 text-[var(--ink)] hover:border-[var(--ink)]'
                  }`}
                >
                  {cat.name}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {compareCount > 0 && (
              <Link
                to="/compare"
                className="inline-flex min-h-[42px] items-center rounded-full border border-[var(--wine)] bg-[var(--blush-soft)] px-4 text-[13px] font-medium text-[var(--wine)] no-underline"
              >
                Compare ({compareCount}/3)
              </Link>
            )}

            <button
              type="button"
              onClick={() => setMobileFiltersOpen(true)}
              className="glass-pill inline-flex min-h-[42px] items-center gap-2 rounded-full px-4 text-[14px] font-medium text-[var(--ink)] hover:border-[var(--ink)] cursor-pointer"
            >
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
              <span>Filters</span>
            </button>

            <div className="w-[195px]">
              <SelectField
                label="Sort"
                value={sort}
                onValueChange={(v) => updateParams({ sort: v })}
                options={SORT_OPTIONS}
                className="[&>label]:sr-only"
              />
            </div>
          </div>
        </Reveal>

        {/* Active filter chips & result count */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-[14px]">
          <p role="status" aria-live="polite" className="m-0 text-[var(--ink-muted)] tabular-nums">
            {isLoading ? 'Loading catalog…' : `Showing ${products.length} of ${meta.total} products`}
          </p>

          <AnimatePresence>
            {activeChips.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="flex flex-wrap items-center gap-2"
              >
                {activeChips.map((chip) => (
                  <motion.button
                    layout
                    key={chip.label}
                    type="button"
                    onClick={chip.onRemove}
                    className="glass-pill inline-flex min-h-[34px] items-center gap-1.5 rounded-full px-3 text-[13px] text-[var(--ink)] hover:border-[var(--wine)] cursor-pointer"
                  >
                    <span>{chip.label}</span>
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </motion.button>
                ))}
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="text-[13px] font-medium text-[var(--wine)] underline underline-offset-4 cursor-pointer px-2"
                >
                  Clear all
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Staggered Animated Glassmorphic Product Grid */}
        <div className="mt-8">
          {isError ? (
            <ErrorState onRetry={() => void refetch()} />
          ) : isLoading ? (
            <div className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="space-y-3">
                  <Skeleton className="aspect-[4/5] w-full" />
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-4 w-1/3" />
                </div>
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="glass-panel my-12 rounded-[22px] p-10 text-center">
              <h2 className="font-display text-[32px] m-0">No matches found</h2>
              <p className="mt-2 text-[15px] text-[var(--ink-muted)]">
                Try a different shade or clear your filters.
              </p>
              <div className="mt-6">
                <Button onClick={resetAllFilters}>Reset filters</Button>
              </div>
            </div>
          ) : (
            <motion.div
              key={`${category}-${brand}-${q}-${sort}-${page}-${inStock}-${featured}`}
              initial="hidden"
              animate="visible"
              variants={{
                hidden: {},
                visible: { transition: { staggerChildren: 0.05 } },
              }}
              className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 lg:grid-cols-4"
            >
              {products.map((product) => (
                <motion.div
                  key={product.slug}
                  variants={{
                    hidden: { opacity: 0, y: 20, scale: 0.98 },
                    visible: {
                      opacity: 1,
                      y: 0,
                      scale: 1,
                      transition: { duration: 0.48, ease: LUXURY_EASE },
                    },
                  }}
                  className="h-full"
                >
                  <ProductCard product={product} />
                </motion.div>
              ))}
            </motion.div>
          )}
        </div>

        {/* Pagination */}
        {meta.pages > 1 && (
          <nav aria-label="Catalog pagination" className="mt-12 flex items-center justify-center gap-3">
            <Button
              variant="secondary"
              size="sm"
              disabled={page <= 1}
              onClick={() => updateParams({ page: String(page - 1) }, false)}
            >
              Previous
            </Button>
            <span className="text-[14px] text-[var(--ink-muted)] tabular-nums px-2">
              Page {page} of {meta.pages}
            </span>
            <Button
              variant="secondary"
              size="sm"
              disabled={page >= meta.pages}
              onClick={() => updateParams({ page: String(page + 1) }, false)}
            >
              Next
            </Button>
          </nav>
        )}

        {/* Filter Drawer */}
        <Drawer open={mobileFiltersOpen} onOpenChange={setMobileFiltersOpen} title="Filter catalog" side="right">
          <div className="flex flex-col justify-between h-full gap-6">
            {filterControls}
            <div className="border-t border-[var(--rule)] pt-4 flex gap-3">
              <Button variant="secondary" className="flex-1" onClick={resetAllFilters}>
                Reset
              </Button>
              <Button className="flex-1" onClick={() => setMobileFiltersOpen(false)}>
                Apply ({meta.total})
              </Button>
            </div>
          </div>
        </Drawer>
      </div>
    </div>
  );
}
