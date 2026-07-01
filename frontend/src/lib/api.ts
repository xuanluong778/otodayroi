import { getToken } from "./auth";
import { translateApiError } from "./messages";
import { API_BASE } from "./types";

function parseApiDetail(detail: unknown): string {
  if (typeof detail === "string") return translateApiError(detail);
  if (Array.isArray(detail)) {
    return detail
      .map((item) => {
        if (item && typeof item === "object" && "msg" in item) {
          return translateApiError(String((item as { msg: string }).msg));
        }
        return translateApiError(JSON.stringify(item));
      })
      .join(". ");
  }
  if (detail && typeof detail === "object") {
    const obj = detail as Record<string, unknown>;
    if (typeof obj.message === "string") return translateApiError(obj.message);
    return translateApiError(JSON.stringify(detail));
  }
  return translateApiError(String(detail ?? "Yêu cầu thất bại"));
}

/** Parse VND price — hỗ trợ nhập 302.000.000 hoặc 302000000 */
export function parseVndPrice(value: FormDataEntryValue | null): number {
  if (value == null || value === "") return NaN;
  const raw = String(value).trim().replace(/\s/g, "");
  const normalized = raw.includes(".") && !raw.includes(",")
    ? raw.replace(/\./g, "")
    : raw.replace(/,/g, "");
  return Number(normalized);
}

export class ApiError extends Error {
  code?: string;

  constructor(
    public status: number,
    message: string,
    code?: string,
  ) {
    super(message);
    this.code = code;
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  auth = false,
): Promise<T> {
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string>),
  };

  if (!(options.body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
  }

  if (auth) {
    const token = getToken();
    if (token) headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    const detail = err.detail;
    let message = parseApiDetail(detail);
    let code: string | undefined;
    if (detail && typeof detail === "object" && !Array.isArray(detail)) {
      const obj = detail as Record<string, unknown>;
      if (typeof obj.code === "string") code = obj.code;
    }
    throw new ApiError(res.status, message, code);
  }

  if (res.status === 204) return undefined as T;
  return res.json();
}

