import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  BarChart3,
  Boxes,
  FileText,
  FolderTree,
  History,
  Inbox,
  LogOut,
  Menu,
  Package,
  ShoppingBag,
  Star,
  Store,
  Tag,
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '../../lib/api';
import { useLogout, useSessionQuery } from '../../hooks/useQueries';
import { Drawer } from '../../components/ui/Dialog';
import { Button } from '../../components/ui/Button';
import { ThemeToggle } from '../../components/ui/ThemeToggle';
import { MeloraMonogram } from '../../components/brand/MeloraLogo';
import { LUXURY_EASE } from '../../components/ui/MotionPrimitives';
import { AdminOverview } from './AdminOverview';
import { AdminOrders } from './AdminOrders';
import { AdminProducts } from './AdminProducts';
import { AdminCategories } from './AdminCategories';
import { AdminInventory } from './AdminInventory';
import { AdminVouchers } from './AdminVouchers';
import { AdminContent } from './AdminContent';
import { AdminInboxReviewsAudit } from './AdminInboxReviewsAudit';

export interface AdminMetrics {
  completedValueCentavos: number;
  orderCounts: Record<string, number>;
  topSkus: Array<{
    sku: string;
    productSlug: string;
    name: string;
    label: string;
    qty: number;
    valueCentavos: number;
  }>;
  byDay: Array<{ date: string; valueCentavos: number; orders: number }>;
  lowStockCount: number;
  pendingReviewsCount: number;
  openInquiriesCount: number;
}

interface AdminNavGroup {
  heading: string;
  items: Array<{ id: string; label: string; icon: typeof BarChart3 }>;
}

const NAV_GROUPS: AdminNavGroup[] = [
  {
    heading: 'Analytics & Sales',
    items: [
      { id: 'overview', label: 'Overview', icon: BarChart3 },
      { id: 'orders', label: 'Orders', icon: ShoppingBag },
    ],
  },
  {
    heading: 'Catalog & Stock',
    items: [
      { id: 'products', label: 'Products', icon: Package },
      { id: 'categories', label: 'Categories', icon: FolderTree },
      { id: 'inventory', label: 'Inventory', icon: Boxes },
      { id: 'vouchers', label: 'Vouchers', icon: Tag },
    ],
  },
  {
    heading: 'Store & Moderation',
    items: [
      { id: 'content', label: 'Store Content', icon: FileText },
      { id: 'inquiries', label: 'Inquiries', icon: Inbox },
      { id: 'reviews', label: 'Reviews', icon: Star },
      { id: 'audit', label: 'Audit History', icon: History },
    ],
  },
];

const ALL_NAV_ITEMS = NAV_GROUPS.flatMap((g) => g.items);

export function AdminWorkspace() {
  const { section = 'overview' } = useParams<{ section?: string }>();
  const navigate = useNavigate();
  const { data: session } = useSessionQuery();
  const logout = useLogout();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const { data: metrics } = useQuery({
    queryKey: ['admin', 'metrics-badges'],
    queryFn: async () => (await apiRequest<AdminMetrics>('/admin/metrics')).data,
    staleTime: 30_000,
  });

  useEffect(() => {
    const found = ALL_NAV_ITEMS.find((n) => n.id === section);
    document.title = `${found?.label ?? 'Admin'} • Workspace • MÉLORA Beauty`;
  }, [section]);

  const navList = (
    <nav aria-label="Admin sections" className="space-y-5">
      {NAV_GROUPS.map((group) => (
        <div key={group.heading} className="space-y-1">
          <p className="m-0 px-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--ink-muted)]">
            {group.heading}
          </p>
          {group.items.map((item) => {
            const Icon = item.icon;
            const badge =
              item.id === 'inquiries'
                ? metrics?.openInquiriesCount
                : item.id === 'reviews'
                  ? metrics?.pendingReviewsCount
                  : item.id === 'inventory'
                    ? metrics?.lowStockCount
                    : undefined;

            return (
              <NavLink
                key={item.id}
                to={item.id === 'overview' ? '/admin' : `/admin/${item.id}`}
                end={item.id === 'overview'}
                onClick={() => setDrawerOpen(false)}
                className={({ isActive }) =>
                  `flex min-h-[42px] items-center justify-between gap-3 rounded-[14px] px-3.5 text-[14px] font-medium no-underline transition-all ${
                    isActive
                      ? 'btn-primary-contrast bg-[var(--ink)] text-[var(--ivory)] shadow-sm'
                      : 'text-[var(--ink)] hover:bg-[var(--blush-soft)]'
                  }`
                }
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </span>
                {badge !== undefined && badge > 0 && (
                  <span className="rounded-full bg-[var(--wine)] px-2 py-0.5 text-[11px] font-semibold text-[#FAF6F0] tabular-nums">
                    {badge}
                  </span>
                )}
              </NavLink>
            );
          })}
        </div>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen pb-16">
      {/* Sticky Frosted Admin Bar */}
      <header className="no-print sticky top-0 z-30 border-b border-[var(--rule)] header-glass">
        <div className="container-melora flex min-h-[72px] flex-wrap items-center justify-between gap-4 py-2.5">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Open admin menu"
              onClick={() => setDrawerOpen(true)}
              className="glass-pill flex h-10 w-10 items-center justify-center rounded-full text-[var(--ink)] lg:hidden cursor-pointer"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <Link to="/admin" className="flex items-center gap-3 no-underline">
              <MeloraMonogram size={38} />
              <div>
                <span className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--wine)]">
                  Store administration
                </span>
                <span className="block font-display text-[23px] font-semibold leading-tight text-[var(--ink)]">
                  MÉLORA Workspace
                </span>
              </div>
            </Link>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <ThemeToggle />
            {session?.user?.email && (
              <span className="hidden md:inline-flex items-center rounded-full border border-[var(--rule)] bg-[var(--ivory)] px-3.5 py-1.5 text-[12px] font-medium text-[var(--ink-muted)]">
                {session.user.email}
              </span>
            )}
            <Link
              to="/"
              className="glass-pill inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-4 text-[13px] font-medium text-[var(--ink)] no-underline hover:border-[var(--ink)]"
            >
              <Store className="h-4 w-4 text-[var(--wine)]" aria-hidden="true" />
              View storefront
            </Link>
            <Button
              variant="secondary"
              size="sm"
              onClick={async () => {
                await logout();
                navigate('/', { replace: true });
              }}
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Sign out
            </Button>
          </div>
        </div>
      </header>

      {/* Main Workspace Grid */}
      <div className="container-melora pt-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
          <aside className="hidden lg:block lg:col-span-3">
            <div className="glass-panel sticky top-24 rounded-[24px] p-4">{navList}</div>
          </aside>

          <motion.div
            key={section}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, ease: LUXURY_EASE }}
            className="lg:col-span-9 min-w-0"
          >
            {section === 'overview' && <AdminOverview />}
            {section === 'orders' && <AdminOrders />}
            {section === 'products' && <AdminProducts />}
            {section === 'categories' && <AdminCategories />}
            {section === 'inventory' && <AdminInventory />}
            {section === 'vouchers' && <AdminVouchers />}
            {section === 'content' && <AdminContent />}
            {(section === 'inquiries' || section === 'reviews' || section === 'audit') && (
              <AdminInboxReviewsAudit tab={section} />
            )}
          </motion.div>
        </div>
      </div>

      <Drawer open={drawerOpen} onOpenChange={setDrawerOpen} title="Admin menu" side="left">
        {navList}
      </Drawer>
    </div>
  );
}
