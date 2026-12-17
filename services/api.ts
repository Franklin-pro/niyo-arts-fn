import { buildEventFormData } from "./event-form-data";

export interface ApiArtist {
  id?: string;
  slug: string;
  name: string;
  location: string;
  medium: string;
  bio?: string;
  imageUrl?: string;
  products: ApiProduct[];
  workCount?: number;
  startingPrice?: number | null;
}

export interface ApiCollection {
  slug: string;
  title: string;
  line: string;
  description: string;
  imageUrl: string;
  products: ApiProduct[];
  isActive?: boolean;
}

export type CafeMenuType = "food" | "drinks";

export interface CafeMenu {
  id?: string;
  url?: string;
  pdfUrl?: string;
  menuUrl?: string;
  publicId?: string;
  createdAt?: string;
  updatedAt?: string;
}

export type CafeMenuResponse = CafeMenu | CafeMenu[] | string;

export function getCafeMenuPdfUrl(menu: CafeMenuResponse | undefined | null, type?: CafeMenuType) {
  if (!menu) return "";
  if (typeof menu === "string") return menu;
  const currentMenu = Array.isArray(menu) ? (type ? menu.find((item) => item.id === type) : menu[0]) : menu;
  return currentMenu?.pdfUrl || currentMenu?.url || currentMenu?.menuUrl || "";
}

export interface CafeGalleryImage {
  id: string;
  url?: string;
  imageUrl?: string;
  alt?: string;
  status?: "draft" | "approved";
  createdAt?: string;
}

export interface ApiEvent {
  id: string;
  title: string;
  date?: string;
  location?: string;
  description?: string;
  imageUrl?: string;
}

export interface FoundationGalleryImage {
  id: string;
  image_url?: string;
  url?: string;
  alt_text?: string;
  alt?: string;
  caption?: string;
  display_order?: number;
}

export interface FoundationPageContent {
  id?: string;
  title?: string;
  hero_title?: string;
  hero_image_url?: string;
  intro_title?: string;
  intro_text?: string | string[];
  body?: string;
  intro_image_url?: string;
  donate_url?: string;
  gallery_images?: FoundationGalleryImage[];
}

export type AdminFoundationPageInput = Omit<FoundationPageContent, "id" | "gallery_images"> & {
  gallery_images?: (Omit<FoundationGalleryImage, "id"> & { id?: string })[];
};

export interface AdminEventInput {
  title: string;
  date: string;
  location: string;
  description: string;
  imageUrl?: string;
}

export interface ApiProduct {
  id: string;
  slug: string;
  title: string;
  artist: Pick<ApiArtist, "slug" | "name" | "location" | "medium" | "imageUrl"> | null;
  type?: string;
  medium?: string;
  category?: string;
  kind?: "physical" | "digital";
  price: number;
  currency: string;
  imageUrl: string;
  images?: ProductImages | null;
  size?: string;
  description: string;
  status?: ProductStatus;
  availability?: ProductAvailability;
}

export type ProductStatus = "draft" | "published";
export type ProductAvailability = "available" | "sold";

// Older products may still carry right/left views, or no images object at all.
export interface ProductImages {
  front: string;
  others?: string[];
  right?: string;
  left?: string;
}

export interface ProductImageFiles {
  front: File;
  others?: File[];
}

/** Front image first, then the extra views, then legacy right/left; falls back to imageUrl. */
export function getProductGallery(product: { images?: ProductImages | null; imageUrl?: string }): string[] {
  const images = product.images;
  if (!images) return product.imageUrl ? [product.imageUrl] : [];
  const gallery = [images.front, ...(images.others ?? []), images.right, images.left].filter(
    (url): url is string => Boolean(url),
  );
  return gallery.length ? gallery : product.imageUrl ? [product.imageUrl] : [];
}

export interface ProductQuery {
  q?: string;
  category?: string;
  sort?: "featured" | "price_asc" | "price_desc";
  page?: number;
  limit?: number;
}

interface ApiResponse<T> {
  data: T;
}

