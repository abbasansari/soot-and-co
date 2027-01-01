import type { CartItem } from "./types";

export type PaymentMethod = "cod" | "bank-transfer";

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
  subtotal: number;
  shipping: number;
  discount: number;
  total: number;
}

export interface OrderResult {
  orderId: string; // e.g. SC-27001
  placedAt: string; // ISO timestamp
}

function generateOrderId(): string {
  return `SC-${Math.floor(10000 + Math.random() * 90000)}`;
}

/**
 * Mock order placement. Swap this implementation for a real
 * Node.js + MongoDB endpoint (e.g. POST /api/orders) later —
 * the signature and OrderPayload shape are designed to carry over.
 */
export async function placeOrder(payload: OrderPayload): Promise<OrderResult> {
  // Simulate network latency
  await new Promise((resolve) => setTimeout(resolve, 900));

  if (payload.items.length === 0) {
    throw new Error("Cannot place an order with an empty cart.");
  }

  return {
    orderId: generateOrderId(),
    placedAt: new Date().toISOString(),
  };
}
