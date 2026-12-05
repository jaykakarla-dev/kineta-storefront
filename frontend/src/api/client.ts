export interface Category {
  id: number;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  heroImage: string;
  badge: string;
  productCount: number;
}

export interface ProductVariant {
  id: number;
  name: string;
  colorHex: string;
  imageUrl: string;
  secondaryImageUrl: string;
  stock: number;
  priceDeltaInr: number;
}

export interface Product {
  id: number;
  slug: string;
  sku: string;
  title: string;
  subtitle: string;
  category: { id: number; slug: string; name: string };
  audience: "everyday" | "studio" | "both";
  badge: string;
  whyWeMadeIt: string;
  description: string;
  specs: Array<{ label: string; value: string }>;
  priceInr: number;
  compareAtInr: number | null;
  rating: number;
  reviewCount: number;
  isFeatured: boolean;
  isNew: boolean;
  isBogoEligible: boolean;
  totalStock: number;
  variants: ProductVariant[];
  images: Array<{ id: number; url: string; alt: string }>;
}

export interface Review {
  id: number;
  authorName: string;
  rating: number;
  title: string;
  body: string;
  verifiedPurchase: boolean;
  createdAt: string;
}

export interface User {
  id: number;
  email: string;
  name: string;
  role: "customer" | "admin";
  phone: string;
}

export interface CartItem {
  id: number;
  productId: number;
  productSlug: string;
  productTitle: string;
  variantId: number;
  variantName: string;
  colorHex: string;
  imageUrl: string;
  unitPriceInr: number;
  quantity: number;
  giftWrap: boolean;
  stock: number;
  isBogoEligible: boolean;
  lineTotalInr: number;
}

export interface CartSummary {
  subtotalInr: number;
  bogoDiscountInr: number;
  promoDiscountInr: number;
  discountInr: number;
  giftWrapInr: number;
  shippingInr: number;
  totalInr: number;
  itemCount: number;
  freeShippingThresholdInr: number;
  freeGiftTier1ThresholdInr: number;
  freeGiftTier2ThresholdInr: number;
  freeGiftUnlocked: string;
  appliedPromoCode: string;
}

export interface CartState {
  items: CartItem[];
  summary: CartSummary;
}

export interface OrderItem {
  id: number;
  productId: number | null;
  variantId: number | null;
  productTitle: string;
  variantName: string;
  imageUrl: string;
  unitPriceInr: number;
  quantity: number;
  giftWrap: boolean;
}

export interface Order {
  id: number;
  orderNumber: string;
  email: string;
  customerName: string;
  addressLine1?: string;
  city: string;
  state: string;
  postalCode?: string;
  promoCode?: string;
  subtotalInr: number;
  discountInr: number;
  giftWrapInr: number;
  shippingInr: number;
  totalInr: number;
  freeGiftTitle: string;
  status: string;
  paymentMethod: string;
  createdAt: string;
  items: OrderItem[];
}

export interface JournalPost {
  id: number;
  slug: string;
  title: string;
  category: string;
  readTime: string;
  publishedDate: string;
  excerpt: string;
  coverImage: string;
  paragraphs: string[];
}

export class ApiError extends Error {
  readonly status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  const response = await fetch(`/api${path}`, {
    ...init,
    headers,
    credentials: "include",
  });
  const data = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  if (!response.ok) {
    const msg =
      typeof data.error === "string" ? data.error : `Request failed (${response.status})`;
    throw new ApiError(msg, response.status);
  }
  return data as T;
}

export const formatInr = (amount: number): string =>
  `₹${Math.round(amount).toLocaleString("en-IN")}`;

