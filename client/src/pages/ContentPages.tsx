import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  CreditCard,
  Gift,
  MapPin,
  PackageCheck,
  Palette,
  Pause,
  Play,
  ShoppingBag,
  Truck,
} from 'lucide-react';
import { apiRequest, ApiClientError } from '../lib/api';
import { useSettingsQuery } from '../hooks/useQueries';
import { contactInquirySchema } from '../lib/validation';
import { Button } from '../components/ui/Button';
import { InputField, TextareaField } from '../components/ui/Field';
import {
  DepthCardReveal,
  GlideReveal,
  LUXURY_EASE,
  MaskReveal,
  ParallaxImage,
  Reveal,
} from '../components/ui/MotionPrimitives';

export function AboutPage() {
  useEffect(() => {
    document.title = 'Our Story • MÉLORA Beauty';
  }, []);

  return (
    <div className="pb-20 overflow-x-clip">
      {/* Editorial Hero */}
      <section className="editorial-backdrop border-b border-[var(--rule)] py-14 md:py-22">
        <img
          src="/images/banners/first-light.jpg"
          alt=""
          aria-hidden="true"
          className="editorial-backdrop-img"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10"
          style={{ background: 'var(--hero-scrim)' }}
        />

        <div className="container-melora relative z-10 grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: LUXURY_EASE }}
            className="glass-panel lg:col-span-6 rounded-[28px] p-8 sm:p-10 md:p-12 space-y-5"
          >
            <span className="label-eyebrow text-[var(--wine)]">Our story</span>
            <h1 className="m-0 text-[clamp(38px,5vw,64px)]">MÉLORA Beauty</h1>
            <p className="m-0 text-[17px] leading-relaxed text-[var(--ink)]">
              We’re Jen B. Opeso and groupmates. We imagined a modern beauty counter where you can
              explore a rose-tinted lip color, compare textures effortlessly, see clear peso pricing,
              and order at your own pace. We called it MÉLORA Beauty.
            </p>
            <div className="pt-2">
              <Link
                to="/shop"
                className="btn-primary-contrast inline-flex min-h-[48px] items-center gap-2 rounded-full bg-[var(--ink)] px-7 text-[15px] font-medium text-[var(--ivory)] no-underline hover:bg-[var(--wine)]"
              >
                Explore the collection
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </motion.div>

          <GlideReveal from="right" className="lg:col-span-6">
            <ParallaxImage
              src="/images/lifestyle/shelf.jpg"
              alt="Skincare serum bottles arranged neatly on a bright shelf"
              className="aspect-square rounded-[28px] bg-[var(--blush-soft)] shadow-xl border border-[var(--glass-border-subtle)]"
            />
          </GlideReveal>
        </div>
      </section>

      {/* Mission, Vision, Goal Glass Cards */}
      <section className="container-melora py-16 md:py-22">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {[
            {
              label: 'Mission',
              text: 'Make it easy to compare colors, textures, and prices in one calm, welcoming space.',
            },
            {
              label: 'Vision',
              text: 'A modern luxury beauty counter that feels effortless on every screen.',
            },
            {
              label: 'Goal',
              text: 'Guide every shopper smoothly from discovering a signature shade to tracking their delivery.',
            },
          ].map((item, idx) => (
            <DepthCardReveal key={item.label} delay={idx * 0.08}>
              <div className="glass-panel h-full rounded-[22px] p-7 space-y-3 transition-transform duration-300 hover:-translate-y-1">
                <span className="label-eyebrow text-[var(--wine)]">{item.label}</span>
                <p className="m-0 font-display text-[28px] leading-snug text-[var(--ink)]">
                  {item.text}
                </p>
              </div>
            </DepthCardReveal>
          ))}
        </div>
      </section>

      {/* Skincare Ritual Split */}
      <section className="container-melora">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          <GlideReveal from="left" className="lg:col-span-7">
            <ParallaxImage
              src="/images/lifestyle/ritual.jpg"
              alt="Minimal skincare bottles paired together for a daily ritual"
              className="aspect-[3/2] rounded-[28px] bg-[var(--blush-soft)] shadow-xl border border-[var(--glass-border-subtle)]"
            />
          </GlideReveal>
          <GlideReveal from="right" className="lg:col-span-5">
            <div className="glass-panel rounded-[24px] p-8 space-y-4">
              <span className="label-eyebrow text-[var(--wine)]">A quiet morning</span>
              <h2 className="m-0 text-[38px]">Explore the skincare ritual</h2>
              <p className="m-0 text-[15px] leading-relaxed text-[var(--ink-muted)]">
                Pair gentle cleansers, a fluid serum, and a cloud-soft cream crafted for a calm,
                luminous daily routine.
              </p>
              <div className="pt-2">
                <Link
                  to="/shop?category=skin"
                  className="btn-primary-contrast inline-flex min-h-[48px] items-center gap-2 rounded-full bg-[var(--ink)] px-7 text-[15px] font-medium text-[var(--ivory)] no-underline hover:bg-[var(--wine)]"
                >
                  Explore skincare
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </GlideReveal>
        </div>
      </section>
    </div>
  );
}

