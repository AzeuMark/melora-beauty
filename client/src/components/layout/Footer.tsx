import { Link } from 'react-router-dom';
import { MeloraLogo } from '../brand/MeloraLogo';

export function Footer() {
  return (
    <footer className="no-print on-dark mt-auto bg-[var(--footer-bg)] text-[var(--footer-text)] border-t border-[var(--footer-border)]">
      <div className="container-melora py-12 md:py-16">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12 pb-10 border-b border-[var(--footer-border)]">
          <div className="md:col-span-5">
            <Link to="/" className="inline-block no-underline">
              <MeloraLogo inverted />
            </Link>
            <p className="mt-4 max-w-sm text-[14px] text-[var(--footer-muted)] leading-relaxed">
              Your Beauty, Softly Elevated. Effortless everyday color, luminous finishes, and
              thoughtful essentials designed to feel like you.
            </p>
          </div>

          <div className="md:col-span-2">
            <h2 className="font-sans text-[12px] font-medium uppercase tracking-[0.16em] text-[var(--gold)]">
              Explore
            </h2>
            <ul className="mt-4 space-y-2.5 text-[14px] list-none p-0 m-0">
              <li>
                <Link to="/shop" className="hover:underline underline-offset-4">
                  Shop
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:underline underline-offset-4">
                  Our Story
                </Link>
              </li>
              <li>
                <Link to="/how-to-order" className="hover:underline underline-offset-4">
                  How to Order
                </Link>
              </li>
              <li>
                <Link to="/compare" className="hover:underline underline-offset-4">
                  Compare Shades
                </Link>
              </li>
              <li>
                <Link to="/preferences" className="hover:underline underline-offset-4">
                  Shopping Preferences
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2">
            <h2 className="font-sans text-[12px] font-medium uppercase tracking-[0.16em] text-[var(--gold)]">
              Care
            </h2>
            <ul className="mt-4 space-y-2.5 text-[14px] list-none p-0 m-0">
              <li>
                <Link to="/track" className="hover:underline underline-offset-4">
                  Track Order
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:underline underline-offset-4">
                  Contact
                </Link>
              </li>
              <li>
                <Link to="/faq" className="hover:underline underline-offset-4">
                  FAQ
                </Link>
              </li>
              <li>
                <Link to="/wishlist" className="hover:underline underline-offset-4">
                  Favorites
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <h2 className="font-sans text-[12px] font-medium uppercase tracking-[0.16em] text-[var(--gold)]">
              Policies
            </h2>
            <ul className="mt-4 space-y-2.5 text-[14px] list-none p-0 m-0">
              <li>
                <Link to="/policies/privacy" className="hover:underline underline-offset-4">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/policies/terms" className="hover:underline underline-offset-4">
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link to="/policies/shipping" className="hover:underline underline-offset-4">
                  Shipping &amp; Pickup
                </Link>
              </li>
              <li>
                <Link to="/policies/returns" className="hover:underline underline-offset-4">
                  Returns &amp; Refunds
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-8 text-center text-[13px] leading-relaxed text-[var(--footer-muted)]">
          <p className="m-0">© 2026 MÉLORA Beauty. All rights reserved.</p>
          <p className="m-0 mt-1">
            Made with{' '}
            <span className="footer-heart" role="img" aria-label="love">
              ♡
            </span>{' '}
            by Jen B. Opeso and Groupmates
          </p>
        </div>
      </div>
    </footer>
  );
}