export const api = {
  health: () => request<{ ok: boolean; products: number }>("/health"),
  categories: () => request<{ categories: Category[] }>("/categories"),
  products: (params: Record<string, string | number | boolean | undefined> = {}) => {
    const qs = new URLSearchParams();
    for (const [key, val] of Object.entries(params)) {
      if (val !== undefined && val !== "" && val !== false) {
        qs.set(key, String(val));
      }
    }
    const query = qs.toString();
    return request<{ products: Product[] }>(`/products${query ? `?${query}` : ""}`);
  },
  productDetail: (slug: string) =>
    request<{
      product: Product;
      reviews: Review[];
      relatedProducts: Product[];
      bundleCompanion: Product | null;
    }>(`/products/${encodeURIComponent(slug)}`),
  journal: () => request<{ posts: JournalPost[] }>("/journal"),
  journalDetail: (slug: string) =>
    request<{ post: JournalPost }>(`/journal/${encodeURIComponent(slug)}`),

  me: () => request<{ user: User | null }>("/auth/me"),
  login: (email: string, password: string) =>
    request<{ user: User }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  register: (payload: { name: string; email: string; password: string; phone?: string }) =>
    request<{ user: User }>("/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  logout: () => request<{ ok: boolean }>("/auth/logout", { method: "POST" }),
  updateProfile: (payload: { name: string; phone: string }) =>
    request<{ user: User }>("/auth/profile", {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  cart: (promo = "") =>
    request<CartState>(`/cart${promo ? `?promo=${encodeURIComponent(promo)}` : ""}`),
  addToCart: (payload: {
    productId: number;
    variantId: number;
    quantity?: number;
    giftWrap?: boolean;
  }) =>
    request<CartState>("/cart/items", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateCartItem: (id: number, payload: { quantity?: number; giftWrap?: boolean }) =>
    request<CartState>(`/cart/items/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  removeCartItem: (id: number) =>
    request<CartState>(`/cart/items/${id}`, { method: "DELETE" }),
  applyPromo: (code: string) =>
    request<CartState>("/cart/promo", {
      method: "POST",
      body: JSON.stringify({ code }),
    }),

  wishlist: () => request<{ items: Product[]; productIds: number[] }>("/wishlist"),
  toggleWishlist: (productId: number) =>
    request<{ saved: boolean; productIds: number[] }>("/wishlist/toggle", {
      method: "POST",
      body: JSON.stringify({ productId }),
    }),

  createOrder: (payload: {
    email: string;
    customerName: string;
    phone: string;
    addressLine1: string;
    addressLine2?: string;
    city: string;
    state: string;
    postalCode: string;
    promoCode?: string;
    paymentMethod: "card" | "upi" | "cod";
  }) =>
    request<{ order: Order }>("/orders", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  orders: () => request<{ orders: Order[] }>("/orders"),
  trackOrder: (orderNumber: string, email: string) =>
    request<{ order: Order }>(
      `/orders/track/${encodeURIComponent(orderNumber)}?email=${encodeURIComponent(email)}`,
    ),

  addReview: (
    slug: string,
    payload: { rating: number; title: string; body: string },
  ) =>
    request<{ review: Review }>(`/products/${encodeURIComponent(slug)}/reviews`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  subscribeNewsletter: (email: string) =>
    request<{ ok: boolean; message: string }>("/newsletter", {
      method: "POST",
      body: JSON.stringify({ email }),
    }),
  submitInquiry: (payload: {
    kind: "collaborate" | "popups" | "gifting" | "partners" | "careers";
    name: string;
    email: string;
    company?: string;
    message: string;
  }) =>
    request<{ ok: boolean; message: string }>("/inquiries", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  adminOverview: () =>
    request<{
      totals: {
        product_count: number;
        order_count: number;
        revenue_inr: number;
        user_count: number;
      };
      recentOrders: Array<{
        id: number;
        order_number: string;
        customer_name: string;
        email: string;
        total_inr: number;
        status: string;
        created_at: string;
      }>;
    }>("/admin/overview"),
  adminUpdateStock: (variantId: number, stock: number) =>
    request<{ ok: boolean; variantId: number; stock: number }>(
      `/admin/variants/${variantId}/stock`,
      {
        method: "PATCH",
        body: JSON.stringify({ stock }),
      },
    ),
  adminUpdateOrderStatus: (
    orderId: number,
    status: "confirmed" | "packed" | "shipped" | "delivered" | "cancelled",
  ) =>
    request<{ ok: boolean; orderId: number; status: string }>(
      `/admin/orders/${orderId}/status`,
      {
        method: "PATCH",
        body: JSON.stringify({ status }),
      },
    ),
};
