export const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

export type UserRole = "buyer" | "seller" | "admin";
export type ListingStatus = "draft" | "pending_review" | "published" | "rejected" | "changes_requested" | "hidden" | "expired";
export type CarCondition = "new" | "used";
export type Transmission = "manual" | "automatic" | "cvt" | "dct";
export type FuelType = "gasoline" | "diesel" | "electric" | "hybrid" | "plugin_hybrid";

export interface User {
  id: number;
  email: string;
  full_name: string;
  phone: string | null;
  role: UserRole;
  is_active: boolean;
  created_at: string;
}

export interface CarBrand {
  id: number;
  name: string;
  slug: string;
  logo_url: string | null;
}

export interface CarModel {
  id: number;
  brand_id: number;
  name: string;
  slug: string;
}

export interface CarImage {
  id: number;
  url: string;
  sort_order: number;
  is_primary: boolean;
}

export interface SellerPublic {
  seller_type?: "individual" | "salon";
  full_name: string;
  phone: string | null;
  zalo_phone?: string | null;
  company_name: string | null;
  salon_id?: number | null;
  salon_slug?: string | null;
  salon_name?: string | null;
  is_verified_salon?: boolean;
}

export interface CarListing {
  id: number;
  seller_id: number;
  brand_id: number;
  model_id: number;
  title: string;
  slug: string;
  description: string | null;
  year: number;
  price: number;
  mileage: number | null;
  condition: CarCondition;
  transmission: Transmission;
  fuel_type: FuelType;
  province: string;
  color: string | null;
  trim?: string | null;
  origin?: "domestic" | "imported" | null;
  body_type?: "sedan" | "suv" | "hatchback" | "pickup" | "mpv" | "coupe" | "van" | "truck" | null;
  seats?: number | null;
  doors?: number | null;
  district?: string | null;
  address_text?: string | null;
  registration_status?: "valid" | "expired" | "pending" | "not_registered" | null;
  inspection_valid_until?: string | null;
  license_plate_area?: string | null;
  accident_history_status?: "unknown" | "no" | "yes";
  flooded_status?: "unknown" | "no" | "yes";
  maintenance_history_status?: "unknown" | "available" | "not_available";
  salon_profile_id?: number | null;
  salon_id?: number | null;
  meta_title?: string | null;
  meta_description?: string | null;
  canonical_url?: string | null;
  view_count?: number;
  contact_count?: number;
  zalo_click_count?: number;
  phone_click_count?: number;
  favorite_count?: number;
  status: ListingStatus;
  rejection_reason: string | null;
  package_id?: number | null;
  featured_until?: string | null;
  boost_until?: string | null;
  boosted_at?: string | null;
  is_featured?: boolean;
  promotion_priority?: number;
  published_at: string | null;
  created_at: string;
  updated_at: string;
  brand?: CarBrand;
  model?: CarModel;
  images: CarImage[];
  seller?: SellerPublic | null;
}

export interface AdminListing extends CarListing {
  quality_score: number;
  quality_warnings: ListingQualityWarning[];
  suspected_duplicate: boolean;
  duplicate_of_id: number | null;
  primary_image: string | null;
  seller_email: string | null;
}

export interface AdminListingSearchResult {
  items: AdminListing[];
  total: number;
  page: number;
  limit: number;
  page_size: number;
  total_pages: number;
}

export interface ListingModerationLog {
  id: number;
  admin_id: number | null;
  admin_name: string | null;
  action: string;
  details: { reason?: string } | null;
  created_at: string;
}

export interface ListingSearchResult {
  items: CarListing[];
  total: number;
  page: number;
  limit: number;
  page_size: number;
  total_pages: number;
  filters_applied?: Record<string, unknown>;
  facets?: SearchFacets;
}

export interface SearchFacets {
  brands?: { id: number; name: string; count: number }[];
  body_types?: { value: string; count: number }[];
  provinces?: { value: string; count: number }[];
  conditions?: { value: string; count: number }[];
}

export interface FilterOptions {
  brands: { id: number; name: string; slug: string }[];
  provinces: string[];
}

