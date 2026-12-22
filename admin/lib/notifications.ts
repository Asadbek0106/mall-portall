import type { SubmissionKind } from "./types";

/** GET /api/admin/notifications: "pending" waits for a decision, "news" (prices) took effect without one and is unseen. */
export type Notifications = {
  pending: number;
  news: number;
  latest: { id: number; store_name: string; kind: SubmissionKind } | null;
};

export const POLL_MS = 30_000;
/** Dispatched after a decision or after looking at the news, so the number changes at once. */
export const NOTIFY_EVENT = "panel-requests-changed";

/**
 * Carries the fresh number to the start page's card. The card must not fetch by itself: GET /dashboard counts as
 * activity and would extend the session of an unattended panel (config/sessions.py on the server).
 */
export const COUNT_EVENT = "panel-requests-count";

/** A click on a notice: the list may already be open at that address, so it reloads itself. */
export const OPEN_EVENT = "panel-requests-open";

/** The request that arrived since the last answer. Not on the first answer: then the number itself is the news. */
export function newRequest(before: Notifications | null, now: Notifications): Notifications["latest"] {
  if (!before || !now.latest) return null;
  return now.latest.id > (before.latest?.id ?? 0) ? now.latest : null;
}

/** 0 -> nothing to show; more than 99 -> "99+". */
export function countText(pending: number | null): string {
  if (!pending) return "";
  return pending > 99 ? "99+" : String(pending);
}
