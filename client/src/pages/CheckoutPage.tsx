import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Banknote,
  Check,
  CreditCard,
  Lock,
  MapPin,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Store,
  Tag,
  Truck,
} from 'lucide-react';
import { useShopStore } from '../stores/useShopStore';
import { useLocationsQuery, useSessionQuery } from '../hooks/useQueries';
import { apiRequest, ApiClientError, type OrderReceipt, type QuoteResponse } from '../lib/api';
import { formatPhp, FREE_SHIPPING_THRESHOLD_CENTAVOS } from '../lib/money';
import { checkoutContactSchema, deliveryAddressSchema } from '../lib/validation';
import { resolveImageSrc } from '../lib/images';
import { Button } from '../components/ui/Button';
import { InputField } from '../components/ui/Field';
import { LocationCombobox } from '../components/ui/Combobox';
import { CheckboxField } from '../components/ui/Checkbox';
import { Modal } from '../components/ui/Dialog';
import { LUXURY_EASE } from '../components/ui/MotionPrimitives';
import { useToastStore } from '../stores/useToastStore';

type PaymentChoice = 'cod' | 'gcash' | 'card';

export function CheckoutPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const isBuyNow = searchParams.get('mode') === 'buy-now';

  const navState = (location.state ?? {}) as {
    fulfillment?: 'delivery' | 'pickup';
    voucherCode?: string;
  };

  const bag = useShopStore((s) => s.bag);
  const buyNowLine = useShopStore((s) => s.buyNowLine);
  const removePurchasedSkus = useShopStore((s) => s.removePurchasedSkus);
  const clearBuyNow = useShopStore((s) => s.clearBuyNow);
  const setLastReceipt = useShopStore((s) => s.setLastReceipt);
  const openAuthDrawer = useShopStore((s) => s.openAuthDrawer);
  const pushToast = useToastStore((s) => s.push);

  const { data: session } = useSessionQuery();
  const { data: locations } = useLocationsQuery();

  const activeLines = useMemo(() => {
    if (isBuyNow && buyNowLine) return [buyNowLine];
    return bag;
  }, [isBuyNow, buyNowLine, bag]);

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [fulfillment, setFulfillment] = useState<'delivery' | 'pickup'>(navState.fulfillment ?? 'delivery');
  const [voucherInput, setVoucherInput] = useState(navState.voucherCode ?? '');
  const [appliedVoucher, setAppliedVoucher] = useState(navState.voucherCode ?? '');
  const [quote, setQuote] = useState<QuoteResponse | null>(null);
  const [quoteBusy, setQuoteBusy] = useState(false);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [voucherError, setVoucherError] = useState<string | null>(null);

  // Step 2: Contact & Address
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [region, setRegion] = useState('');
  const [province, setProvince] = useState('');
  const [city, setCity] = useState('');
  const [barangay, setBarangay] = useState('');
  const [street, setStreet] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (session?.user) {
      setName((prev) => prev || session.user!.name);
      setEmail((prev) => prev || session.user!.email);
    }
  }, [session?.user]);

  // Step 3: Payment & Idempotency
  const [method, setMethod] = useState<PaymentChoice>('gcash');
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);
  const [confirmChecked, setConfirmChecked] = useState(false);
  const [submitBusy, setSubmitBusy] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [sessionExpiredPrompt, setSessionExpiredPrompt] = useState(false);

  const [idempotencyKey, setIdempotencyKey] = useState<string>(() => crypto.randomUUID());
  const [lastFingerprint, setLastFingerprint] = useState<string>('');

  useEffect(() => {
    document.title = 'Checkout • MÉLORA Beauty';
  }, []);

  const requestQuote = useCallback(
    async (nextFulfillment: 'delivery' | 'pickup', code: string) => {
      if (activeLines.length === 0) {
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
            items: activeLines.map((i) => ({ sku: i.sku, qty: i.qty })),
            fulfillment: nextFulfillment,
            ...(code ? { voucherCode: code } : {}),
          },
        });
        setQuote(res.data);
        setAppliedVoucher(res.data.voucherCode ?? '');
        setIdempotencyKey(crypto.randomUUID());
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
    [activeLines],
  );

  useEffect(() => {
    void requestQuote(fulfillment, appliedVoucher);
  }, [activeLines, fulfillment, appliedVoucher, requestQuote]);

  const regionOptions = useMemo(() => (locations?.regions ?? []).map((r) => r.name), [locations]);
  const selectedRegionObj = useMemo(
    () => (locations?.regions ?? []).find((r) => r.name === region),
    [locations, region],
  );
  const isNcr = region.trim().toUpperCase() === 'NCR';
  const provinceOptions = useMemo(
    () =>
      (selectedRegionObj?.provinces ?? [])
        .map((p) => p.name)
        .filter((n): n is string => Boolean(n)),
    [selectedRegionObj],
  );
  const selectedProvinceObj = useMemo(() => {
    if (!selectedRegionObj) return undefined;
    if (isNcr) return selectedRegionObj.provinces.find((p) => p.name === null);
    return selectedRegionObj.provinces.find((p) => p.name === province);
  }, [selectedRegionObj, isNcr, province]);
  const cityOptions = useMemo(
    () => (selectedProvinceObj?.cities ?? []).map((c) => c.name),
    [selectedProvinceObj],
  );
  const selectedCityObj = useMemo(
    () => (selectedProvinceObj?.cities ?? []).find((c) => c.name === city),
    [selectedProvinceObj, city],
  );
  const barangayOptions = useMemo(
    () => selectedCityObj?.barangays ?? [],
    [selectedCityObj],
  );

  function handleFulfillmentChange(next: 'delivery' | 'pickup') {
    setFulfillment(next);
    if (next === 'pickup') {
      setRegion('');
      setProvince('');
      setCity('');
      setBarangay('');
      setStreet('');
      setPostalCode('');
    }
  }

  function validateStep2(): boolean {
    const errs: Record<string, string> = {};
    const contactRes = checkoutContactSchema.safeParse({ name, email, mobile });
    if (!contactRes.success) {
      for (const issue of contactRes.error.issues) {
        const k = String(issue.path[0] ?? 'contact');
        if (!errs[k]) errs[k] = issue.message;
      }
    }

    if (fulfillment === 'delivery') {
      const addrRes = deliveryAddressSchema.safeParse({
        region,
        province: isNcr ? null : province || null,
        city,
        barangay,
        street,
        postalCode,
      });
      if (!addrRes.success) {
        for (const issue of addrRes.error.issues) {
          const k = String(issue.path[0] ?? 'address');
          if (!errs[k]) errs[k] = issue.message;
        }
      }
      if (!isNcr && !province.trim()) {
        errs.province = 'Select or enter a province (NCR does not require one).';
      }
    }

    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  }

  function openConfirmationDialog() {
    setSubmitError(null);
    setConfirmChecked(false);
    setConfirmDialogOpen(true);
  }

  async function handlePlaceOrder() {
    if (!quote || !confirmChecked) return;

    const payload = {
      quoteToken: quote.quoteToken,
      items: activeLines.map((i) => ({ sku: i.sku, qty: i.qty })),
      fulfillment,
      ...(appliedVoucher ? { voucherCode: appliedVoucher } : {}),
      customer: {
        name: name.trim(),
        email: email.trim(),
        mobile: mobile.trim(),
      },
      ...(fulfillment === 'delivery'
        ? {
            address: {
              region: region.trim(),
              province: isNcr ? null : province.trim(),
              city: city.trim(),
              barangay: barangay.trim(),
              street: street.trim(),
              postalCode: postalCode.trim(),
            },
          }
        : {}),
      method,
      simulationAccepted: true as const,
    };

    const fingerprint = JSON.stringify({ ...payload, quoteToken: undefined });
    let keyToUse = idempotencyKey;
    if (lastFingerprint && lastFingerprint !== fingerprint) {
      keyToUse = crypto.randomUUID();
      setIdempotencyKey(keyToUse);
    }
    setLastFingerprint(fingerprint);

    setSubmitBusy(true);
    setSubmitError(null);
    try {
      const res = await apiRequest<OrderReceipt>('/orders', {
        method: 'POST',
        headers: { 'Idempotency-Key': keyToUse },
        body: payload,
      });

      setLastReceipt(res.data);
      if (isBuyNow) {
        clearBuyNow();
      } else {
        removePurchasedSkus(activeLines.map((i) => i.sku));
      }
      setConfirmDialogOpen(false);
      navigate('/confirmation');
    } catch (err) {
      if (err instanceof ApiClientError) {
        if (err.status === 401) {
          setSessionExpiredPrompt(true);
          setConfirmDialogOpen(false);
          return;
        }
        if (err.code === 'QUOTE_CHANGED' && err.quote) {
          setQuote(err.quote);
          setIdempotencyKey(crypto.randomUUID());
          setConfirmChecked(false);
          setSubmitError(
            'Totals changed since your previous quote. Review the updated amount and confirm again.',
          );
          return;
        }
        if (err.code === 'QUOTE_EXPIRED') {
          await requestQuote(fulfillment, appliedVoucher);
          setConfirmChecked(false);
          setSubmitError('Your quote expired. We refreshed it — review totals and confirm again.');
          return;
        }
        if (err.code === 'STOCK_CHANGED') {
          setConfirmDialogOpen(false);
          setQuoteError(err.message);
          setStep(1);
          pushToast({ tone: 'error', message: err.message });
          return;
        }
        setSubmitError(err.message);
      } else {
        setSubmitError(
          'Connection timed out. Tap "Place order" again to safely retry without duplicating your order.',
        );
      }
    } finally {
      setSubmitBusy(false);
    }
  }

  if (activeLines.length === 0) {
    return (
      <div className="editorial-backdrop min-h-[64vh] flex items-center py-16">
        <img src="/images/lifestyle/vanity.jpg" alt="" aria-hidden="true" className="editorial-backdrop-img" />
        <div aria-hidden="true" className="absolute inset-0 -z-10" style={{ background: 'var(--hero-scrim)' }} />
        <div className="container-melora relative z-10 max-w-lg text-center">
          <div className="glass-panel rounded-[28px] p-9 sm:p-11 space-y-4">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[var(--blush-soft)] text-[var(--wine)] border border-[var(--rule)]">
              <ShoppingBag className="h-6 w-6" aria-hidden="true" />
            </div>
            <h1 className="m-0 text-[38px]">Nothing to check out</h1>
            <p className="m-0 text-[15px] text-[var(--ink-muted)]">
              Your bag is empty. Explore the collection to select your favorite shades.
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
        </div>
      </div>
    );
  }

  const progressPct = quote
    ? Math.min(100, Math.round((quote.totals.subtotalCentavos / FREE_SHIPPING_THRESHOLD_CENTAVOS) * 100))
    : 0;

  const STEPS = [
    { num: 1 as const, label: 'Bag & Voucher', sub: 'Delivery & promo' },
    { num: 2 as const, label: 'Contact & Delivery', sub: 'Recipient details' },
    { num: 3 as const, label: 'Payment & Review', sub: 'Confirm order' },
  ];

  return (
    <div className="pb-20 overflow-x-clip">
      {/* Editorial Header */}
      <section className="editorial-backdrop border-b border-[var(--rule)] py-10 md:py-14">
        <img src="/images/lifestyle/vanity.jpg" alt="" aria-hidden="true" className="editorial-backdrop-img" />
        <div aria-hidden="true" className="absolute inset-0 -z-10" style={{ background: 'var(--hero-scrim)' }} />

        <div className="container-melora relative z-10">
          <div className="glass-panel rounded-[28px] p-6 sm:p-8 md:p-10 flex flex-wrap items-end justify-between gap-6">
            <div>
              <Link
                to="/cart"
                className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--wine)] no-underline hover:underline underline-offset-4"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Back to bag
              </Link>
              <div className="mt-3">
                <span className="label-eyebrow text-[var(--wine)]">
                  {isBuyNow ? 'Express checkout' : 'Secure checkout'}
                </span>
                <h1 className="mt-1.5 mb-0 text-[clamp(34px,4.5vw,54px)]">Checkout</h1>
              </div>
              <p className="mt-2 m-0 text-[14px] text-[var(--ink-muted)] max-w-lg">
                Review your bag, enter your contact and delivery preferences, and confirm your order.
              </p>
            </div>

            {!session?.user && (
              <button
                type="button"
                onClick={() => openAuthDrawer('login', '/checkout')}
                className="glass-pill inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 text-[13px] font-medium text-[var(--ink)] hover:border-[var(--ink)] cursor-pointer"
              >
                <Lock className="h-3.5 w-3.5 text-[var(--wine)]" aria-hidden="true" />
                Have an account? Sign in
              </button>
            )}
          </div>
        </div>
      </section>

      <div className="container-melora pt-8">
        {sessionExpiredPrompt && (
          <div
            role="alert"
            className="mb-6 rounded-[18px] border border-[var(--error)] bg-[var(--error-bg)] p-4 flex flex-wrap items-center justify-between gap-3"
          >
            <span className="text-[14px] text-[var(--error)]">
              Your session expired. Sign in again — your local bag is preserved.
            </span>
            <button
              type="button"
              onClick={() => openAuthDrawer('login', '/checkout')}
              className="btn-primary-contrast rounded-full bg-[var(--ink)] px-5 py-2 text-[13px] font-medium text-[var(--ivory)] cursor-pointer"
            >
              Sign in again
            </button>
          </div>
        )}

        {/* Editorial Progress Stepper */}
        <ol
          className="glass-panel rounded-[22px] p-2.5 sm:p-3 grid grid-cols-3 gap-2 list-none m-0"
          aria-label="Checkout steps"
        >
          {STEPS.map((s) => {
            const isActive = step === s.num;
            const isDone = step > s.num;
            return (
              <li key={s.num}>
                <button
                  type="button"
                  disabled={s.num > step}
                  onClick={() => {
                    if (s.num < step) setStep(s.num);
                  }}
                  className={`w-full flex items-center justify-center sm:justify-start gap-3 rounded-[16px] px-3 sm:px-4 py-3 text-left transition-all ${
                    isActive
                      ? 'btn-primary-contrast bg-[var(--ink)] text-[var(--ivory)] shadow-sm'
                      : isDone
                        ? 'bg-[var(--ivory)] text-[var(--ink)] border border-[var(--rule)] hover:border-[var(--ink)] cursor-pointer'
                        : 'text-[var(--ink-muted)] opacity-75 cursor-default'
                  }`}
                >
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[12px] font-semibold tabular-nums ${
                      isActive
                        ? 'bg-[var(--ivory)]/20 text-[var(--ivory)]'
                        : isDone
                          ? 'bg-[var(--wine)] text-[#FAF6F0]'
                          : 'border border-[var(--rule-strong)] text-[var(--ink-muted)]'
                    }`}
                  >
                    {isDone ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : s.num}
                  </span>
                  <div className="hidden sm:block min-w-0">
                    <span className="block text-[13px] font-semibold leading-tight truncate">
                      {s.num}. {s.label}
                    </span>
                    <span className={`block text-[11px] truncate ${isActive ? 'opacity-80' : 'text-[var(--ink-muted)]'}`}>
                      {s.sub}
                    </span>
                  </div>
                  <span className="sm:hidden text-[12px] font-semibold truncate">{s.label.split(' ')[0]}</span>
                </button>
              </li>
            );
          })}
        </ol>

        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
          {/* Left column: active step */}
          <div className="lg:col-span-7 space-y-6">
            {quoteError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-[18px] border border-[var(--error)] bg-[var(--error-bg)] p-4 text-[14px] text-[var(--error)]"
              >
                <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="m-0 font-medium">{quoteError}</p>
                  <Link to="/cart" className="mt-1 inline-block underline underline-offset-4">
                    Adjust quantities in bag →
                  </Link>
                </div>
              </div>
            )}

            <AnimatePresence mode="wait">
              {/* STEP 1 */}
              {step === 1 && (
                <motion.section
                  key="checkout-step-1"
                  initial={{ opacity: 0, x: -16 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 16 }}
                  transition={{ duration: 0.28, ease: LUXURY_EASE }}
                  className="glass-panel rounded-[26px] p-6 sm:p-8 space-y-6"
                >
                  <div>
                    <span className="label-eyebrow text-[var(--wine)]">Step 01</span>
                    <h2 className="m-0 mt-1 font-display text-[30px]">Fulfillment &amp; voucher</h2>
                  </div>

                  <div role="radiogroup" aria-label="Fulfillment option" className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {(
                      [
                        {
                          id: 'delivery' as const,
                          title: 'Standard delivery',
                          desc: '₱85 · Free at ₱1,500 before discounts',
                          icon: Truck,
                        },
                        {
                          id: 'pickup' as const,
                          title: 'Store pickup',
                          desc: '₱0 · Ready at our counter, no address needed',
                          icon: Store,
                        },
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
                          onClick={() => handleFulfillmentChange(opt.id)}
                          className={`flex items-start gap-3.5 rounded-[18px] border p-4 text-left cursor-pointer transition-all ${
                            active
                              ? 'border-[var(--wine)] bg-[var(--blush-soft)] shadow-[0_0_0_1px_var(--wine)]'
                              : 'border-[var(--rule-strong)] bg-[var(--paper)]/70 hover:border-[var(--ink)]'
                          }`}
                        >
                          <div
                            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border ${
                              active
                                ? 'border-[var(--wine)] bg-[var(--wine)] text-[#FAF6F0]'
                                : 'border-[var(--rule)] bg-[var(--ivory)] text-[var(--wine)]'
                            }`}
                          >
                            <Icon className="h-4 w-4" aria-hidden="true" />
                          </div>
                          <div>
                            <span className="block font-semibold text-[15px] text-[var(--ink)]">
                              {opt.title}
                            </span>
                            <span className="block mt-0.5 text-[12px] text-[var(--ink-muted)] leading-snug">
                              {opt.desc}
                            </span>
                          </div>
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
                            : `Add ${formatPhp(quote.remainingForFreeShippingCentavos)} more for free standard delivery.`}
                        </span>
                        <span className="text-[12px] font-semibold tabular-nums text-[var(--wine)]">
                          {progressPct}%
                        </span>
                      </div>
                      <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[var(--rule)]">
                        <div
                          className="h-full rounded-full bg-[var(--wine)] transition-all duration-500"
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
                      void requestQuote(fulfillment, clean);
                    }}
                    className="space-y-3 border-t border-[var(--rule)] pt-5"
                  >
                    <label htmlFor="checkout-voucher" className="block text-[13px] font-medium text-[var(--ink)]">
                      Voucher code (PETAL50 or GLOW10)
                    </label>
                    <div className="flex gap-2">
                      <input
                        id="checkout-voucher"
                        type="text"
                        value={voucherInput}
                        onChange={(e) => setVoucherInput(e.target.value)}
                        placeholder="Enter PETAL50 or GLOW10"
                        className="min-h-[48px] flex-1 rounded-full border border-[var(--rule-strong)] bg-[var(--ivory)] px-5 text-[14px] uppercase tracking-wider text-[var(--ink)]"
                      />
                      <Button type="submit" variant="secondary" size="sm" busy={quoteBusy}>
                        Apply
                      </Button>
                    </div>

                    {/* Quick-tap voucher suggestions */}
                    {!appliedVoucher && (
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[12px] text-[var(--ink-muted)]">Available codes:</span>
                        {['PETAL50', 'GLOW10'].map((code) => (
                          <button
                            key={code}
                            type="button"
                            onClick={() => {
                              setVoucherInput(code);
                              void requestQuote(fulfillment, code);
                            }}
                            className="inline-flex items-center gap-1 rounded-full border border-[var(--rule-strong)] bg-[var(--ivory)] px-3 py-1 text-[11px] font-mono font-semibold text-[var(--wine)] hover:border-[var(--wine)] cursor-pointer transition-colors"
                          >
                            <Tag className="h-3 w-3" aria-hidden="true" />
                            {code}
                          </button>
                        ))}
                      </div>
                    )}

                    {appliedVoucher && (
                      <div className="flex items-center justify-between rounded-[14px] border border-[var(--success)]/30 bg-[var(--success-bg)] px-4 py-2.5 text-[13px] text-[var(--success)]">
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
                          className="font-medium underline underline-offset-4 cursor-pointer"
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

                  <div className="flex justify-end border-t border-[var(--rule)] pt-5">
                    <Button disabled={!quote || quoteBusy} onClick={() => setStep(2)}>
                      Continue to contact details
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </div>
                </motion.section>
              )}

              {/* STEP 2 */}
              {step === 2 && (
                <motion.section
                  key="checkout-step-2"
                  initial={{ opacity: 0, x: 16 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -16 }}
                  transition={{ duration: 0.28, ease: LUXURY_EASE }}
                  className="glass-panel rounded-[26px] p-6 sm:p-8 space-y-6"
                >
                  <div className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                      <span className="label-eyebrow text-[var(--wine)]">Step 02</span>
                      <h2 className="m-0 mt-1 font-display text-[30px]">
                        Contact &amp; {fulfillment === 'delivery' ? 'delivery address' : 'pickup info'}
                      </h2>
                    </div>
                    {!session?.user && (
                      <button
                        type="button"
                        onClick={() => openAuthDrawer('login', '/checkout')}
                        className="text-[13px] font-medium text-[var(--wine)] underline underline-offset-4 cursor-pointer"
                      >
                        Sign in instead
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <InputField
                      label="Full name"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your full name"
                      error={fieldErrors.name}
                    />
                    <InputField
                      label="Email address"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      help="Used to track your order status."
                      error={fieldErrors.email}
                    />
                  </div>

                  <InputField
                    label="Philippine mobile number"
                    required
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    placeholder="09170000000"
                    help="Format: 09XXXXXXXXX or +639XXXXXXXXX."
                    error={fieldErrors.mobile}
                  />

                  {fulfillment === 'delivery' && (
                    <div className="space-y-4 border-t border-[var(--rule)] pt-6">
                      <div className="flex items-start gap-2.5">
                        <MapPin className="h-5 w-5 text-[var(--wine)] shrink-0 mt-1" aria-hidden="true" />
                        <div>
                          <h3 className="m-0 font-display text-[24px]">Delivery address</h3>
                          <p className="m-0 mt-0.5 text-[13px] text-[var(--ink-muted)]">
                            Select a preset location or choose &ldquo;Other&rdquo; at any level for manual entry.
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <LocationCombobox
                          label="Region"
                          required
                          options={regionOptions}
                          value={region}
                          onChange={(next) => {
                            setRegion(next);
                            setProvince('');
                            setCity('');
                            setBarangay('');
                          }}
                          error={fieldErrors.region}
                        />

                        {!isNcr ? (
                          <LocationCombobox
                            label="Province"
                            required
                            options={provinceOptions}
                            value={province}
                            disabled={!region}
                            onChange={(next) => {
                              setProvince(next);
                              setCity('');
                              setBarangay('');
                            }}
                            error={fieldErrors.province}
                          />
                        ) : (
                          <div className="flex flex-col justify-center rounded-[14px] border border-[var(--rule)] bg-[var(--ivory)] px-4 py-2 text-[13px] text-[var(--ink-muted)]">
                            NCR addresses do not require a province.
                          </div>
                        )}

                        <LocationCombobox
                          label="City / Municipality"
                          required
                          options={cityOptions}
                          value={city}
                          disabled={!region || (!isNcr && !province)}
                          onChange={(next) => {
                            setCity(next);
                            setBarangay('');
                          }}
                          error={fieldErrors.city}
                        />

                        <LocationCombobox
                          label="Barangay"
                          required
                          options={barangayOptions}
                          value={barangay}
                          disabled={!city}
                          onChange={setBarangay}
                          error={fieldErrors.barangay}
                        />
                      </div>

                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                        <div className="sm:col-span-2">
                          <InputField
                            label="Street / building"
                            required
                            value={street}
                            onChange={(e) => setStreet(e.target.value)}
                            placeholder="House no., street name"
                            error={fieldErrors.street}
                          />
                        </div>
                        <InputField
                          label="4-digit postal code"
                          required
                          maxLength={4}
                          inputMode="numeric"
                          value={postalCode}
                          onChange={(e) => setPostalCode(e.target.value.replace(/\D/g, '').slice(0, 4))}
                          placeholder="9024"
                          error={fieldErrors.postalCode}
                        />
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap justify-between gap-3 border-t border-[var(--rule)] pt-5">
                    <Button variant="secondary" onClick={() => setStep(1)}>
                      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                      Back to bag
                    </Button>
                    <Button
                      onClick={() => {
                        if (validateStep2()) setStep(3);
                      }}
                    >
                      Continue to payment
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </div>
                </motion.section>
              )}

              {/* STEP 3 */}
              {step === 3 && (
                <motion.section
                  key="checkout-step-3"
                  initial={{ opacity: 0, x: 16 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -16 }}
                  transition={{ duration: 0.28, ease: LUXURY_EASE }}
                  className="glass-panel rounded-[26px] p-6 sm:p-8 space-y-6"
                >
                  <div>
                    <span className="label-eyebrow text-[var(--wine)]">Step 03</span>
                    <h2 className="m-0 mt-1 font-display text-[30px]">Payment &amp; order review</h2>
                    <p className="m-0 mt-1 text-[14px] text-[var(--ink-muted)]">
                      Choose your preferred payment method and review your details before placing your order.
                    </p>
                  </div>

                  <div role="radiogroup" aria-label="Payment method" className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                    {[
                      { id: 'cod' as const, label: 'Cash on Delivery', sub: 'Pay upon delivery', icon: Banknote },
                      { id: 'gcash' as const, label: 'GCash', sub: 'E-wallet checkout', icon: Smartphone },
                      { id: 'card' as const, label: 'Card', sub: 'Credit or debit card', icon: CreditCard },
                    ].map((tile) => {
                      const Icon = tile.icon;
                      const active = method === tile.id;
                      return (
                        <button
                          key={tile.id}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => setMethod(tile.id)}
                          className={`flex flex-col items-start gap-2.5 rounded-[18px] border p-4 text-left cursor-pointer transition-all ${
                            active
                              ? 'border-[var(--wine)] bg-[var(--blush-soft)] shadow-[0_0_0_2px_var(--wine)]'
                              : 'border-[var(--rule-strong)] bg-[var(--paper)]/75 hover:border-[var(--ink)]'
                          }`}
                        >
                          <div
                            className={`flex h-9 w-9 items-center justify-center rounded-full border ${
                              active
                                ? 'border-[var(--wine)] bg-[var(--wine)] text-[#FAF6F0]'
                                : 'border-[var(--rule)] bg-[var(--ivory)] text-[var(--wine)]'
                            }`}
                          >
                            <Icon className="h-4 w-4" aria-hidden="true" />
                          </div>
                          <div>
                            <span className="block font-semibold text-[15px] text-[var(--ink)]">{tile.label}</span>
                            <span className="block text-[12px] text-[var(--ink-muted)]">{tile.sub}</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Review Summary */}
                  <div className="rounded-[20px] border border-[var(--rule)] bg-[var(--ivory)] p-5 space-y-4 text-[14px]">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <span className="label-eyebrow">Contact details</span>
                        <p className="m-0 mt-1 font-medium text-[var(--ink)]">{name}</p>
                        <p className="m-0 text-[13px] text-[var(--ink-muted)]">
                          {email} · {mobile}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setStep(2)}
                        className="text-[13px] font-medium text-[var(--wine)] underline underline-offset-4 cursor-pointer"
                      >
                        Edit
                      </button>
                    </div>

                    <div className="flex items-start justify-between gap-4 border-t border-[var(--rule)] pt-4">
                      <div>
                        <span className="label-eyebrow">
                          {fulfillment === 'delivery' ? 'Delivery address' : 'Store pickup'}
                        </span>
                        <p className="m-0 mt-1 text-[13px] text-[var(--ink)] leading-relaxed">
                          {fulfillment === 'delivery'
                            ? [street, barangay, city, isNcr ? null : province, region, postalCode]
                                .filter(Boolean)
                                .join(', ')
                            : 'Free store pickup at the MÉLORA counter.'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setStep(1)}
                        className="text-[13px] font-medium text-[var(--wine)] underline underline-offset-4 cursor-pointer"
                      >
                        Edit
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap justify-between gap-3 border-t border-[var(--rule)] pt-5">
                    <Button variant="secondary" onClick={() => setStep(2)}>
                      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                      Edit details
                    </Button>
                    <Button disabled={!quote || quoteBusy} onClick={openConfirmationDialog}>
                      Review &amp; place order
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </div>
                </motion.section>
              )}
            </AnimatePresence>
          </div>

          {/* Right column: live itemized quote */}
          <aside className="lg:col-span-5">
            <div className="glass-panel rounded-[26px] p-6 sm:p-7 space-y-5 sticky top-24">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--rule)]">
                <h2 className="m-0 font-display text-[28px]">Order summary</h2>
                {quote && (
                  <span className="text-[12px] font-medium uppercase tracking-[0.12em] text-[var(--ink-muted)]">
                    {quote.items.reduce((sum, i) => sum + i.qty, 0)} item(s)
                  </span>
                )}
              </div>

              {quote ? (
                <>
                  <ul className="list-none p-0 m-0 divide-y divide-[var(--rule)] max-h-[340px] overflow-y-auto pr-1">
                    {quote.items.map((item) => (
                      <li key={item.sku} className="py-3.5 flex items-center gap-3.5">
                        <div className="relative shrink-0">
                          <img
                            src={resolveImageSrc(item.image)}
                            alt={item.name}
                            className="h-16 w-14 rounded-[12px] object-cover bg-[var(--blush-soft)] border border-[var(--rule)]"
                          />
                          <span className="btn-primary-contrast absolute -right-1.5 -top-1.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[var(--ink)] px-1 text-[10px] font-semibold tabular-nums text-[var(--ivory)]">
                            {item.qty}
                          </span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="m-0 font-medium text-[14px] text-[var(--ink)] truncate">{item.name}</p>
                          <p className="m-0 text-[12px] text-[var(--ink-muted)]">{item.label}</p>
                        </div>
                        <span className="text-[14px] font-semibold tabular-nums text-[var(--ink)]">
                          {formatPhp(item.lineCentavos)}
                        </span>
                      </li>
                    ))}
                  </ul>

                  <dl className="m-0 space-y-2.5 border-t border-[var(--rule)] pt-4 text-[14px]">
                    <div className="flex justify-between">
                      <dt className="text-[var(--ink-muted)]">Subtotal</dt>
                      <dd className="m-0 font-medium tabular-nums">{formatPhp(quote.totals.subtotalCentavos)}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-[var(--ink-muted)]">
                        Discount {quote.voucherCode ? `(${quote.voucherCode})` : ''}
                      </dt>
                      <dd className="m-0 font-medium tabular-nums text-[var(--success)]">
                        {quote.totals.discountCentavos > 0
                          ? `−${formatPhp(quote.totals.discountCentavos)}`
                          : '₱0'}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-[var(--ink-muted)]">
                        {fulfillment === 'pickup' ? 'Store pickup' : 'Standard delivery'}
                      </dt>
                      <dd className="m-0 font-medium tabular-nums">
                        {quote.totals.shippingCentavos === 0 ? 'Free' : formatPhp(quote.totals.shippingCentavos)}
                      </dd>
                    </div>
                    <div className="flex justify-between border-t border-[var(--rule)] pt-3.5 text-[20px] font-semibold text-[var(--ink)]">
                      <dt>Total</dt>
                      <dd className="m-0 tabular-nums">{formatPhp(quote.totals.totalCentavos)}</dd>
                    </div>
                  </dl>

                  <div className="flex items-center gap-2 rounded-[14px] bg-[var(--ivory)] border border-[var(--rule)] px-3.5 py-2.5 text-[12px] text-[var(--ink-muted)]">
                    <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--gold)]" aria-hidden="true" />
                    <span>Transparent peso totals with instant order reference &amp; printable receipt.</span>
                  </div>
                </>
              ) : (
                <p className="text-[14px] text-[var(--ink-muted)]">Calculating live quote…</p>
              )}
            </div>
          </aside>
        </div>
      </div>

      {/* Final Order Confirmation Dialog */}
      <Modal
        open={confirmDialogOpen}
        onOpenChange={(open) => {
          if (!submitBusy) setConfirmDialogOpen(open);
        }}
        title="Confirm your order"
        maxWidthClass="max-w-[540px]"
      >
        <div className="space-y-5">
          <div className="flex items-start gap-3 rounded-[16px] border border-[var(--rule)] bg-[var(--ivory)] p-4">
            <ShieldCheck className="h-5 w-5 shrink-0 text-[var(--wine)] mt-0.5" aria-hidden="true" />
            <p className="m-0 text-[14px] leading-relaxed text-[var(--ink)]">
              Please double-check your items, delivery preferences, and total below before placing your order.
            </p>
          </div>

          {quote && (
            <div className="rounded-[16px] border border-[var(--rule)] bg-[var(--paper)] px-4 py-3.5 text-[14px] flex items-center justify-between">
              <div>
                <span className="block font-semibold uppercase tracking-wide text-[12px] text-[var(--wine)]">
                  {method} · {fulfillment}
                </span>
                <span className="text-[12px] text-[var(--ink-muted)]">
                  {quote.items.reduce((s, i) => s + i.qty, 0)} item(s)
                </span>
              </div>
              <strong className="text-[18px] tabular-nums text-[var(--ink)]">
                {formatPhp(quote.totals.totalCentavos)}
              </strong>
            </div>
          )}

          <CheckboxField
            label="I confirm my order details are correct."
            checked={confirmChecked}
            onChange={setConfirmChecked}
            disabled={submitBusy}
          />

          {submitError && (
            <div
              role="alert"
              className="rounded-[12px] border border-[var(--error)] bg-[var(--error-bg)] p-3.5 text-[13px] text-[var(--error)]"
            >
              {submitError}
            </div>
          )}

          <div className="flex flex-wrap justify-end gap-3 pt-2">
            <Button variant="secondary" disabled={submitBusy} onClick={() => setConfirmDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              disabled={!confirmChecked}
              busy={submitBusy}
              busyLabel="Placing order…"
              onClick={() => void handlePlaceOrder()}
            >
              Place order
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
