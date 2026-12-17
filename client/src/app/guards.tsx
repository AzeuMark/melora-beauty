import React, { useEffect } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { ArrowRight, Lock } from 'lucide-react';
import { useSessionQuery } from '../hooks/useQueries';
import { useShopStore } from '../stores/useShopStore';
import { MeloraMonogram } from '../components/brand/MeloraLogo';
import { Button } from '../components/ui/Button';
import { Skeleton } from '../components/ui/Feedback';

function AuthGate({
  returnTo,
  adminOnly = false,
}: {
  returnTo: string;
  adminOnly?: boolean;
}) {
  const openAuthDrawer = useShopStore((s) => s.openAuthDrawer);

  useEffect(() => {
    openAuthDrawer('login', returnTo);
  }, [openAuthDrawer, returnTo]);

  return (
    <div className="editorial-backdrop min-h-[68vh] flex items-center py-16">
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

      <div className="container-melora relative z-10 max-w-lg">
        <div className="glass-panel rounded-[28px] p-8 sm:p-10 text-center space-y-5">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-[var(--rule)] bg-[var(--ivory)]">
            <MeloraMonogram size={38} />
          </div>
          <div>
            <span className="label-eyebrow text-[var(--wine)]">
              {adminOnly ? 'Administrator access' : 'Member access'}
            </span>
            <h1 className="mt-2 mb-0 text-[34px] sm:text-[42px]">
              {adminOnly ? 'Sign in to workspace' : 'Sign in to your account'}
            </h1>
            <p className="mt-3 mb-0 text-[15px] leading-relaxed text-[var(--ink-muted)]">
              {adminOnly
                ? 'Use your administrator credentials in the side panel to open the MÉLORA management workspace.'
                : 'Sign in or create an account in the side panel to view your saved orders, receipts, and reviews.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Button onClick={() => openAuthDrawer('login', returnTo)}>
              <Lock className="h-4 w-4" aria-hidden="true" />
              Open sign in panel
            </Button>
            {!adminOnly && (
              <Button variant="secondary" onClick={() => openAuthDrawer('register', returnTo)}>
                Create account
              </Button>
            )}
          </div>

          <div className="pt-2">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--wine)] underline underline-offset-4"
            >
              Return to storefront
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export function RequireUser({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const { data: session, isLoading } = useSessionQuery();

  if (isLoading) {
    return (
      <div className="container-melora py-16">
        <Skeleton className="h-48 w-full rounded-[24px]" />
      </div>
    );
  }

  if (!session?.user) {
    return <AuthGate returnTo={location.pathname + location.search} />;
  }

  return <>{children}</>;
}

export function RequireAdmin({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const { data: session, isLoading } = useSessionQuery();

  if (isLoading) {
    return (
      <div className="container-melora py-16">
        <Skeleton className="h-64 w-full rounded-[24px]" />
      </div>
    );
  }

  if (!session?.user) {
    return <AuthGate returnTo={location.pathname + location.search} adminOnly />;
  }

  if (session.user.role !== 'admin') {
    return <Navigate to="/account" replace />;
  }

  return <>{children}</>;
}
