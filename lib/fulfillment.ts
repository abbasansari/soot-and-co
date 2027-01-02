import { FULFILLMENT_STATUSES } from "@/lib/validation";

export type OrderStatus = (typeof FULFILLMENT_STATUSES)[number];

export const STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING: "Pending",
  CONFIRMED: "Confirmed",
  PACKED: "Packed",
  DISPATCHED: "Dispatched",
  DELIVERED: "Delivered",
  RTO_RETURNED: "RTO Returned",
  CANCELLED: "Cancelled",
};

/**
 * Legal status transitions. Orders move forward through the fulfillment
 * pipeline; CANCELLED is allowed until dispatch, RTO_RETURNED only once the
 * parcel has left (and as a return after delivery). Terminal states have no
 * outbound transitions — enforced server-side in the orders API routes.
 */
export const ALLOWED_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["PACKED", "CANCELLED"],
  PACKED: ["DISPATCHED", "CANCELLED"],
  DISPATCHED: ["DELIVERED", "RTO_RETURNED"],
  DELIVERED: ["RTO_RETURNED"],
  RTO_RETURNED: [],
  CANCELLED: [],
};

/** Same-status is a legal no-op; anything else must be an allowed edge. */
export function isLegalTransition(from: OrderStatus, to: OrderStatus): boolean {
  return from === to || ALLOWED_TRANSITIONS[from].includes(to);
}

export function describeIllegalTransition(from: OrderStatus, to: OrderStatus): string {
  const allowed = ALLOWED_TRANSITIONS[from];
  const options =
    allowed.length > 0
      ? `Allowed: ${allowed.map((s) => STATUS_LABELS[s]).join(", ")}.`
      : `${STATUS_LABELS[from]} is a final state.`;
  return `Cannot move an order from ${STATUS_LABELS[from]} to ${STATUS_LABELS[to]}. ${options}`;
}

/** Single primary action shown per row: the next step in the pipeline. */
export const ORDER_NEXT_STEP: Partial<
  Record<OrderStatus, { status: OrderStatus; label: string }>
> = {
  PENDING: { status: "CONFIRMED", label: "Confirm" },
  CONFIRMED: { status: "PACKED", label: "Pack" },
  PACKED: { status: "DISPATCHED", label: "Dispatch" },
};

/** Terminal-ish states excluded from the "COD outstanding" rollup. */
export const COD_OUTSTANDING_EXCLUDED: ReadonlySet<OrderStatus> = new Set([
  "CANCELLED",
  "RTO_RETURNED",
]);
