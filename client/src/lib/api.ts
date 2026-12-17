const API_BASE = import.meta.env.VITE_API_BASE || '/api';

export interface ApiErrorPayload {
  code: string;
  message: string;
  fields?: Record<string, string>;
  requestId?: string;
  quote?: QuoteResponse;
}

export class ApiClientError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fields?: Record<string, string>;
  readonly requestId?: string;
  readonly quote?: QuoteResponse;

  constructor(status: number, payload: ApiErrorPayload) {
    super(payload.message || 'Request failed');
    this.name = 'ApiClientError';
    this.status = status;
    this.code = payload.code || 'INTERNAL_ERROR';
    this.fields = payload.fields;
    this.requestId = payload.requestId;
    this.quote = payload.quote;
  }
}

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'user';
}

export interface SessionResponse {
  user: SessionUser | null;
  csrfToken: string;
}

export interface Category {
  slug: string;
  name: string;
  image: string;
  sort: number;
  active: boolean;
  version?: number;
}

export interface ProductVariant {
  sku: string;
  label: string;
  hex: string | null;
  stock: number;
  active?: boolean;
}

export interface Product {
  slug: string;
  name: string;
  brand: string;
  category: string;
  kind: string;
  size: string;
  finish: string;
  description: string;
  alt: string;
  priceCentavos: number;
  images: string[];
  variants: ProductVariant[];
  featured: boolean;
  active: boolean;
  ratingAverage?: number | null;
  ratingCount?: number;
  soldQty?: number;
  version?: number;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

export interface BannerItem {
  image: string;
  alt: string;
  eyebrow: string;
  heading: string;
  body: string;
  cta: string;
  href: string;
}

export interface PublicSettings {
  announcement: string;
  banners: BannerItem[];
  contacts: {
    email?: string;
    phone?: string;
    location?: string;
    socials?: string[];
  };
  version?: number;
}

export interface LocationsResponse {
  note: string;
  allowManual: boolean;
  regions: Array<{
    name: string;
    provinces: Array<{
      name: string | null;
      cities: Array<{
        name: string;
        barangays: string[];
      }>;
    }>;
  }>;
}

export interface TotalsSnapshot {
  subtotalCentavos: number;
  discountCentavos: number;
  shippingCentavos: number;
  totalCentavos: number;
}

export interface OrderLine {
  productSlug: string;
  name: string;
  brand: string;
  sku: string;
  label: string;
  image: string;
  unitCentavos: number;
  qty: number;
  lineCentavos: number;
}

export interface QuoteResponse {
  quoteToken: string;
  expiresAt: string;
  items: OrderLine[];
  totals: TotalsSnapshot;
  remainingForFreeShippingCentavos: number;
  voucherCode: string | null;
}

export interface OrderReceipt {
  reference: string;
  status: 'placed' | 'confirmed' | 'dispatched' | 'ready' | 'completed' | 'cancelled';
  simulated: true;
  fulfillment: 'delivery' | 'pickup';
  method: 'cod' | 'gcash' | 'card';
  voucherCode?: string | null;
  items: OrderLine[];
  totals: TotalsSnapshot;
  history: Array<{ status: string; at: string; reason?: string | null }>;
  createdAt: string;
  customer?: { name: string; email: string; mobile: string };
  address?: {
    region: string;
    province: string | null;
    city: string;
    barangay: string;
    street: string;
    postalCode: string;
  } | null;
  version?: number;
  allowedNextStatuses?: string[];
}

export interface TrackOrderResponse {
  reference: string;
  status: OrderReceipt['status'];
  fulfillment: 'delivery' | 'pickup';
  history: Array<{ status: string; at: string }>;
  totalCentavos: number;
}

export interface PublicReview {
  id: string;
  authorName: string;
  rating: number;
  text: string;
  createdAt: string;
}

let cachedCsrfToken: string | null = null;
let sessionPromise: Promise<SessionResponse> | null = null;

export function setCsrfToken(token: string | null): void {
  cachedCsrfToken = token;
}

export async function fetchSession(force = false): Promise<SessionResponse> {
  if (!force && sessionPromise) return sessionPromise;
  sessionPromise = (async () => {
    const res = await fetch(`${API_BASE}/auth/session`, {
      method: 'GET',
      credentials: 'same-origin',
      headers: { Accept: 'application/json' },
    });
    const json = await res.json().catch(() => null);
    if (!res.ok || !json?.data) {
      throw new ApiClientError(res.status, json?.error ?? { code: 'SERVICE_UNAVAILABLE', message: 'We couldn’t reach the shop. Your bag is still here. Try again.' });
    }
    cachedCsrfToken = json.data.csrfToken;
    return json.data as SessionResponse;
  })();

  try {
    return await sessionPromise;
  } finally {
    sessionPromise = null;
  }
}

async function ensureCsrf(): Promise<string> {
  if (cachedCsrfToken) return cachedCsrfToken;
  const session = await fetchSession(true);
  return session.csrfToken;
}

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  formData?: FormData;
  headers?: Record<string, string>;
  signal?: AbortSignal;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<{ data: T; meta?: PaginationMeta }> {
  const method = options.method ?? 'GET';
  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...options.headers,
  };

  if (method !== 'GET') {
    const token = await ensureCsrf();
    headers['X-CSRF-Token'] = token;
    if (!options.formData) {
      headers['Content-Type'] = 'application/json';
    }
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      credentials: 'same-origin',
      headers,
      signal: options.signal,
      body: options.formData
        ? options.formData
        : options.body !== undefined
          ? JSON.stringify(options.body)
          : undefined,
    });
  } catch (err) {
    if ((err as Error).name === 'AbortError') throw err;
    throw new ApiClientError(0, {
      code: 'SERVICE_UNAVAILABLE',
      message: 'We couldn’t reach the shop. Your bag is still here. Try again.',
    });
  }

  const json = await response.json().catch(() => null);

  if (!response.ok) {
    const errPayload: ApiErrorPayload = json?.error ?? {
      code: response.status === 401 ? 'UNAUTHORIZED' : 'INTERNAL_ERROR',
      message:
        response.status === 401
          ? 'Your session expired. Sign in again — your local bag is preserved.'
          : 'Something went wrong. Please try again.',
    };
    if (errPayload.code === 'INVALID_CSRF') {
      cachedCsrfToken = null;
    }
    throw new ApiClientError(response.status, errPayload);
  }

  return json as { data: T; meta?: PaginationMeta };
}
