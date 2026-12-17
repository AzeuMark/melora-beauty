import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Shell } from '../components/layout/Shell';
import { Skeleton } from '../components/ui/Feedback';
import { RequireAdmin, RequireUser } from './guards';

import { HomePage } from '../pages/HomePage';
import { ShopPage } from '../pages/ShopPage';
import { ProductDetailPage } from '../pages/ProductDetailPage';
import { WishlistPage } from '../pages/WishlistPage';
import { ComparePage } from '../pages/ComparePage';
import { CartPage } from '../pages/CartPage';
import { CheckoutPage } from '../pages/CheckoutPage';
import { ConfirmationPage } from '../pages/ConfirmationPage';
import { TrackOrderPage } from '../pages/TrackOrderPage';
import { LoginPage, RegisterPage } from '../pages/AuthPages';
import { AccountOrderDetailPage, AccountPage } from '../pages/AccountPages';
import { PreferencesPage } from '../pages/PreferencesPage';
import {
  AboutPage,
  ContactPage,
  FaqPage,
  HowToOrderPage,
  NotFoundPage,
  PolicyPage,
} from '../pages/ContentPages';

const AdminWorkspace = lazy(() =>
  import('../features/admin/AdminWorkspace').then((m) => ({ default: m.AdminWorkspace })),
);

function RouteFallback() {
  return (
    <div className="container-melora py-14 space-y-4">
      <Skeleton className="h-10 w-60" />
      <Skeleton className="h-64 w-full" />
    </div>
  );
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/admin"
          element={
            <Shell hideStoreHeader>
              <RequireAdmin>
                <Suspense fallback={<RouteFallback />}>
                  <AdminWorkspace />
                </Suspense>
              </RequireAdmin>
            </Shell>
          }
        />
        <Route
          path="/admin/:section"
          element={
            <Shell hideStoreHeader>
              <RequireAdmin>
                <Suspense fallback={<RouteFallback />}>
                  <AdminWorkspace />
                </Suspense>
              </RequireAdmin>
            </Shell>
          }
        />

        <Route
          path="/*"
          element={
            <Shell>
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/shop" element={<ShopPage />} />
                <Route path="/product/:slug" element={<ProductDetailPage />} />
                <Route path="/wishlist" element={<WishlistPage />} />
                <Route path="/compare" element={<ComparePage />} />
                <Route path="/cart" element={<CartPage />} />
                <Route path="/checkout" element={<CheckoutPage />} />
                <Route path="/confirmation" element={<ConfirmationPage />} />
                <Route path="/track" element={<TrackOrderPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route
                  path="/account"
                  element={
                    <RequireUser>
                      <AccountPage />
                    </RequireUser>
                  }
                />
                <Route
                  path="/account/orders/:reference"
                  element={
                    <RequireUser>
                      <AccountOrderDetailPage />
                    </RequireUser>
                  }
                />
                <Route path="/preferences" element={<PreferencesPage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/how-to-order" element={<HowToOrderPage />} />
                <Route path="/faq" element={<FaqPage />} />
                <Route path="/contact" element={<ContactPage />} />
                <Route path="/policies/:slug" element={<PolicyPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </Shell>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}
