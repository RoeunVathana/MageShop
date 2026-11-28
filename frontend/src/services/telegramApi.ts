import axios from 'axios';
import { API_BASE_URL } from '@/lib/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Accept': 'application/json',
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

// Attach Bearer token when available from Telegram authentication
export const setTelegramAuthToken = (token: string | null) => {
  if (token) {
    api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    sessionStorage.setItem('tg_auth_token', token);
  } else {
    delete api.defaults.headers.common['Authorization'];
    sessionStorage.removeItem('tg_auth_token');
  }
};

// Initialize with stored session token if available
const savedToken = sessionStorage.getItem('tg_auth_token');
if (savedToken) {
  api.defaults.headers.common['Authorization'] = `Bearer ${savedToken}`;
}

export interface StoreSettings {
  store_name: string;
  store_description: string;
  store_address: string;
  contact_phone: string;
  support_email: string;
  default_currency: string;
  country: string;
  brand_color: string;
  return_policy_days: string | number;
  shipping_policy: string;
  telegram_bot_username?: string;
  telegram_support_contact?: string;
  store_name_km?: string;
  store_description_km?: string;
  shipping_policy_km?: string;
}

export interface ProductItem {
  id: number;
  name: string;
  name_km?: string | null;
  description_km?: string | null;
  slug: string;
  sku: string;
  description: string;
  price: string | number;
  discount_price?: string | number | null;
  stock_quantity: number;
  available_stock?: number;
  quantity_on_hand?: number;
  quantity_reserved?: number;
  product_type?: string;
  selling_price?: string | number;
  status?: string;
  low_stock_threshold: number;
  rating: string | number;
  reviews_count: number;
  image_url?: string;
  gallery_urls?: string[];
  is_active: boolean;
  is_featured: boolean;
  is_new_arrival: boolean;
  is_best_seller: boolean;
  is_flash_sale: boolean;
  category?: {
    id: number;
    name: string;
    name_km?: string | null;
    slug: string;
  };
}

export interface TelegramProductAvailability {
  id: number;
  name: string;
  sku: string;
  slug: string;
  product_type: string;
  selling_price: number;
  price: number;
  discount_price: number | null;
  status: string;
  is_active: boolean;
  image_url: string | null;
  stock_quantity: number;
  quantity_on_hand: number;
  quantity_reserved: number;
  available_stock: number;
}

export interface TelegramSellerDashboard {
  application: Record<string, unknown> | null;
  store: { name?: string | null; slug?: string | null; status: string };
  stats: {
    gross_revenue: number;
    pending_orders: number;
    active_listings: number;
    total_listings: number;
    payout_balance: number;
  };
  orders: Array<{
    id: number;
    order_number: string;
    status: string;
    total_amount: number | string;
    created_at?: string;
    customer?: { id: number; name: string; email: string } | null;
    items?: Array<{ product_name: string; quantity: number; total_price: number | string }>;
  }>;
}

export interface CategoryItem {
  id: number;
  name: string;
  name_km?: string | null;
  slug: string;
  icon?: string;
  description?: string;
  products_count: number;
}

export interface TelegramProductsResponse {
  data: ProductItem[];
  meta?: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
  links?: {
    first?: string | null;
    last?: string | null;
    prev?: string | null;
    next?: string | null;
  };
}

export interface TelegramCheckoutPayload {
  items: Array<{ product_id: number; quantity: number; slug?: string; sku?: string }>;
  customer_name: string;
  customer_phone: string;
  customer_email: string;
  delivery_address: string;
  dest_lat?: number;
  dest_lng?: number;
  payment_method: 'bakong_khqr' | 'cash_on_delivery';
  idempotency_key?: string;
}

export interface AiChatMessage {
  id?: string;
  sender: 'user' | 'assistant' | 'system';
  message: string;
  tool_calls?: Array<{
    tool: string;
    params: any;
    result: any;
  }>;
  created_at?: string;
}

export const telegramApi = {
  // Store Settings
  getStoreSettings: async (): Promise<StoreSettings> => {
    const res = await api.get('/store-settings');
    return res.data.data;
  },

  // Telegram WebApp Authentication
  authenticate: async (initData: string, demoMode = false, demoRole = 'customer') => {
    const res = await api.post('/telegram/auth', {
      init_data: initData,
      demo_mode: demoMode,
      demo_role: demoRole,
    });
    if (res.data?.data?.token) {
      setTelegramAuthToken(res.data.data.token);
    }
    return res.data;
  },

  // Customer Profile
  getProfile: async () => {
    const res = await api.get('/telegram/profile');
    return res.data.data;
  },

  getSellerDashboard: async (): Promise<{ data: TelegramSellerDashboard }> => {
    const res = await api.get('/seller/dashboard');
    return res.data;
  },

  // Products
  getProducts: async (params?: { category?: string; tab?: string; search?: string; page?: number; limit?: number }): Promise<TelegramProductsResponse> => {
    const res = await api.get('/telegram/products', { params });
    return res.data;
  },

  getProduct: async (idOrSku: string | number) => {
    const res = await api.get(`/telegram/products/${idOrSku}`);
    return res.data.data;
  },

  getProductAvailability: async (
    ids: Array<number | string>,
    slugs: string[] = [],
    skus: string[] = [],
  ): Promise<TelegramProductAvailability[]> => {
    if (!ids.length && !slugs.length && !skus.length) return [];
    const res = await api.get('/cart-product-availability', {
      params: {
        ...(ids.length ? { ids: ids.join(',') } : {}),
        ...(slugs.length ? { slugs: slugs.join(',') } : {}),
        ...(skus.length ? { skus: skus.join(',') } : {}),
      },
    });
    return Array.isArray(res.data?.data) ? res.data.data : [];
  },

  // Categories
  getCategories: async (): Promise<CategoryItem[]> => {
    const res = await api.get('/telegram/categories');
    return res.data.data;
  },

  // Real Mini App checkout and Bakong payment verification
  createCheckout: async (payload: TelegramCheckoutPayload) => {
    const res = await api.post('/orders/checkout', payload, { timeout: 45000 });
    return res.data;
  },

  confirmPayment: async (orderNumber: string) => {
    const res = await api.post(`/orders/track/${encodeURIComponent(orderNumber)}/confirm-payment`, {}, { timeout: 30000 });
    return res.data;
  },

  // Customer delivery tracking from the Telegram Mini App. The Telegram auth
  // token is already attached to this client, so the API can enforce that the
  // customer may only view their own order.
  getOrderTracking: async (orderNumber: string) => {
    const res = await api.get(`/orders/track/${encodeURIComponent(orderNumber)}`, { timeout: 30000 });
    return res.data?.data ?? null;
  },

  // AI Chat
  sendAiMessage: async (payload: { message: string; session_id?: number; language?: 'en' | 'km' }) => {
    const res = await api.post('/telegram/ai/chat', payload);
    return res.data.data;
  },

  // Admin APIs
  getAdminStock: async (lowStockOnly = false) => {
    const res = await api.get('/telegram/admin/stock', {
      params: { low_stock: lowStockOnly ? 1 : 0 },
    });
    return res.data;
  },

  adjustAdminStock: async (payload: { product_id: number; delta: number; reason?: string }) => {
    const res = await api.post('/telegram/admin/stock-adjust', payload);
    return res.data;
  },

  getAdminSalesSummary: async () => {
    const res = await api.get('/telegram/admin/sales-summary');
    return res.data.data;
  },

  // Receipt Download URL
  getReceiptDownloadUrl: (orderNumber: string, format = 'pdf') => {
    return `${API_BASE_URL}/orders/${orderNumber}/receipt?format=${format}`;
  },
};

