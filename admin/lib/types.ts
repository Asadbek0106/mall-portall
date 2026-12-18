// Shapes returned by /api/admin (backend/adminapi/serializers.py).
export type Category = { id: number; slug: string; name_uz: string; name_ru: string | null; sort_order: number };
export type Floor = { id: number; building: number | null; building_code: string | null; number: number; name_uz: string; name_ru: string | null };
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
