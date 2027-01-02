"use client";

import { useState } from "react";
import { CheckCircle2, History, Loader2, MessageCircle, X } from "lucide-react";
import {
  ALLOWED_TRANSITIONS,
  ORDER_NEXT_STEP,
  STATUS_LABELS,
  type OrderStatus,
} from "@/lib/fulfillment";
import { formatPkDateTime, money, statusTone } from "@/components/admin/shared";
import {
  readApi,
  whatsappConfirmHref,
  type AdminOrder,
} from "@/components/admin/types";

const COURIERS = ["PostEx", "TCS", "Leopards", "Trax"];

const FIELD_LABEL = "text-[10px] font-bold uppercase tracking-[0.14em] text-charcoal/60";
const INPUT =
  "w-full border border-brass/60 bg-kora px-3 py-2 text-sm text-charcoal outline-none placeholder:text-charcoal/45 focus:border-bottle";

/**
 * Inline fulfillment/payment editor. Status options are limited to the
 * current status plus its legal transitions — the server re-checks anyway.
 */
export function OrderEditor({
  order,
  onSaved,
  onError,
}: {
  order: AdminOrder;
  onSaved: (order: AdminOrder) => void;
  onError: (message: string) => void;
}) {
  const [status, setStatus] = useState<OrderStatus>(order.fulfillment.status);
  const [courier, setCourier] = useState(order.fulfillment.courier ?? "");
  const [trackingNumber, setTrackingNumber] = useState(order.fulfillment.trackingNumber ?? "");
  const [isPaid, setIsPaid] = useState(order.payment.isPaid);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  const statusOptions = [
    order.fulfillment.status,
    ...ALLOWED_TRANSITIONS[order.fulfillment.status],
  ];

  async function save() {
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/orders/${order._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          courier: courier || undefined,
          trackingNumber: trackingNumber || undefined,
          isPaid,
          note: note || undefined,
        }),
      });
      const data = await readApi<{ order: AdminOrder }>(res);
      onSaved(data.order);
    } catch (err) {
      onError(err instanceof Error ? err.message : "Unable to update order.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid gap-4 border-t border-brass/30 bg-sand/45 px-4 py-4 lg:grid-cols-[1.4fr_1fr_1fr_auto]">
      <div className="space-y-2">
        <label className={FIELD_LABEL}>Fulfillment</label>
        <div className="grid gap-2 sm:grid-cols-2">
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value as OrderStatus)}
            className={INPUT}
          >
            {statusOptions.map((item) => (
              <option key={item} value={item}>{STATUS_LABELS[item]}</option>
            ))}
          </select>
          <select
            value={courier}
            onChange={(event) => setCourier(event.target.value)}
            className={INPUT}
          >
            <option value="">No courier</option>
            {COURIERS.map((item) => (
              <option key={item} value={item}>{item}</option>
            ))}
          </select>
        </div>
        <input
          value={trackingNumber}
          onChange={(event) => setTrackingNumber(event.target.value)}
          placeholder="Tracking number"
          className={INPUT}
        />
        <input
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder="Status note (optional)"
          className={INPUT}
        />
      </div>
      <div className="space-y-2">
        <label className={FIELD_LABEL}>Payment</label>
        <label className="flex items-center gap-3 border border-brass/50 bg-kora px-3 py-2 text-sm text-charcoal">
          <input
            type="checkbox"
            checked={isPaid}
            onChange={(event) => setIsPaid(event.target.checked)}
            className="h-4 w-4 accent-[#1B3B2B]"
          />
          Mark {order.payment.method} as paid
        </label>
        <div className="text-xs leading-5 text-charcoal/65">
          {order.payment.method === "COD" ? "Cash on delivery" : "Manual payment verification"} · Total {money(order.payment.totalPkr)}
        </div>
      </div>
      <div className="space-y-1.5 text-sm text-charcoal/80">
        <div className={FIELD_LABEL}>Customer</div>
        <div>{order.customer.name}</div>
        <div className="flex items-center gap-2">
          <span>{order.customer.phone}</span>
          <a
            href={whatsappConfirmHref(order)}
            target="_blank"
            rel="noreferrer"
            aria-label={`WhatsApp ${order.customer.name}`}
            title="Message on WhatsApp"
            className="inline-flex items-center justify-center text-charcoal/60 transition hover:text-whatsapp touch-manipulation"
          >
            <MessageCircle className="h-4 w-4" />
          </a>
        </div>
        <div>{order.customer.city}</div>
        <div className="line-clamp-3">{order.customer.address}</div>
      </div>
      <div className="flex items-end">
        <button
          type="button"
          onClick={save}
          disabled={saving}
          className="inline-flex items-center justify-center gap-2 bg-bottle px-4 py-2.5 text-xs font-bold uppercase tracking-[0.14em] text-kora transition hover:bg-charcoal disabled:opacity-60"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
          Save
        </button>
      </div>
    </div>
  );
}

