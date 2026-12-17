import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Swiper, SwiperSlide } from 'swiper/react';
import { A11y, Autoplay, Keyboard, Pagination } from 'swiper/modules';
import type { Swiper as SwiperInstance } from 'swiper';
import 'swiper/css';
import 'swiper/css/pagination';
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  Palette,
  Pause,
  Play,
  Quote,
  Receipt,
  SearchCheck,
  Star,
} from 'lucide-react';
import { useCategoriesQuery, useProductsQuery, useSettingsQuery } from '../hooks/useQueries';
import { ProductCard } from '../features/catalog/ProductCard';
import { Skeleton, ErrorState } from '../components/ui/Feedback';
import {
  DepthCardReveal,
  GlideReveal,
  LUXURY_EASE,
  MaskReveal,
  ParallaxImage,
  Reveal,
  StaggerGroup,
  StaggerItem,
} from '../components/ui/MotionPrimitives';
import { MeloraMonogram } from '../components/brand/MeloraLogo';
import { resolveImageSrc } from '../lib/images';

const HOW_TO_STEPS = [
  {
    num: '01',
    title: 'Choose your shade or finish',
    body: 'Browse our curated color palette and select an available shade or finish that complements your tone.',
  },
  {
    num: '02',
    title: 'Build your bag & apply vouchers',
    body: 'Add your picks to the bag, review quantities, and apply PETAL50 on ₱500+ or GLOW10 on ₱1,000+.',
  },
  {
    num: '03',
    title: 'Guest or member checkout',
    body: 'Continue as a guest or sign in. Enter your contact details and choose delivery or in-store pickup.',
  },
  {
    num: '04',
    title: 'Confirm your payment method',
    body: 'Choose Cash on Delivery, GCash, or Card, review your itemized summary, and place your order.',
  },
  {
    num: '05',
    title: 'Save & track your reference',
    body: 'Copy your order reference right away and follow every status milestone under Track Order.',
  },
];

const HOME_FAQS = [
  {
    q: 'Can I order without an account?',
    a: 'Yes — guest checkout is available for every order. You can track your order anytime using your reference and email.',
  },
  {
    q: 'What payment options are available?',
    a: 'You can choose Cash on Delivery, GCash, or Card at checkout with full peso total transparency.',
  },
  {
    q: 'How does free shipping work?',
    a: 'Standard delivery is ₱85 and is automatically waived on orders of ₱1,500 or more before voucher discounts. Pickup is always free.',
  },
  {
    q: 'Where can I view or print my receipt?',
    a: 'Your printable receipt appears immediately after checkout, and signed-in members can reopen past receipts anytime under My Account.',
  },
];

const TEXTURE_LOOKBOOK = [
  {
    image: '/images/showcase/pigment.jpg',
    title: 'Velvet Rose Pigments',
    subtitle: 'Satin bullets, sheer lip tints & glassy glosses',
    href: '/shop?category=lips',
  },
  {
    image: '/images/showcase/cream.jpg',
    title: 'Second-Skin Complexion',
    subtitle: 'Weightless foundations, cream concealers & dewy blushes',
    href: '/shop?category=face',
  },
  {
    image: '/images/showcase/powder.jpg',
    title: 'Soft-Focus Eye Finishes',
    subtitle: 'Buildable quads, shimmer singles & defining mascaras',
    href: '/shop?category=eyes',
  },
  {
    image: '/images/showcase/water.jpg',
    title: 'Morning Skin Rituals',
    subtitle: 'Gentle cleansers, fluid serums & cloud-soft creams',
    href: '/shop?category=skin',
  },
  {
    image: '/images/showcase/blend.jpg',
    title: 'Artisan Blending Tools',
    subtitle: 'Ultra-soft brushes & precision sponges for seamless color',
    href: '/shop?category=tools',
  },
];

const CLIENT_STORIES = [
  {
    name: 'Taylor Swift',
    role: 'Singer',
    image: '/images/clients/taylor-swift.jpeg',
    alt: 'Taylor Swift at the MÉLORA Beauty press wall',
    quote:
      'MÉLORA’s satin lip color stays effortless from soundcheck to the final encore — timeless, weightless, and never fades.',
    rating: '10/10',
    favoriteName: 'After Hours Lipstick',
    favoriteHref: '/product/after-hours-lipstick',
  },
  {
    name: 'Lisa Manoban',
    role: 'Global Artist',
    image: '/images/clients/lisa-manoban.jpeg',
    alt: 'Lisa Manoban at the MÉLORA Beauty press wall',
    quote:
      'Soft, luminous, and camera-ready in seconds — MÉLORA gives that effortless rose-lit glow I reach for every day.',
    rating: '10/10',
    favoriteName: 'Sunday Syrup Gloss',
    favoriteHref: '/product/sunday-syrup-gloss',
  },
  {
    name: 'Dasha Taran',
    role: 'Model',
    image: '/images/clients/dasha-taran.jpeg',
    alt: 'Dasha Taran at the MÉLORA Beauty press wall',
    quote:
      'Every texture melts like second skin — MÉLORA makes soft, natural beauty feel genuinely luxurious.',
    rating: '10/10',
    favoriteName: 'Second Light Foundation',
    favoriteHref: '/product/second-light-foundation',
  },
];

