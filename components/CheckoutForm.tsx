"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CreditCard, Loader2, Package, Truck } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { OrderError, placeOrder, type PaymentMethod } from "@/lib/api";
import { FREE_DELIVERY_THRESHOLD, formatPKR } from "@/lib/mockProducts";
import type { CustomerInfo } from "@/lib/api";

// Delivery coverage grouped by the couriers we ship through nationwide.
const CITY_GROUPS: { label: string; cities: string[] }[] = [
  {
    label: "TCS Hubs",
    cities: [
      "Lahore",
      "Karachi",
      "Islamabad",
      "Rawalpindi",
      "Faisalabad",
      "Multan",
      "Peshawar",
      "Sialkot",
      "Gujrat",
      "Sargodha",
      "Gujranwala",
      "Mardan",
      "Abbottabad",
      "Kasur",
      "Okara",
      "Sukkur",
      "Hyderabad",
      "Dera Ghazi Khan",
      "Bahawalpur",
    ],
  },
  {
    label: "Leopards Hubs",
    cities: [
      "Lahore",
      "Karachi",
      "Islamabad",
      "Rawalpindi",
      "Faisalabad",
      "Multan",
      "Peshawar",
      "Sialkot",
      "Gujrat",
      "Sargodha",
      "Hyderabad",
      "Mirpur",
      "Jhelum",
      "Sheikhupura",
      "Bahawalnagar",
      "Rahim Yar Khan",
    ],
  },
  {
    label: "PostEx Hubs",
    cities: [
      "Karachi",
      "Lahore",
      "Islamabad",
      "Rawalpindi",
      "Faisalabad",
      "Multan",
      "Peshawar",
      "Sialkot",
      "Gujrat",
      "Sargodha",
      "Sukkur",
      "Nawabshah",
      "Jacobabad",
      "Quetta",
      "Gilgit",
    ],
  },
  {
    label: "Trax Hubs",
    cities: [
      "Lahore",
      "Karachi",
      "Islamabad",
      "Rawalpindi",
      "Faisalabad",
      "Multan",
      "Peshawar",
      "Gujrat",
      "Sargodha",
      "Sialkot",
      "Khanewal",
      "Vehari",
      "Sahiwal",
    ],
  },
  {
    label: "Other Cities",
    cities: ["Other"],
  },
];

// CITY_GROUPS records which couriers cover which cities — a city served by
// several couriers would appear in every group, so the dropdown shows a flat,
// de-duplicated, alphabetical list with "Other" pinned last.
const CITIES = [
  ...[...new Set(CITY_GROUPS.flatMap((g) => g.cities))]
    .filter((c) => c !== "Other")
    .sort(),
  "Other",
];

const PHONE_RE = /^(\+?92|0)?3\d{9}$/; // tested after stripping spaces/dashes/parens

/** Formats raw input as 03XX-XXXXXXX while the user types; +92/92 prefixes fold to 0. */
function formatPkPhone(raw: string): string {
  let digits = raw.replace(/\D/g, "").slice(0, 12);
  if (digits.startsWith("92")) digits = `0${digits.slice(2)}`;
  digits = digits.slice(0, 11);
  if (digits.length <= 4) return digits;
  return `${digits.slice(0, 4)}-${digits.slice(4)}`;
}
const LAST_ORDER_KEY = "sootco-last-order";
const DRAFT_KEY = "soot_checkout_draft_v1";

const PAYMENT_METHODS: PaymentMethod[] = ["cod", "bank-transfer", "easypaisa", "jazzcash"];

const EMPTY_FORM: CustomerInfo = {
  fullName: "",
  phone: "",
  email: "",
  city: "",
  address: "",
  notes: "",
};

interface CheckoutDraft {
  form: CustomerInfo;
  payment: PaymentMethod;
}

/** Coerces stored/remote JSON into a safe draft; phone is re-normalized. */
function sanitizeDraft(raw: unknown): CheckoutDraft {
  const d = (raw ?? {}) as Partial<CheckoutDraft>;
  const f = (d.form ?? {}) as Partial<CustomerInfo>;
  const str = (v: unknown) => (typeof v === "string" ? v : "");
  return {
    form: {
      fullName: str(f.fullName),
      phone: formatPkPhone(str(f.phone)),
      email: str(f.email),
      city: str(f.city),
      address: str(f.address),
      notes: str(f.notes),
    },
    payment: PAYMENT_METHODS.includes(d.payment as PaymentMethod)
      ? (d.payment as PaymentMethod)
      : "cod",
  };
}