const ORDER_JOURNEY = [
  {
    num: '01',
    title: 'Discover your shade',
    short: 'Pick any product & swatch',
    body: 'Browse by category or search by shade name. Open any item to inspect color disks, finish details, and real-time availability.',
    tip: 'Use the Compare icon on product cards to view up to 3 shades side by side.',
    image: '/images/categories/lips.jpg',
    imageAlt: 'Curated lipsticks and cosmetics arranged on rose surface',
    icon: Palette,
    ctaLabel: 'Browse collection',
    ctaHref: '/shop',
  },
  {
    num: '02',
    title: 'Curate your bag & apply vouchers',
    short: 'Review quantities & unlock savings',
    body: 'Add your chosen shades to your bag or use Buy Now for a single item. Apply PETAL50 on orders ₱500+ or GLOW10 on orders ₱1,000+.',
    tip: 'Orders of ₱1,500 or more before discounts automatically enjoy free standard delivery.',
    image: '/images/products/p01.jpg',
    imageAlt: 'Rose Letter Lipstick product photography',
    icon: ShoppingBag,
    ctaLabel: 'Open your bag',
    ctaHref: '/cart',
  },
  {
    num: '03',
    title: 'Choose delivery or pickup',
    short: 'Guest or member checkout',
    body: 'Check out smoothly as a guest or sign in to save order history. Select standard delivery with quick Philippine location search, or free pickup.',
    tip: 'Pick any preset region or choose "Other" at any level to type your address manually.',
    image: '/images/lifestyle/vanity.jpg',
    imageAlt: 'Soft rose vanity essentials',
    icon: MapPin,
    ctaLabel: 'Go to checkout',
    ctaHref: '/checkout',
  },
  {
    num: '04',
    title: 'Select payment & confirm',
    short: 'COD, GCash, or Card',
    body: 'Pick Cash on Delivery, GCash, or Card, review your complete itemized peso summary, and confirm your order in one click.',
    tip: 'Every discount, shipping fee, and subtotal is transparently itemized before you confirm.',
    image: '/images/showcase/pigment.jpg',
    imageAlt: 'Rich rose cosmetic pigment texture swatch',
    icon: CreditCard,
    ctaLabel: 'Explore featured edit',
    ctaHref: '/shop?featured=true',
  },
  {
    num: '05',
    title: 'Print receipt & track live status',
    short: 'Follow every milestone',
    body: 'Copy your unique order reference or print your receipt immediately. Visit Track Order anytime with your reference and email.',
    tip: 'Signed-in shoppers can also reopen receipts and submit product reviews after delivery.',
    image: '/images/lifestyle/ritual.jpg',
    imageAlt: 'Skincare ritual bottles',
    icon: PackageCheck,
    ctaLabel: 'Track an order',
    ctaHref: '/track',
  },
];

