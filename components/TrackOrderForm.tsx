"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Home, Loader2, Package, PackageCheck, PackageOpen, Truck } from "lucide-react";
import { formatPKR } from "@/lib/mockProducts";

/** Labels for the API-side payment enum returned by GET /api/orders/track. */
const API_PAYMENT_LABELS: Record<string, string> = {
  COD: "Cash on Delivery",
  BANK_TRANSFER: "Bank Transfer",
  EASYPAISA: "Easypaisa",
  JAZZCASH: "JazzCash",
};

const STATUS_STEPS = [
  { key: "PENDING", label: "Placed", icon: Package },
  { key: "CONFIRMED", label: "Confirmed", icon: PackageCheck },
  { key: "PACKED", label: "Packed", icon: PackageOpen },
  { key: "DISPATCHED", label: "Dispatched", icon: Truck },
  { key: "DELIVERED", label: "Delivered", icon: Home },
] as const;

const STATUS_LABELS: Record<string, string> = {
  PENDING: "Order placed — awaiting confirmation",
  CONFIRMED: "Confirmed",
  PACKED: "Packed & ready",
  DISPATCHED: "Dispatched",
  DELIVERED: "Delivered",
  RTO_RETURNED: "Returned to origin",
  CANCELLED: "Cancelled",
};

interface TrackedOrder {
  orderNumber: string;
  status: string;
  courier: string | null;
  trackingNumber: string | null;
  items: { name: string; colorName: string; size: string; qty: number; pricePkr: number }[];
  payment: { method: string; totalPkr: number; isPaid: boolean };
  placedAt: string;
}

const inputCls =
  "w-full rounded-md border border-brass/40 bg-kora px-3 py-2.5 text-sm text-charcoal placeholder:text-charcoal/35 focus:outline-none focus:ring-1 focus:ring-bottle";
const labelCls = "block text-xs font-medium tracking-wide text-charcoal/70 mb-1.5";

type FieldErrors = { orderNumber?: string; phone?: string };