const inputCls =
  "w-full rounded-md border border-brass/40 bg-kora px-3 py-2.5 text-sm text-charcoal placeholder:text-charcoal/35 focus:outline-none focus:ring-1 focus:ring-bottle";
const labelCls = "block text-xs font-medium tracking-wide text-charcoal/70 mb-1.5";

export default function CheckoutForm() {
  const router = useRouter();
  const { items, subtotal, clearCart, removeBySku } = useCart();

  const [form, setForm] = useState<CustomerInfo>(EMPTY_FORM);
  const [payment, setPayment] = useState<PaymentMethod>("cod");
  const [hydrated, setHydrated] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<keyof CustomerInfo, string>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  // SKU the API flagged as unknown/unavailable — highlighted in the summary
  // so the shopper can remove the dead line instead of retrying forever.
  const [unavailableSku, setUnavailableSku] = useState<string | null>(null);
  // One idempotency key per checkout session: retries/double-taps return the
  // same order instead of creating a duplicate.
  const [idempotencyKey] = useState(() =>
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `key-${Date.now()}-${Math.random().toString(36).slice(2)}`
  );
  // Honeypot — invisible to humans, tempting to bots. Never persisted.
  const [website, setWebsite] = useState("");

  // Hydrate the saved draft once on mount, then mirror changes made in other
  // tabs. The field currently focused in this tab is left untouched so remote
  // updates can't clobber in-progress typing.
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(DRAFT_KEY);
      if (raw) {
        const draft = sanitizeDraft(JSON.parse(raw));
        setForm(draft.form);
        setPayment(draft.payment);
      }
    } catch {
      // ignore corrupt draft
    }
    setHydrated(true);

    const onStorage = (e: StorageEvent) => {
      if (e.key !== DRAFT_KEY) return;
      let draft: CheckoutDraft;
      try {
        draft = sanitizeDraft(e.newValue ? JSON.parse(e.newValue) : null);
      } catch {
        return;
      }
      const active = document.activeElement;
      const activeId = active instanceof HTMLElement ? active.id : "";
      const paymentFocused = active instanceof HTMLInputElement && active.name === "payment";
      setForm((prev) => {
        const next = { ...prev };
        (Object.keys(next) as (keyof CustomerInfo)[]).forEach((k) => {
          if (k !== activeId) next[k] = draft.form[k] ?? "";
        });
        return next;
      });
      if (!paymentFocused) setPayment(draft.payment);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  // Debounced persist — keeps typing snappy while still saving promptly.
  useEffect(() => {
    if (!hydrated) return;
    const t = window.setTimeout(() => {
      try {
        window.localStorage.setItem(
          DRAFT_KEY,
          JSON.stringify({ form, payment } satisfies CheckoutDraft)
        );
      } catch {
        // storage full/unavailable — the draft just won't survive a reload
      }
    }, 250);
    return () => window.clearTimeout(t);
  }, [form, payment, hydrated]);

  function clearDraft() {
    setForm(EMPTY_FORM);
    setPayment("cod");
    setErrors({});
    try {
      window.localStorage.removeItem(DRAFT_KEY);
    } catch {
      // ignore
    }
  }

  const shipping = subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : 250;
  const discount = payment !== "cod" ? Math.round(subtotal * 0.05) : 0;
  const total = subtotal - discount + shipping;

  const set = (key: keyof CustomerInfo) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const setPhone = (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, phone: formatPkPhone(e.target.value) }));

  function validate(): boolean {
    const next: typeof errors = {};
    if (!form.fullName.trim()) next.fullName = "Full name is required";
    if (!PHONE_RE.test(form.phone.replace(/[\s()-]/g, "")))
      next.phone = "Enter a valid Pakistani number (03XX-XXXXXXX or +923XXXXXXXXX)";
    if (!form.city) next.city = "Please select your city";
    if (!form.address.trim()) next.address = "Delivery address is required";
    if (form.email && !/^\S+@\S+\.\S+$/.test(form.email))
      next.email = "Enter a valid email or leave blank";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate() || submitting) return;
    setSubmitting(true);
    setSubmitError(null);
    setUnavailableSku(null);
    try {
      const result = await placeOrder({
        customer: {
          ...form,
          email: form.email?.trim() || undefined,
          notes: form.notes?.trim() || undefined,
        },
        items,
        paymentMethod: payment,
        subtotal,
        shipping,
        discount,
        total,
        idempotencyKey,
        website,
      });
      try {
        window.localStorage.removeItem(DRAFT_KEY);
      } catch {
        // ignore
      }
      sessionStorage.setItem(
        LAST_ORDER_KEY,
        JSON.stringify({
          ...result,
          customer: form,
          items,
          paymentMethod: payment,
          subtotal,
          shipping,
          discount,
          total,
        })
      );
      clearCart();
      router.push("/order-confirmation");
    } catch (err) {
      if (err instanceof OrderError && err.unavailableSku) {
        setUnavailableSku(err.unavailableSku);
      }
      setSubmitError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      setSubmitting(false);
    }
  }

  // Drop the stale-item flag once the offending SKU is out of the bag.
  useEffect(() => {
    if (unavailableSku && !items.some((i) => i.sku === unavailableSku)) {
      setUnavailableSku(null);
    }
  }, [items, unavailableSku]);

  const summary = useMemo(
    () => ({ shipping, discount, total }),
    [shipping, discount, total]
  );

  if (items.length === 0) {
    return (
      <div className="rounded-lg border border-brass/30 bg-sand/50 px-6 py-20 text-center">
        <Package className="mx-auto h-10 w-10 text-brass mb-4" strokeWidth={1.25} aria-hidden="true" />
        <h2 className="font-serif text-2xl text-charcoal">Your bag is empty</h2>
        <p className="mt-2 text-sm text-charcoal/60">
          Add a few pieces before heading to checkout.
        </p>
        <Link
          href="/shop"
          className="mt-6 inline-block bg-bottle text-kora px-8 py-3.5 rounded-md text-sm font-medium tracking-wide hover:bg-bottle/90 transition-colors"
        >
          Browse the Collection
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-5 gap-10">
      {/* Honeypot: hidden from users, autofilled by spam bots */}
      <div aria-hidden="true" className="absolute left-[-9999px] top-auto h-px w-px overflow-hidden">
        <label htmlFor="website">Website</label>
        <input
          id="website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
        />
      </div>
      {/* Left: shipping + payment */}
      <div className="lg:col-span-3 space-y-10">
        {/* Shipping form */}
        <section aria-label="Shipping details">
          <h2 className="font-serif text-2xl text-charcoal mb-5">Shipping Details</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="fullName" className={labelCls}>Full Name</label>
              <input id="fullName" className={inputCls} placeholder="e.g. Ahmed Raza" value={form.fullName} onChange={set("fullName")} autoComplete="name" aria-invalid={!!errors.fullName} aria-describedby={errors.fullName ? "fullName-error" : undefined} />
              {errors.fullName && <p id="fullName-error" role="alert" className="mt-1 text-xs text-red-700">{errors.fullName}</p>}
            </div>
            <div>
              <label htmlFor="phone" className={labelCls}>Phone</label>
              <input id="phone" className={inputCls} placeholder="03XX-XXXXXXX" inputMode="tel" value={form.phone} onChange={setPhone} autoComplete="tel" aria-invalid={!!errors.phone} aria-describedby={errors.phone ? "phone-error" : undefined} />
              {errors.phone && <p id="phone-error" role="alert" className="mt-1 text-xs text-red-700">{errors.phone}</p>}
            </div>
            <div>
              <label htmlFor="email" className={labelCls}>Email <span className="text-charcoal/40 font-normal">(optional)</span></label>
              <input id="email" type="email" className={inputCls} placeholder="you@email.com" value={form.email} onChange={set("email")} autoComplete="email" aria-invalid={!!errors.email} aria-describedby={errors.email ? "email-error" : undefined} />
              {errors.email && <p id="email-error" role="alert" className="mt-1 text-xs text-red-700">{errors.email}</p>}
            </div>
            <div>
              <label htmlFor="city" className={labelCls}>City</label>
              <select id="city" className={inputCls} value={form.city} onChange={set("city")} aria-invalid={!!errors.city} aria-describedby={errors.city ? "city-error" : undefined}>
                <option value="">Select city</option>
                {CITIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              {errors.city && <p id="city-error" role="alert" className="mt-1 text-xs text-red-700">{errors.city}</p>}
              <p className="mt-1.5 text-[11px] text-charcoal/50">
                We ship nationwide via TCS, Leopards, PostEx &amp; Trax — most orders arrive in 2–4 working days.
              </p>
            </div>
            <div>
              <label htmlFor="address" className={labelCls}>Complete Delivery Address</label>
              <input id="address" className={inputCls} placeholder="House/Flat, Street, Area, Landmark" value={form.address} onChange={set("address")} autoComplete="street-address" aria-invalid={!!errors.address} aria-describedby={errors.address ? "address-error" : undefined} />
              {errors.address && <p id="address-error" role="alert" className="mt-1 text-xs text-red-700">{errors.address}</p>}
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="notes" className={labelCls}>Order Notes <span className="text-charcoal/40 font-normal">(optional)</span></label>
              <textarea id="notes" rows={3} className={inputCls} placeholder="Delivery instructions, timing preferences…" value={form.notes} onChange={set("notes")} />
            </div>
          </div>
        </section>

        {/* Payment method */}
        <section aria-label="Payment method">
          <h2 className="font-serif text-2xl text-charcoal mb-5">Payment Method</h2>
          <div className="space-y-3">
            <label
              className={`flex cursor-pointer items-start gap-3 rounded-lg border p-4 transition-colors ${
                payment === "cod" ? "border-bottle bg-bottle/5" : "border-brass/40 hover:border-bottle/50"
              }`}
            >
              <input type="radio" name="payment" value="cod" checked={payment === "cod"} onChange={() => setPayment("cod")} className="mt-1 accent-[#1B3B2B]" />
              <span>
                <span className="block text-sm font-semibold text-charcoal">Cash on Delivery (COD)</span>
                <span className="block text-xs text-charcoal/60 mt-0.5">Pay in cash when your order arrives. Standard rate.</span>
              </span>
              <Truck className="ml-auto h-5 w-5 text-bottle shrink-0" aria-hidden="true" />
            </label>

            <label
              className={`flex cursor-pointer items-start gap-3 rounded-lg border p-4 transition-colors ${
                payment === "bank-transfer" ? "border-bottle bg-bottle/5" : "border-brass/40 hover:border-bottle/50"
              }`}
            >
              <input type="radio" name="payment" value="bank-transfer" checked={payment === "bank-transfer"} onChange={() => setPayment("bank-transfer")} className="mt-1 accent-[#1B3B2B]" />
              <span>
                <span className="block text-sm font-semibold text-charcoal">Bank Transfer</span>
                <span className="block text-xs text-charcoal/60 mt-0.5">
                  Prepay to a bank account and get <span className="font-semibold text-bottle">5% off</span>.
                </span>
                {payment === "bank-transfer" && (
                  <span className="mt-3 block rounded-md bg-sand/80 border border-brass/30 p-3 text-xs text-charcoal/70 leading-relaxed">
                    <span className="font-semibold text-charcoal block mb-1">Transfer details</span>
                    Bank: Meezan Bank · A/C Title: Soot &amp; Co. — the full IBAN is
                    shared on WhatsApp once you place the order.
                  </span>
                )}
              </span>
              <CreditCard className="ml-auto h-5 w-5 text-bottle shrink-0" aria-hidden="true" />
            </label>

            <label
              className={`flex cursor-pointer items-start gap-3 rounded-lg border p-4 transition-colors ${
                payment === "easypaisa" ? "border-bottle bg-bottle/5" : "border-brass/40 hover:border-bottle/50"
              }`}
            >
              <input type="radio" name="payment" value="easypaisa" checked={payment === "easypaisa"} onChange={() => setPayment("easypaisa")} className="mt-1 accent-[#1B3B2B]" />
              <span>
                <span className="block text-sm font-semibold text-charcoal">Easypaisa</span>
                <span className="block text-xs text-charcoal/60 mt-0.5">
                  Send to our Easypaisa mobile wallet and get <span className="font-semibold text-bottle">5% off</span>.
                </span>
                {payment === "easypaisa" && (
                  <span className="mt-3 block rounded-md bg-sand/80 border border-brass/30 p-3 text-xs text-charcoal/70 leading-relaxed">
                    <span className="font-semibold text-charcoal block mb-1">Easypaisa wallet</span>
                    Send to <span className="font-semibold">0333-4137679</span> (A/C Title:
                    Soot &amp; Co.) and share the transaction ID on WhatsApp to confirm.
                  </span>
                )}
              </span>
              <CreditCard className="ml-auto h-5 w-5 text-bottle shrink-0" aria-hidden="true" />
            </label>

            <label
              className={`flex cursor-pointer items-start gap-3 rounded-lg border p-4 transition-colors ${
                payment === "jazzcash" ? "border-bottle bg-bottle/5" : "border-brass/40 hover:border-bottle/50"
              }`}
            >
              <input type="radio" name="payment" value="jazzcash" checked={payment === "jazzcash"} onChange={() => setPayment("jazzcash")} className="mt-1 accent-[#1B3B2B]" />
              <span>
                <span className="block text-sm font-semibold text-charcoal">JazzCash</span>
                <span className="block text-xs text-charcoal/60 mt-0.5">
                  Send to our JazzCash mobile wallet and get <span className="font-semibold text-bottle">5% off</span>.
                </span>
                {payment === "jazzcash" && (
                  <span className="mt-3 block rounded-md bg-sand/80 border border-brass/30 p-3 text-xs text-charcoal/70 leading-relaxed">
                    <span className="font-semibold text-charcoal block mb-1">JazzCash wallet</span>
                    Send to <span className="font-semibold">0333-4137679</span> (A/C Title:
                    Soot &amp; Co.) and share the transaction ID on WhatsApp to confirm.
                  </span>
                )}
              </span>
              <CreditCard className="ml-auto h-5 w-5 text-bottle shrink-0" aria-hidden="true" />
            </label>
          </div>
        </section>
      </div>

      {/* Right: order summary */}
      <aside className="lg:col-span-2">
        <div className="rounded-lg border border-brass/30 bg-sand/50 p-6 lg:sticky lg:top-24">
          <h2 className="font-serif text-2xl text-charcoal mb-5">Order Summary</h2>
          <ul className="space-y-3 max-h-64 overflow-y-auto pr-1">
            {items.map((item) => {
              const unavailable = item.sku === unavailableSku;
              return (
                <li
                  key={item.key}
                  className={`-mx-2 flex items-center gap-3 rounded-md px-2 py-1 text-sm ${
                    unavailable ? "bg-red-50 ring-1 ring-red-200" : ""
                  }`}
                >
                  <span
                    className={`h-10 w-8 shrink-0 rounded border border-brass/30 ${
                      unavailable ? "opacity-50" : ""
                    }`}
                    style={{ backgroundColor: item.variantHex }}
                    aria-hidden="true"
                  />
                  <span className="flex-1 min-w-0">
                    <span className="block text-charcoal truncate">{item.name}</span>
                    <span className="block text-xs text-charcoal/55">
                      {item.variantColor} · {item.size} × {item.quantity}
                    </span>
                    {unavailable && (
                      <button
                        type="button"
                        onClick={() => removeBySku(item.sku)}
                        className="mt-1 text-[11px] font-medium text-red-700 underline underline-offset-2 hover:text-red-900"
                      >
                        No longer available — Remove
                      </button>
                    )}
                  </span>
                  <span
                    className={`font-medium shrink-0 ${
                      unavailable ? "text-charcoal/50 line-through" : "text-charcoal"
                    }`}
                  >
                    {formatPKR(item.unitPrice * item.quantity)}
                  </span>
                </li>
              );
            })}
          </ul>

          <dl className="mt-5 space-y-2.5 border-t border-brass/30 pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-charcoal/70">Subtotal</dt>
              <dd className="font-medium text-charcoal">{formatPKR(subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-charcoal/70">Shipping</dt>
              <dd className={`font-medium ${shipping === 0 ? "text-bottle" : "text-charcoal"}`}>
                {shipping === 0 ? "Free" : formatPKR(shipping)}
              </dd>
            </div>
            {discount > 0 && (
              <div className="flex justify-between">
                <dt className="text-bottle">Prepaid Discount (5%)</dt>
                <dd className="font-medium text-bottle">−{formatPKR(discount)}</dd>
              </div>
            )}
            <div className="flex justify-between border-t border-brass/30 pt-3">
              <dt className="font-serif text-lg text-charcoal">Total</dt>
              <dd className="font-serif text-xl text-bottle">{formatPKR(total)}</dd>
            </div>
          </dl>

          {submitError && (
            <p className="mt-4 rounded-md bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
              {submitError}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="mt-5 flex w-full items-center justify-center gap-2 bg-charcoal text-kora py-4 rounded-md font-semibold tracking-wide hover:bg-charcoal/90 transition-colors disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Placing Order…
              </>
            ) : (
              `Place Order · ${formatPKR(total)}`
            )}
          </button>
          <p className="mt-3 text-center text-[11px] text-charcoal/50">
            By placing this order you agree to our delivery &amp; exchange policy.
          </p>
          {hydrated && (
            <button
              type="button"
              onClick={clearDraft}
              className="mt-2 w-full text-center text-[11px] text-charcoal/45 underline underline-offset-2 hover:text-charcoal/70 transition-colors"
            >
              Clear saved info
            </button>
          )}
        </div>
      </aside>
    </form>
  );
}