export const PROVINCES = [
  "Hà Nội", "TP. Hồ Chí Minh", "Đà Nẵng", "Hải Phòng", "Cần Thơ",
  "Bình Dương", "Đồng Nai", "Khánh Hòa", "Lâm Đồng", "Quảng Ninh",
  "Bà Rịa - Vũng Tàu", "Bắc Ninh", "Thanh Hóa", "Nghệ An", "Huế",
];

export const CONDITION_LABELS: Record<CarCondition, string> = {
  new: "Xe mới",
  used: "Xe cũ",
};

export const TRANSMISSION_LABELS: Record<Transmission, string> = {
  manual: "Số sàn",
  automatic: "Số tự động",
  cvt: "CVT",
  dct: "DCT",
};

export const FUEL_LABELS: Record<FuelType, string> = {
  gasoline: "Xăng",
  diesel: "Dầu",
  electric: "Điện",
  hybrid: "Hybrid",
  plugin_hybrid: "Hybrid sạc điện",
};

export type BodyTypeKey = NonNullable<CarListing["body_type"]>;

export const BODY_TYPE_LABELS: Record<BodyTypeKey, string> = {
  sedan: "Sedan",
  suv: "SUV",
  hatchback: "Hatchback",
  pickup: "Pickup",
  mpv: "MPV",
  coupe: "Coupe",
  van: "Van",
  truck: "Truck",
};

export const SELLER_TYPE_LABELS: Record<"individual" | "salon", string> = {
  individual: "Cá nhân",
  salon: "Salon",
};

export type BusinessLicenseStatus = "unverified" | "pending" | "verified" | "rejected";

export const BUSINESS_LICENSE_LABELS: Record<BusinessLicenseStatus, string> = {
  unverified: "Chưa gửi xác minh",
  pending: "Chờ xác minh",
  verified: "Đã xác minh",
  rejected: "Từ chối",
};

export interface SalonPublic {
  id: number;
  name: string;
  slug: string;
  logo_url: string | null;
  cover_url: string | null;
  phone: string | null;
  zalo_phone: string | null;
  address: string | null;
  province: string | null;
  district: string | null;
  description: string | null;
  is_verified: boolean;
  verified_at: string | null;
  listing_count: number;
}

export interface Salon extends SalonPublic {
  owner_user_id: number;
  business_license_status: BusinessLicenseStatus;
  created_at: string;
  updated_at: string;
  owner_name: string | null;
  owner_email: string | null;
}