export interface AdminDashboardOverview {
  period: { from: string; to: string };
  summary: {
    totalOrders: number;
    paidOrders: number;
    pendingPayments: number;
    failedPayments: number;
    cancelledOrders: number;
    refundedOrders: number;
    salesByCurrency: { currency: string; amount: string }[];
  };
  ordersByStatus: { status: string; count: number }[];
  payments: {
    byStatus: {
      status: string;
      currency: string;
      paymentMethod: string;
      count: number;
      amount: string;
    }[];
    attemptsByStatus: { status: string; count: number }[];
  };
  salesByDay: {
    date: string;
    currency: string;
    orderCount: number;
    paidOrders: number;
    revenue: string;
  }[];
  catalog: { activeProducts: number; inactiveProducts: number; artists: number };
  customers: { total: number };
  contacts: { new: number };
  recentOrders: {
    reference: string;
    customerName: string;
    customerEmail: string;
    total: string;
    currency: string;
    status: string;
    paymentStatus: string;
    createdAt: string;
    items: { title: string; quantity: number; unitPrice: string; productKind: string }[];
  }[];
}

export class ApiRequestError extends Error {
  constructor(
    message: string,
    readonly validationErrors: { path: string; message: string }[] = [],
    readonly status?: number,
  ) {
    super(message);
    this.name = "ApiRequestError";
  }
}

const ACCESS_TOKEN_KEY = "niyo.accessToken";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: "user" | "admin";
}

export interface AuthResult {
  user: AuthUser;
  accessToken: string;
}

export interface ApiCart {
  id: string;
  items: {
    productSlug: string;
    quantity: number;
    product: (Pick<ApiProduct, "slug" | "title" | "price" | "currency"> & Partial<ApiProduct>) | null;
    unavailable: boolean;
  }[];
  itemCount: number;
  subtotal: number;
  currency: string;
}

export interface ApiOrder {
  id?: string;
  reference: string;
  userId?: string;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  paymentProvider?: string;
  total: number;
  currency: string;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  shippingAddress?: { address?: string; city?: string; country?: string; postcode?: string };
  paymentPhone?: string;
  paymentUrl?: string;
  email?: string;
  confirmationEmail?: "sent" | "failed";
  createdAt: string;
  updatedAt?: string;
  items?: {
    id?: string;
    productSlug: string;
    title?: string;
    artistName?: string;
    imageUrl?: string;
    quantity: number;
    unitPrice?: number | string;
    product?: ApiProduct;
  }[];
  paymentAttempts?: {
    id: string;
    reference: string;
    paymentUrl?: string;
    status: string;
    transactionId?: string | null;
    createdAt: string;
    updatedAt?: string;
  }[];
}

function getApiBaseUrl() {
  return "/api";
}

const REQUEST_TIMEOUT_MS = 20_000;
const TIMEOUT_MESSAGE = "The server took too long to respond. Please try again.";
const NETWORK_MESSAGE = "Unable to reach the Niyo Arts API. Check your internet connection and try again.";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  if (init?.body && !(typeof FormData !== "undefined" && init.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  if (typeof window !== "undefined") {
    const accessToken = window.localStorage.getItem(ACCESS_TOKEN_KEY);
    if (accessToken && !headers.has("Authorization")) headers.set("Authorization", `Bearer ${accessToken}`);
  }

  // One controller covers the response headers and the body, and also follows
  // the caller's signal so a request can be cancelled when its view unmounts.
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, REQUEST_TIMEOUT_MS);
  const callerSignal = init?.signal;
  const forwardAbort = () => controller.abort();
  if (callerSignal?.aborted) controller.abort();
  callerSignal?.addEventListener("abort", forwardAbort);

  try {
    let response: Response;
    try {
      response = await fetch(`${getApiBaseUrl()}${path}`, {
        ...init,
        headers,
        cache: "no-store",
        signal: controller.signal,
      });
    } catch (reason) {
      if (callerSignal?.aborted) throw reason;
      throw new Error(timedOut ? TIMEOUT_MESSAGE : NETWORK_MESSAGE);
    }

    if (response.status === 204) return undefined as T;
    let body: { message?: string; errors?: { path: string; message: string }[] } | null = null;
    try {
      body = await response.json();
    } catch (reason) {
      if (callerSignal?.aborted && !timedOut) throw reason;
      if (timedOut) throw new Error(TIMEOUT_MESSAGE);
      body = null;
    }

    if (!response.ok) {
      if (response.status === 502 && typeof window !== "undefined") {
        window.dispatchEvent(new Event("niyo:maintenance"));
      }
      if (response.status === 401 && headers.has("Authorization") && typeof window !== "undefined") {
        clearAccessToken();
        window.dispatchEvent(new Event("niyo:auth-expired"));
      }
      throw new ApiRequestError(
        body?.message || `The API request failed (${response.status}).`,
        body?.errors || [],
        response.status,
      );
    }
    if (body === null) {
      throw new Error("The API returned an invalid JSON response.");
    }
    return body as T;
  } finally {
    clearTimeout(timer);
    callerSignal?.removeEventListener("abort", forwardAbort);
  }
}

