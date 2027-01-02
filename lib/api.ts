import type { CartItem } from "./types";

export type PaymentMethod = "cod" | "bank-transfer" | "easypaisa" | "jazzcash";

/** Human-readable labels used across checkout, confirmation, and tracking. */
export const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  cod: "Cash on Delivery",
  "bank-transfer": "Bank Transfer",
  easypaisa: "Easypaisa",
  jazzcash: "JazzCash",
};

export interface CustomerInfo {
  fullName: string;
  phone: string; // 03XX-XXXXXXX
  email?: string;
  city: string;
  address: string;
  notes?: string;
}

export interface OrderPayload {
  customer: CustomerInfo;
  items: CartItem[];
  paymentMethod: PaymentMethod;
  /** Client-side totals are sent for display/sessionStorage only — the server recalculates everything. */
  subtotal: number;
  shipping: number;
  discount: number;
  total: number;
  /** UUID generated once per checkout session — makes order placement retry-safe. */
  idempotencyKey?: string;
  /** Honeypot field — must stay empty; bots that fill it are rejected server-side. */
  website?: string;
}

export interface OrderResult {
  orderId: string; // e.g. SC-27001
  placedAt: string; // ISO timestamp
}

const API_PAYMENT_METHOD: Record<
  PaymentMethod,
  "COD" | "BANK_TRANSFER" | "EASYPAISA" | "JAZZCASH"
> = {
  cod: "COD",
  "bank-transfer": "BANK_TRANSFER",
  easypaisa: "EASYPAISA",
  jazzcash: "JAZZCASH",
};

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  unavailableSku?: string;
}

/** Thrown by placeOrder; carries the offending SKU when the API flags a stale cart item. */
export class OrderError extends Error {
  readonly unavailableSku?: string;

  constructor(message: string, unavailableSku?: string) {
    super(message);
    this.name = "OrderError";
    this.unavailableSku = unavailableSku;
  }
}

/**
 * Places an order via POST /api/orders. Prices, discounts, shipping and
 * stock are all computed/validated server-side from MongoDB.
 */
export async function placeOrder(payload: OrderPayload): Promise<OrderResult> {
  if (payload.items.length === 0) {
    throw new Error("Cannot place an order with an empty cart.");
  }

  const res = await fetch("/api/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      customer: {
        name: payload.customer.fullName,
        phone: payload.customer.phone,
        email: payload.customer.email,
        city: payload.customer.city,
        address: payload.customer.address,
        notes: payload.customer.notes,
      },
      paymentMethod: API_PAYMENT_METHOD[payload.paymentMethod],
      items: payload.items.map((i) => ({
        sku: i.sku,
        qty: i.quantity,
        size: i.size,
      })),
      idempotencyKey: payload.idempotencyKey,
      website: payload.website,
    }),
  });

  const json = (await res.json().catch(() => null)) as ApiResponse<{
    orderNumber: string;
    createdAt: string;
  }> | null;

  if (!res.ok || !json?.success || !json.data) {
    const message = json?.error ?? "Something went wrong. Please try again.";
    // Prefer the structured field; fall back to "…(SKU: X)" messages.
    const unavailableSku =
      json?.unavailableSku ?? /\bSKU:\s*([^\s)]+)/.exec(message)?.[1];
    throw new OrderError(message, unavailableSku);
  }

  return {
    orderId: json.data.orderNumber,
    placedAt: json.data.createdAt,
  };
}
