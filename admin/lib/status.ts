/**
 * One place that says which colour (tone) each status gets, so a status looks the same on every page.
 * Statuses come from the backend: bot.Submission (moderation), promotions (by dates), catalog.Store.is_published.
 */
export type Tone = "neutral" | "accent" | "success" | "warning" | "danger" | "info";

export type ModerationStatus = "pending" | "approved" | "rejected" | "applied";
export type PromotionStatus = "active" | "upcoming" | "ended" | "hidden";
export type StoreStatus = "published" | "hidden";

const TONES: Record<ModerationStatus | PromotionStatus | StoreStatus, Tone> = {
  pending: "warning", // waits for a person: the one thing to notice first
  approved: "success",
  rejected: "danger",
  applied: "info", // a price that took effect without approval (PRD U9)
  active: "success",
  upcoming: "info",
  ended: "neutral",
  hidden: "neutral",
  published: "success",
};

export function toneOf(status: ModerationStatus | PromotionStatus | StoreStatus): Tone {
  return TONES[status];
}

/** Promotion status from its dates, as the public API decides "active" (backend promotions/models.py). */
export function promotionStatus(p: { is_published: boolean; starts_at: string; ends_at: string }, now = new Date()): PromotionStatus {
  if (!p.is_published) return "hidden";
  if (new Date(p.starts_at) > now) return "upcoming";
  if (new Date(p.ends_at) <= now) return "ended";
  return "active";
}