export function saveAccessToken(accessToken: string) {
  window.localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
}

export function clearAccessToken() {
  window.localStorage.removeItem(ACCESS_TOKEN_KEY);
}

export function getSavedAccessToken() {
  return window.localStorage.getItem(ACCESS_TOKEN_KEY);
}

export async function registerAccount(input: { name: string; email: string; phone: string; password: string }) {
  return request<{ data: AuthResult }>("/auth/register", { method: "POST", body: JSON.stringify(input) });
}

export async function loginAccount(input: { email: string; password: string }) {
  return request<{ data: AuthResult }>("/auth/login", { method: "POST", body: JSON.stringify(input) });
}

export async function getCurrentAccount() {
  return request<{ data: AuthUser }>("/auth/me");
}

export async function requestPasswordReset(email: string) {
  return request<{ message: string }>("/auth/forgot-password", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}

export async function resetPassword(token: string, password: string) {
  return request<{ message: string }>("/auth/reset-password", {
    method: "POST",
    body: JSON.stringify({ token, password }),
  });
}

export async function getHealth() {
  return request<{ status: string; service: string; timestamp: string }>("/health");
}

export async function getProducts(query: ProductQuery = {}) {
  const params = new URLSearchParams();
  Object.entries(query).forEach(([key, value]) => {
    if (value !== undefined && value !== "") params.set(key, String(value));
  });
  const queryString = params.toString();
  const suffix = queryString ? `?${queryString}` : "";
  return request<{ data: ApiProduct[]; pagination: { page: number; limit: number; total: number; pages: number } }>(
    `/products${suffix}`,
  );
}

export async function getProduct(slug: string) {
  return request<ApiResponse<ApiProduct>>(`/products/${encodeURIComponent(slug)}`);
}

export async function getArtists() {
  return request<ApiResponse<ApiArtist[]>>("/artists");
}

export async function getArtist(slug: string) {
  return request<ApiResponse<ApiArtist>>(`/artists/${encodeURIComponent(slug)}`);
}

export async function getCollections() {
  return request<ApiResponse<ApiCollection[]>>("/collections");
}

export async function getCollection(slug: string) {
  return request<ApiResponse<ApiCollection>>(`/collections/${encodeURIComponent(slug)}`);
}

export async function getCafeMenu() {
  return request<ApiResponse<CafeMenu[]>>("/cafe/menu");
}

export async function getCafeGallery() {
  return request<ApiResponse<CafeGalleryImage[]>>("/cafe/gallery");
}

export async function getEvents() {
  return request<ApiResponse<ApiEvent[]>>("/events");
}

export async function getFoundationPage() {
  const response = await request<ApiResponse<FoundationPageContent | null> | undefined>("/foundation/pageview");
  return { data: response?.data ?? null };
}

export async function getEvent(id: string) {
  return request<ApiResponse<ApiEvent>>(`/events/${encodeURIComponent(id)}`);
}

export interface CreateOrderInput {
  cartId?: string;
  items?: { productSlug: string; quantity: number }[];
  customer: {
    name: string;
    email: string;
    phone: string;
  };
  shippingAddress: { address: string; city: string; country: string; postcode?: string };
  payment:
    | { method: "mobile_money"; provider: "MTN Mobile Money" | "Airtel Money"; phone: string }
    | { method: "card"; provider?: string };
}

export interface CreatedOrder {
  reference: string;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  paymentProvider: string;
  total: number;
  currency: string;
  email: string;
  createdAt: string;
  confirmationEmail?: "sent" | "failed";
}

export async function createOrder(order: CreateOrderInput, idempotencyKey?: string) {
  return request<ApiResponse<CreatedOrder>>("/orders", {
    method: "POST",
    headers: idempotencyKey ? { "Idempotency-Key": idempotencyKey } : undefined,
    body: JSON.stringify(order),
  });
}

export async function createCart() {
  return request<ApiResponse<{ id: string }>>("/carts", { method: "POST", body: "{}" });
}

export async function getCart(cartId: string) {
  return request<ApiResponse<ApiCart>>(`/carts/${encodeURIComponent(cartId)}`);
}

export async function addCartItem(cartId: string, productSlug: string, quantity: number) {
  return request<ApiResponse<ApiCart>>(`/carts/${encodeURIComponent(cartId)}/items`, {
    method: "POST",
    body: JSON.stringify({ productSlug, quantity }),
  });
}

export async function setCartItemQuantity(cartId: string, productSlug: string, quantity: number) {
  return request<ApiResponse<ApiCart>>(`/carts/${encodeURIComponent(cartId)}/items/${encodeURIComponent(productSlug)}`, {
    method: "PUT",
    body: JSON.stringify({ quantity }),
  });
}

export async function deleteCartItem(cartId: string, productSlug: string) {
  return request<ApiResponse<ApiCart>>(`/carts/${encodeURIComponent(cartId)}/items/${encodeURIComponent(productSlug)}`, {
    method: "DELETE",
  });
}

export async function emptyCart(cartId: string) {
  return request<ApiResponse<ApiCart>>(`/carts/${encodeURIComponent(cartId)}/items`, { method: "DELETE" });
}

export async function deleteCart(cartId: string) {
  return request<void>(`/carts/${encodeURIComponent(cartId)}`, { method: "DELETE" });
}

export async function getOrders() {
  return request<ApiResponse<ApiOrder[]>>("/orders");
}

export async function getOrder(reference: string) {
  return request<ApiResponse<ApiOrder>>(`/orders/${encodeURIComponent(reference)}`);
}

export async function createFlutterwaveCheckout(reference: string) {
  return request<ApiResponse<{ paymentUrl: string }>>(
    `/payments/orders/${encodeURIComponent(reference)}/flutterwave`,
    { method: "POST" },
  );
}
export async function deleteOrder(orderId:string) {
  return request<ApiResponse<ApiOrder>>(`/orders/${orderId}`)
}

export interface AdminProductInput {
  slug: string;
  title: string;
  artistId: string;
  medium: string;
  category?: string;
  price: number;
  currency: string;
  kind?: "physical" | "digital";
  size?: string;
  description: string;
  status?: ProductStatus;
  availability?: ProductAvailability;
}

/** Builds the multipart body; only fields that are set are sent, and no imageUrl/images. */
function buildProductFormData(input: Partial<AdminProductInput>, files: Partial<ProductImageFiles>) {
  const body = new FormData();
  Object.entries(input).forEach(([key, value]) => {
    if (value === undefined || value === null || key === "imageUrl" || key === "images") return;
    body.append(key, String(value));
  });
  if (files.front) body.append("front", files.front);
  files.others?.forEach((file) => body.append("others", file));
  return body;
}

export interface AdminArtistInput {
  slug: string;
  name: string;
  location: string;
  bio: string;
  imageUrl?: string;
}

export interface AdminCollectionInput {
  slug: string;
  title: string;
  line: string;
  description: string;
  imageUrl: string;
  productSlugs: string[];
}



async function adminRequest<T>(path: string, method = "GET", body?: unknown) {
  return request<T>(`/admin${path}`, {
    method,
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}

async function adminUpload<T>(path: string, file: File, fieldName: string, method = "POST") {
  const body = new FormData();
  body.append(fieldName, file);
  return request<T>(`/admin${path}`, { method, body });
}

// Sends JSON when there are no gallery photos; otherwise multipart so the files reach the server.
function adminEventWrite<T>(path: string, method: "POST" | "PUT", input: Partial<AdminEventInput>, gallery: File[]) {
  if (gallery.length === 0) return adminRequest<T>(path, method, input);
  return request<T>(`/admin${path}`, { method, body: buildEventFormData(input, gallery) });
}

export const adminApi = {
  adminDashboard: {
    overview: () => adminRequest<ApiResponse<AdminDashboardOverview>>("/dashboard"),
  },
  products: {
    list: () => adminRequest<ApiResponse<ApiProduct[]>>("/products"),
    create: (input: AdminProductInput, files: ProductImageFiles) =>
      request<ApiResponse<ApiProduct>>("/admin/products", { method: "POST", body: buildProductFormData(input, files) }),
    update: (slug: string, input: Partial<AdminProductInput>, files: Partial<ProductImageFiles> = {}) =>
      request<ApiResponse<ApiProduct>>(`/admin/products/${encodeURIComponent(slug)}`, {
        method: "PUT",
        body: buildProductFormData(input, files),
      }),
    setStatus: (slug: string, status: ProductStatus) =>
      adminRequest<ApiResponse<ApiProduct>>(`/products/${encodeURIComponent(slug)}/status`, "PATCH", { status }),
    setAvailability: (slug: string, availability: ProductAvailability) =>
      adminRequest<ApiResponse<ApiProduct>>(`/products/${encodeURIComponent(slug)}/availability`, "PATCH", { availability }),
    uploadImages: (files: ProductImageFiles) => {
      const body = buildProductFormData({}, files);
      return request<ApiResponse<{ images: ProductImages }>>("/admin/products/images", {
        method: "POST",
        body,
      });
    },
    remove: (slug: string) => adminRequest<void>(`/products/${encodeURIComponent(slug)}`, "DELETE"),
  },
  artists: {
    list: () => adminRequest<ApiResponse<ApiArtist[]>>("/artists"),
    get: (slug: string) => adminRequest<ApiResponse<ApiArtist>>(`/artists/${encodeURIComponent(slug)}`),
    create: (input: AdminArtistInput) => adminRequest<ApiResponse<ApiArtist>>("/artists", "POST", input),
    update: (slug: string, input: Partial<AdminArtistInput>) =>
      adminRequest<ApiResponse<ApiArtist>>(`/artists/${encodeURIComponent(slug)}`, "PUT", input),
    remove: (slug: string) => adminRequest<void>(`/artists/${encodeURIComponent(slug)}`, "DELETE"),
  },
  collections: {
    list: () => adminRequest<ApiResponse<ApiCollection[]>>("/collections"),
    get: (slug: string) => adminRequest<ApiResponse<ApiCollection>>(`/collections/${encodeURIComponent(slug)}`),
    create: (input: AdminCollectionInput) =>
      adminRequest<ApiResponse<ApiCollection>>("/collections", "POST", input),
    update: (slug: string, input: Partial<AdminCollectionInput>) =>
      adminRequest<ApiResponse<ApiCollection>>(`/collections/${encodeURIComponent(slug)}`, "PUT", input),
    setActive: (slug: string, isActive: boolean) =>
      adminRequest<ApiResponse<ApiCollection>>(`/collections/${encodeURIComponent(slug)}/status`, "PATCH", { isActive }),
    remove: (slug: string) => adminRequest<void>(`/collections/${encodeURIComponent(slug)}`, "DELETE"),
  },
  orders: {
    list: () => adminRequest<ApiResponse<ApiOrder[]>>("/orders"),
    updateStatus: (reference: string, fulfillmentStatus: "processing" | "shipped" | "delivered" | "cancelled") =>
      adminRequest<ApiResponse<ApiOrder>>(`/orders/${encodeURIComponent(reference)}`, "PATCH", { fulfillmentStatus }),
    remove: (reference: string) => adminRequest<void>(`/orders/${encodeURIComponent(reference)}`, "DELETE"),
  },
  contacts: {
    list: () => adminRequest<ApiResponse<{ id: string; name: string; email: string; subject?: string; message: string; status: "new" | "read" | "replied" }[]>>("/contacts"),
    updateStatus: (id: string, status: "new" | "read" | "replied") =>
      adminRequest<ApiResponse<unknown>>(`/contacts/${encodeURIComponent(id)}`, "PATCH", { status }),
    remove: (id: string) => adminRequest<void>(`/contacts/${encodeURIComponent(id)}`, "DELETE"),
  },
  cafe: {
    menu: {
      get: () => adminRequest<ApiResponse<CafeMenu[]>>("/cafe/menu"),
      upload: (type: CafeMenuType, file: File) =>
        adminUpload<ApiResponse<CafeMenu>>(`/cafe/menu/${type}`, file, "menu"),
      replace: (type: CafeMenuType, file: File) =>
        adminUpload<ApiResponse<CafeMenu>>(`/cafe/menu/${type}`, file, "menu", "PUT"),
    },
    gallery: {
      list: (status?: "draft" | "approved") =>
        adminRequest<ApiResponse<CafeGalleryImage[]>>(`/cafe/gallery${status ? `?status=${status}` : ""}`),
      upload: (files: File[]) => {
        const body = new FormData();
        files.forEach((file) => body.append("images", file));
        return request<ApiResponse<CafeGalleryImage[]>>("/admin/cafe/gallery", { method: "POST", body });
      },
      setStatus: (ids: string[], status: "draft" | "approved") =>
        adminRequest<ApiResponse<{ updated: number; status: string }>>("/cafe/gallery/status", "PATCH", { ids, status }),
      remove: (id: string) => adminRequest<void>(`/cafe/gallery/${encodeURIComponent(id)}`, "DELETE"),
    },
  },
  events: {
    list: () => adminRequest<ApiResponse<ApiEvent[]>>("/events"),
    create: (input: AdminEventInput, gallery: File[] = []) =>
      adminEventWrite<ApiResponse<ApiEvent>>("/events", "POST", input, gallery),
    update: (id: string, input: Partial<AdminEventInput>, gallery: File[] = []) =>
      adminEventWrite<ApiResponse<ApiEvent>>(`/events/${encodeURIComponent(id)}`, "PUT", input, gallery),
    remove: (id: string) => adminRequest<void>(`/events/${encodeURIComponent(id)}`, "DELETE"),
  },
  foundation: {
    get: async () => {
      const response = await adminRequest<ApiResponse<FoundationPageContent | null> | undefined>("/foundation/pageview");
      return { data: response?.data ?? null };
    },
    create: (input: AdminFoundationPageInput) => adminRequest<ApiResponse<FoundationPageContent>>("/foundation/pageview", "POST", input),
    update: (input: AdminFoundationPageInput) => adminRequest<ApiResponse<FoundationPageContent>>("/foundation/pageview", "PUT", input),
    remove: () => adminRequest<void>("/foundation/pageview", "DELETE"),
    updateGalleryImage: (id: string, input: Partial<Omit<FoundationGalleryImage, "id">>) =>
      adminRequest<ApiResponse<FoundationGalleryImage>>(`/foundation/pageview/gallery/${encodeURIComponent(id)}`, "PUT", input),
    removeGalleryImage: (id: string) => adminRequest<void>(`/foundation/pageview/gallery/${encodeURIComponent(id)}`, "DELETE"),
  },
};

export interface ContactInput {
  name: string;
  email: string;
  subject?: string;
  message: string;
}

export async function submitContact(message: ContactInput) {
  return request<{ message: string; data: { id: string; status: string; notificationEmail?: "sent" | "failed" } }>("/contact", {
    method: "POST",
    body: JSON.stringify(message),
  });
}
