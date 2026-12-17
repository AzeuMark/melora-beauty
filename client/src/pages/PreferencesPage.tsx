import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Clock, Heart, Scale, ShoppingBag, Trash2 } from 'lucide-react';
import { useShopStore } from '../stores/useShopStore';
import { useToastStore } from '../stores/useToastStore';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Dialog';
import { LUXURY_EASE } from '../components/ui/MotionPrimitives';

type ClearTarget = 'recent' | 'wishlist' | 'compare' | 'bag';

export function PreferencesPage() {
  const bagCount = useShopStore((s) => s.bag.length);
  const wishlistCount = useShopStore((s) => s.wishlist.length);
  const compareCount = useShopStore((s) => s.compare.length);
  const recentCount = useShopStore((s) => s.recent.length);

  const clearBag = useShopStore((s) => s.clearBag);
  const clearWishlist = useShopStore((s) => s.clearWishlist);
  const clearCompare = useShopStore((s) => s.clearCompare);
  const clearRecent = useShopStore((s) => s.clearRecent);
  const pushToast = useToastStore((s) => s.push);

  const [pendingClear, setPendingClear] = useState<ClearTarget | null>(null);

  useEffect(() => {
    document.title = 'Shopping Preferences • MÉLORA Beauty';
  }, []);

  const rows: Array<{
    key: ClearTarget;
    title: string;
    desc: string;
    count: number;
    icon: typeof Clock;
    clear: () => void;
  }> = [
    {
      key: 'recent',
      title: 'Recently viewed products',
      desc: 'Stores up to 8 product slugs you opened on this browser.',
      count: recentCount,
      icon: Clock,
      clear: clearRecent,
    },
    {
      key: 'wishlist',
      title: 'Saved favorites',
      desc: 'Products you marked with the heart button.',
      count: wishlistCount,
      icon: Heart,
      clear: clearWishlist,
    },
    {
      key: 'compare',
      title: 'Comparison list',
      desc: 'Up to 3 products queued for side-by-side comparison.',
      count: compareCount,
      icon: Scale,
      clear: clearCompare,
    },
    {
      key: 'bag',
      title: 'Shopping bag',
      desc: 'Items and quantities currently saved in your shopping bag.',
      count: bagCount,
      icon: ShoppingBag,
      clear: clearBag,
    },
  ];

  const activeRow = rows.find((r) => r.key === pendingClear);

  return (
    <div className="pb-20 overflow-x-clip">
      <section className="editorial-backdrop border-b border-[var(--rule)] py-12 md:py-16">
        <img src="/images/showcase/water.jpg" alt="" aria-hidden="true" className="editorial-backdrop-img" />
        <div aria-hidden="true" className="absolute inset-0 -z-10" style={{ background: 'var(--hero-scrim)' }} />

        <div className="container-melora max-w-3xl relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: LUXURY_EASE }}
            className="glass-panel rounded-[28px] p-7 sm:p-10"
          >
            <span className="label-eyebrow text-[var(--wine)]">Browser storage controls</span>
            <h1 className="mt-2 mb-0 text-[clamp(34px,5vw,52px)]">Shopping preferences</h1>
            <p className="mt-2 m-0 text-[15px] text-[var(--ink-muted)] max-w-xl">
              Only lightweight product lists are saved locally on this browser — never receipts,
              addresses, passwords, or contact details.
            </p>
          </motion.div>
        </div>
      </section>

      <div className="container-melora pt-10 max-w-3xl">
        <ul className="list-none p-0 m-0 space-y-4">
          {rows.map((row) => {
            const Icon = row.icon;
            return (
              <li
                key={row.key}
                className="glass-panel flex flex-wrap items-center justify-between gap-4 rounded-[22px] p-5 sm:p-6"
              >
                <div className="flex items-start gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--blush-soft)] text-[var(--wine)] border border-[var(--rule)]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h2 className="m-0 font-display text-[24px] text-[var(--ink)]">{row.title}</h2>
                    <p className="m-0 mt-0.5 text-[14px] text-[var(--ink-muted)]">{row.desc}</p>
                    <p className="m-0 mt-1.5 text-[12px] font-semibold uppercase tracking-wider text-[var(--wine)] tabular-nums">
                      Currently stored: {row.count}
                    </p>
                  </div>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={row.count === 0}
                  onClick={() => setPendingClear(row.key)}
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Clear
                </Button>
              </li>
            );
          })}
        </ul>
      </div>

      <Modal
        open={Boolean(activeRow)}
        onOpenChange={(o) => !o && setPendingClear(null)}
        title={activeRow ? `Clear ${activeRow.title.toLowerCase()}?` : 'Confirm'}
        maxWidthClass="max-w-[440px]"
      >
        <p className="m-0 text-[15px] text-[var(--ink-muted)]">
          This removes {activeRow?.count ?? 0} saved item(s) from this browser only.
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <Button variant="secondary" size="sm" onClick={() => setPendingClear(null)}>
            Cancel
          </Button>
          <Button
            variant="danger"
            size="sm"
            onClick={() => {
              if (!activeRow) return;
              activeRow.clear();
              pushToast({ message: `Cleared ${activeRow.title.toLowerCase()}.` });
              setPendingClear(null);
            }}
          >
            Yes, clear
          </Button>
        </div>
      </Modal>
    </div>
  );
}
