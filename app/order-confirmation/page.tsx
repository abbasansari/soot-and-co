"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, MessageCircle, Package, Truck } from "lucide-react";
import { PAYMENT_LABELS, type PaymentMethod } from "@/lib/api";
import { formatPKR } from "@/lib/mockProducts";
import { LINKS } from "@/lib/constants";

const LAST_ORDER_KEY = "sootco-last-order";

interface StoredOrder {
  orderId: string;
  placedAt: string;
  customer: { fullName: string; phone: string; city: string };
  items: {
    key: string;
    name: string;
    variantColor: string;
    variantHex: string;
    size: string;
    quantity: number;
    unitPrice: number;
  }[];
  paymentMethod: PaymentMethod;
  subtotal: number;
  shipping: number;
  discount: number;
  total: number;
}

export default function OrderConfirmationPage() {
  const [order, setOrder] = useState<StoredOrder | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(LAST_ORDER_KEY);
      if (raw) setOrder(JSON.parse(raw) as StoredOrder);
    } catch {
      // ignore
    }
    setLoaded(true);
  }, []);

  if (!loaded) {
    return <main className="flex-1" />;
  }

  if (!order) {
    return (
      <main className="flex-1 flex items-center justify-center px-6 py-24">
        <div className="text-center max-w-md">
          <Package className="mx-auto h-10 w-10 text-brass mb-4" strokeWidth={1.25} aria-hidden="true" />
          <h1 className="font-serif text-3xl text-charcoal">No order found</h1>
          <p className="mt-2 text-sm text-charcoal/60">
            We couldn&apos;t find a recent order on this device.
          </p>
          <Link
            href="/shop"
            className="mt-6 inline-block bg-bottle text-kora px-8 py-3.5 rounded-md text-sm font-medium tracking-wide hover:bg-bottle/90 transition-colors"
          >
            Browse the Collection
          </Link>
        </div>
      </main>
    );
  }

  const paymentLabel = PAYMENT_LABELS[order.paymentMethod] ?? order.paymentMethod;
  const waMsg = encodeURIComponent(
    `Assalam-o-Alaikum Soot & Co., confirming my order ${order.orderId} placed on ${new Date(order.placedAt).toLocaleDateString("en-PK")}. Total: ${formatPKR(order.total)} via ${paymentLabel}. Thank you!`
  );

  return (
    <main className="flex-1 w-full max-w-2xl mx-auto px-6 py-14">
      <div className="text-center">
        <CheckCircle2 className="mx-auto h-12 w-12 text-bottle" strokeWidth={1.5} aria-hidden="true" />
        <h1 className="mt-4 font-serif text-4xl text-charcoal">Order Confirmed</h1>
        <p className="mt-2 text-sm text-charcoal/65">
          Shukriya, {order.customer.fullName.split(" ")[0]}! Your order is being prepared.
        </p>
        <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-brass/40 bg-sand/60 px-5 py-2">
          <span className="text-xs tracking-[0.2em] uppercase text-charcoal/60">Order ID</span>
          <span className="font-serif text-lg text-bottle">{order.orderId}</span>
        </div>
      </div>

      <section className="mt-10 rounded-lg border border-brass/30 bg-sand/50 p-6">
        <h2 className="font-serif text-xl text-charcoal mb-4">Order Summary</h2>
        <ul className="space-y-3">
          {order.items.map((item) => (
            <li key={item.key} className="flex items-center gap-3 text-sm">
              <span
                className="h-10 w-8 shrink-0 rounded border border-brass/30"
                style={{ backgroundColor: item.variantHex }}
                aria-hidden="true"
              />
              <span className="flex-1 min-w-0">
                <span className="block text-charcoal truncate">{item.name}</span>
                <span className="block text-xs text-charcoal/55">
                  {item.variantColor} · {item.size} × {item.quantity}
                </span>
              </span>
              <span className="font-medium text-charcoal shrink-0">
                {formatPKR(item.unitPrice * item.quantity)}
              </span>
            </li>
          ))}
        </ul>
        <dl className="mt-5 space-y-2 border-t border-brass/30 pt-4 text-sm">
          <div className="flex justify-between">
            <dt className="text-charcoal/70">Subtotal</dt>
            <dd className="font-medium text-charcoal">{formatPKR(order.subtotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-charcoal/70">Shipping</dt>
            <dd className="font-medium text-charcoal">
              {order.shipping === 0 ? "Free" : formatPKR(order.shipping)}
            </dd>
          </div>
          {order.discount > 0 && (
            <div className="flex justify-between">
              <dt className="text-bottle">Prepaid Discount (5%)</dt>
              <dd className="font-medium text-bottle">−{formatPKR(order.discount)}</dd>
            </div>
          )}
          <div className="flex justify-between border-t border-brass/30 pt-3">
            <dt className="font-serif text-lg text-charcoal">Total</dt>
            <dd className="font-serif text-xl text-bottle">{formatPKR(order.total)}</dd>
          </div>
        </dl>
      </section>

      <section className="mt-6 rounded-lg border border-brass/30 p-6 text-sm text-charcoal/70">
        <h2 className="font-serif text-lg text-charcoal mb-2">Delivery To</h2>
        <p>
          {order.customer.fullName} · {order.customer.phone} · {order.customer.city}
        </p>
        <p className="mt-1">Payment: {paymentLabel}</p>
        <p className="mt-3 text-xs text-charcoal/55">
          Dispatches within 48–72 hours.{" "}
          {order.paymentMethod === "cod"
            ? "Keep the exact amount ready for the rider."
            : "Payment account details will be shared on WhatsApp shortly."}
        </p>
      </section>

      <div className="mt-8 flex flex-col items-stretch gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <Link
          href={`/track?order=${encodeURIComponent(order.orderId)}`}
          className="inline-flex h-11 min-h-[44px] shrink-0 items-center justify-center gap-3 whitespace-nowrap rounded-md bg-bottle px-5 text-sm font-medium tracking-wide text-kora transition-colors hover:bg-bottle/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bottle/40 focus-visible:ring-offset-2 focus-visible:ring-offset-kora"
        >
          <Truck className="h-4 w-4 shrink-0" aria-hidden="true" />
          Track This Order
        </Link>
        <a
          href={`${LINKS.whatsapp.split("?")[0]}?text=${waMsg}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-11 min-h-[44px] shrink-0 items-center justify-center gap-3 whitespace-nowrap rounded-md border border-bottle/25 bg-[#EEF3F0] px-5 text-sm font-medium tracking-wide text-bottle transition-colors hover:bg-[#E5EEE9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bottle/40 focus-visible:ring-offset-2 focus-visible:ring-offset-kora"
        >
          <span className="relative flex items-center">
            <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span
              className="absolute -right-1 -top-1 h-1.5 w-1.5 rounded-full bg-whatsapp/80"
              aria-hidden="true"
            />
          </span>
          Confirm via WhatsApp
        </a>
        <Link
          href="/shop"
          className="inline-flex h-11 min-h-[44px] shrink-0 items-center justify-center gap-3 whitespace-nowrap rounded-md border border-brass/60 px-5 text-sm font-medium tracking-wide text-bottle transition-colors hover:border-brass hover:bg-sand/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bottle/40 focus-visible:ring-offset-2 focus-visible:ring-offset-kora"
        >
          Continue Shopping
        </Link>
      </div>
    </main>
  );
}
