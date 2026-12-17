import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'motion/react';
import { Button } from '../components/ui/Button';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

interface BoundaryState {
  hasError: boolean;
}

export class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  BoundaryState
> {
  override state: BoundaryState = { hasError: false };

  static getDerivedStateFromError(): BoundaryState {
    return { hasError: true };
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-dvh flex-col bg-[var(--ivory)] text-[var(--ink)]">
          <main className="flex flex-1 flex-col items-center justify-center p-8 text-center">
            <h1 className="font-display text-[42px] m-0">Something interrupted the display</h1>
            <p className="mt-3 max-w-md text-[15px] text-[var(--ink-muted)]">
              Your local shopping bag is still safe. Reload the page to continue exploring MÉLORA Beauty.
            </p>
            <div className="mt-6">
              <Button onClick={() => window.location.reload()}>Reload page</Button>
            </div>
          </main>
          <footer className="bg-[var(--ink)] text-[var(--ivory)] py-6 text-center text-[13px]">
            <p className="m-0">© 2026 MÉLORA Beauty. All rights reserved.</p>
            <p className="m-0 mt-1">
              Made with{' '}
              <span className="footer-heart" role="img" aria-label="love">
                ♡
              </span>{' '}
              by Jen B. Opeso and Groupmates
            </p>
          </footer>
        </div>
      );
    }
    return this.props.children;
  }
}

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <AppErrorBoundary>
      <MotionConfig reducedMotion="user">
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
      </MotionConfig>
    </AppErrorBoundary>
  );
}