export default function TrackOrderForm({
  initialOrderNumber = "",
  initialPhone = "",
}: {
  initialOrderNumber?: string;
  initialPhone?: string;
}) {
  const [orderNumber, setOrderNumber] = useState(initialOrderNumber);
  const [phone, setPhone] = useState(initialPhone);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const autoLookupDone = useRef(false);

  async function lookup(orderNum: string, phoneNum: string) {
    const next: FieldErrors = {};
    if (!/^SC-\d{4,6}$/i.test(orderNum.trim()))
      next.orderNumber = "Enter your Order ID, e.g. SC-27001";
    if (!/^(\+?92|0)?3\d{9}$/.test(phoneNum.replace(/[\s()-]/g, "")))
      next.phone = "Enter the 03XX-XXXXXXX number used at checkout";
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setLoading(true);
    setSubmitError(null);
    setOrder(null);
    try {
      const params = new URLSearchParams({
        orderNumber: orderNum.trim().toUpperCase(),
        phone: phoneNum.trim(),
      });
      const res = await fetch(`/api/orders/track?${params}`);
      const json = (await res.json().catch(() => null)) as {
        success?: boolean;
        data?: TrackedOrder;
        error?: string;
      } | null;
      if (!res.ok || !json?.success || !json.data) {
        throw new Error(
          json?.error ?? "We couldn't find that order — check your Order ID and phone."
        );
      }
      setOrder(json.data);
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : "Network error — check your connection and try again."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (loading) return;
    await lookup(orderNumber, phone);
  }

  // One-tap links (e.g. from the confirmation email) arrive with both the
  // Order ID and phone pre-filled — run the lookup automatically.
  useEffect(() => {
    if (autoLookupDone.current) return;
    if (initialOrderNumber.trim() && initialPhone.trim()) {
      autoLookupDone.current = true;
      void lookup(initialOrderNumber, initialPhone);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stepIndex = STATUS_STEPS.findIndex((s) => s.key === order?.status);

  return (
    <div>
      <form onSubmit={handleSubmit} className="rounded-lg border border-brass/30 bg-sand/50 p-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="track-order" className={labelCls}>Order ID</label>
            <input
              id="track-order"
              className={inputCls}
              placeholder="SC-27001"
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value)}
              aria-invalid={!!errors.orderNumber}
              aria-describedby={errors.orderNumber ? "track-order-error" : undefined}
              autoComplete="off"
            />
            {errors.orderNumber && (
              <p id="track-order-error" role="alert" className="mt-1 text-xs text-red-700">
                {errors.orderNumber}
              </p>
            )}
          </div>
          <div>
            <label htmlFor="track-phone" className={labelCls}>Phone Number</label>
            <input
              id="track-phone"
              className={inputCls}
              placeholder="03XX-XXXXXXX"
              inputMode="tel"
              autoComplete="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              aria-invalid={!!errors.phone}
              aria-describedby={errors.phone ? "track-phone-error" : undefined}
            />
            {errors.phone && (
              <p id="track-phone-error" role="alert" className="mt-1 text-xs text-red-700">
                {errors.phone}
              </p>
            )}
          </div>
        </div>
        <button
          type="submit"
          disabled={loading}
          className="mt-5 flex min-h-12 w-full items-center justify-center gap-2 rounded-md bg-charcoal py-3.5 text-sm font-semibold tracking-wide text-kora transition-colors hover:bg-charcoal/90 disabled:opacity-60"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Checking…
            </>
          ) : (
            "Track Order"
          )}
        </button>
        {submitError && (
          <p
            role="alert"
            className="mt-4 rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700"
          >
            {submitError}
          </p>
        )}
      </form>

      {order && (
        <section
          aria-label={`Order ${order.orderNumber} status`}
          className="mt-6 rounded-lg border border-brass/30 bg-kora p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-[11px] tracking-[0.2em] uppercase text-charcoal/55">Order</p>
              <p className="font-serif text-2xl text-bottle">{order.orderNumber}</p>
            </div>
            <span className="rounded-full bg-bottle/10 px-4 py-1.5 text-xs font-semibold text-bottle">
              {STATUS_LABELS[order.status] ?? order.status}
            </span>
          </div>

          {stepIndex >= 0 && (
            <ol className="mt-6 flex items-start" aria-label="Delivery progress">
              {STATUS_STEPS.map((step, i) => {
                const Icon = step.icon;
                const reached = i <= stepIndex;
                return (
                  <li key={step.key} className="flex flex-1 flex-col items-center gap-1.5">
                    <span
                      className={`flex h-9 w-9 items-center justify-center rounded-full border ${
                        reached
                          ? "border-bottle bg-bottle text-kora"
                          : "border-brass/40 bg-sand text-charcoal/40"
                      }`}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span
                      className={`text-[10px] text-center leading-tight ${
                        reached ? "font-medium text-charcoal" : "text-charcoal/40"
                      }`}
                    >
                      {step.label}
                    </span>
                  </li>
                );
              })}
            </ol>
          )}

          {(order.courier || order.trackingNumber) && (
            <p className="mt-5 rounded-md bg-sand/80 border border-brass/30 px-3 py-2.5 text-xs text-charcoal/70">
              {order.courier && (
                <>
                  Courier: <span className="font-semibold text-charcoal">{order.courier}</span>
                </>
              )}
              {order.trackingNumber && (
                <>
                  {order.courier ? " · " : ""}Tracking #:{" "}
                  <span className="font-semibold text-charcoal">{order.trackingNumber}</span>
                </>
              )}
            </p>
          )}

          <ul className="mt-5 space-y-2 border-t border-brass/25 pt-4 text-sm">
            {order.items.map((item, i) => (
              <li key={`${item.name}-${i}`} className="flex items-baseline justify-between gap-3">
                <span className="text-charcoal truncate">
                  {item.name}
                  <span className="block text-xs text-charcoal/55">
                    {item.colorName} · {item.size} × {item.qty}
                  </span>
                </span>
                <span className="shrink-0 tabular-nums text-charcoal">
                  {formatPKR(item.pricePkr * item.qty)}
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex items-center justify-between border-t border-brass/25 pt-3">
            <span className="text-xs text-charcoal/55">
              {API_PAYMENT_LABELS[order.payment.method] ?? order.payment.method}
              {order.payment.isPaid ? " · Paid" : " · Payable on delivery"}
            </span>
            <span className="font-serif text-lg tabular-nums text-bottle">
              {formatPKR(order.payment.totalPkr)}
            </span>
          </div>
        </section>
      )}
    </div>
  );
}
