import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { ArrowUp } from 'lucide-react';
import { Header } from './Header';
import { Footer } from './Footer';
import { ToastViewport } from '../ui/Feedback';
import { ScrollProgressBar } from '../ui/MotionPrimitives';
import { BagDrawer } from '../../features/bag/BagDrawer';
import { QuickViewModal } from '../../features/catalog/QuickViewModal';
import { AuthDrawer } from '../../features/account/AuthDrawer';

interface ShellProps {
  children: React.ReactNode;
  hideStoreHeader?: boolean;
}

export function Shell({ children, hideStoreHeader = false }: ShellProps) {
  const location = useLocation();
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    const h1 = document.querySelector('main h1') as HTMLElement | null;
    if (h1) {
      if (!h1.hasAttribute('tabindex')) {
        h1.setAttribute('tabindex', '-1');
      }
      h1.focus({ preventScroll: true });
    }
    // Sync dynamic Open Graph / Twitter title metadata on every route change
    const timer = window.setTimeout(() => {
      const ogTitle = document.querySelector('meta[property="og:title"]');
      const twTitle = document.querySelector('meta[name="twitter:title"]');
      if (ogTitle) ogTitle.setAttribute('content', document.title);
      if (twTitle) twTitle.setAttribute('content', document.title);
    }, 30);
    return () => window.clearTimeout(timer);
  }, [location.pathname]);

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 480);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <div className="ambient-canvas flex min-h-dvh flex-col bg-[var(--ivory)] text-[var(--ink)]">
      <ScrollProgressBar />
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      {!hideStoreHeader && <Header />}
      <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
        {children}
      </main>
      <Footer />
      {!hideStoreHeader && (
        <>
          <BagDrawer />
          <QuickViewModal />
          <AuthDrawer />
        </>
      )}
      <ToastViewport />
      {showTop && (
        <button
          type="button"
          aria-label="Back to top"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="no-print glass-pill fixed bottom-5 left-5 z-40 flex h-11 w-11 items-center justify-center rounded-full text-[var(--ink)] shadow-md hover:border-[var(--ink)] cursor-pointer"
        >
          <ArrowUp className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
