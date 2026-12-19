// Shapes returned by /api/admin (backend/adminapi/serializers.py).
export type Category = { id: number; slug: string; name_uz: string; name_ru: string | null; sort_order: number };
export type Floor = {
  id: number;
  building: number | null;
  building_code: string | null;
  number: number;
  name_uz: string;
  name_ru: string | null;
  svg_file: string;
  plan_url: string | null;
  zones_count: number;
};
export type PlanCheck = { floor: Floor; shapes: string[]; zones_without_shape: string[]; shapes_without_zone: string[] };
export type Zone = { id: number; floor: number; code: string; store: { id: number; name: string } | null };
export type Photo = { id: number; url: string; sort_order: number };
export type Store = {
  id: number;
  slug: string;
  name: string;
  description_uz: string | null;
  description_ru: string | null;
  product_types_uz: string | null;
  product_types_ru: string | null;
  working_hours_uz: string | null;
  working_hours_ru: string | null;
  categories: number[];
  zone: number | null;
  zone_code: string | null;
  floor: { id: number; number: number; building: string | null } | null;
  phone: string;
  telegram: string;
  photo_url: string;
  photos: Photo[];
  is_published: boolean;
  is_demo: boolean; // made by seed_demo (PRD A9)
  updated_at: string;
};
export type PromotionStatus = "active" | "upcoming" | "ended" | "hidden";
export type Promotion = {
  id: number;
  title_uz: string;
  title_ru: string | null;
  conditions_uz: string | null;
  conditions_ru: string | null;
  starts_at: string;
  ends_at: string;
  store: number | null;
  store_name: string | null;
  banner_url: string;
  banner_file_url: string | null;
  is_published: boolean;
  is_demo: boolean; // made by seed_demo (PRD A9)
  status: PromotionStatus;
};
export type SubmissionStatus = "pending" | "approved" | "rejected" | "applied";
export type SubmissionKind = "product_new" | "product_price" | "product_stock" | "promo_new" | "promo_edit" | "store_info";
export type Submission = {
  id: number;
  kind: SubmissionKind;
  status: SubmissionStatus;
  store: number;
  store_name: string;
  source: "bot" | "cabinet";
  summary: string;
  created_at: string;
  reviewed_by: string | null;
  reviewed_at: string | null;
  review_note: string;
};
export type SubmissionDetail = Submission & {
  changes: { field: string; old: unknown; new: unknown }[];
  before_saved: boolean;
};

/** A translated text in the page language, Uzbek when the Russian one is empty. */
export function tr(obj: Record<string, unknown>, field: string, lang: string): string {
  return String(obj[`${field}_${lang}`] || obj[`${field}_uz`] || "");
}

export type MallInfo = {
  name: string;
  address_uz: string;
  address_ru: string | null;
  working_hours_uz: string;
  working_hours_ru: string | null;
  phone: string;
  telegram: string;
  about_uz: string | null;
  about_ru: string | null;
  video_url: string;
  privacy_uz: string | null;
  privacy_ru: string | null;
  is_demo?: boolean; // read-only, made by seed_demo (PRD A9)
};
export type HomeBanner = {
  id: number;
  title_uz: string;
  title_ru: string | null;
  image_url: string | null;
  link_url: string;
  sort_order: number;
  starts_at: string | null;
  ends_at: string | null;
  is_published: boolean;
};

/** Same rule as promotions, with open-ended dates allowed. */
export function bannerStatus(b: HomeBanner, now = new Date()): PromotionStatus {
  if (!b.is_published) return "hidden";
  if (b.starts_at && new Date(b.starts_at) > now) return "upcoming";
  if (b.ends_at && new Date(b.ends_at) <= now) return "ended";
  return "active";
}

export type Role = "superadmin" | "content_manager" | "analyst";
export type PanelUserRow = {
  id: number;
  username: string;
  first_name: string;
  last_name: string;
  email: string;
  role: Role | null;
  is_active: boolean;
  otp_configured: boolean;
  last_login: string | null;
  date_joined: string;
};
