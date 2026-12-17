import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { OrderReceipt } from '../lib/api';

export interface BagLine {
  sku: string;
  productSlug: string;
  qty: number;
}

interface ShopState {
  // Persisted lightweight IDs only (never tokens, contacts, receipts, or addresses)
  bag: BagLine[];
  wishlist: string[];
  compare: string[];
  recent: string[];

  // In-memory transient UI state (not persisted to localStorage)
  bagDrawerOpen: boolean;
  quickViewSlug: string | null;
  authDrawerMode: 'login' | 'register' | null;
  authReturnTo: string | null;
  buyNowLine: BagLine | null;
  lastReceipt: OrderReceipt | null;
  lastRemovedLine: BagLine | null;

  openBagDrawer: () => void;
  closeBagDrawer: () => void;
  openQuickView: (slug: string) => void;
  closeQuickView: () => void;
  openAuthDrawer: (mode?: 'login' | 'register', returnTo?: string) => void;
  closeAuthDrawer: () => void;

  addToBag: (line: BagLine, maxStock?: number) => { mergedQty: number; clamped: boolean };
  updateBagQty: (sku: string, qty: number, maxStock?: number) => void;
  removeFromBag: (sku: string) => void;
  undoRemoveFromBag: () => void;
  clearBag: () => void;
  removePurchasedSkus: (skus: string[]) => void;

  startBuyNow: (line: BagLine) => void;
  clearBuyNow: () => void;
  setLastReceipt: (receipt: OrderReceipt | null) => void;

  toggleWishlist: (slug: string) => boolean;
  clearWishlist: () => void;

  toggleCompare: (slug: string) => { added: boolean; limitReached: boolean };
  removeCompare: (slug: string) => void;
  clearCompare: () => void;

  addRecent: (slug: string) => void;
  clearRecent: () => void;
}

export const useShopStore = create<ShopState>()(
  persist(
    (set, get) => ({
      bag: [],
      wishlist: [],
      compare: [],
      recent: [],
      bagDrawerOpen: false,
      quickViewSlug: null,
      authDrawerMode: null,
      authReturnTo: null,
      buyNowLine: null,
      lastReceipt: null,
      lastRemovedLine: null,

      openBagDrawer: () => set({ bagDrawerOpen: true }),
      closeBagDrawer: () => set({ bagDrawerOpen: false }),
      openQuickView: (slug) => set({ quickViewSlug: slug }),
      closeQuickView: () => set({ quickViewSlug: null }),
      openAuthDrawer: (mode = 'login', returnTo) =>
        set({ authDrawerMode: mode, authReturnTo: returnTo ?? null }),
      closeAuthDrawer: () => set({ authDrawerMode: null, authReturnTo: null }),

      addToBag: (line, maxStock) => {
        const cap = Math.min(10, maxStock ?? 10);
        let mergedQty = line.qty;
        let clamped = false;
        set((state) => {
          const idx = state.bag.findIndex((item) => item.sku === line.sku);
          if (idx >= 0) {
            const existing = state.bag[idx]!;
            const nextQty = Math.min(cap, existing.qty + line.qty);
            clamped = existing.qty + line.qty > cap;
            mergedQty = nextQty;
            const updated = [...state.bag];
            updated[idx] = { ...existing, qty: nextQty };
            return { bag: updated, bagDrawerOpen: true, lastRemovedLine: null };
          }
          const nextQty = Math.min(cap, Math.max(1, line.qty));
          clamped = line.qty > cap;
          mergedQty = nextQty;
          return {
            bag: [...state.bag, { sku: line.sku, productSlug: line.productSlug, qty: nextQty }],
            bagDrawerOpen: true,
            lastRemovedLine: null,
          };
        });
        return { mergedQty, clamped };
      },

      updateBagQty: (sku, qty, maxStock) => {
        const cap = Math.min(10, maxStock ?? 10);
        const clamped = Math.max(1, Math.min(cap, qty));
        set((state) => ({
          bag: state.bag.map((item) => (item.sku === sku ? { ...item, qty: clamped } : item)),
        }));
      },

      removeFromBag: (sku) =>
        set((state) => {
          const target = state.bag.find((i) => i.sku === sku) ?? null;
          return {
            bag: state.bag.filter((i) => i.sku !== sku),
            lastRemovedLine: target,
          };
        }),

      undoRemoveFromBag: () =>
        set((state) => {
          if (!state.lastRemovedLine) return state;
          const exists = state.bag.some((i) => i.sku === state.lastRemovedLine!.sku);
          if (exists) return { lastRemovedLine: null };
          return {
            bag: [...state.bag, state.lastRemovedLine],
            lastRemovedLine: null,
          };
        }),

      clearBag: () => set({ bag: [], lastRemovedLine: null }),

      removePurchasedSkus: (skus) => {
        const setSkus = new Set(skus);
        set((state) => ({
          bag: state.bag.filter((i) => !setSkus.has(i.sku)),
        }));
      },

      startBuyNow: (line) => set({ buyNowLine: line }),
      clearBuyNow: () => set({ buyNowLine: null }),
      setLastReceipt: (receipt) => set({ lastReceipt: receipt }),

      toggleWishlist: (slug) => {
        const current = get().wishlist;
        const exists = current.includes(slug);
        set({
          wishlist: exists ? current.filter((s) => s !== slug) : [slug, ...current],
        });
        return !exists;
      },
      clearWishlist: () => set({ wishlist: [] }),

      toggleCompare: (slug) => {
        const current = get().compare;
        if (current.includes(slug)) {
          set({ compare: current.filter((s) => s !== slug) });
          return { added: false, limitReached: false };
        }
        if (current.length >= 3) {
          return { added: false, limitReached: true };
        }
        set({ compare: [...current, slug] });
        return { added: true, limitReached: false };
      },
      removeCompare: (slug) => set((s) => ({ compare: s.compare.filter((c) => c !== slug) })),
      clearCompare: () => set({ compare: [] }),

      addRecent: (slug) =>
        set((state) => ({
          recent: [slug, ...state.recent.filter((s) => s !== slug)].slice(0, 8),
        })),
      clearRecent: () => set({ recent: [] }),
    }),
    {
      name: 'melora-shop-v1',
      version: 1,
      partialize: (state) => ({
        bag: state.bag,
        wishlist: state.wishlist,
        compare: state.compare,
        recent: state.recent,
      }),
    },
  ),
);
