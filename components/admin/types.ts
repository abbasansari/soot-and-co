import type { OrderStatus } from "@/lib/fulfillment";

export interface AdminOrder {
  _id: string;
  orderNumber: string;
  createdAt: string;
  customer: {
    name: string;
    phone: string;
    email?: string;
    city: string;
    address: string;
    notes?: string;
  };
  items: Array<{
    name: string;
    sku: string;
    colorName: string;
    size: string;
    pricePkr: number;
    qty: number;
  }>;
  payment: {
    method: string;
    subtotalPkr: number;
    discountPkr: number;
    shippingPkr: number;
    totalPkr: number;
    isPaid: boolean;
  };
  fulfillment: {
    status: OrderStatus;
    courier?: string;
    trackingNumber?: string;
  };
  statusHistory?: Array<{
    status: OrderStatus;
    note?: string | null;
    at: string;
  }>;
}

export interface AdminProductVariant {
  sku: string;
  colorName: string;
  colorHex: string;
  size: string;
  stock: number;
}

export interface AdminWaitlistEntry {
  _id: string;
  name?: string;
  contact: string;
  source?: string;
  createdAt: string;
}

export interface AdminProduct {
  _id: string;
  name: string;
  slug: string;
  category: string;
  collectionType?: "unstitched" | "stitched";
  pricePkr: number;
  compareAtPricePkr?: number | null;
  description?: string;
  urduTagline?: string;
  gsm?: string;
  weave?: string;
  cutLength?: string;
  images?: string[];
  isActive: boolean;
  isFeatured: boolean;
  variants: AdminProductVariant[];
}

export interface ApiEnvelope<T> {
  success: boolean;
  data?: T;
  error?: string;
}

export async function readApi<T>(res: Response): Promise<T> {
  const json = (await res.json().catch(() => null)) as ApiEnvelope<T> | null;
  if (!res.ok || !json?.success || json.data === undefined) {
    throw new Error(json?.error ?? "Request failed.");
  }
  return json.data;
}

export function normalizePhone(phone: string): string {
  return phone.replace(/\D/g, "");
}

/** wa.me deep link to the customer with a prefilled confirmation message. */
export function whatsappConfirmHref(order: AdminOrder): string {
  const digits = normalizePhone(order.customer.phone);
  const firstName = order.customer.name.trim().split(/\s+/)[0] || "there";
  const itemsSummary = order.items
    .map((item) => `${item.qty}× ${item.name} (${item.colorName}, size ${item.size})`)
    .join("; ");
  const methodLabel = order.payment.method === "COD" ? "Cash on Delivery" : order.payment.method.replace(/_/g, " ");
  const paidNote = order.payment.isPaid ? "paid" : "payment pending verification";
  const message = [
    `Assalam-o-Alaikum ${firstName},`,
    `Soot & Co. here — confirming order ${order.orderNumber}.`,
    `Items: ${itemsSummary}.`,
    `Total: PKR ${order.payment.totalPkr.toLocaleString("en-PK")} (${methodLabel}, ${paidNote}).`,
    `Delivery city: ${order.customer.city}.`,
    `Please reply to confirm your order.`,
  ].join(" ");
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