export const api = {
  register: (data: { email: string; password: string; full_name: string; phone?: string }) =>
    request<{ access_token: string }>("/auth/register", { method: "POST", body: JSON.stringify(data) }),

  login: (data: { email: string; password: string }) =>
    request<{ access_token: string }>("/auth/login", { method: "POST", body: JSON.stringify(data) }),

  me: () => request<import("./types").User>("/auth/me", {}, true),

  getMyListings: () => request<import("./types").CarListing[]>("/listings/mine", {}, true),

  createListing: (data: Record<string, unknown>) =>
    request<import("./types").CarListing>("/listings", { method: "POST", body: JSON.stringify(data) }, true),

  updateListing: (id: number, data: Record<string, unknown>) =>
    request<import("./types").CarListing>(`/listings/${id}`, { method: "PATCH", body: JSON.stringify(data) }, true),

  submitListing: (id: number) =>
    request<import("./types").CarListing>(`/listings/${id}/submit`, { method: "POST" }, true),

  uploadImage: (listingId: number, file: File, isPrimary = false) => {
    const form = new FormData();
    form.append("file", file);
    return request<import("./types").CarImage>(
      `/uploads/listings/${listingId}/images?is_primary=${isPrimary}`,
      { method: "POST", body: form },
      true,
    );
  },

  getPendingListings: (params: Record<string, string | number | boolean | undefined> = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== "") qs.set(k, String(v));
    });
    const query = qs.toString();
    return request<import("./types").AdminListingSearchResult>(
      `/admin/listings/pending${query ? `?${query}` : ""}`,
      {},
      true,
    );
  },

  getAdminDashboard: () =>
    request<import("./types").AdminDashboard>("/admin/dashboard", {}, true),

  getAdminUsers: (page = 1, limit = 20) =>
    request<import("./types").AdminUserListResult>(`/admin/users?page=${page}&limit=${limit}`, {}, true),

  updateUserStatus: (id: number, is_active: boolean) =>
    request<import("./types").AdminUser>(
      `/admin/users/${id}/status`,
      { method: "PUT", body: JSON.stringify({ is_active }) },
      true,
    ),

  updateUserRole: (id: number, role: string) =>
    request<import("./types").AdminUser>(
      `/admin/users/${id}/role`,
      { method: "PUT", body: JSON.stringify({ role }) },
      true,
    ),

  getAdminListings: (params: Record<string, string | number | undefined>) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== "") qs.set(k, String(v));
    });
    return request<import("./types").AdminListingSearchResult>(`/admin/listings?${qs}`, {}, true);
  },

  getAdminListing: (id: number) =>
    request<import("./types").AdminListing>(`/admin/listings/${id}`, {}, true),

  getListingModerationLogs: (id: number) =>
    request<import("./types").ListingModerationLog[]>(`/admin/listings/${id}/moderation-logs`, {}, true),

  approveListing: (id: number) =>
    request<import("./types").AdminListing>(`/admin/listings/${id}/approve`, { method: "PUT" }, true),

  rejectListing: (id: number, reason: string) =>
    request<import("./types").AdminListing>(
      `/admin/listings/${id}/reject`,
      { method: "PUT", body: JSON.stringify({ reason }) },
      true,
    ),

  requestListingChanges: (id: number, reason: string) =>
    request<import("./types").AdminListing>(
      `/admin/listings/${id}/request-changes`,
      { method: "PUT", body: JSON.stringify({ reason }) },
      true,
    ),

  hideListing: (id: number) =>
    request<import("./types").AdminListing>(`/admin/listings/${id}/hide`, { method: "PUT" }, true),

  getAdminLogs: (page = 1, limit = 30) =>
    request<import("./types").AdminLogListResult>(`/admin/logs?page=${page}&limit=${limit}`, {}, true),

  searchCars: (params: Record<string, string | number | boolean | undefined>) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== "") qs.set(k, String(v));
    });
    return request<import("./types").ListingSearchResult>(`/cars?${qs}`);
  },

  getCarDetail: (slug: string) => request<import("./types").CarListing>(`/cars/${slug}`),

  trackCarEvent: (listingId: number, event_type: import("./tracking").CarTrackEvent) =>
    request<{ ok: boolean }>(`/cars/${listingId}/track`, {
      method: "POST",
      body: JSON.stringify({ event_type }),
    }),

  getSimilarCars: (slug: string, limit = 6) =>
    request<import("./types").CarListing[]>(`/cars/${slug}/similar?limit=${limit}`),

  compareCars: (ids: number[]) =>
    request<import("./types").CompareListResult>(
      `/cars/compare?ids=${ids.slice(0, 4).join(",")}`,
    ),

  getFavorites: () =>
    request<import("./types").FavoriteListResult>("/favorites", {}, true),

  checkFavorite: (listingId: number) =>
    request<import("./types").FavoriteCheckResult>(
      `/favorites/check?listing_id=${listingId}`,
      {},
      true,
    ),

  addFavorite: (listingId: number) =>
    request<import("./types").FavoriteCheckResult>(
      `/favorites/${listingId}`,
      { method: "POST" },
      true,
    ),

  removeFavorite: (listingId: number) =>
    request<import("./types").FavoriteCheckResult>(
      `/favorites/${listingId}`,
      { method: "DELETE" },
      true,
    ),

  submitLead: (
    listingId: number,
    data: { buyer_name: string; buyer_phone: string; buyer_email?: string; message?: string },
  ) =>
    request<import("./types").Lead>(`/cars/${listingId}/leads`, {
      method: "POST",
      body: JSON.stringify(data),
    }),

  getSellerLeadStats: () =>
    request<import("./types").LeadStats>("/seller/leads/stats", {}, true),

  getSellerDashboardOverview: () =>
    request<import("./types").SellerDashboardOverview>("/seller/dashboard/overview", {}, true),

  getSellerLeads: (params: Record<string, string | number | undefined>) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== "") qs.set(k, String(v));
    });
    return request<import("./types").LeadListResult>(`/seller/leads?${qs}`, {}, true);
  },

  getSellerLead: (id: number) =>
    request<import("./types").Lead>(`/seller/leads/${id}`, {}, true),

  updateSellerLead: (id: number, data: { status?: string; note?: string; status_note?: string }) =>
    request<import("./types").Lead>(`/seller/leads/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }, true),

  getBrands: () => request<import("./types").CarBrand[]>("/cars/brands"),

  getModels: (brandId: number) => request<import("./types").CarModel[]>(`/cars/brands/${brandId}/models`),

  getFilters: () => request<import("./types").FilterOptions>("/cars/filters"),

  getPackages: () => request<import("./types").ListingPackage[]>("/payments/packages"),

  getListingPackages: () => request<import("./types").ListingPackage[]>("/payments/packages/listing"),

  getSubscriptionPackages: () =>
    request<import("./types").ListingPackage[]>("/payments/packages/subscription"),

  getPromotionPackages: () => request<import("./types").ListingPackage[]>("/payments/packages/promotion"),

  purchasePackage: (package_slug: string, listing_id?: number, use_boost_credit = false) =>
    request<import("./types").PaymentInitResult>("/payments/purchase", {
      method: "POST",
      body: JSON.stringify({ package_slug, listing_id, use_boost_credit }),
    }, true),

  getMyPayments: () => request<import("./types").PaymentRecord[]>("/payments/mine", {}, true),

  getSellerQuota: () => request<import("./types").SellerQuota>("/payments/quota", {}, true),

  aiGenerateDescription: (data: import("./types").AiListingContext) =>
    request<import("./types").AiGenerateDescriptionResult>(
      "/listings/ai/generate-description",
      { method: "POST", body: JSON.stringify(data) },
      true,
    ),

  aiQualityScore: (data: import("./types").AiListingContext) =>
    request<import("./types").AiQualityScoreResult>(
      "/listings/ai/quality-score",
      { method: "POST", body: JSON.stringify(data) },
      true,
    ),

  carAdvisor: (data: import("./types").CarAdvisorRequest) =>
    request<import("./types").CarAdvisorResponse>("/ai/car-advisor", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  getFeaturedCars: () => request<import("./types").CarListing[]>("/cars/featured"),

  getAdminPackages: () => request<import("./types").ListingPackage[]>("/admin/packages", {}, true),

  updateAdminPackage: (id: number, data: { is_active?: boolean; price?: number }) => {
    const qs = new URLSearchParams();
    if (data.is_active !== undefined) qs.set("is_active", String(data.is_active));
    if (data.price !== undefined) qs.set("price", String(data.price));
    const query = qs.toString();
    return request<import("./types").ListingPackage>(
      `/admin/packages/${id}${query ? `?${query}` : ""}`,
      { method: "PATCH" },
      true,
    );
  },

  getAdminPayments: () => request<import("./types").PaymentRecord[]>("/admin/payments", {}, true),

  getAdminUserQuota: (userId: number) =>
    request<import("./types").QuotaSnapshot>(`/admin/users/${userId}/quota`, {}, true),

  grantAdminSubscription: (userId: number, package_slug: string, duration_days?: number) =>
    request<import("./types").QuotaSnapshot>(`/admin/users/${userId}/grant-subscription`, {
      method: "POST",
      body: JSON.stringify({ package_slug, duration_days }),
    }, true),

  getSeoLanding: (slug: string) =>
    request<import("./seoLanding").SeoLandingData>(`/seo/landing/${encodeURIComponent(slug)}`),

  getSalon: (slug: string) => request<import("./types").SalonPublic>(`/salons/${slug}`),

  getSalonListings: (slug: string, params: Record<string, string | number | undefined> = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== "") qs.set(k, String(v));
    });
    const query = qs.toString();
    return request<import("./types").ListingSearchResult>(
      `/salons/${slug}/listings${query ? `?${query}` : ""}`,
    );
  },

  getSellerSalon: () => request<import("./types").Salon | null>("/seller/salon", {}, true),

  updateSellerSalon: (data: Record<string, string | undefined>) =>
    request<import("./types").Salon>("/seller/salon", { method: "PATCH", body: JSON.stringify(data) }, true),

  uploadSalonLogo: (file: File) => {
    const form = new FormData();
    form.append("file", file);
    return request<import("./types").Salon>("/seller/salon/logo", { method: "POST", body: form }, true);
  },

  uploadSalonCover: (file: File) => {
    const form = new FormData();
    form.append("file", file);
    return request<import("./types").Salon>("/seller/salon/cover", { method: "POST", body: form }, true);
  },

  getAdminSalons: (page = 1, limit = 20) =>
    request<import("./types").SalonListResult>(`/admin/salons?page=${page}&limit=${limit}`, {}, true),

  verifySalon: (id: number) =>
    request<import("./types").Salon>(`/admin/salons/${id}/verify`, { method: "PATCH" }, true),

  rejectSalon: (id: number, reason?: string) =>
    request<import("./types").Salon>(
      `/admin/salons/${id}/reject`,
      { method: "PATCH", body: JSON.stringify({ reason: reason || null }) },
      true,
    ),
};
