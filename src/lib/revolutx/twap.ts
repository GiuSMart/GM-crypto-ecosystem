/**
 * Pure helpers for Revolut X TWAP monitoring and future read-only adapter.
 * These helpers do not submit, retry, or cancel exchange orders.
 */
export type RevolutXTwapOrderDetails = { id: string; linked_ids?: readonly string[] | null };
export type TwapReconciliationPlan = { parentOrderId: string; linkedOrderIds: string[]; allOrderIds: string[] };

/** Fail closed on malformed details; never infer tranche IDs from unrelated fields. */
export function buildTwapReconciliationPlan(details: RevolutXTwapOrderDetails): TwapReconciliationPlan {
  if (!details || typeof details.id !== "string" || details.id.trim() === "") throw new Error("TWAP details missing a valid parent order id.");
  const linked = details.linked_ids ?? [];
  if (!Array.isArray(linked) || linked.some((id) => typeof id !== "string" || id.trim() === "")) throw new Error("TWAP linked_ids is malformed; reconciliation must stop.");
  const unique = [...new Set(linked.filter((id) => id !== details.id))];
  return { parentOrderId: details.id, linkedOrderIds: unique, allOrderIds: [details.id, ...unique] };
}

/** Venue-specific cancellation path for one order only; never use cancel-all here. */
export function twapCancelPath(venueOrderId: string): string {
  if (typeof venueOrderId !== "string" || venueOrderId.trim() === "") throw new Error("A specific venue order id is required for TWAP cancellation.");
  return "/1.0/orders/" + encodeURIComponent(venueOrderId);
}

/** Revolut X documents Retry-After in milliseconds, not seconds. */
export function parseRetryAfterMs(value: string | null, maxDelayMs = 60_000): number | null {
  if (value === null || value.trim() === "") return null;
  if (!Number.isFinite(maxDelayMs) || maxDelayMs < 0) throw new Error("Invalid retry delay ceiling.");
  const parsed = Number(value.trim());
  if (!Number.isFinite(parsed) || parsed < 0) return null;
  return Math.min(Math.ceil(parsed), maxDelayMs);
}

/**
 * Retry only read-only GET. Never replay POST order creation or DELETE cancellation
 * automatically: venue outcome may be unknown after timeout/429.
 */
export function mayRetryRevolutXRequest(method: string, status: number): boolean {
  return method.toUpperCase() === "GET" && [429, 502, 503, 504].includes(status);
}