export interface SalonListResult {
  items: Salon[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}

/** Hộp số đơn giản cho bộ lọc */
export const TRANSMISSION_FILTER_OPTIONS = [
  { value: "automatic", label: "Tự động" },
  { value: "manual", label: "Số sàn" },
] as const;

/** Nhiên liệu chính cho bộ lọc */
export const FUEL_FILTER_OPTIONS = [
  { value: "gasoline", label: "Xăng" },
  { value: "diesel", label: "Dầu" },
  { value: "hybrid", label: "Hybrid" },
  { value: "electric", label: "Điện" },
] as const;

export const STATUS_LABELS: Record<ListingStatus, string> = {
  draft: "Nháp",
  pending_review: "Chờ duyệt",
  published: "Đã đăng",
  rejected: "Từ chối",
  changes_requested: "Cần sửa",
  hidden: "Đã ẩn",
  expired: "Hết hạn",
};

export interface AdminDashboard {
  total_users: number;
  total_sellers: number;
  total_listings: number;
  pending_listings: number;
  published_listings: number;
  rejected_listings: number;
}

export interface AdminUser {
  id: number;
  email: string;
  full_name: string;
  phone: string | null;
  role: UserRole;
  is_active: boolean;
  listing_count: number;
  created_at: string;
}

export interface AdminUserListResult {
  items: AdminUser[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}

export interface AdminLog {
  id: number;
  admin_id: number | null;
  action: string;
  target_type: string;
  target_id: number;
  details: Record<string, unknown> | null;
  created_at: string;
  admin_name: string | null;
}

export interface AdminLogListResult {
  items: AdminLog[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}

export const ADMIN_ACTION_LABELS: Record<string, string> = {
  approve_listing: "Duyệt tin",
  reject_listing: "Từ chối tin",
  hide_listing: "Ẩn tin",
  lock_user: "Khóa tài khoản",
  unlock_user: "Mở khóa tài khoản",
  change_role: "Đổi role",
};

export type PackageType = "per_listing" | "featured" | "boost" | "monthly" | "home_pin";

export interface ListingPackage {
  id: number;
  name: string;
  slug: string;
  package_type: PackageType;
  price: number;
  duration_days: number | null;
  max_listings: number | null;
  description: string | null;
  features?: Record<string, unknown> | null;
  is_active?: boolean;
}

export interface PaymentInitResult {
  payment_id: number | null;
  payment_code: string | null;
  amount: number;
  status: string;
  package_slug: string;
  package_name: string;
  message: string;
  listing_id: number | null;
}

export interface SellerQuota {
  quota: QuotaSnapshot;
  subscription: {
    subscription_id: number | null;
    package_name: string;
    package_slug: string;
    starts_at: string | null;
    ends_at: string | null;
    max_listings: number;
    used_listings: number;
    remaining_listings: number;
    tier?: string;
    is_free_tier?: boolean;
    boost_credits_remaining?: number;
    monthly_boost_credits?: number;
  } | null;
  payments: PaymentRecord[];
}

export interface QuotaSnapshot {
  tier: string;
  has_subscription: boolean;
  package_name: string;
  package_slug: string;
  max_active_listings: number;
  used_active_listings: number;
  remaining_active_listings: number;
  max_images_per_listing: number;
  monthly_boost_credits: number;
  boost_credits_used: number;
  boost_credits_remaining: number;
  can_use_lead_crm: boolean;
  can_create_salon_page: boolean;
  can_show_verified_badge: boolean;
  promotion_priority_level: number;
  has_basic_stats: boolean;
  has_advanced_lead_reports: boolean;
  days_remaining: number | null;
  ends_at: string | null;
  features: Record<string, unknown>;
}

export interface PaymentRecord {
  id: number;
  amount: number;
  currency: string;
  payment_type: string;
  payment_code: string | null;
  status: string;
  metadata: Record<string, unknown> | null;
  created_at: string;
}

export interface FavoriteListResult {
  items: CarListing[];
  total: number;
}

export interface FavoriteCheckResult {
  listing_id: number;
  is_favorited: boolean;
}

export interface CompareListingItem {
  id: number;
  slug: string;
  title: string;
  price: number;
  year: number;
  mileage: number | null;
  transmission: Transmission;
  fuel_type: FuelType;
  body_type: BodyTypeKey | null;
  province: string;
  primary_image: string | null;
  seller: SellerPublic | null;
  brand_name: string | null;
  model_name: string | null;
}

export interface CompareListResult {
  items: CompareListingItem[];
}

export type LeadSource = "phone_click" | "zalo_click" | "contact_form" | "chat" | "other";
export type LeadStatus = "new" | "contacted" | "negotiating" | "appointment" | "sold" | "lost";

export interface LeadListingSummary {
  id: number;
  title: string;
  slug: string;
  price: number;
  year: number;
  province: string;
  primary_image: string | null;
  brand_name: string | null;
  model_name: string | null;
}

export interface LeadStatusLog {
  id: number;
  from_status: LeadStatus | null;
  to_status: LeadStatus;
  note: string | null;
  changed_by_id: number | null;
  created_at: string;
}

export interface Lead {
  id: number;
  listing_id: number;
  seller_id: number;
  buyer_id: number | null;
  buyer_name: string | null;
  buyer_phone: string | null;
  buyer_email: string | null;
  source: LeadSource;
  message: string | null;
  status: LeadStatus;
  note: string | null;
  created_at: string;
  updated_at: string;
  listing: LeadListingSummary | null;
  status_logs: LeadStatusLog[];
}

export interface LeadListResult {
  items: Lead[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}

export interface LeadStats {
  total: number;
  new: number;
  contacted: number;
  sold: number;
  conversion_rate: number;
}

export const LEAD_SOURCE_LABELS: Record<LeadSource, string> = {
  phone_click: "Bấm gọi",
  zalo_click: "Bấm Zalo",
  contact_form: "Form quan tâm",
  chat: "Chat",
  other: "Khác",
};

export const LEAD_STATUS_LABELS: Record<LeadStatus, string> = {
  new: "Mới",
  contacted: "Đã gọi",
  negotiating: "Đang thương lượng",
  appointment: "Hẹn xem xe",
  sold: "Đã bán",
  lost: "Mất khách",
};

export interface SellerDashboardStats {
  total_listings: number;
  active_listings: number;
  pending_listings: number;
  published_listings: number;
  expired_or_expiring: number;
  total_views: number;
  total_phone_clicks: number;
  total_zalo_clicks: number;
  total_contacts: number;
  total_engagement: number;
  new_leads: number;
}

export interface SellerPackageStatus {
  tier: string;
  has_subscription: boolean;
  package_name: string | null;
  package_slug: string | null;
  remaining_listings: number | null;
  max_listings: number | null;
  used_listings?: number | null;
  days_remaining: number | null;
  ends_at: string | null;
  boost_credits_remaining?: number;
  monthly_boost_credits?: number;
  max_images_per_listing?: number;
  can_use_lead_crm?: boolean;
  can_create_salon_page?: boolean;
  can_show_verified_badge?: boolean;
  has_basic_stats?: boolean;
  has_advanced_lead_reports?: boolean;
  promotion_priority_level?: number;
  features?: Record<string, unknown> | null;
}

export interface SellerListingSummary {
  id: number;
  title: string;
  slug: string;
  price: number;
  status: ListingStatus;
  primary_image: string | null;
  view_count: number;
  phone_click_count: number;
  zalo_click_count: number;
  contact_count: number;
  total_contacts: number;
  is_featured: boolean;
  is_boosted: boolean;
  package_name: string | null;
  expires_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ListingQualityWarning {
  listing_id: number;
  listing_title: string;
  warning_type: string;
  message: string;
  severity: "info" | "warn";
}

export interface SellerDashboardOverview {
  stats: SellerDashboardStats;
  package_status: SellerPackageStatus;
  recent_listings: SellerListingSummary[];
  recent_leads: Lead[];
  quality_warnings: ListingQualityWarning[];
}

export interface AiListingContext {
  brand_name?: string | null;
  model_name?: string | null;
  trim?: string | null;
  year?: number | null;
  price?: number | null;
  mileage?: number | null;
  province?: string | null;
  fuel_type?: FuelType | null;
  transmission?: Transmission | null;
  body_type?: BodyTypeKey | null;
  condition?: CarCondition | null;
  color?: string | null;
  description?: string | null;
  seller_highlights?: string | null;
  registration_status?: CarListing["registration_status"];
  maintenance_history_status?: CarListing["maintenance_history_status"];
  accident_history_status?: CarListing["accident_history_status"];
  flooded_status?: CarListing["flooded_status"];
  image_count?: number;
  contact_phone?: string | null;
}

export interface AiGenerateDescriptionResult {
  suggested_title: string;
  description: string;
  highlights: string[];
  suggestions: string[];
}

export interface AiQualityChecklistItem {
  key: string;
  label: string;
  passed: boolean;
  points: number;
  max_points: number;
  hint?: string | null;
}

export interface AiQualityScoreResult {
  score: number;
  grade: string;
  grade_label: string;
  checklist: AiQualityChecklistItem[];
  missing_summary: string[];
}

export interface CarAdvisorRequest {
  message: string;
  budget_min?: number | null;
  budget_max?: number | null;
  province?: string | null;
  seats?: number | null;
  body_type?: BodyTypeKey | null;
  fuel_type?: FuelType | null;
  usage_need?: string | null;
}

export interface CarAdvisorListingItem {
  listing: CarListing;
  reason: string;
}

export interface CarAdvisorResponse {
  summary: string;
  disclaimer: string;
  filters_understood: Record<string, unknown>;
  filter_labels: string[];
  total_matched: number;
  recommendations: CarAdvisorListingItem[];
  expand_suggestions: string[];
  used_ai: boolean;
}

export function isPromotionActive(until: string | null | undefined): boolean {
  if (!until) return false;
  return new Date(until) > new Date();
}

/** @deprecated import from @/lib/listingUtils */
export { formatPrice } from "@/lib/listingUtils";
