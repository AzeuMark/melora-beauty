import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  Heart,
  Menu,
  Search,
  ShoppingBag,
  User,
  X,
  ShieldCheck,
} from 'lucide-react';
import { useCategoriesQuery, useSessionQuery } from '../../hooks/useQueries';
import { useShopStore } from '../../stores/useShopStore';
import { apiRequest, type Product } from '../../lib/api';
import { formatPhp } from '../../lib/money';
import { resolveImageSrc } from '../../lib/images';
import { Drawer } from '../ui/Dialog';
import { ThemeToggle } from '../ui/ThemeToggle';
import { MeloraLogo } from '../brand/MeloraLogo';

export function Header() {
  const location = useLocation();
  const navigate = useNavigate();
  const { data: categories = [] } = useCategoriesQuery();
  const { data: session } = useSessionQuery();

  const bagCount = useShopStore((s) => s.bag.reduce((sum, i) => sum + i.qty, 0));
  const wishlistCount = useShopStore((s) => s.wishlist.length);
  const openBagDrawer = useShopStore((s) => s.openBagDrawer);
  const openAuthDrawer = useShopStore((s) => s.openAuthDrawer);

  const [scrolled, setScrolled] = useState(false);
  const [megaOpen, setMegaOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [suggestions, setSuggestions] = useState<Product[]>([]);
  const [suggestLoading, setSuggestLoading] = useState(false);
  const [activeIdx, setActiveIdx] = useState(-1);

  const megaRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close menus on route change
  useEffect(() => {
    setMegaOpen(false);
    setMobileMenuOpen(false);
    setSearchOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (megaRef.current && !megaRef.current.contains(e.target as Node)) {
        setMegaOpen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMegaOpen(false);
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onClickOutside);
      document.removeEventListener('keydown', onEsc);
    };
  }, []);

  // Debounced live search suggestions (250ms + AbortController to prevent stale results)
  useEffect(() => {
    const q = searchInput.trim();
    if (!searchOpen || q.length < 1) {
      setSuggestions([]);
      setSuggestLoading(false);
      setActiveIdx(-1);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setSuggestLoading(true);
      try {
        const res = await apiRequest<Product[]>(
          `/products?q=${encodeURIComponent(q)}&limit=5`,
          { signal: controller.signal },
        );
        setSuggestions(res.data);
        setActiveIdx(-1);
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          setSuggestions([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setSuggestLoading(false);
        }
      }
    }, 250);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [searchInput, searchOpen]);

  function submitFullSearch(e?: React.FormEvent) {
    e?.preventDefault();
    const q = searchInput.trim();
    setSearchOpen(false);
    navigate(q ? `/shop?q=${encodeURIComponent(q)}` : '/shop');
  }

  const user = session?.user ?? null;
  const accountHref = user?.role === 'admin' ? '/admin' : '/account';

  return (
    <header
      className={`no-print sticky top-0 z-40 border-b border-[var(--rule)] header-glass ${
        scrolled ? 'scrolled shadow-[0_1px_12px_rgba(61,41,38,0.06)]' : ''
      }`}
    >
      <div className="container-melora flex h-[74px] items-center justify-between gap-3">
        {/* Left: Mobile Menu Trigger + Brand Logo */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0 lg:flex-1">
          <button
            type="button"
            aria-label="Open menu"
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen(true)}
            className="flex h-10 w-10 items-center justify-center rounded-full text-[var(--ink)] hover:bg-[var(--blush-soft)] lg:hidden cursor-pointer"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>

          <Link to="/" className="no-underline shrink-0 py-1">
            <MeloraLogo compact align="left" />
          </Link>
        </div>

        {/* Center Navigation (Desktop) */}
        <nav
          aria-label="Main navigation"
          className="hidden lg:flex items-center justify-center gap-8 text-[14px] font-medium"
        >
          <div ref={megaRef} className="relative">
            <button
              type="button"
              aria-expanded={megaOpen}
              aria-haspopup="true"
              onClick={() => setMegaOpen((o) => !o)}
              className={`inline-flex items-center gap-1.5 py-2 cursor-pointer hover:text-[var(--wine)] ${
                location.pathname === '/shop' ? 'underline underline-offset-8 decoration-[var(--wine)]' : ''
              }`}
            >
              <span>Shop</span>
              <ChevronDown
                className={`h-4 w-4 transition-transform duration-150 ${megaOpen ? 'rotate-180' : ''}`}
                aria-hidden="true"
              />
            </button>

            {megaOpen && (
              <div className="absolute left-1/2 -translate-x-1/2 top-[calc(100%+12px)] z-50 w-[min(780px,90vw)] rounded-[22px] border border-[var(--rule)] bg-[var(--paper)] p-6 shadow-[0_24px_60px_rgba(34,20,18,0.18)]">
                <div className="flex items-center justify-between pb-4 border-b border-[var(--rule)]">
                  <span className="label-eyebrow">Shop by category</span>
                  <Link
                    to="/shop"
                    className="text-[13px] font-medium text-[var(--wine)] underline underline-offset-4"
                  >
                    View all 24 items →
                  </Link>
                </div>
                <div className="mt-5 grid grid-cols-5 gap-4">
                  {categories.map((cat) => (
                    <Link
                      key={cat.slug}
                      to={`/shop?category=${encodeURIComponent(cat.slug)}`}
                      className="group flex flex-col gap-2 no-underline"
                    >
                      <div className="aspect-[4/5] w-full overflow-hidden rounded-[12px] bg-[var(--blush-soft)]">
                        <img
                          src={resolveImageSrc(cat.image)}
                          alt={`${cat.name} collection`}
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      </div>
                      <span className="font-display text-[19px] text-[var(--ink)] group-hover:text-[var(--wine)]">
                        {cat.name}
                      </span>
                    </Link>
                  ))}
                </div>
                <div className="mt-5 flex flex-wrap items-center gap-5 border-t border-[var(--rule)] pt-4 text-[13px]">
                  <Link to="/shop?featured=true" className="hover:text-[var(--wine)] underline underline-offset-4">
                    The MÉLORA Edit
                  </Link>
                  <Link to="/compare" className="hover:text-[var(--wine)] underline underline-offset-4">
                    Compare Shades
                  </Link>
                  <Link to="/track" className="hover:text-[var(--wine)] underline underline-offset-4">
                    Track Order
                  </Link>
                </div>
              </div>
            )}
          </div>

          <NavLink
            to="/about"
            className={({ isActive }) =>
              `py-2 hover:text-[var(--wine)] ${
                isActive ? 'underline underline-offset-8 decoration-[var(--wine)]' : ''
              }`
            }
          >
            Our Story
          </NavLink>
          <NavLink
            to="/how-to-order"
            className={({ isActive }) =>
              `py-2 hover:text-[var(--wine)] ${
                isActive ? 'underline underline-offset-8 decoration-[var(--wine)]' : ''
              }`
            }
          >
            How to Order
          </NavLink>
          <NavLink
            to="/track"
            className={({ isActive }) =>
              `py-2 hover:text-[var(--wine)] ${
                isActive ? 'underline underline-offset-8 decoration-[var(--wine)]' : ''
              }`
            }
          >
            Track
          </NavLink>
        </nav>

        {/* Right Actions */}
        <div className="flex items-center justify-end gap-1 sm:gap-2 lg:flex-1">
          <ThemeToggle className="h-9 w-9 sm:h-11 sm:w-11" />

          <button
            type="button"
            aria-label="Search catalog"
            aria-expanded={searchOpen}
            onClick={() => {
              setSearchOpen((o) => !o);
              setTimeout(() => searchInputRef.current?.focus(), 40);
            }}
            className="flex h-9 w-9 sm:h-11 sm:w-11 items-center justify-center rounded-full text-[var(--ink)] hover:bg-[var(--blush-soft)] cursor-pointer"
          >
            <Search className="h-5 w-5" aria-hidden="true" />
          </button>

          <Link
            to="/wishlist"
            aria-label={`Favorites (${wishlistCount})`}
            className="hidden sm:flex relative h-11 w-11 items-center justify-center rounded-full text-[var(--ink)] hover:bg-[var(--blush-soft)]"
          >
            <Heart className="h-5 w-5" aria-hidden="true" />
            {wishlistCount > 0 && (
              <span className="absolute right-1.5 top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[var(--wine)] px-1 text-[10px] font-semibold text-[var(--ivory)] tabular-nums">
                {wishlistCount}
              </span>
            )}
          </Link>

          {user ? (
            <Link
              to={accountHref}
              aria-label={user.role === 'admin' ? 'Admin workspace' : 'My account'}
              className="hidden sm:flex h-11 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium text-[var(--ink)] hover:bg-[var(--blush-soft)] no-underline"
            >
              {user.role === 'admin' ? (
                <ShieldCheck className="h-5 w-5 text-[var(--wine)]" aria-hidden="true" />
              ) : (
                <User className="h-5 w-5" aria-hidden="true" />
              )}
              <span className="hidden md:inline max-w-[110px] truncate">
                {user.role === 'admin' ? 'Admin' : user.name.split(' ')[0]}
              </span>
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => openAuthDrawer('login')}
              aria-label="Sign in"
              className="hidden sm:flex h-11 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium text-[var(--ink)] hover:bg-[var(--blush-soft)] cursor-pointer"
            >
              <User className="h-5 w-5" aria-hidden="true" />
              <span className="hidden md:inline">Sign in</span>
            </button>
          )}

          <button
            type="button"
            onClick={openBagDrawer}
            className="glass-pill relative flex h-9 sm:h-11 items-center gap-1.5 sm:gap-2 rounded-full px-3 sm:px-3.5 text-[13px] font-medium text-[var(--ink)] hover:border-[var(--ink)] cursor-pointer"
          >
            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            <span className="sr-only">Shopping bag, </span>
            <span className="tabular-nums">{bagCount}</span>
            <span className="sr-only"> items</span>
          </button>
        </div>
      </div>

      {/* Expandable Search Bar with Live Suggestions */}
      {searchOpen && (
        <div className="border-t border-[var(--rule)] bg-[var(--paper)] py-4 shadow-md">
          <div className="container-melora max-w-2xl">
            <form onSubmit={submitFullSearch} className="relative" role="search">
              <label htmlFor="header-search-input" className="sr-only">
                Search products, brands, or shades
              </label>
              <div className="flex items-center gap-2">
                <input
                  ref={searchInputRef}
                  id="header-search-input"
                  type="search"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'ArrowDown') {
                      e.preventDefault();
                      setActiveIdx((i) => Math.min(suggestions.length - 1, i + 1));
                    } else if (e.key === 'ArrowUp') {
                      e.preventDefault();
                      setActiveIdx((i) => Math.max(-1, i - 1));
                    } else if (e.key === 'Enter' && activeIdx >= 0 && suggestions[activeIdx]) {
                      e.preventDefault();
                      const chosen = suggestions[activeIdx]!;
                      setSearchOpen(false);
                      navigate(`/product/${chosen.slug}`);
                    } else if (e.key === 'Escape') {
                      setSearchOpen(false);
                    }
                  }}
                  placeholder="Search by product, brand, or shade (e.g. Tea Rose, Merlot)…"
                  className="min-h-[48px] flex-1 rounded-full border border-[var(--rule-strong)] bg-[var(--ivory)] px-5 text-[16px] text-[var(--ink)] focus:border-[var(--ink)]"
                />
                <button
                  type="submit"
                  className="min-h-[48px] rounded-full bg-[var(--ink)] px-6 text-[14px] font-medium text-[var(--ivory)] hover:bg-[var(--wine)] cursor-pointer"
                >
                  Search
                </button>
                <button
                  type="button"
                  aria-label="Close search"
                  onClick={() => setSearchOpen(false)}
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--rule)] hover:bg-[var(--blush-soft)] cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              {searchInput.trim().length > 0 && (
                <div className="mt-3 rounded-[16px] border border-[var(--rule)] bg-[var(--ivory)] p-2">
                  {suggestLoading ? (
                    <p className="px-3 py-2 text-[14px] text-[var(--ink-muted)]">Searching shades…</p>
                  ) : suggestions.length === 0 ? (
                    <p className="px-3 py-2 text-[14px] text-[var(--ink-muted)]">
                      No instant matches for “{searchInput.trim()}”. Press Enter to browse all results.
                    </p>
                  ) : (
                    <ul role="listbox" aria-label="Product suggestions" className="list-none p-0 m-0 space-y-1">
                      {suggestions.map((p, idx) => (
                        <li key={p.slug} role="option" aria-selected={idx === activeIdx}>
                          <Link
                            to={`/product/${p.slug}`}
                            onClick={() => setSearchOpen(false)}
                            className={`flex items-center gap-3 rounded-[12px] px-3 py-2 no-underline ${
                              idx === activeIdx ? 'bg-[var(--blush)]' : 'hover:bg-[var(--blush-soft)]'
                            }`}
                          >
                            <img
                              src={resolveImageSrc(p.images[0])}
                              alt={p.alt}
                              className="h-12 w-10 rounded-[8px] object-cover bg-[var(--paper)] shrink-0"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="m-0 text-[11px] uppercase tracking-[0.14em] text-[var(--ink-muted)]">
                                {p.brand} · {p.kind}
                              </p>
                              <p className="m-0 truncate font-display text-[19px] text-[var(--ink)]">{p.name}</p>
                            </div>
                            <span className="text-[14px] font-medium tabular-nums text-[var(--ink)]">
                              {formatPhp(p.priceCentavos)}
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </form>
          </div>
        </div>
      )}

      {/* Mobile Navigation Drawer */}
      <Drawer open={mobileMenuOpen} onOpenChange={setMobileMenuOpen} title="MÉLORA Beauty" side="left">
        <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
          <Link
            to="/shop"
            className="min-h-[48px] flex items-center justify-between border-b border-[var(--rule)] text-[17px] font-medium no-underline"
          >
            <span>Shop All</span>
            <span className="text-[13px] text-[var(--ink-muted)]">24 items</span>
          </Link>
          <div className="py-3 pl-3 flex flex-col gap-1 border-b border-[var(--rule)]">
            {categories.map((cat) => (
              <Link
                key={cat.slug}
                to={`/shop?category=${encodeURIComponent(cat.slug)}`}
                className="min-h-[44px] flex items-center text-[15px] text-[var(--ink-muted)] hover:text-[var(--ink)] no-underline"
              >
                {cat.name}
              </Link>
            ))}
          </div>
          {[
            { to: '/about', label: 'Our Story' },
            { to: '/how-to-order', label: 'How to Order' },
            { to: '/track', label: 'Track Order' },
            { to: '/compare', label: 'Compare Shades' },
            { to: '/wishlist', label: `Favorites (${wishlistCount})` },
            { to: '/contact', label: 'Contact' },
            { to: '/faq', label: 'FAQ' },
            { to: '/preferences', label: 'Shopping Preferences' },
          ].map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="min-h-[48px] flex items-center border-b border-[var(--rule)] text-[16px] text-[var(--ink)] no-underline hover:text-[var(--wine)]"
            >
              {item.label}
            </Link>
          ))}
          {user ? (
            <Link
              to={accountHref}
              className="min-h-[48px] flex items-center border-b border-[var(--rule)] text-[16px] font-medium text-[var(--wine)] no-underline"
            >
              {user.role === 'admin' ? 'Admin Workspace' : 'My Account'}
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                openAuthDrawer('login');
              }}
              className="min-h-[48px] flex items-center border-b border-[var(--rule)] text-left text-[16px] font-medium text-[var(--wine)] cursor-pointer"
            >
              Sign In / Create Account
            </button>
          )}
        </nav>
      </Drawer>
    </header>
  );
}
