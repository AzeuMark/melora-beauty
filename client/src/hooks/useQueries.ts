import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  apiRequest,
  fetchSession,
  setCsrfToken,
  type Category,
  type LocationsResponse,
  type OrderReceipt,
  type Product,
  type PublicReview,
  type PublicSettings,
} from '../lib/api';

export function useSessionQuery() {
  return useQuery({
    queryKey: ['session'],
    queryFn: () => fetchSession(false),
    staleTime: 60_000,
    retry: 1,
  });
}

export function useSettingsQuery() {
  return useQuery({
    queryKey: ['settings'],
    queryFn: async () => (await apiRequest<PublicSettings>('/settings')).data,
    staleTime: 5 * 60_000,
  });
}

export function useCategoriesQuery() {
  return useQuery({
    queryKey: ['categories'],
    queryFn: async () => (await apiRequest<Category[]>('/categories')).data,
    staleTime: 5 * 60_000,
  });
}

export function useLocationsQuery() {
  return useQuery({
    queryKey: ['locations'],
    queryFn: async () => (await apiRequest<LocationsResponse>('/locations')).data,
    staleTime: 30 * 60_000,
  });
}

export function useProductsQuery(params: Record<string, string | number | boolean | undefined>) {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== '' && v !== false) {
      sp.set(k, String(v));
    }
  }
  const qs = sp.toString();
  return useQuery({
    queryKey: ['products', qs],
    queryFn: async ({ signal }) => apiRequest<Product[]>(`/products${qs ? `?${qs}` : ''}`, { signal }),
    staleTime: 30_000,
  });
}

export function useProductQuery(slug: string | undefined) {
  return useQuery({
    queryKey: ['product', slug],
    queryFn: async () => (await apiRequest<Product>(`/products/${encodeURIComponent(slug!)}`)).data,
    enabled: Boolean(slug),
    staleTime: 30_000,
  });
}

export function useProductReviewsQuery(slug: string | undefined, page = 1) {
  return useQuery({
    queryKey: ['product-reviews', slug, page],
    queryFn: async () =>
      apiRequest<PublicReview[]>(`/products/${encodeURIComponent(slug!)}/reviews?page=${page}&limit=10`),
    enabled: Boolean(slug),
  });
}

export function useMyOrdersQuery(enabled: boolean, page = 1) {
  return useQuery({
    queryKey: ['me-orders', page],
    queryFn: async () =>
      apiRequest<
        Array<{
          reference: string;
          status: OrderReceipt['status'];
          fulfillment: 'delivery' | 'pickup';
          method: 'cod' | 'gcash' | 'card';
          itemCount: number;
          totals: OrderReceipt['totals'];
          createdAt: string;
          updatedAt: string;
        }>
      >(`/me/orders?page=${page}&limit=12`),
    enabled,
  });
}

export function useMyOrderDetailQuery(reference: string | undefined, enabled: boolean) {
  return useQuery({
    queryKey: ['me-order', reference],
    queryFn: async () =>
      (await apiRequest<OrderReceipt>(`/me/orders/${encodeURIComponent(reference!)}`)).data,
    enabled: enabled && Boolean(reference),
  });
}

export function useLogout() {
  const qc = useQueryClient();
  return async () => {
    try {
      await apiRequest('/auth/logout', { method: 'POST', body: {} });
    } finally {
      setCsrfToken(null);
      qc.removeQueries({ queryKey: ['me-orders'] });
      qc.removeQueries({ queryKey: ['me-order'] });
      qc.removeQueries({ queryKey: ['admin'] });
      const fresh = await fetchSession(true);
      qc.setQueryData(['session'], fresh);
    }
  };
}