export function OrderDrawer({
  order,
  onClose,
  onAdvance,
  advancing,
}: {
  order: AdminOrder;
  onClose: () => void;
  onAdvance: (order: AdminOrder) => void;
  advancing: boolean;
}) {
  const history = [...(order.statusHistory ?? [])].sort(
    (a, b) => new Date(a.at).getTime() - new Date(b.at).getTime()
  );
  const nextStep = ORDER_NEXT_STEP[order.fulfillment.status];

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={`Order ${order.orderNumber}`}>
      <div className="absolute inset-0 bg-charcoal/50 backdrop-blur-[2px]" onClick={onClose} />
      <aside className="absolute right-0 top-0 flex h-full w-full max-w-xl flex-col bg-kora shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-brass/40 bg-white/70 px-5 py-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-serif text-2xl text-bottle">{order.orderNumber}</h2>
              <span className={`inline-flex border px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] ${statusTone(order.fulfillment.status)}`}>
                {STATUS_LABELS[order.fulfillment.status]}
              </span>
              <span className="inline-flex border border-brass/50 bg-brass/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-[#6f5a35]">
                {order.payment.method === "COD" ? "COD" : order.payment.method.replace(/_/g, " ")}
              </span>
            </div>
            <p className="mt-1 text-xs text-charcoal/65">Placed {formatPkDateTime(order.createdAt)}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close order details"
            className="inline-flex h-9 w-9 items-center justify-center border border-brass/50 bg-kora text-charcoal transition hover:border-bottle hover:text-bottle touch-manipulation"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
          <section>
            <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-charcoal/60">Customer &amp; Delivery</h3>
            <dl className="mt-3 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
              <div>
                <dt className={FIELD_LABEL}>Name</dt>
                <dd className="mt-0.5 text-charcoal">{order.customer.name}</dd>
              </div>
              <div>
                <dt className={FIELD_LABEL}>Phone</dt>
                <dd className="mt-0.5 flex items-center gap-2 text-charcoal">
                  {order.customer.phone}
                  <a
                    href={whatsappConfirmHref(order)}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`WhatsApp ${order.customer.name}`}
                    title="Message on WhatsApp"
                    className="inline-flex items-center justify-center text-charcoal/60 transition hover:text-whatsapp touch-manipulation"
                  >
                    <MessageCircle className="h-4 w-4" />
                  </a>
                </dd>
              </div>
              {order.customer.email && (
                <div className="sm:col-span-2">
                  <dt className={FIELD_LABEL}>Email</dt>
                  <dd className="mt-0.5 text-charcoal">{order.customer.email}</dd>
                </div>
              )}
              <div>
                <dt className={FIELD_LABEL}>City</dt>
                <dd className="mt-0.5 text-charcoal">{order.customer.city}</dd>
              </div>
              <div>
                <dt className={FIELD_LABEL}>Courier</dt>
                <dd className="mt-0.5 text-charcoal">
                  {order.fulfillment.courier || "—"}
                  {order.fulfillment.trackingNumber && (
                    <span className="ml-2 font-mono text-xs text-charcoal/70">{order.fulfillment.trackingNumber}</span>
                  )}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className={FIELD_LABEL}>Shipping Address</dt>
                <dd className="mt-0.5 leading-6 text-charcoal">{order.customer.address}</dd>
              </div>
              {order.customer.notes && (
                <div className="sm:col-span-2">
                  <dt className={FIELD_LABEL}>Customer Notes</dt>
                  <dd className="mt-0.5 leading-6 text-charcoal/80">{order.customer.notes}</dd>
                </div>
              )}
            </dl>
          </section>

          <section>
            <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-charcoal/60">Items</h3>
            <div className="mt-3 overflow-x-auto border border-brass/30">
              <table className="min-w-[420px] w-full text-left text-sm">
                <thead className="bg-sand/80 text-[10px] uppercase tracking-[0.14em] text-charcoal/60">
                  <tr>
                    <th className="px-3 py-2">Item</th>
                    <th className="px-3 py-2">Color / Size</th>
                    <th className="px-3 py-2 text-right">Qty</th>
                    <th className="px-3 py-2 text-right">Unit</th>
                    <th className="px-3 py-2 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brass/20">
                  {order.items.map((item) => (
                    <tr key={`${item.sku}-${item.size}`}>
                      <td className="px-3 py-2.5 text-charcoal">{item.name}</td>
                      <td className="px-3 py-2.5 text-charcoal/80">
                        {item.colorName} · {item.size}
                      </td>
                      <td className="px-3 py-2.5 text-right text-charcoal/80">{item.qty}</td>
                      <td className="px-3 py-2.5 text-right text-charcoal/80">{money(item.pricePkr)}</td>
                      <td className="px-3 py-2.5 text-right font-semibold text-charcoal">{money(item.pricePkr * item.qty)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="border-t border-brass/40 bg-sand/50 text-sm">
                  <tr>
                    <td colSpan={4} className="px-3 py-2.5 text-right text-charcoal/70">
                      Subtotal {money(order.payment.subtotalPkr)}
                      {order.payment.discountPkr > 0 && ` · Discount −${money(order.payment.discountPkr)}`}
                      {order.payment.shippingPkr > 0 && ` · Shipping ${money(order.payment.shippingPkr)}`}
                    </td>
                    <td className="px-3 py-2.5 text-right font-bold text-bottle whitespace-nowrap">{money(order.payment.totalPkr)}</td>
                  </tr>
                  <tr>
                    <td colSpan={5} className="px-3 pb-2.5 text-right text-xs font-semibold uppercase tracking-[0.12em] text-charcoal/60">
                      {order.payment.method === "COD" ? "Cash on Delivery" : order.payment.method.replace(/_/g, " ")} ·{" "}
                      <span className={order.payment.isPaid ? "text-emerald-700" : "text-amber-800"}>
                        {order.payment.isPaid ? "Paid" : "Unpaid"}
                      </span>
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </section>

          <section>
            <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-charcoal/60">
              <History className="h-4 w-4 text-brass" />
              Status History
            </h3>
            {history.length === 0 ? (
              <p className="mt-3 text-sm text-charcoal/65">No status updates recorded yet.</p>
            ) : (
              <ol className="mt-3 space-y-3 border-l-2 border-brass/40 pl-4">
                {history.map((entry, index) => (
                  <li key={`${entry.at}-${index}`} className="relative">
                    <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-kora bg-brass" aria-hidden="true" />
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`inline-flex border px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] ${statusTone(entry.status)}`}>
                        {STATUS_LABELS[entry.status]}
                      </span>
                      <span className="text-xs text-charcoal/60">{formatPkDateTime(entry.at)}</span>
                    </div>
                    {entry.note && <p className="mt-1 text-sm leading-5 text-charcoal/80">{entry.note}</p>}
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>

        <div className="flex flex-col gap-2 border-t border-brass/40 bg-white/70 px-5 py-4 sm:flex-row">
          {nextStep && (
            <button
              type="button"
              onClick={() => onAdvance(order)}
              disabled={advancing}
              className="inline-flex flex-1 items-center justify-center gap-2 bg-bottle px-4 py-3 text-xs font-bold uppercase tracking-[0.16em] text-kora transition hover:bg-charcoal disabled:opacity-60 touch-manipulation"
            >
              {advancing ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
              {nextStep.label} Order
            </button>
          )}
          <a
            href={whatsappConfirmHref(order)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex flex-1 items-center justify-center gap-2 bg-whatsapp px-4 py-3 text-xs font-bold uppercase tracking-[0.16em] text-white transition hover:opacity-90 touch-manipulation"
          >
            <MessageCircle className="h-4 w-4" />
            Confirm on WhatsApp
          </a>
        </div>
      </aside>
    </div>
  );
}