export function HowToOrderPage() {
  const [selected, setSelected] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);

  useEffect(() => {
    document.title = 'How to Order • MÉLORA Beauty';
  }, []);

  useEffect(() => {
    if (!autoPlay) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = window.setInterval(() => {
      setSelected((prev) => (prev + 1) % ORDER_JOURNEY.length);
    }, 5200);
    return () => window.clearInterval(id);
  }, [autoPlay]);

  const current = ORDER_JOURNEY[selected]!;
  const CurrentIcon = current.icon;

  return (
    <div className="pb-20 overflow-x-clip">
      {/* Editorial Hero Header */}
      <section className="editorial-backdrop border-b border-[var(--rule)] py-14 md:py-20">
        <img
          src="/images/banners/skin-ritual.jpg"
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
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: LUXURY_EASE }}
            className="glass-panel max-w-3xl rounded-[28px] p-8 sm:p-10 md:p-12"
          >
            <span className="label-eyebrow text-[var(--wine)]">Effortless shopping guide</span>
            <h1 className="mt-3 mb-0 text-[clamp(38px,5vw,66px)]">How to order</h1>
            <p className="mt-4 mb-0 max-w-xl text-[16px] sm:text-[17px] leading-relaxed text-[var(--ink-muted)]">
              Five seamless steps from selecting your perfect shade to tracking your order — with
              clear peso pricing, instant voucher codes, and guest or member checkout.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Interactive Split Visual Timeline */}
      <section className="container-melora py-14 md:py-20">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <MaskReveal>
            <span className="label-eyebrow text-[var(--wine)]">Step-by-step walkthrough</span>
            <h2 className="mt-1 mb-0 text-[34px] sm:text-[44px]">Your ordering journey</h2>
          </MaskReveal>

          <button
            type="button"
            onClick={() => setAutoPlay((p) => !p)}
            className="glass-pill inline-flex min-h-[42px] items-center gap-2 rounded-full px-4 text-[13px] font-medium text-[var(--ink)] hover:border-[var(--ink)] cursor-pointer"
          >
            {autoPlay ? (
              <>
                <Pause className="h-3.5 w-3.5 text-[var(--wine)]" aria-hidden="true" />
                <span>Pause tour</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5 text-[var(--wine)]" aria-hidden="true" />
                <span>Auto-play steps</span>
              </>
            )}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-stretch">
          {/* Left: Vertical Stepper Rail */}
          <div className="lg:col-span-5 flex flex-col gap-3" role="tablist" aria-label="Ordering steps">
            {ORDER_JOURNEY.map((step, idx) => {
              const isActive = idx === selected;
              const StepIcon = step.icon;
              return (
                <button
                  key={step.num}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => {
                    setSelected(idx);
                    setAutoPlay(false);
                  }}
                  className={`relative flex items-center gap-4 rounded-[20px] p-4 sm:p-5 text-left transition-all cursor-pointer ${
                    isActive
                      ? 'text-[var(--ink)]'
                      : 'border border-transparent hover:bg-[var(--paper)]/60 text-[var(--ink-muted)]'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="howToActiveCard"
                      transition={{ type: 'spring', stiffness: 340, damping: 30 }}
                      className="glass-panel absolute inset-0 rounded-[20px] border-[var(--wine)]/60"
                    />
                  )}
                  <span
                    className={`relative z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-full border transition-colors ${
                      isActive
                        ? 'btn-primary-contrast border-[var(--ink)] bg-[var(--ink)] text-[var(--ivory)]'
                        : 'border-[var(--rule-strong)] bg-[var(--paper)] text-[var(--wine)]'
                    }`}
                  >
                    <StepIcon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div className="relative z-10 min-w-0 flex-1">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--wine)] tabular-nums">
                      Step {step.num}
                    </span>
                    <p className="m-0 font-display text-[23px] leading-snug text-[var(--ink)]">
                      {step.title}
                    </p>
                    <p className="m-0 text-[13px] text-[var(--ink-muted)] truncate">{step.short}</p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right: Visual Showcase Card */}
          <GlideReveal from="right" className="lg:col-span-7">
            <div
              role="tabpanel"
              className="glass-panel h-full rounded-[28px] overflow-hidden flex flex-col"
            >
              <div className="relative h-[260px] sm:h-[310px] w-full overflow-hidden bg-[var(--blush-soft)]">
                <AnimatePresence mode="wait">
                  <motion.img
                    key={current.image}
                    src={current.image}
                    alt={current.imageAlt}
                    initial={{ opacity: 0, scale: 1.07 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.5, ease: LUXURY_EASE }}
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                </AnimatePresence>
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent"
                />
                <span className="glass-pill absolute left-5 top-5 inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-[12px] font-semibold uppercase tracking-[0.14em] text-[var(--ink)]">
                  <CurrentIcon className="h-3.5 w-3.5 text-[var(--wine)]" aria-hidden="true" />
                  Step {current.num} of 05
                </span>
              </div>

              <div className="flex-1 p-7 sm:p-9 flex flex-col justify-between gap-6">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={current.num}
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    transition={{ duration: 0.34, ease: LUXURY_EASE }}
                    className="space-y-4"
                  >
                    <h3 className="m-0 font-display text-[34px] sm:text-[40px] leading-tight">
                      {current.title}
                    </h3>
                    <p className="m-0 text-[16px] leading-relaxed text-[var(--ink-muted)]">
                      {current.body}
                    </p>
                    <div className="rounded-[14px] border border-[var(--rule)] bg-[var(--blush-soft)]/60 px-4 py-3 text-[14px] text-[var(--ink)]">
                      <strong className="text-[var(--wine)]">Tip:</strong> {current.tip}
                    </div>
                  </motion.div>
                </AnimatePresence>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--rule)]">
                  <Link
                    to={current.ctaHref}
                    className="btn-primary-contrast inline-flex min-h-[46px] items-center gap-2 rounded-full bg-[var(--ink)] px-7 text-[14px] font-medium text-[var(--ivory)] no-underline hover:bg-[var(--wine)]"
                  >
                    <span>{current.ctaLabel}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setAutoPlay(false);
                        setSelected((s) => (s - 1 + ORDER_JOURNEY.length) % ORDER_JOURNEY.length);
                      }}
                    >
                      Previous
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setAutoPlay(false);
                        setSelected((s) => (s + 1) % ORDER_JOURNEY.length);
                      }}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </GlideReveal>
        </div>
      </section>

      {/* Perks & Vouchers Bento Row */}
      <section className="container-melora pt-6">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {[
            {
              icon: Gift,
              title: 'Voucher codes ready',
              body: 'Use PETAL50 for ₱50 off on ₱500+ or GLOW10 for 10% off on ₱1,000+ (capped at ₱200).',
            },
            {
              icon: Truck,
              title: 'Free shipping at ₱1,500',
              body: 'Flat ₱85 standard delivery, automatically waived once your subtotal reaches ₱1,500. Pickup is always free.',
            },
            {
              icon: PackageCheck,
              title: 'Instant status tracking',
              body: 'Follow your order from placement through confirmation, dispatch or pickup readiness, and completion.',
            },
          ].map((perk, idx) => {
            const Icon = perk.icon;
            return (
              <DepthCardReveal key={perk.title} delay={idx * 0.08}>
                <div className="glass-panel h-full rounded-[22px] p-6 space-y-3">
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[var(--blush-soft)] text-[var(--wine)] border border-[var(--rule)]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h3 className="m-0 font-display text-[26px]">{perk.title}</h3>
                  <p className="m-0 text-[14px] leading-relaxed text-[var(--ink-muted)]">{perk.body}</p>
                </div>
              </DepthCardReveal>
            );
          })}
        </div>
      </section>
    </div>
  );
}

const ALL_FAQS = [
  {
    q: 'Can I order without an account?',
    a: 'Yes, guest checkout is always available. You can check your order progress anytime using your order reference and email.',
  },
  {
    q: 'What payment methods are accepted?',
    a: 'You can select Cash on Delivery, GCash, or Card at checkout.',
  },
  {
    q: 'How do voucher codes work?',
    a: 'Enter PETAL50 for ₱50 off orders of ₱500 or more, or GLOW10 for 10% off orders of ₱1,000 or more (up to ₱200 off). One code may be applied per order.',
  },
  {
    q: 'What are the delivery fees and pickup options?',
    a: 'Standard delivery is ₱85 and becomes free at ₱1,500 before voucher discounts. Store pickup is always free.',
  },
  {
    q: 'Where can I find my receipt?',
    a: 'You can print your receipt right on the order confirmation screen, or view your complete order history under My Account when signed in.',
  },
];

export function FaqPage() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  useEffect(() => {
    document.title = 'FAQ • MÉLORA Beauty';
  }, []);

  return (
    <div className="pb-20 overflow-x-clip">
      <section className="editorial-backdrop border-b border-[var(--rule)] py-12 md:py-16">
        <img src="/images/showcase/water.jpg" alt="" aria-hidden="true" className="editorial-backdrop-img" />
        <div aria-hidden="true" className="absolute inset-0 -z-10" style={{ background: 'var(--hero-scrim)' }} />
        <div className="container-melora max-w-3xl relative z-10">
          <div className="glass-panel rounded-[26px] p-8 sm:p-10">
            <span className="label-eyebrow text-[var(--wine)]">Help center</span>
            <h1 className="mt-2 mb-0 text-[clamp(36px,5vw,56px)]">Frequently asked questions</h1>
          </div>
        </div>
      </section>

      <div className="container-melora pt-10 max-w-3xl">
        <Reveal className="glass-panel rounded-[24px] px-6 sm:px-8 divide-y divide-[var(--rule)]">
          {ALL_FAQS.map((item, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div key={item.q}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenIdx(isOpen ? null : idx)}
                  className="flex min-h-[62px] w-full items-center justify-between gap-4 py-4 text-left text-[17px] font-medium text-[var(--ink)] cursor-pointer hover:text-[var(--wine)]"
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

        <Reveal delay={0.1} className="glass-panel mt-8 rounded-[20px] p-6 flex flex-wrap items-center justify-between gap-4">
          <p className="m-0 text-[15px] text-[var(--ink)]">Still have a question for our team?</p>
          <Link
            to="/contact"
            className="btn-primary-contrast inline-flex min-h-[44px] items-center rounded-full bg-[var(--ink)] px-6 text-[14px] font-medium text-[var(--ivory)] no-underline hover:bg-[var(--wine)]"
          >
            Contact us
          </Link>
        </Reveal>
      </div>
    </div>
  );
}

export function ContactPage() {
  const { data: settings } = useSettingsQuery();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [savedRef, setSavedRef] = useState<string | null>(null);

  useEffect(() => {
    document.title = 'Contact • MÉLORA Beauty';
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrors({});
    setServerError(null);

    const parsed = contactInquirySchema.safeParse({ name, email, message });
    if (!parsed.success) {
      const nextErrs: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const k = String(issue.path[0] ?? 'message');
        if (!nextErrs[k]) nextErrs[k] = issue.message;
      }
      setErrors(nextErrs);
      return;
    }

    setBusy(true);
    try {
      const res = await apiRequest<{ reference: string; status: string }>('/inquiries', {
        method: 'POST',
        body: parsed.data,
      });
      setSavedRef(res.data.reference);
      setName('');
      setEmail('');
      setMessage('');
    } catch (err) {
      if (err instanceof ApiClientError) {
        setServerError(err.message);
        if (err.fields) setErrors(err.fields);
      } else {
        setServerError('We couldn’t send your message right now. Please try again.');
      }
    } finally {
      setBusy(false);
    }
  }

  const contacts = settings?.contacts;
  const hasApprovedContacts = Boolean(
    contacts?.email || contacts?.phone || contacts?.location || (contacts?.socials && contacts.socials.length > 0),
  );

  return (
    <div className="pb-20 overflow-x-clip">
      <section className="editorial-backdrop border-b border-[var(--rule)] py-12 md:py-16">
        <img src="/images/showcase/blend.jpg" alt="" aria-hidden="true" className="editorial-backdrop-img" />
        <div aria-hidden="true" className="absolute inset-0 -z-10" style={{ background: 'var(--hero-scrim)' }} />
        <div className="container-melora max-w-2xl relative z-10">
          <div className="glass-panel rounded-[26px] p-8 sm:p-10">
            <span className="label-eyebrow text-[var(--wine)]">Customer care</span>
            <h1 className="mt-2 mb-0 text-[clamp(36px,5vw,56px)]">Contact us</h1>
            <p className="mt-2 m-0 text-[15px] text-[var(--ink-muted)]">
              Have a question about a shade, voucher, or order reference? Send our team a note below.
            </p>
          </div>
        </div>
      </section>

      <div className="container-melora pt-10 max-w-2xl">
        {savedRef && (
          <div
            role="status"
            className="mb-6 flex items-start gap-3 rounded-[18px] border border-[var(--success)] bg-[var(--success-bg)] p-5 text-[var(--success)]"
          >
            <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="m-0 font-semibold">Your message has been received.</p>
              <p className="m-0 mt-1 text-[14px]">
                Reference: <strong className="font-mono">{savedRef}</strong>
              </p>
            </div>
          </div>
        )}

        <Reveal>
          <form
            onSubmit={(e) => void handleSubmit(e)}
            className="glass-panel rounded-[24px] p-6 sm:p-8 space-y-4"
          >
            <InputField
              label="Full name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              error={errors.name}
            />
            <InputField
              label="Email address"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              error={errors.email}
            />
            <TextareaField
              label="Message"
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Tell us how we can help, including your order reference if applicable…"
              error={errors.message}
            />
            {serverError && (
              <p role="alert" className="m-0 text-[14px] text-[var(--error)]">
                {serverError}
              </p>
            )}
            <Button type="submit" busy={busy} busyLabel="Sending…">
              Send message
            </Button>
          </form>
        </Reveal>

        {hasApprovedContacts && (
          <Reveal delay={0.1} className="glass-panel mt-8 rounded-[20px] p-6 text-[14px] space-y-1.5">
            <h2 className="m-0 font-display text-[24px]">Direct channels</h2>
            {contacts?.email && <p className="m-0">Email: {contacts.email}</p>}
            {contacts?.phone && <p className="m-0">Phone: {contacts.phone}</p>}
            {contacts?.location && <p className="m-0">Location: {contacts.location}</p>}
          </Reveal>
        )}
      </div>
    </div>
  );
}

const POLICIES: Record<string, { title: string; body: string }> = {
  privacy: {
    title: 'Privacy policy',
    body: 'We collect only the details needed to process your orders, maintain your account history, and respond to inquiries. Your shopping bag, favorites, comparison list, and recently viewed items stay stored locally on your browser and can be cleared anytime under Shopping Preferences. Reach out through Contact for any data removal requests.',
  },
  terms: {
    title: 'Terms of service',
    body: 'By browsing and ordering on MÉLORA Beauty, you agree to provide accurate delivery and contact information. Product imagery illustrates shades, finishes, and textures, and availability updates live as orders are placed.',
  },
  shipping: {
    title: 'Shipping and pickup',
    body: 'Standard delivery is ₱85 nationwide and is automatically waived on orders of ₱1,500 or more before voucher discounts. Store pickup is always free. Track every milestone from order confirmation to completion under Track Order.',
  },
  returns: {
    title: 'Returns and refunds',
    body: 'Need to cancel an order? Send us a note through Contact with your order reference before dispatch or pickup readiness and our team will cancel and restock your items promptly.',
  },
};

export function PolicyPage() {
  const { slug } = useParams<{ slug: string }>();
  const policy = slug ? POLICIES[slug] : undefined;

  useEffect(() => {
    document.title = policy ? `${policy.title} • MÉLORA Beauty` : 'Page Not Found • MÉLORA Beauty';
  }, [policy]);

  if (!policy) {
    return <NotFoundPage />;
  }

  return (
    <div className="container-melora py-12 md:py-18 max-w-3xl">
      <Reveal className="glass-panel rounded-[26px] p-8 sm:p-10 space-y-6">
        <div className="pb-5 border-b border-[var(--rule)]">
          <span className="label-eyebrow text-[var(--wine)]">Store policy</span>
          <h1 className="mt-2 mb-0 text-[clamp(34px,5vw,52px)]">{policy.title}</h1>
        </div>

        <p className="text-[17px] leading-relaxed text-[var(--ink)]">{policy.body}</p>

        <div className="pt-6 border-t border-[var(--rule)] flex flex-wrap gap-5 text-[14px]">
          <Link to="/preferences" className="text-[var(--wine)] underline underline-offset-4">
            Shopping preferences
          </Link>
          <Link to="/contact" className="text-[var(--wine)] underline underline-offset-4">
            Contact us
          </Link>
        </div>
      </Reveal>
    </div>
  );
}

export function NotFoundPage() {
  useEffect(() => {
    document.title = 'Page Not Found • MÉLORA Beauty';
  }, []);

  return (
    <div className="container-melora py-20 text-center max-w-xl">
      <Reveal className="glass-panel rounded-[28px] p-10">
        <span className="label-eyebrow text-[var(--wine)]">404</span>
        <h1 className="mt-2 mb-0 text-[clamp(40px,6vw,68px)]">Page not found</h1>
        <p className="mt-3 text-[16px] text-[var(--ink-muted)]">
          The shade or page you were looking for could not be found.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            to="/"
            className="btn-primary-contrast inline-flex min-h-[48px] items-center rounded-full bg-[var(--ink)] px-7 text-[15px] font-medium text-[var(--ivory)] no-underline hover:bg-[var(--wine)]"
          >
            Back to home
          </Link>
          <Link
            to="/shop"
            className="glass-pill inline-flex min-h-[48px] items-center rounded-full px-7 text-[15px] font-medium text-[var(--ink)] no-underline hover:border-[var(--ink)]"
          >
            Browse collection
          </Link>
        </div>
      </Reveal>
    </div>
  );
}