function formatHeroHeading(heading: string) {
  const parts = heading.split(',');
  if (parts.length === 2) {
    return (
      <>
        {parts[0]},<br />
        <em className="italic text-[var(--wine)]">{parts[1]?.trim()}</em>
      </>
    );
  }
  const words = heading.split(' ');
  if (words.length >= 3) {
    const splitAt = Math.ceil(words.length / 2);
    return (
      <>
        {words.slice(0, splitAt).join(' ')}
        <br />
        <em className="italic text-[var(--wine)]">{words.slice(splitAt).join(' ')}</em>
      </>
    );
  }
  return heading;
}

export function HomePage() {
  const { data: settings, isError: settingsError, refetch: refetchSettings } = useSettingsQuery();
  const { data: categories = [] } = useCategoriesQuery();
  const {
    data: featuredRes,
    isLoading: featuredLoading,
    isError: featuredError,
    refetch: refetchFeatured,
  } = useProductsQuery({ featured: true, limit: 12 });
  const { data: bestsellersRes } = useProductsQuery({
    sort: 'bestsellers',
    hasSales: true,
    limit: 8,
  });

  const banners = settings?.banners ?? [
    {
      image: '/images/banners/first-light.jpg',
      alt: 'Pink cosmetic containers and a makeup brush on a soft blush background',
      eyebrow: 'The everyday edit',
      heading: 'Your Beauty, Softly Elevated.',
      body: 'From a rose-tinted lip to a soft wash of blush, find the colors that feel like you.',
      cta: 'Explore all',
      href: '/shop',
    },
  ];

  const [slide, setSlide] = useState(0);
  const [heroAutoplay, setHeroAutoplay] = useState(true);
  const [heroHovered, setHeroHovered] = useState(false);
  const [activeStep, setActiveStep] = useState(0);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const touchStartX = useRef<number | null>(null);
  const featuredSwiperRef = useRef<SwiperInstance | null>(null);
  const categorySwiperRef = useRef<SwiperInstance | null>(null);

  useEffect(() => {
    document.title = 'MÉLORA Beauty • Your Beauty, Softly Elevated.';
  }, []);

  // Auto-playing hero banner (respects prefers-reduced-motion & pauses on hover)
  useEffect(() => {
    if (!heroAutoplay || heroHovered || banners.length <= 1) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = window.setInterval(() => {
      setSlide((prev) => (prev + 1) % banners.length);
    }, 5500);
    return () => window.clearInterval(id);
  }, [heroAutoplay, heroHovered, banners.length]);

  const safeSlide = slide % banners.length;
  const currentBanner = banners[safeSlide]!;
  const featured = featuredRes?.data ?? [];
  const bestsellers = bestsellersRes?.data ?? [];

  function goSlide(delta: number) {
    setSlide((prev) => (prev + delta + banners.length) % banners.length);
  }

  return (
    <div className="overflow-x-clip">
      {/* Auto-Playing Full-Bleed Atmospheric Hero with Frosted Glass Card */}
      <section
        aria-label="Featured collection hero"
        onMouseEnter={() => setHeroHovered(true)}
        onMouseLeave={() => setHeroHovered(false)}
        onTouchStart={(e) => {
          touchStartX.current = e.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(e) => {
          if (touchStartX.current === null) return;
          const dx = (e.changedTouches[0]?.clientX ?? touchStartX.current) - touchStartX.current;
          if (Math.abs(dx) > 45) {
            goSlide(dx < 0 ? 1 : -1);
          }
          touchStartX.current = null;
        }}
        className="relative min-h-[600px] lg:min-h-[680px] flex items-center overflow-hidden border-b border-[var(--rule)]"
      >
        {/* Full-bleed crossfading editorial hero photography */}
        <div className="absolute inset-0 z-0 bg-[var(--blush-soft)]">
          <AnimatePresence mode="sync">
            <motion.img
              key={`${currentBanner.image}-${safeSlide}`}
              src={resolveImageSrc(currentBanner.image)}
              alt={currentBanner.alt}
              loading={safeSlide === 0 ? 'eager' : 'lazy'}
              initial={{ opacity: 0, scale: 1.08 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.85, ease: LUXURY_EASE }}
              className="absolute inset-0 h-full w-full object-cover"
            />
          </AnimatePresence>
          <div
            aria-hidden="true"
            className="absolute inset-0"
            style={{ background: 'var(--hero-scrim)' }}
          />
        </div>

        {/* Floating Glassmorphic Hero Copy Card */}
        <div className="container-melora relative z-10 py-14 md:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-8">
            <motion.div
              initial={{ opacity: 0, y: 26, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.72, ease: LUXURY_EASE }}
              className="glass-panel lg:col-span-7 xl:col-span-6 rounded-[28px] p-7 sm:p-10 md:p-12"
            >
              <AnimatePresence mode="wait">
                <motion.div
                  key={safeSlide}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.42, ease: LUXURY_EASE }}
                >
                  <span className="label-eyebrow text-[var(--wine)]">
                    {currentBanner.eyebrow}
                  </span>

                  <h1 aria-live="polite" className="mt-5 mb-0">
                    {formatHeroHeading(currentBanner.heading)}
                  </h1>

                  <p className="mt-5 max-w-[440px] text-[16px] sm:text-[17px] leading-relaxed text-[var(--ink-muted)]">
                    {currentBanner.body}
                  </p>

                  <div className="mt-8 flex flex-wrap items-center gap-4">
                    <Link
                      to={currentBanner.href}
                      className="btn-primary-contrast inline-flex min-h-[50px] items-center gap-2.5 rounded-full bg-[var(--ink)] px-8 text-[15px] font-medium text-[var(--ivory)] no-underline hover:bg-[var(--wine)] transition-all duration-200 hover:shadow-lg active:translate-y-px"
                    >
                      <span>{currentBanner.cta}</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                    <Link
                      to="/about"
                      className="glass-pill inline-flex min-h-[50px] items-center rounded-full px-6 text-[14px] font-medium text-[var(--ink)] no-underline hover:border-[var(--ink)] transition-colors"
                    >
                      Our Story
                    </Link>
                  </div>
                </motion.div>
              </AnimatePresence>

              {banners.length > 1 && (
                <div className="mt-9 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--rule)] pt-5">
                  <div className="flex items-center gap-2">
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.9 }}
                      aria-label="Previous hero slide"
                      onClick={() => goSlide(-1)}
                      className="glass-pill flex h-10 w-10 items-center justify-center rounded-full text-[var(--ink)] hover:border-[var(--ink)] cursor-pointer"
                    >
                      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    </motion.button>
                    <span className="label-eyebrow tabular-nums px-1.5">
                      {String(safeSlide + 1).padStart(2, '0')} / {String(banners.length).padStart(2, '0')}
                    </span>
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.9 }}
                      aria-label="Next hero slide"
                      onClick={() => goSlide(1)}
                      className="glass-pill flex h-10 w-10 items-center justify-center rounded-full text-[var(--ink)] hover:border-[var(--ink)] cursor-pointer"
                    >
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </motion.button>
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.9 }}
                      aria-label={heroAutoplay ? 'Pause hero autoplay' : 'Play hero autoplay'}
                      onClick={() => setHeroAutoplay((p) => !p)}
                      className="glass-pill flex h-10 w-10 items-center justify-center rounded-full text-[var(--ink-muted)] hover:text-[var(--ink)] hover:border-[var(--ink)] cursor-pointer"
                    >
                      {heroAutoplay ? (
                        <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Play className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                    </motion.button>
                  </div>

                  {/* Interactive slide indicator pills */}
                  <div className="flex items-center gap-2" role="group" aria-label="Hero slide indicators">
                    {banners.map((b, i) => (
                      <button
                        key={b.eyebrow + i}
                        type="button"
                        aria-label={`Go to slide ${i + 1}: ${b.eyebrow}`}
                        aria-pressed={i === safeSlide}
                        onClick={() => setSlide(i)}
                        className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                          i === safeSlide
                            ? 'w-8 bg-[var(--wine)]'
                            : 'w-2.5 bg-[var(--ink-muted)]/40 hover:bg-[var(--ink-muted)]'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              )}
            </motion.div>

            {/* Floating glass brand signature card on desktop */}
            <motion.div
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.85, delay: 0.2, ease: LUXURY_EASE }}
              className="hidden lg:flex lg:col-span-5 xl:col-span-6 flex-col items-end justify-end self-end gap-3"
            >
              <div className="glass-panel rounded-[22px] p-5 max-w-[310px] space-y-3">
                <div className="flex items-center gap-3">
                  <MeloraMonogram size={44} />
                  <div>
                    <p className="m-0 text-[11px] uppercase tracking-[0.16em] text-[var(--wine)] font-medium">
                      MÉLORA Signature
                    </p>
                    <p className="m-0 font-display text-[19px] leading-tight text-[var(--ink)]">
                      Curated shade edit
                    </p>
                  </div>
                </div>
                <p className="m-0 text-[13px] leading-relaxed text-[var(--ink-muted)]">
                  24 essentials · 49 thoughtfully curated shades in transparent peso pricing.
                </p>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {settingsError && (
        <div className="container-melora pt-6">
          <ErrorState
            title="Live store settings temporarily unavailable"
            message="Showing default storefront banners. Tap below to reconnect."
            onRetry={() => void refetchSettings()}
          />
        </div>
      )}

      {/* Five ways to start — Bidirectional Depth-Lift Category Carousel */}
      <section aria-labelledby="categories-heading" className="container-melora py-16 md:py-24">
        <MaskReveal className="flex flex-wrap items-end justify-between gap-4 pb-8 border-b border-[var(--rule)]">
          <div>
            <span className="label-eyebrow text-[var(--wine)]">Curated categories</span>
            <h2 id="categories-heading" className="mt-2 mb-0">
              Five ways to start
            </h2>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex lg:hidden items-center gap-2">
              <button
                type="button"
                aria-label="Previous category"
                onClick={() => categorySwiperRef.current?.slidePrev()}
                className="glass-pill flex h-10 w-10 items-center justify-center rounded-full text-[var(--ink)] cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Next category"
                onClick={() => categorySwiperRef.current?.slideNext()}
                className="glass-pill flex h-10 w-10 items-center justify-center rounded-full text-[var(--ink)] cursor-pointer"
              >
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <Link
              to="/shop"
              className="text-[14px] font-medium text-[var(--wine)] underline underline-offset-4 hover:text-[var(--ink)]"
            >
              Browse all 24 items →
            </Link>
          </div>
        </MaskReveal>

        <div className="mt-8">
          <Swiper
            modules={[Pagination, Keyboard, A11y]}
            onSwiper={(s) => {
              categorySwiperRef.current = s;
            }}
            spaceBetween={18}
            slidesPerView={1.35}
            keyboard={{ enabled: true }}
            pagination={{ clickable: true }}
            breakpoints={{
              520: { slidesPerView: 2.3, spaceBetween: 18 },
              768: { slidesPerView: 3.3, spaceBetween: 20 },
              1024: { slidesPerView: 5, spaceBetween: 22 },
            }}
            className="melora-swiper !pb-10"
          >
            {categories.map((cat, idx) => (
              <SwiperSlide key={cat.slug}>
                <DepthCardReveal delay={idx * 0.05}>
                  <Link
                    to={`/shop?category=${encodeURIComponent(cat.slug)}`}
                    className="group relative block aspect-[4/5] w-full overflow-hidden rounded-[22px] bg-[var(--blush-soft)] shadow-md no-underline border border-[var(--glass-border-subtle)] transition-transform duration-300 hover:-translate-y-1.5"
                  >
                    <img
                      src={resolveImageSrc(cat.image)}
                      alt={`${cat.name} category`}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-108"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent"
                    />
                    <div className="glass-panel absolute inset-x-3 bottom-3 flex items-center justify-between rounded-[14px] px-4 py-3">
                      <span className="font-display text-[23px] leading-none text-[var(--ink)] group-hover:text-[var(--wine)] transition-colors">
                        {cat.name}
                      </span>
                      <ArrowRight
                        className="h-4 w-4 text-[var(--ink)] transition-transform duration-200 group-hover:translate-x-1"
                        aria-hidden="true"
                      />
                    </div>
                  </Link>
                </DepthCardReveal>
              </SwiperSlide>
            ))}
          </Swiper>
        </div>
      </section>

      {/* The MÉLORA edit — Atmospheric Background + Auto-Playing Featured Carousel */}
      <section
        aria-labelledby="featured-heading"
        className="editorial-backdrop border-y border-[var(--rule)] py-16 md:py-24"
      >
        <img
          src="/images/showcase/cream.jpg"
          alt=""
          aria-hidden="true"
          loading="lazy"
          className="editorial-backdrop-img"
        />

        <div className="container-melora relative z-10">
          <MaskReveal className="flex flex-wrap items-end justify-between gap-4 pb-8">
            <div>
              <span className="label-eyebrow text-[var(--wine)]">Signature favorites</span>
              <h2 id="featured-heading" className="mt-2 mb-0">
                The MÉLORA edit
              </h2>
            </div>
            <div className="flex items-center gap-2.5">
              <motion.button
                type="button"
                whileTap={{ scale: 0.9 }}
                aria-label="Scroll featured products left"
                onClick={() => featuredSwiperRef.current?.slidePrev()}
                className="glass-pill flex h-11 w-11 items-center justify-center rounded-full text-[var(--ink)] hover:border-[var(--ink)] cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              </motion.button>
              <motion.button
                type="button"
                whileTap={{ scale: 0.9 }}
                aria-label="Scroll featured products right"
                onClick={() => featuredSwiperRef.current?.slideNext()}
                className="glass-pill flex h-11 w-11 items-center justify-center rounded-full text-[var(--ink)] hover:border-[var(--ink)] cursor-pointer"
              >
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </motion.button>
            </div>
          </MaskReveal>

          {featuredError ? (
            <ErrorState onRetry={() => void refetchFeatured()} />
          ) : featuredLoading ? (
            <div className="grid grid-cols-2 gap-5 md:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="space-y-3">
                  <Skeleton className="aspect-[4/5] w-full" />
                  <Skeleton className="h-5 w-3/4" />
                  <Skeleton className="h-4 w-1/3" />
                </div>
              ))}
            </div>
          ) : (
            <Swiper
              modules={[Autoplay, Pagination, Keyboard, A11y]}
              onSwiper={(s) => {
                featuredSwiperRef.current = s;
              }}
              autoplay={{
                delay: 4200,
                disableOnInteraction: true,
                pauseOnMouseEnter: true,
              }}
              spaceBetween={20}
              slidesPerView={1.25}
              keyboard={{ enabled: true }}
              pagination={{ clickable: true }}
              breakpoints={{
                540: { slidesPerView: 2.15, spaceBetween: 20 },
                860: { slidesPerView: 3.15, spaceBetween: 22 },
                1180: { slidesPerView: 4, spaceBetween: 24 },
              }}
              className="melora-swiper !pb-12 !pt-2"
            >
              {featured.map((product, idx) => (
                <SwiperSlide key={product.slug} className="!h-auto">
                  <DepthCardReveal delay={(idx % 4) * 0.06} className="h-full">
                    <ProductCard product={product} />
                  </DepthCardReveal>
                </SwiperSlide>
              ))}
            </Swiper>
          )}
        </div>
      </section>

      {/* Auto-Playing Editorial Textures & Finishes Lookbook Carousel */}
      <section aria-labelledby="lookbook-heading" className="container-melora py-16 md:py-22">
        <MaskReveal className="flex flex-wrap items-end justify-between gap-4 pb-8">
          <div>
            <span className="label-eyebrow text-[var(--wine)]">Sensory finishes</span>
            <h2 id="lookbook-heading" className="mt-2 mb-0">
              Textures in motion
            </h2>
          </div>
          <Link
            to="/shop"
            className="text-[14px] font-medium text-[var(--wine)] underline underline-offset-4"
          >
            Explore all textures →
          </Link>
        </MaskReveal>

        <Swiper
          modules={[Autoplay, Pagination, A11y]}
          loop
          speed={850}
          autoplay={{
            delay: 3400,
            disableOnInteraction: false,
            pauseOnMouseEnter: true,
          }}
          spaceBetween={20}
          slidesPerView={1.15}
          pagination={{ clickable: true }}
          breakpoints={{
            640: { slidesPerView: 2.1, spaceBetween: 20 },
            1024: { slidesPerView: 3, spaceBetween: 24 },
          }}
          className="melora-swiper !pb-11"
        >
          {TEXTURE_LOOKBOOK.map((item) => (
            <SwiperSlide key={item.title}>
              <Link
                to={item.href}
                className="group relative block aspect-[16/10] overflow-hidden rounded-[22px] bg-[var(--blush-soft)] border border-[var(--glass-border-subtle)] no-underline shadow-md"
              >
                <img
                  src={item.image}
                  alt={item.title}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-108"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent"
                />
                <div className="glass-panel absolute inset-x-3.5 bottom-3.5 rounded-[16px] px-4 py-3.5 flex items-center justify-between gap-3">
                  <div>
                    <p className="m-0 font-display text-[22px] leading-tight text-[var(--ink)] group-hover:text-[var(--wine)] transition-colors">
                      {item.title}
                    </p>
                    <p className="m-0 mt-0.5 text-[12px] text-[var(--ink-muted)]">{item.subtitle}</p>
                  </div>
                  <ArrowRight
                    className="h-4 w-4 shrink-0 text-[var(--ink)] transition-transform group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </div>
              </Link>
            </SwiperSlide>
          ))}
        </Swiper>
      </section>

      {/* Bestsellers Carousel — Shown ONLY after completed orders exist */}
      {bestsellers.length > 0 && (
        <section aria-labelledby="bestsellers-heading" className="container-melora py-12 md:py-18">
          <MaskReveal className="flex flex-wrap items-end justify-between gap-4 pb-8 border-b border-[var(--rule)]">
            <div>
              <span className="label-eyebrow text-[var(--wine)]">Most loved</span>
              <h2 id="bestsellers-heading" className="mt-2 mb-0">
                Bestsellers
              </h2>
            </div>
            <Link
              to="/shop?sort=bestsellers"
              className="text-[14px] font-medium text-[var(--wine)] underline underline-offset-4"
            >
              View ranking →
            </Link>
          </MaskReveal>
          <div className="mt-8">
            <Swiper
              modules={[Autoplay, Pagination, Keyboard, A11y]}
              autoplay={{ delay: 4500, pauseOnMouseEnter: true, disableOnInteraction: true }}
              spaceBetween={20}
              slidesPerView={1.25}
              pagination={{ clickable: true }}
              breakpoints={{
                540: { slidesPerView: 2.15 },
                860: { slidesPerView: 3.15 },
                1180: { slidesPerView: 4 },
              }}
              className="melora-swiper !pb-11 !pt-2"
            >
              {bestsellers.map((product) => (
                <SwiperSlide key={product.slug} className="!h-auto">
                  <ProductCard product={product} />
                </SwiperSlide>
              ))}
            </Swiper>
          </div>
        </section>
      )}

      {/* On the vanity — Continuous Scroll-Linked Parallax + Glide Split */}
      <section aria-labelledby="vanity-heading" className="container-melora py-16 md:py-24">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          <GlideReveal from="left" className="lg:col-span-6">
            <ParallaxImage
              src="/images/lifestyle/vanity.jpg"
              alt="Soft rose cosmetics and brushes arranged on a vanity surface"
              className="rounded-[28px] bg-[var(--blush-soft)] shadow-xl border border-[var(--glass-border-subtle)] aspect-square"
            >
              <div className="glass-panel absolute bottom-4 left-4 right-4 sm:right-auto rounded-[16px] px-4 py-3">
                <p className="m-0 text-[11px] uppercase tracking-[0.14em] text-[var(--wine)] font-medium">
                  Five-minute morning edit
                </p>
                <p className="m-0 mt-0.5 font-display text-[20px] text-[var(--ink)]">
                  Soft rose lip, cheek veil &amp; silk fan brush
                </p>
              </div>
            </ParallaxImage>
          </GlideReveal>

          <div className="lg:col-span-6 lg:pl-8 space-y-6">
            <GlideReveal from="right">
              <span className="label-eyebrow text-[var(--wine)]">Editorial pairing</span>
              <h2 id="vanity-heading" className="mt-2 mb-0">
                On the vanity
              </h2>
              <p className="mt-4 mb-0 max-w-lg text-[16px] leading-relaxed text-[var(--ink-muted)]">
                Three soft-toned staples designed to work together in a calm everyday ritual —
                from a satin rose lip to a whisper of cheek powder swept on with gentle bristles.
              </p>
            </GlideReveal>

            <StaggerGroup className="space-y-3" stagger={0.1}>
              {[
                {
                  slug: 'rose-letter-lipstick',
                  name: 'Rose Letter Lipstick',
                  note: 'Satin rose lip in Tea Rose, Fig, or Cocoa · ₱395',
                },
                {
                  slug: 'tea-party-blush',
                  name: 'Tea Party Blush',
                  note: 'Soft cheek powder in Biscuit, Petal, or Rosewood · ₱395',
                },
                {
                  slug: 'silk-fan-brush',
                  name: 'Silk Fan Brush',
                  note: 'Rounded bristles for effortless cheek blending · ₱295',
                },
              ].map((item) => (
                <StaggerItem key={item.slug}>
                  <Link
                    to={`/product/${item.slug}`}
                    className="glass-card flex items-center justify-between gap-4 rounded-[18px] px-5 py-4 no-underline group"
                  >
                    <div>
                      <p className="m-0 font-display text-[24px] text-[var(--ink)] group-hover:text-[var(--wine)] transition-colors">
                        {item.name}
                      </p>
                      <p className="m-0 text-[13px] text-[var(--ink-muted)]">{item.note}</p>
                    </div>
                    <span className="glass-pill flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[var(--ink)] group-hover:border-[var(--wine)]">
                      <ArrowRight
                        className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
                        aria-hidden="true"
                      />
                    </span>
                  </Link>
                </StaggerItem>
              ))}
            </StaggerGroup>
          </div>
        </div>
      </section>

      {/* Why shop here? — Frosted Glass Bento Cards over Atmospheric Backdrop */}
      <section
        aria-labelledby="why-heading"
        className="editorial-backdrop border-y border-[var(--rule)] py-16 md:py-24"
      >
        <img
          src="/images/lifestyle/ritual.jpg"
          alt=""
          aria-hidden="true"
          loading="lazy"
          className="editorial-backdrop-img"
        />

        <div className="container-melora relative z-10">
          <MaskReveal className="max-w-xl">
            <span className="label-eyebrow text-[var(--wine)]">Thoughtful details</span>
            <h2 id="why-heading" className="mt-2 mb-0">
              Why shop MÉLORA?
            </h2>
          </MaskReveal>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
            {[
              {
                icon: Palette,
                title: 'Named shade swatches',
                body: 'Inspect color disks, finish labels, and live stock availability for every single shade before adding to your bag.',
              },
              {
                icon: Receipt,
                title: 'Clear peso totals',
                body: 'Every line item, voucher discount (PETAL50, GLOW10), and ₱85 delivery or free pickup total is itemized transparently.',
              },
              {
                icon: SearchCheck,
                title: 'Effortless order tracking',
                body: 'Check out as a guest or member, print your receipt anytime, and follow every order update with your reference number.',
              },
            ].map((item, idx) => {
              const Icon = item.icon;
              return (
                <DepthCardReveal key={item.title} delay={idx * 0.08}>
                  <div className="glass-panel h-full rounded-[22px] p-7 transition-transform duration-300 hover:-translate-y-1.5">
                    <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[var(--blush-soft)] text-[var(--wine)] border border-[var(--rule)]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <h3 className="mt-5 mb-2 font-display text-[28px]">{item.title}</h3>
                    <p className="m-0 text-[15px] text-[var(--ink-muted)] leading-relaxed">{item.body}</p>
                  </div>
                </DepthCardReveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* Client Stories & Reviews — Editorial Portrait Cards */}
      <section aria-labelledby="client-stories-heading" className="container-melora py-16 md:py-24">
        <div className="flex flex-wrap items-end justify-between gap-6 pb-8 border-b border-[var(--rule)]">
          <MaskReveal>
            <span className="label-eyebrow text-[var(--wine)]">Client stories</span>
            <h2 id="client-stories-heading" className="mt-2 mb-0">
              Loved by our muses
            </h2>
          </MaskReveal>

          <Reveal delay={0.1} className="flex items-center gap-3">
            <div className="flex items-center gap-0.5" aria-hidden="true">
              {[0, 1, 2, 3, 4].map((starIdx) => (
                <Star
                  key={starIdx}
                  className="h-4 w-4 fill-[var(--gold)] text-[var(--gold)]"
                />
              ))}
            </div>
            <span className="text-[14px] font-semibold tabular-nums text-[var(--ink)]">
              10/10
            </span>
            <span className="text-[13px] text-[var(--ink-muted)]">Client reviews</span>
          </Reveal>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-7 md:grid-cols-3">
          {CLIENT_STORIES.map((client, idx) => (
            <DepthCardReveal key={client.name} delay={idx * 0.1}>
              <article className="glass-panel group flex h-full flex-col overflow-hidden rounded-[26px] transition-all duration-500 hover:-translate-y-2 hover:shadow-2xl">
                <div className="relative aspect-[3/4] w-full overflow-hidden bg-[var(--blush-soft)] border-b border-[var(--rule)]">
                  <img
                    src={client.image}
                    alt={client.alt}
                    loading="lazy"
                    className="h-full w-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/20 to-transparent"
                  />
                </div>

                <div className="flex flex-1 flex-col justify-between p-6 sm:p-7">
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <div className="flex items-center gap-0.5" aria-hidden="true">
                          {[0, 1, 2, 3, 4].map((starIdx) => (
                            <Star
                              key={starIdx}
                              className="h-3.5 w-3.5 fill-[var(--gold)] text-[var(--gold)]"
                            />
                          ))}
                        </div>
                        <span className="text-[12px] font-semibold tabular-nums tracking-wide text-[var(--wine)]">
                          <span className="sr-only">Rated </span>
                          {client.rating}
                        </span>
                      </div>
                      <Quote
                        className="h-4 w-4 text-[var(--gold)] opacity-75"
                        aria-hidden="true"
                      />
                    </div>

                    <blockquote className="m-0 mt-4 font-display italic text-[22px] leading-snug text-[var(--ink)]">
                      “{client.quote}”
                    </blockquote>
                  </div>

                  <div className="mt-6 flex items-end justify-between gap-3 border-t border-[var(--rule)] pt-4">
                    <div>
                      <p className="m-0 font-display text-[24px] font-semibold leading-tight text-[var(--ink)]">
                        {client.name}
                      </p>
                      <p className="m-0 mt-0.5 text-[11px] font-medium uppercase tracking-[0.16em] text-[var(--wine)]">
                        {client.role}
                      </p>
                    </div>
                    <Link
                      to={client.favoriteHref}
                      className="text-right text-[12px] font-medium text-[var(--ink-muted)] hover:text-[var(--wine)] underline underline-offset-4 transition-colors"
                    >
                      {client.favoriteName}
                    </Link>
                  </div>
                </div>
              </article>
            </DepthCardReveal>
          ))}
        </div>
      </section>

      {/* Interactive How-to-Order Guide */}
      <section aria-labelledby="guide-heading" className="container-melora py-16 md:py-24">
        <MaskReveal className="flex flex-wrap items-end justify-between gap-4 pb-8 border-b border-[var(--rule)]">
          <div>
            <span className="label-eyebrow text-[var(--wine)]">Simple shopping journey</span>
            <h2 id="guide-heading" className="mt-2 mb-0">
              How to order
            </h2>
          </div>
          <Link
            to="/how-to-order"
            className="text-[14px] font-medium text-[var(--wine)] underline underline-offset-4"
          >
            Full ordering guide →
          </Link>
        </MaskReveal>

        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5 flex flex-col gap-2" role="tablist" aria-label="Ordering steps">
            {HOW_TO_STEPS.map((s, idx) => (
              <button
                key={s.num}
                type="button"
                role="tab"
                aria-selected={activeStep === idx}
                onClick={() => setActiveStep(idx)}
                className={`relative flex min-h-[56px] items-center gap-4 rounded-[16px] px-4 py-3 text-left transition-colors cursor-pointer ${
                  activeStep === idx ? 'text-[var(--ink)]' : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                }`}
              >
                {activeStep === idx && (
                  <motion.span
                    layoutId="activeStepHighlight"
                    transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                    className="glass-panel absolute inset-0 rounded-[16px] border-[var(--ink)]"
                  />
                )}
                <span className="relative z-10 font-display text-[24px] text-[var(--wine)] tabular-nums">
                  {s.num}
                </span>
                <span className="relative z-10 text-[15px] font-medium">{s.title}</span>
              </button>
            ))}
          </div>

          <GlideReveal from="right" className="lg:col-span-7">
            <div
              role="tabpanel"
              className="glass-panel h-full flex flex-col justify-center rounded-[24px] p-8 md:p-12 overflow-hidden"
            >
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeStep}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.3, ease: LUXURY_EASE }}
                >
                  <span className="label-eyebrow text-[var(--wine)]">
                    Step {HOW_TO_STEPS[activeStep]!.num} of 05
                  </span>
                  <h3 className="mt-3 mb-0 font-display text-[36px]">
                    {HOW_TO_STEPS[activeStep]!.title}
                  </h3>
                  <p className="mt-4 text-[17px] leading-relaxed text-[var(--ink-muted)]">
                    {HOW_TO_STEPS[activeStep]!.body}
                  </p>
                  <div className="mt-8 flex flex-wrap gap-3">
                    <Link
                      to="/shop"
                      className="btn-primary-contrast inline-flex min-h-[46px] items-center rounded-full bg-[var(--ink)] px-7 text-[14px] font-medium text-[var(--ivory)] no-underline hover:bg-[var(--wine)]"
                    >
                      Start shopping
                    </Link>
                    {activeStep < HOW_TO_STEPS.length - 1 && (
                      <button
                        type="button"
                        onClick={() => setActiveStep((s) => s + 1)}
                        className="glass-pill inline-flex min-h-[46px] items-center rounded-full px-5 text-[14px] font-medium text-[var(--ink)] hover:border-[var(--ink)] cursor-pointer"
                      >
                        Next step →
                      </button>
                    )}
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </GlideReveal>
        </div>
      </section>

      {/* Animated FAQ Accordion */}
      <section aria-labelledby="faq-heading" className="border-t border-[var(--rule)] py-16 md:py-22">
        <div className="container-melora max-w-3xl">
          <MaskReveal className="text-center">
            <span className="label-eyebrow text-[var(--wine)]">Quick answers</span>
            <h2 id="faq-heading" className="mt-2 mb-0">
              Frequently asked questions
            </h2>
          </MaskReveal>

          <Reveal delay={0.08} className="glass-panel mt-8 rounded-[24px] px-6 sm:px-8 divide-y divide-[var(--rule)]">
            {HOME_FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex min-h-[62px] w-full items-center justify-between gap-4 py-4 text-left font-medium text-[16px] text-[var(--ink)] cursor-pointer hover:text-[var(--wine)]"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`h-5 w-5 shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-[var(--wine)]' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.28, ease: LUXURY_EASE }}
                        className="overflow-hidden"
                      >
                        <p className="pb-5 m-0 text-[15px] leading-relaxed text-[var(--ink-muted)]">
                          {item.a}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </Reveal>

          <div className="mt-8 text-center">
            <Link
              to="/faq"
              className="text-[14px] font-medium text-[var(--wine)] underline underline-offset-4"
            >
              Read all FAQs &amp; policies →
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
