"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  List,
  useDynamicRowHeight,
  useListRef,
  type RowComponentProps,
} from "react-window";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Download,
  Eye,
  History,
  Inbox,
  Loader2,
  LogOut,
  MessageCircle,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Boxes,
  Trash2,
  UserPlus,
  X,
} from "lucide-react";
import { FULFILLMENT_STATUSES } from "@/lib/validation";
import { LINKS } from "@/lib/constants";
import {
  ProductFormModal,
  type AdminProductRecord,
} from "@/components/ProductFormModal";

type Tab = "orders" | "inventory" | "waitlist";
type OrderStatus = (typeof FULFILLMENT_STATUSES)[number];

interface AdminOrder {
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

interface AdminProductVariant {
  sku: string;
  colorName: string;
  colorHex: string;
  size: string;
  stock: number;
}

interface AdminWaitlistEntry {
  _id: string;
  name?: string;
  contact: string;
  source?: string;
  createdAt: string;
}

interface AdminProduct {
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

type ProductFormState =
  | { mode: "closed" }
  | { mode: "create" }
  | { mode: "edit"; product: AdminProduct };

interface ApiEnvelope<T> {
  success: boolean;
  data?: T;
  error?: string;
}

const STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING: "Pending",
  CONFIRMED: "Confirmed",
  PACKED: "Packed",
  DISPATCHED: "Dispatched",
  DELIVERED: "Delivered",
  RTO_RETURNED: "RTO Returned",
  CANCELLED: "Cancelled",
};

const COURIERS = ["PostEx", "TCS", "Leopards", "Trax"];
const STATUS_FILTERS = ["ALL", ...FULFILLMENT_STATUSES] as const;

/**
 * Lists shorter than this render with the original markup — virtualization
 * only pays off (and changes DOM semantics) once rows get long.
 */
const ADMIN_VIRTUALIZE_THRESHOLD = 30;

/**
 * Column tracks shared by the virtualized orders header and rows; mirrors the
 * proportions of the original auto-layout table (min-w-[980px]).
 */
const ORDER_GRID_COLS =
  "grid-cols-[2.75rem_minmax(7rem,1.1fr)_minmax(7rem,1.05fr)_minmax(9rem,1.5fr)_minmax(5rem,0.7fr)_minmax(6rem,0.9fr)_minmax(6rem,0.95fr)_minmax(4.5rem,0.7fr)_minmax(8rem,1fr)]";

const WAITLIST_GRID_COLS =
  "grid-cols-[minmax(8rem,1.2fr)_minmax(8rem,1fr)_minmax(10rem,1.6fr)_minmax(6.5rem,0.8fr)_4rem]";

function money(value: number): string {
  return `PKR ${value.toLocaleString("en-PK")}`;
}

function statusTone(status: OrderStatus): string {
  switch (status) {
    case "DELIVERED":
      return "border-emerald-700/20 bg-emerald-50 text-emerald-800";
    case "DISPATCHED":
      return "border-sky-700/20 bg-sky-50 text-sky-800";
    case "PACKED":
      return "border-bottle/20 bg-bottle/10 text-bottle";
    case "CONFIRMED":
      return "border-brass/40 bg-brass/15 text-[#6f5a35]";
    case "CANCELLED":
    case "RTO_RETURNED":
      return "border-red-700/20 bg-red-50 text-red-800";
    default:
      return "border-charcoal/15 bg-charcoal/5 text-charcoal/70";
  }
}

function stockBadge(stock: number): { label: string; className: string } {
  if (stock === 0) {
    return { label: "Out of Stock", className: "border-red-800/20 bg-red-50 text-red-800" };
  }
  if (stock <= 3) {
    return { label: "Low Stock", className: "border-amber-700/25 bg-amber-50 text-amber-900" };
  }
  return { label: "In Stock", className: "border-emerald-700/20 bg-emerald-50 text-emerald-800" };
}

function normalizePhone(phone: string): string {
  return phone.replace(/\D/g, "");
}

/** Split a waitlist contact into its phone or email column value. */
function splitWaitlistContact(contact: string): { phone: string; email: string } {
  return contact.includes("@")
    ? { phone: "", email: contact }
    : { phone: contact, email: "" };
}

/** Render a stored +92XXXXXXXXXX phone as 03XX-XXXXXXX. */
function formatWaitlistPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  const national =
    digits.startsWith("92") && digits.length === 12
      ? `0${digits.slice(2)}`
      : digits.startsWith("3") && digits.length === 10
        ? `0${digits}`
        : digits;
  return /^03\d{9}$/.test(national)
    ? `${national.slice(0, 4)}-${national.slice(4)}`
    : phone;
}

/** wa.me link for phone signups; null for email contacts. */
function waitlistWhatsappHref(contact: string): string | null {
  if (contact.includes("@")) return null;
  const digits = contact.replace(/\D/g, "");
  return digits ? `https://wa.me/${digits}` : null;
}

const DAY_MS = 24 * 60 * 60 * 1000;

function whatsappConfirmHref(order: AdminOrder): string {
  const base = LINKS.whatsapp.split("?")[0];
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
  return `${base}?text=${encodeURIComponent(message)}`;
}

async function readApi<T>(res: Response): Promise<T> {
  const json = (await res.json().catch(() => null)) as ApiEnvelope<T> | null;
  if (!res.ok || !json?.success || json.data === undefined) {
    throw new Error(json?.error ?? "Request failed.");
  }
  return json.data;
}

function OrderEditor({ order, onSaved, onError }: { order: AdminOrder; onSaved: (order: AdminOrder) => void; onError: (message: string) => void }) {
  const [status, setStatus] = useState<OrderStatus>(order.fulfillment.status);
  const [courier, setCourier] = useState(order.fulfillment.courier ?? "");
  const [trackingNumber, setTrackingNumber] = useState(order.fulfillment.trackingNumber ?? "");
  const [isPaid, setIsPaid] = useState(order.payment.isPaid);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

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
        <label className="text-xs font-bold uppercase tracking-[0.14em] text-charcoal/55">Fulfillment</label>
        <div className="grid gap-2 sm:grid-cols-2">
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value as OrderStatus)}
            className="border border-brass/60 bg-kora px-3 py-2 text-sm text-charcoal outline-none focus:border-bottle"
          >
            {FULFILLMENT_STATUSES.map((item) => (
              <option key={item} value={item}>{STATUS_LABELS[item]}</option>
            ))}
          </select>
          <select
            value={courier}
            onChange={(event) => setCourier(event.target.value)}
            className="border border-brass/60 bg-kora px-3 py-2 text-sm text-charcoal outline-none focus:border-bottle"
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
          className="w-full border border-brass/60 bg-kora px-3 py-2 text-sm text-charcoal outline-none placeholder:text-charcoal/35 focus:border-bottle"
        />
        <input
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder="Status note (optional)"
          className="w-full border border-brass/60 bg-kora px-3 py-2 text-sm text-charcoal outline-none placeholder:text-charcoal/35 focus:border-bottle"
        />
      </div>
      <div className="space-y-2">
        <label className="text-xs font-bold uppercase tracking-[0.14em] text-charcoal/55">Payment</label>
        <label className="flex items-center gap-3 border border-brass/50 bg-kora px-3 py-2 text-sm text-charcoal">
          <input
            type="checkbox"
            checked={isPaid}
            onChange={(event) => setIsPaid(event.target.checked)}
            className="h-4 w-4 accent-[#1B3B2B]"
          />
          Mark {order.payment.method} as paid
        </label>
        <div className="text-xs leading-5 text-charcoal/55">
          {order.payment.method === "COD" ? "Cash on delivery" : "Manual payment verification"} · Total {money(order.payment.totalPkr)}
        </div>
      </div>
      <div className="space-y-2 text-sm text-charcoal/70">
        <div className="text-xs font-bold uppercase tracking-[0.14em] text-charcoal/55">Customer</div>
        <div>{order.customer.name}</div>
        <div>{order.customer.phone}</div>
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

export function AdminDashboard({ authenticated = false }: { authenticated?: boolean }) {
  const [activeTab, setActiveTab] = useState<Tab>("orders");
  const [loading, setLoading] = useState(authenticated);
  const [error, setError] = useState("");
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [waitlist, setWaitlist] = useState<AdminWaitlistEntry[]>([]);
  const [waitlistTotal, setWaitlistTotal] = useState(0);
  const [waitlistSearch, setWaitlistSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<(typeof STATUS_FILTERS)[number]>("ALL");
  const [search, setSearch] = useState("");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  const [drawerOrderId, setDrawerOrderId] = useState<string | null>(null);
  const [bulkStatus, setBulkStatus] = useState<OrderStatus>("CONFIRMED");
  const [bulkLoading, setBulkLoading] = useState(false);
  const [toast, setToast] = useState("");
  const [revalidating, setRevalidating] = useState(false);
  const [stockDrafts, setStockDrafts] = useState<Record<string, string>>({});
  const [productSearch, setProductSearch] = useState("");
  const [expandedProducts, setExpandedProducts] = useState<Set<string>>(new Set());
  const [productForm, setProductForm] = useState<ProductFormState>({ mode: "closed" });
  const [deletingProductId, setDeletingProductId] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 3200);
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [orderData, productData, waitlistData] = await Promise.all([
        readApi<{ orders: AdminOrder[] }>(await fetch("/api/admin/orders?limit=500")),
        readApi<{ products: AdminProduct[] }>(await fetch("/api/admin/products")),
        readApi<{ entries: AdminWaitlistEntry[]; total: number }>(
          await fetch("/api/admin/waitlist?limit=2000")
        ),
      ]);
      setOrders(orderData.orders);
      setProducts(productData.products);
      setWaitlist(waitlistData.entries);
      setWaitlistTotal(waitlistData.total);
      setSelectedIds(new Set());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load admin data.");
      setOrders([]);
      setProducts([]);
      setWaitlist([]);
      setWaitlistTotal(0);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authenticated) void loadData();
  }, [authenticated, loadData]);

  const filteredOrders = useMemo(() => {
    const query = search.trim().toLowerCase();
    return orders.filter((order) => {
      const matchesStatus = statusFilter === "ALL" || order.fulfillment.status === statusFilter;
      const matchesSearch =
        !query ||
        order.orderNumber.toLowerCase().includes(query) ||
        order.customer.phone.toLowerCase().includes(query) ||
        order.customer.name.toLowerCase().includes(query);
      return matchesStatus && matchesSearch;
    });
  }, [orders, search, statusFilter]);

  const counts = useMemo(() => {
    const result: Record<string, number> = { ALL: orders.length };
    for (const status of FULFILLMENT_STATUSES) result[status] = 0;
    for (const order of orders) result[order.fulfillment.status] += 1;
    return result;
  }, [orders]);

  const orderKpis = useMemo(() => {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayMs = todayStart.getTime();
    let todaysOrders = 0;
    let pendingCodPkr = 0;
    let unverifiedPrepaid = 0;
    for (const order of orders) {
      if (new Date(order.createdAt).getTime() >= todayMs) todaysOrders += 1;
      if (
        order.payment.method === "COD" &&
        (order.fulfillment.status === "PENDING" || order.fulfillment.status === "CONFIRMED")
      ) {
        pendingCodPkr += order.payment.totalPkr;
      }
      if (order.payment.method !== "COD" && !order.payment.isPaid) unverifiedPrepaid += 1;
    }
    return { todaysOrders, pendingCodPkr, unverifiedPrepaid };
  }, [orders]);

  const repeatOrderIds = useMemo(() => {
    const flagged = new Set<string>();
    const byPhone = new Map<string, AdminOrder[]>();
    for (const order of orders) {
      const phone = normalizePhone(order.customer.phone);
      if (!phone) continue;
      const list = byPhone.get(phone) ?? [];
      list.push(order);
      byPhone.set(phone, list);
    }
    for (const group of byPhone.values()) {
      if (group.length < 2) continue;
      const times = group.map((order) => new Date(order.createdAt).getTime());
      group.forEach((order, index) => {
        const hasNeighbor = times.some(
          (time, otherIndex) => otherIndex !== index && Math.abs(time - times[index]) <= DAY_MS
        );
        if (hasNeighbor) flagged.add(order._id);
      });
    }
    return flagged;
  }, [orders]);

  const drawerOrder = useMemo(
    () => orders.find((order) => order._id === drawerOrderId) ?? null,
    [orders, drawerOrderId]
  );

  useEffect(() => {
    if (!drawerOrderId) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setDrawerOrderId(null);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [drawerOrderId]);

  const filteredWaitlist = useMemo(() => {
    const query = waitlistSearch.trim().toLowerCase();
    if (!query) return waitlist;
    return waitlist.filter((entry) =>
      [entry.name ?? "", entry.contact].join(" ").toLowerCase().includes(query)
    );
  }, [waitlist, waitlistSearch]);

  const waitlistWhatsappCount = useMemo(
    () => waitlist.filter((entry) => !entry.contact.includes("@")).length,
    [waitlist]
  );

  const filteredProducts = useMemo(() => {
    const query = productSearch.trim().toLowerCase();
    if (!query) return products;
    return products.filter((product) =>
      [product.name, product.slug, product.category, ...product.variants.flatMap((variant) => [variant.sku, variant.colorName, variant.size])]
        .join(" ")
        .toLowerCase()
        .includes(query)
    );
  }, [products, productSearch]);

  const toggleOrder = useCallback((id: string) => {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const toggleOrderExpanded = useCallback((id: string) => {
    setExpandedOrderId((current) => (current === id ? null : id));
  }, []);

  const handleOrderSaved = useCallback(
    (updated: AdminOrder) => {
      setOrders((current) =>
        current.map((item) => (item._id === updated._id ? updated : item))
      );
      showToast(`${updated.orderNumber} updated.`);
    },
    [showToast]
  );

  const editProduct = useCallback((product: AdminProduct) => {
    setProductForm({ mode: "edit", product });
  }, []);

  const updateStockDraft = useCallback((key: string, value: string) => {
    setStockDrafts((current) => ({ ...current, [key]: value }));
  }, []);

  function toggleAllVisible() {
    setSelectedIds((current) => {
      const visibleIds = filteredOrders.map((order) => order._id);
      const allSelected = visibleIds.every((id) => current.has(id));
      const next = new Set(current);
      if (allSelected) visibleIds.forEach((id) => next.delete(id));
      else visibleIds.forEach((id) => next.add(id));
      return next;
    });
  }

  async function bulkUpdate() {
    if (selectedIds.size === 0) return;
    setBulkLoading(true);
    try {
      const res = await fetch("/api/admin/orders/bulk", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderIds: Array.from(selectedIds), status: bulkStatus }),
      });
      await readApi<{ matched: number; modified: number }>(res);
      setOrders((current) =>
        current.map((order) =>
          selectedIds.has(order._id)
            ? { ...order, fulfillment: { ...order.fulfillment, status: bulkStatus } }
            : order
        )
      );
      setSelectedIds(new Set());
      showToast(`Updated ${selectedIds.size} order${selectedIds.size === 1 ? "" : "s"} to ${STATUS_LABELS[bulkStatus]}.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Bulk update failed.");
    } finally {
      setBulkLoading(false);
    }
  }

  async function exportCsv() {
    try {
      const params = new URLSearchParams();
      if (selectedIds.size > 0) params.set("ids", Array.from(selectedIds).join(","));
      if (statusFilter !== "ALL") params.set("status", statusFilter);
      if (search.trim()) params.set("search", search.trim());
      const res = await fetch(`/api/admin/orders/export?${params.toString()}`);
      if (!res.ok) {
        const json = (await res.json().catch(() => null)) as ApiEnvelope<unknown> | null;
        throw new Error(json?.error ?? "CSV export failed.");
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `soot-co-orders-${new Date().toISOString().slice(0, 10)}.csv`;
      link.click();
      URL.revokeObjectURL(url);
      showToast("Courier CSV downloaded.");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "CSV export failed.");
    }
  }

  async function exportWaitlistCsv() {
    try {
      const params = new URLSearchParams();
      if (waitlistSearch.trim()) params.set("search", waitlistSearch.trim());
      const res = await fetch(`/api/admin/waitlist/export?${params.toString()}`);
      if (!res.ok) {
        const json = (await res.json().catch(() => null)) as ApiEnvelope<unknown> | null;
        throw new Error(json?.error ?? "CSV export failed.");
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `soot-co-waitlist-${new Date().toISOString().slice(0, 10)}.csv`;
      link.click();
      URL.revokeObjectURL(url);
      showToast("Waitlist CSV downloaded.");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "CSV export failed.");
    }
  }

  async function revalidateStorefront() {
    setRevalidating(true);
    try {
      const res = await fetch("/api/admin/revalidate", { method: "POST" });
      await readApi<{ revalidated: boolean }>(res);
      showToast("Storefront cache refreshed.");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Cache refresh failed.");
    } finally {
      setRevalidating(false);
    }
  }

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    window.location.href = "/admin/login";
  }

  const toggleProductExpanded = useCallback((id: string) => {
    setExpandedProducts((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const saveStock = useCallback(async (product: AdminProduct, variant: AdminProductVariant) => {
    const draft = stockDrafts[`${product._id}:${variant.sku}`] ?? String(variant.stock);
    const stock = Number(draft);
    if (!Number.isInteger(stock) || stock < 0) {
      showToast("Stock must be a whole number of 0 or more.");
      return;
    }
    try {
      const res = await fetch(`/api/admin/products/${product._id}/stock`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sku: variant.sku, stock }),
      });
      const data = await readApi<{ variant: AdminProductVariant }>(res);
      setProducts((current) =>
        current.map((item) =>
          item._id === product._id
            ? {
                ...item,
                variants: item.variants.map((entry) =>
                  entry.sku === variant.sku ? data.variant : entry
                ),
              }
            : item
        )
      );
      setStockDrafts((current) => ({ ...current, [`${product._id}:${variant.sku}`]: String(data.variant.stock) }));
      showToast(`${variant.colorName} ${variant.size} stock updated.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Unable to update stock.");
    }
  }, [showToast, stockDrafts]);

  async function refreshProducts() {
    const data = await readApi<{ products: AdminProduct[] }>(await fetch("/api/admin/products"));
    setProducts(data.products);
  }

  function upsertProduct(saved: AdminProductRecord) {
    const product = saved as unknown as AdminProduct;
    setProducts((current) => {
      const index = current.findIndex((item) => item._id === product._id);
      if (index === -1) return [...current, product];
      const next = [...current];
      next[index] = product;
      return next;
    });
  }

  const toggleProductActive = useCallback(async (product: AdminProduct) => {
    const nextActive = !product.isActive;
    try {
      const res = await fetch(`/api/admin/products/${product._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: nextActive }),
      });
      const data = await readApi<{ product: AdminProduct }>(res);
      upsertProduct(data.product);
      showToast(`${product.name} ${nextActive ? "activated" : "deactivated"}.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Unable to update product.");
    }
  }, [showToast]);

  const deleteProduct = useCallback(async (product: AdminProduct) => {
    const confirmed = window.confirm(
      `Deactivate "${product.name}"?\n\nThe product will be hidden from the storefront, but past orders keep their records. You can reactivate it later from Edit.`
    );
    if (!confirmed) return;

    setDeletingProductId(product._id);
    try {
      const res = await fetch(`/api/admin/products/${product._id}`, { method: "DELETE" });
      await readApi<{ product: AdminProduct }>(res);
      setProducts((current) =>
        current.map((item) => (item._id === product._id ? { ...item, isActive: false } : item))
      );
      showToast(`${product.name} deactivated.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Unable to delete product.");
    } finally {
      setDeletingProductId(null);
    }
  }, [showToast]);

  if (!authenticated) {
    return (
      <div className="flex-1 bg-kora px-4 py-16 sm:py-24">
        <section className="mx-auto max-w-lg border border-brass/50 bg-white/60 p-8 text-center shadow-[0_18px_50px_rgba(27,59,43,0.08)]">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-bottle/10 text-bottle">
            <Package className="h-6 w-6" />
          </div>
          <h1 className="mt-5 font-serif text-3xl text-bottle">Admin sign-in required</h1>
          <p className="mt-3 text-sm leading-6 text-charcoal/65">
            This operations dashboard is private. Sign in with the admin key to manage orders and inventory.
          </p>
          <a
            href="/admin/login"
            className="mt-7 inline-flex bg-bottle px-5 py-3 text-xs font-bold uppercase tracking-[0.16em] text-kora transition hover:bg-charcoal"
          >
            Go to Admin Login
          </a>
        </section>
      </div>
    );
  }

  const lowStockCount = products.reduce(
    (sum, product) => sum + product.variants.filter((variant) => variant.stock <= 3).length,
    0
  );

  return (
    <div className="min-h-screen bg-kora">
      <header className="border-b border-brass/40 bg-kora/95 backdrop-blur">
        <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.24em] text-brass">Soot &amp; Co.</p>
              <h1 className="mt-1 font-serif text-3xl text-bottle sm:text-4xl">Operations Dashboard</h1>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={revalidateStorefront}
                disabled={revalidating || loading}
                className="inline-flex items-center gap-2 border border-bottle/30 bg-white/70 px-3 py-2 text-xs font-bold uppercase tracking-[0.14em] text-bottle transition hover:bg-bottle hover:text-kora disabled:opacity-60"
              >
                {revalidating ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
                Refresh Storefront Cache
              </button>
              <button
                type="button"
                onClick={logout}
                className="inline-flex items-center gap-2 border border-charcoal/20 bg-white/70 px-3 py-2 text-xs font-bold uppercase tracking-[0.14em] text-charcoal transition hover:border-red-800/30 hover:text-red-800"
              >
                <LogOut className="h-4 w-4" />
                Logout
              </button>
            </div>
          </div>
          <nav className="mt-6 flex gap-2 overflow-x-auto" aria-label="Admin sections">
            {([
              ["orders", "Orders", Package],
              ["inventory", "Inventory", Boxes],
              ["waitlist", "Waitlist", UserPlus],
            ] as const).map(([key, label, Icon]) => (
              <button
                key={key}
                type="button"
                onClick={() => setActiveTab(key)}
                className={`inline-flex items-center gap-2 whitespace-nowrap border px-4 py-2 text-xs font-bold uppercase tracking-[0.16em] transition ${
                  activeTab === key
                    ? "border-bottle bg-bottle text-kora"
                    : "border-brass/50 bg-white/60 text-charcoal/70 hover:border-bottle hover:text-bottle"
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
                {key === "inventory" && lowStockCount > 0 && (
                  <span className="rounded-full bg-amber-200 px-2 py-0.5 text-[10px] text-amber-950">{lowStockCount}</span>
                )}
                {key === "waitlist" && (
                  <span className="rounded-full bg-sand px-2 py-0.5 text-[10px] tabular-nums text-bottle">{waitlistTotal}</span>
                )}
              </button>
            ))}
          </nav>
        </div>
      </header>

      {toast && (
        <div className="fixed right-4 top-4 z-50 flex max-w-sm items-start gap-3 border border-bottle/30 bg-bottle px-4 py-3 text-sm text-kora shadow-xl">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brass" />
          <span>{toast}</span>
          <button type="button" onClick={() => setToast("")} aria-label="Dismiss notification">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {error && (
          <div className="mb-5 border border-red-800/25 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</div>
        )}
        {loading ? (
          <div className="flex min-h-[320px] items-center justify-center border border-brass/40 bg-white/60">
            <Loader2 className="h-8 w-8 animate-spin text-bottle" />
          </div>
        ) : activeTab === "orders" ? (
          <div className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <KpiCard label="Today's Orders" value={String(orderKpis.todaysOrders)} hint="Placed since midnight" accent="bottle" />
              <KpiCard label="Pending COD" value={money(orderKpis.pendingCodPkr)} hint="PENDING + CONFIRMED totals" accent="brass" />
              <KpiCard
                label="Unverified Prepaid"
                value={String(orderKpis.unverifiedPrepaid)}
                hint="Bank / wallet payments awaiting check"
                accent={orderKpis.unverifiedPrepaid > 0 ? "amber" : "bottle"}
              />
              <KpiCard
                label="Low Stock SKUs"
                value={String(lowStockCount)}
                hint="Variants at 3 units or fewer"
                accent={lowStockCount > 0 ? "amber" : "bottle"}
              />
            </div>
            <div className="flex flex-col gap-4 border border-brass/40 bg-white/70 p-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-wrap gap-2">
                {STATUS_FILTERS.map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setStatusFilter(status)}
                    className={`border px-3 py-1.5 text-xs font-bold uppercase tracking-[0.12em] transition ${
                      statusFilter === status
                        ? "border-bottle bg-bottle text-kora"
                        : "border-brass/50 bg-kora text-charcoal/70 hover:border-bottle hover:text-bottle"
                    }`}
                  >
                    {status === "ALL" ? "All" : STATUS_LABELS[status]}
                    <span className="ml-2 text-[10px] opacity-75">{counts[status] ?? 0}</span>
                  </button>
                ))}
              </div>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <label className="relative block">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal/40" />
                  <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search order ID or phone"
                    className="w-full border border-brass/60 bg-kora py-2 pl-9 pr-3 text-sm text-charcoal outline-none placeholder:text-charcoal/35 focus:border-bottle sm:w-72"
                  />
                </label>
                <button
                  type="button"
                  onClick={exportCsv}
                  className="inline-flex items-center justify-center gap-2 border border-bottle/30 bg-kora px-3 py-2 text-xs font-bold uppercase tracking-[0.14em] text-bottle transition hover:bg-bottle hover:text-kora"
                >
                  <Download className="h-4 w-4" />
                  Export CSV
                </button>
              </div>
            </div>

            {selectedIds.size > 0 && (
              <div className="flex flex-col gap-3 border border-bottle/30 bg-bottle/10 px-4 py-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="text-sm font-semibold text-bottle">{selectedIds.size} selected</div>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <select
                    value={bulkStatus}
                    onChange={(event) => setBulkStatus(event.target.value as OrderStatus)}
                    className="border border-bottle/40 bg-kora px-3 py-2 text-sm text-charcoal outline-none"
                  >
                    {FULFILLMENT_STATUSES.map((status) => (
                      <option key={status} value={status}>{STATUS_LABELS[status]}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={bulkUpdate}
                    disabled={bulkLoading}
                    className="inline-flex items-center justify-center gap-2 bg-bottle px-4 py-2 text-xs font-bold uppercase tracking-[0.14em] text-kora transition hover:bg-charcoal disabled:opacity-60"
                  >
                    {bulkLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                    Apply Status
                  </button>
                </div>
              </div>
            )}

            {filteredOrders.length >= ADMIN_VIRTUALIZE_THRESHOLD ? (
              <VirtualOrdersTable
                orders={filteredOrders}
                selectedIds={selectedIds}
                expandedOrderId={expandedOrderId}
                repeatOrderIds={repeatOrderIds}
                resetKey={`${statusFilter}:${search}`}
                onToggleSelect={toggleOrder}
                onToggleExpand={toggleOrderExpanded}
                onToggleAll={toggleAllVisible}
                onOpenDetails={setDrawerOrderId}
                onSaved={handleOrderSaved}
                onError={showToast}
              />
            ) : (
            <div className="overflow-x-auto border border-brass/40 bg-white/80">
              <table className="min-w-[980px] w-full text-left text-sm">
                <thead className="bg-sand/80 text-xs uppercase tracking-[0.14em] text-charcoal/55">
                  <tr>
                    <th className="px-4 py-3">
                      <input
                        type="checkbox"
                        checked={filteredOrders.length > 0 && filteredOrders.every((order) => selectedIds.has(order._id))}
                        onChange={toggleAllVisible}
                        className="h-4 w-4 accent-[#1B3B2B]"
                        aria-label="Select all visible orders"
                      />
                    </th>
                    <th className="px-4 py-3">Order</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Items</th>
                    <th className="px-4 py-3">Payment</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Courier</th>
                    <th className="px-4 py-3">Total</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-brass/20">
                  {filteredOrders.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="px-4 py-12 text-center text-charcoal/55">
                        <Inbox className="mx-auto mb-3 h-8 w-8 text-brass" />
                        No orders match this view.
                      </td>
                    </tr>
                  ) : (
                    filteredOrders.map((order) => (
                      <FragmentRow
                        key={order._id}
                        order={order}
                        selected={selectedIds.has(order._id)}
                        expanded={expandedOrderId === order._id}
                        isRepeat={repeatOrderIds.has(order._id)}
                        onToggleSelect={() => toggleOrder(order._id)}
                        onToggleExpand={() => toggleOrderExpanded(order._id)}
                        onOpenDetails={() => setDrawerOrderId(order._id)}
                        onSaved={handleOrderSaved}
                        onError={showToast}
                      />
                    ))
                  )}
                </tbody>
              </table>
            </div>
            )}
          </div>
        ) : activeTab === "waitlist" ? (
          <div className="space-y-5">
            <div className="flex flex-col gap-3 border border-brass/40 bg-white/70 p-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h2 className="font-serif text-2xl text-bottle">Early Access Waitlist</h2>
                <p className="mt-1 text-sm text-charcoal/60">
                  {waitlistTotal} signup{waitlistTotal === 1 ? "" : "s"} · {waitlistWhatsappCount} reachable on WhatsApp
                </p>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <label className="relative block">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal/40" />
                  <input
                    value={waitlistSearch}
                    onChange={(event) => setWaitlistSearch(event.target.value)}
                    placeholder="Search name, phone, or email"
                    className="w-full border border-brass/60 bg-kora py-2 pl-9 pr-3 text-sm text-charcoal outline-none placeholder:text-charcoal/35 focus:border-bottle sm:w-80"
                  />
                </label>
                <button
                  type="button"
                  onClick={exportWaitlistCsv}
                  className="inline-flex items-center justify-center gap-2 border border-bottle/30 bg-kora px-3 py-2 text-xs font-bold uppercase tracking-[0.14em] text-bottle transition hover:bg-bottle hover:text-kora"
                >
                  <Download className="h-4 w-4" />
                  Export CSV
                </button>
              </div>
            </div>

            {filteredWaitlist.length >= ADMIN_VIRTUALIZE_THRESHOLD ? (
              <VirtualWaitlistTable entries={filteredWaitlist} resetKey={waitlistSearch} />
            ) : (
            <div className="overflow-x-auto border border-brass/40 bg-white/80">
              <table className="min-w-[760px] w-full text-left text-sm">
                <thead className="bg-sand/80 text-xs uppercase tracking-[0.14em] text-charcoal/55">
                  <tr>
                    <th className="px-4 py-3">Name</th>
                    <th className="px-4 py-3">Phone</th>
                    <th className="px-4 py-3">Email</th>
                    <th className="px-4 py-3">Joined</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-brass/20">
                  {filteredWaitlist.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-12 text-center text-charcoal/55">
                        <Inbox className="mx-auto mb-3 h-8 w-8 text-brass" />
                        {waitlist.length === 0
                          ? "No signups yet — the early access list is empty."
                          : "No signups match this search."}
                      </td>
                    </tr>
                  ) : (
                    filteredWaitlist.map((entry) => {
                      const { phone, email } = splitWaitlistContact(entry.contact);
                      const waHref = waitlistWhatsappHref(entry.contact);
                      return (
                        <tr key={entry._id} className="hover:bg-sand/45">
                          <td className="px-4 py-3.5">
                            {entry.name ? (
                              <span className="font-medium text-charcoal">{entry.name}</span>
                            ) : (
                              <span className="text-charcoal/40">—</span>
                            )}
                          </td>
                          <td className="px-4 py-3.5">
                            {phone ? (
                              <span className="font-medium tabular-nums text-charcoal">
                                {formatWaitlistPhone(phone)}
                              </span>
                            ) : (
                              <span className="text-charcoal/40">—</span>
                            )}
                          </td>
                          <td className="px-4 py-3.5 text-charcoal/75">
                            {email || <span className="text-charcoal/40">—</span>}
                          </td>
                          <td className="px-4 py-3.5 text-charcoal/65">
                            {new Date(entry.createdAt).toLocaleDateString("en-PK", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}
                          </td>
                          <td className="px-4 py-3.5 text-right">
                            {waHref && (
                              <a
                                href={waHref}
                                target="_blank"
                                rel="noreferrer"
                                aria-label={`Message ${entry.name || formatWaitlistPhone(phone)} on WhatsApp`}
                                title="Message on WhatsApp"
                                className="inline-flex items-center justify-center border border-brass/50 p-2 text-charcoal transition hover:border-whatsapp hover:text-whatsapp"
                              >
                                <MessageCircle className="h-4 w-4" />
                              </a>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
            )}
          </div>
        ) : (
          <div className="space-y-5">
            <div className="flex flex-col gap-3 border border-brass/40 bg-white/70 p-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h2 className="font-serif text-2xl text-bottle">Inventory &amp; Stock Alerts</h2>
                <p className="mt-1 text-sm text-charcoal/60">
                  {products.length} products · {lowStockCount} variants need attention
                </p>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <button
                  type="button"
                  onClick={() => setProductForm({ mode: "create" })}
                  className="inline-flex items-center justify-center gap-2 bg-bottle px-4 py-2 text-xs font-bold uppercase tracking-[0.14em] text-kora transition hover:bg-charcoal"
                >
                  <Plus className="h-4 w-4" />
                  Add Product
                </button>
                <label className="relative block">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal/40" />
                  <input
                    value={productSearch}
                    onChange={(event) => setProductSearch(event.target.value)}
                    placeholder="Search product, SKU, color, size"
                    className="w-full border border-brass/60 bg-kora py-2 pl-9 pr-3 text-sm text-charcoal outline-none placeholder:text-charcoal/35 focus:border-bottle lg:w-96"
                  />
                </label>
              </div>
            </div>

            {filteredProducts.length >= ADMIN_VIRTUALIZE_THRESHOLD ? (
              <VirtualProductsList
                products={filteredProducts}
                expandedProducts={expandedProducts}
                deletingProductId={deletingProductId}
                stockDrafts={stockDrafts}
                resetKey={productSearch}
                onEdit={editProduct}
                onToggleExpanded={toggleProductExpanded}
                onToggleActive={toggleProductActive}
                onDelete={deleteProduct}
                onStockDraft={updateStockDraft}
                onSaveStock={saveStock}
              />
            ) : (
            <div className="space-y-4">
              {filteredProducts.map((product) => (
                <InventoryProductCard
                  key={product._id}
                  product={product}
                  expanded={expandedProducts.has(product._id)}
                  deleting={deletingProductId === product._id}
                  stockDrafts={stockDrafts}
                  onEdit={() => editProduct(product)}
                  onToggleExpanded={() => toggleProductExpanded(product._id)}
                  onToggleActive={() => toggleProductActive(product)}
                  onDelete={() => deleteProduct(product)}
                  onStockDraft={updateStockDraft}
                  onSaveStock={(variant) => saveStock(product, variant)}
                />
              ))}
              {filteredProducts.length === 0 && (
                <div className="border border-brass/40 bg-white/70 px-4 py-12 text-center text-charcoal/55">
                  No products match this inventory search.
                </div>
              )}
            </div>
            )}
          </div>
        )}
      </section>

      {drawerOrder && (
        <OrderDrawer order={drawerOrder} onClose={() => setDrawerOrderId(null)} />
      )}

      <ProductFormModal
        open={productForm.mode !== "closed"}
        product={productForm.mode === "edit" ? (productForm.product as unknown as AdminProductRecord) : null}
        onClose={() => setProductForm({ mode: "closed" })}
        onSaved={(saved) => {
          upsertProduct(saved);
          showToast(
            productForm.mode === "edit"
              ? `${saved.name} updated.`
              : `${saved.name} created and is now ${saved.isActive ? "live" : "inactive"}.`
          );
          void refreshProducts();
        }}
        onError={(message) => showToast(message)}
      />
    </div>
  );
}

function FragmentRow({
  order,
  selected,
  expanded,
  isRepeat,
  onToggleSelect,
  onToggleExpand,
  onOpenDetails,
  onSaved,
  onError,
}: {
  order: AdminOrder;
  selected: boolean;
  expanded: boolean;
  isRepeat: boolean;
  onToggleSelect: () => void;
  onToggleExpand: () => void;
  onOpenDetails: () => void;
  onSaved: (order: AdminOrder) => void;
  onError: (message: string) => void;
}) {
  return (
    <>
      <tr className="align-top hover:bg-sand/45">
        <td className="px-4 py-4">
          <input type="checkbox" checked={selected} onChange={onToggleSelect} className="mt-1 h-4 w-4 accent-[#1B3B2B]" aria-label={`Select ${order.orderNumber}`} />
        </td>
        <td className="px-4 py-4">
          <button
            type="button"
            onClick={onOpenDetails}
            className="font-semibold text-bottle underline decoration-brass/50 underline-offset-4 transition hover:text-charcoal"
          >
            {order.orderNumber}
          </button>
          <div className="mt-1 text-xs text-charcoal/50">{new Date(order.createdAt).toLocaleString("en-PK")}</div>
          {isRepeat && (
            <span className="mt-2 inline-flex items-center gap-1 border border-amber-700/30 bg-amber-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-amber-900">
              <AlertTriangle className="h-3 w-3" />
              Repeat (24h)
            </span>
          )}
        </td>
        <td className="px-4 py-4">
          <div className="font-medium text-charcoal">{order.customer.name}</div>
          <div className="mt-1 text-xs text-charcoal/55">{order.customer.phone}</div>
          <div className="mt-1 text-xs text-charcoal/45">{order.customer.city}</div>
        </td>
        <td className="max-w-[280px] px-4 py-4 text-charcoal/75">
          <div className="space-y-1">
            {order.items.slice(0, 2).map((item) => (
              <div key={`${item.sku}-${item.size}`} className="truncate text-xs">
                {item.qty}× {item.name} · {item.colorName} / {item.size}
              </div>
            ))}
            {order.items.length > 2 && <div className="text-xs text-charcoal/45">+{order.items.length - 2} more</div>}
          </div>
        </td>
        <td className="px-4 py-4">
          <div className="text-xs font-semibold uppercase tracking-[0.12em] text-charcoal/60">{order.payment.method}</div>
          <div className={`mt-1 text-xs font-bold ${order.payment.isPaid ? "text-emerald-700" : "text-amber-800"}`}>
            {order.payment.isPaid ? "Paid" : "Unpaid"}
          </div>
        </td>
        <td className="px-4 py-4">
          <span className={`inline-flex border px-2 py-1 text-[10px] font-bold uppercase tracking-[0.12em] ${statusTone(order.fulfillment.status)}`}>
            {STATUS_LABELS[order.fulfillment.status]}
          </span>
        </td>
        <td className="px-4 py-4 text-xs text-charcoal/65">
          <div>{order.fulfillment.courier || "—"}</div>
          <div className="mt-1 font-mono text-[11px] text-charcoal/45">{order.fulfillment.trackingNumber || "No tracking"}</div>
        </td>
        <td className="px-4 py-4 font-semibold text-charcoal">{money(order.payment.totalPkr)}</td>
        <td className="px-4 py-4 text-right">
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onOpenDetails}
              aria-label={`View details for ${order.orderNumber}`}
              title="Order details"
              className="inline-flex items-center justify-center border border-brass/50 p-2 text-charcoal transition hover:border-bottle hover:text-bottle"
            >
              <Eye className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onToggleExpand}
              className="inline-flex items-center gap-1 border border-brass/50 px-3 py-2 text-xs font-bold uppercase tracking-[0.12em] text-charcoal transition hover:border-bottle hover:text-bottle"
            >
              {expanded ? "Close" : "Manage"}
              <ChevronDown className={`h-4 w-4 transition ${expanded ? "rotate-180" : ""}`} />
            </button>
          </div>
        </td>
      </tr>
      {expanded && (
        <tr>
          <td colSpan={9} className="p-0">
            <OrderEditor order={order} onSaved={onSaved} onError={onError} />
          </td>
        </tr>
      )}
    </>
  );
}

function KpiCard({
  label,
  value,
  hint,
  accent,
}: {
  label: string;
  value: string;
  hint: string;
  accent: "bottle" | "brass" | "amber";
}) {
  const accentBar =
    accent === "amber"
      ? "bg-amber-600"
      : accent === "brass"
        ? "bg-brass"
        : "bg-bottle";
  return (
    <div className="relative overflow-hidden border border-brass/40 bg-white/80 p-4 pl-5">
      <span className={`absolute inset-y-0 left-0 w-1 ${accentBar}`} aria-hidden="true" />
      <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-charcoal/50">{label}</div>
      <div className="mt-1 font-serif text-2xl text-bottle sm:text-3xl">{value}</div>
      <div className="mt-1 text-xs text-charcoal/55">{hint}</div>
    </div>
  );
}

function OrderDrawer({ order, onClose }: { order: AdminOrder; onClose: () => void }) {
  const history = [...(order.statusHistory ?? [])].sort(
    (a, b) => new Date(a.at).getTime() - new Date(b.at).getTime()
  );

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
            <p className="mt-1 text-xs text-charcoal/55">Placed {new Date(order.createdAt).toLocaleString("en-PK")}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close order details"
            className="border border-brass/50 bg-kora p-2 text-charcoal transition hover:border-bottle hover:text-bottle"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
          <section>
            <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-charcoal/55">Customer &amp; Delivery</h3>
            <dl className="mt-3 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-[10px] font-bold uppercase tracking-[0.14em] text-charcoal/45">Name</dt>
                <dd className="mt-0.5 text-charcoal">{order.customer.name}</dd>
              </div>
              <div>
                <dt className="text-[10px] font-bold uppercase tracking-[0.14em] text-charcoal/45">Phone</dt>
                <dd className="mt-0.5 text-charcoal">{order.customer.phone}</dd>
              </div>
              {order.customer.email && (
                <div className="sm:col-span-2">
                  <dt className="text-[10px] font-bold uppercase tracking-[0.14em] text-charcoal/45">Email</dt>
                  <dd className="mt-0.5 text-charcoal">{order.customer.email}</dd>
                </div>
              )}
              <div>
                <dt className="text-[10px] font-bold uppercase tracking-[0.14em] text-charcoal/45">City</dt>
                <dd className="mt-0.5 text-charcoal">{order.customer.city}</dd>
              </div>
              <div>
                <dt className="text-[10px] font-bold uppercase tracking-[0.14em] text-charcoal/45">Courier</dt>
                <dd className="mt-0.5 text-charcoal">
                  {order.fulfillment.courier || "—"}
                  {order.fulfillment.trackingNumber && (
                    <span className="ml-2 font-mono text-xs text-charcoal/60">{order.fulfillment.trackingNumber}</span>
                  )}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-[10px] font-bold uppercase tracking-[0.14em] text-charcoal/45">Shipping Address</dt>
                <dd className="mt-0.5 leading-6 text-charcoal">{order.customer.address}</dd>
              </div>
              {order.customer.notes && (
                <div className="sm:col-span-2">
                  <dt className="text-[10px] font-bold uppercase tracking-[0.14em] text-charcoal/45">Customer Notes</dt>
                  <dd className="mt-0.5 leading-6 text-charcoal/75">{order.customer.notes}</dd>
                </div>
              )}
            </dl>
          </section>

          <section>
            <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-charcoal/55">Items</h3>
            <div className="mt-3 overflow-x-auto border border-brass/30">
              <table className="min-w-[420px] w-full text-left text-sm">
                <thead className="bg-sand/80 text-[10px] uppercase tracking-[0.14em] text-charcoal/55">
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
                      <td className="px-3 py-2.5 text-charcoal/70">
                        {item.colorName} · {item.size}
                      </td>
                      <td className="px-3 py-2.5 text-right text-charcoal/75">{item.qty}</td>
                      <td className="px-3 py-2.5 text-right text-charcoal/75">{money(item.pricePkr)}</td>
                      <td className="px-3 py-2.5 text-right font-semibold text-charcoal">{money(item.pricePkr * item.qty)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="border-t border-brass/40 bg-sand/50 text-sm">
                  <tr>
                    <td colSpan={4} className="px-3 py-2.5 text-right text-charcoal/60">
                      Subtotal {money(order.payment.subtotalPkr)}
                      {order.payment.discountPkr > 0 && ` · Discount −${money(order.payment.discountPkr)}`}
                      {order.payment.shippingPkr > 0 && ` · Shipping ${money(order.payment.shippingPkr)}`}
                    </td>
                    <td className="px-3 py-2.5 text-right font-bold text-bottle">{money(order.payment.totalPkr)}</td>
                  </tr>
                  <tr>
                    <td colSpan={5} className="px-3 pb-2.5 text-right text-xs font-semibold uppercase tracking-[0.12em] text-charcoal/55">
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
            <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-charcoal/55">
              <History className="h-4 w-4 text-brass" />
              Status History
            </h3>
            {history.length === 0 ? (
              <p className="mt-3 text-sm text-charcoal/55">No status updates recorded yet.</p>
            ) : (
              <ol className="mt-3 space-y-3 border-l-2 border-brass/40 pl-4">
                {history.map((entry, index) => (
                  <li key={`${entry.at}-${index}`} className="relative">
                    <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-kora bg-brass" aria-hidden="true" />
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`inline-flex border px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] ${statusTone(entry.status)}`}>
                        {STATUS_LABELS[entry.status]}
                      </span>
                      <span className="text-xs text-charcoal/50">{new Date(entry.at).toLocaleString("en-PK")}</span>
                    </div>
                    {entry.note && <p className="mt-1 text-sm leading-5 text-charcoal/70">{entry.note}</p>}
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>

        <div className="border-t border-brass/40 bg-white/70 px-5 py-4">
          <a
            href={whatsappConfirmHref(order)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex w-full items-center justify-center gap-2 bg-whatsapp px-4 py-3 text-xs font-bold uppercase tracking-[0.16em] text-white transition hover:opacity-90"
          >
            <MessageCircle className="h-4 w-4" />
            Confirm on WhatsApp
          </a>
        </div>
      </aside>
    </div>
  );
}

function InventoryProductCard({
  product,
  expanded,
  deleting,
  stockDrafts,
  onEdit,
  onToggleExpanded,
  onToggleActive,
  onDelete,
  onStockDraft,
  onSaveStock,
}: {
  product: AdminProduct;
  expanded: boolean;
  deleting: boolean;
  stockDrafts: Record<string, string>;
  onEdit: () => void;
  onToggleExpanded: () => void;
  onToggleActive: () => void;
  onDelete: () => void;
  onStockDraft: (key: string, value: string) => void;
  onSaveStock: (variant: AdminProductVariant) => void;
}) {
  const lowVariants = product.variants.filter((variant) => variant.stock <= 3).length;
  return (
    <article className="border border-brass/40 bg-white/85">
      <div className="flex flex-col gap-4 p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-serif text-xl text-bottle">{product.name}</h3>
            {!product.isActive && (
              <span className="border border-charcoal/20 bg-charcoal/5 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-charcoal/60">
                Inactive
              </span>
            )}
            {product.isFeatured && (
              <span className="border border-brass/50 bg-brass/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-[#6f5a35]">
                Featured
              </span>
            )}
            {lowVariants > 0 && (
              <span className="inline-flex items-center gap-1 border border-amber-700/25 bg-amber-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-amber-900">
                <AlertTriangle className="h-3 w-3" />
                {lowVariants} low
              </span>
            )}
          </div>
          <p className="mt-1 text-xs uppercase tracking-[0.14em] text-charcoal/50">
            {product.category.replace(/-/g, " ")} · {product.variants.length} variants · {money(product.pricePkr)}
            {typeof product.compareAtPricePkr === "number" && product.compareAtPricePkr > product.pricePkr && (
              <span className="ml-2 text-charcoal/40 line-through">{money(product.compareAtPricePkr)}</span>
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onEdit}
            className="inline-flex items-center gap-2 border border-bottle/30 bg-kora px-3 py-2 text-xs font-bold uppercase tracking-[0.14em] text-bottle transition hover:bg-bottle hover:text-kora"
          >
            <Pencil className="h-3.5 w-3.5" />
            Edit
          </button>
          <button
            type="button"
            onClick={onToggleExpanded}
            className="inline-flex items-center justify-center gap-2 border border-brass/60 bg-kora px-3 py-2 text-xs font-bold uppercase tracking-[0.14em] text-charcoal transition hover:border-bottle hover:text-bottle"
          >
            {expanded ? "Hide Variants" : "Edit Stock"}
            <ChevronDown className={`h-4 w-4 transition ${expanded ? "rotate-180" : ""}`} />
          </button>
          <button
            type="button"
            onClick={onToggleActive}
            className={`inline-flex items-center justify-center border px-3 py-2 text-xs font-bold uppercase tracking-[0.14em] transition ${
              product.isActive
                ? "border-amber-700/30 bg-amber-50 text-amber-900 hover:bg-amber-100"
                : "border-emerald-700/30 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
            }`}
          >
            {product.isActive ? "Deactivate" : "Activate"}
          </button>
          <button
            type="button"
            onClick={onDelete}
            disabled={deleting || !product.isActive}
            aria-label={`Delete ${product.name}`}
            title={product.isActive ? "Deactivate product" : "Already inactive"}
            className="inline-flex items-center justify-center border border-red-800/25 bg-kora p-2 text-red-800 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
          </button>
        </div>
      </div>
      {expanded && (
        <div className="overflow-x-auto border-t border-brass/30">
          <table className="min-w-[760px] w-full text-left text-sm">
            <thead className="bg-sand/80 text-xs uppercase tracking-[0.14em] text-charcoal/55">
              <tr>
                <th className="px-4 py-3">Variant</th>
                <th className="px-4 py-3">SKU</th>
                <th className="px-4 py-3">Size</th>
                <th className="px-4 py-3">Stock</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-brass/20">
              {product.variants.map((variant) => {
                const key = `${product._id}:${variant.sku}`;
                const badge = stockBadge(variant.stock);
                return (
                  <tr key={variant.sku} className={variant.stock === 0 ? "bg-red-50/60" : variant.stock <= 3 ? "bg-amber-50/50" : ""}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <span className="h-5 w-5 border border-charcoal/20" style={{ backgroundColor: variant.colorHex }} />
                        <span className="font-medium text-charcoal">{variant.colorName}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-charcoal/60">{variant.sku}</td>
                    <td className="px-4 py-3 text-charcoal/75">{variant.size}</td>
                    <td className="px-4 py-3">
                      <input
                        type="number"
                        min={0}
                        step={1}
                        value={stockDrafts[key] ?? String(variant.stock)}
                        onChange={(event) => onStockDraft(key, event.target.value)}
                        className="w-24 border border-brass/60 bg-kora px-3 py-2 text-sm text-charcoal outline-none focus:border-bottle"
                        aria-label={`Stock for ${variant.colorName} ${variant.size}`}
                      />
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex border px-2 py-1 text-[10px] font-bold uppercase tracking-[0.12em] ${badge.className}`}>
                        {badge.label}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => onSaveStock(variant)}
                        className="border border-bottle/30 bg-kora px-3 py-2 text-xs font-bold uppercase tracking-[0.12em] text-bottle transition hover:bg-bottle hover:text-kora"
                      >
                        Save
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </article>
  );
}

interface OrderRowData {
  orders: AdminOrder[];
  selectedIds: Set<string>;
  expandedOrderId: string | null;
  repeatOrderIds: Set<string>;
  onToggleSelect: (id: string) => void;
  onToggleExpand: (id: string) => void;
  onOpenDetails: (id: string) => void;
  onSaved: (order: AdminOrder) => void;
  onError: (message: string) => void;
}

function VirtualOrderRow({
  index,
  style,
  ariaAttributes,
  ...data
}: RowComponentProps<OrderRowData>) {
  const order = data.orders[index];
  if (!order) return null;
  const expanded = data.expandedOrderId === order._id;
  return (
    <div {...ariaAttributes} style={style} className="border-b border-brass/20 bg-white/80">
      <div className={`grid ${ORDER_GRID_COLS} hover:bg-sand/45`}>
        <div className="px-4 py-4">
          <input
            type="checkbox"
            checked={data.selectedIds.has(order._id)}
            onChange={() => data.onToggleSelect(order._id)}
            className="mt-1 h-4 w-4 accent-[#1B3B2B]"
            aria-label={`Select ${order.orderNumber}`}
          />
        </div>
        <div className="px-4 py-4">
          <button
            type="button"
            onClick={() => data.onOpenDetails(order._id)}
            className="font-semibold text-bottle underline decoration-brass/50 underline-offset-4 transition hover:text-charcoal"
          >
            {order.orderNumber}
          </button>
          <div className="mt-1 text-xs text-charcoal/50">{new Date(order.createdAt).toLocaleString("en-PK")}</div>
          {data.repeatOrderIds.has(order._id) && (
            <span className="mt-2 inline-flex items-center gap-1 border border-amber-700/30 bg-amber-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-amber-900">
              <AlertTriangle className="h-3 w-3" />
              Repeat (24h)
            </span>
          )}
        </div>
        <div className="px-4 py-4">
          <div className="font-medium text-charcoal">{order.customer.name}</div>
          <div className="mt-1 text-xs text-charcoal/55">{order.customer.phone}</div>
          <div className="mt-1 text-xs text-charcoal/45">{order.customer.city}</div>
        </div>
        <div className="min-w-0 px-4 py-4 text-charcoal/75">
          <div className="space-y-1">
            {order.items.slice(0, 2).map((item) => (
              <div key={`${item.sku}-${item.size}`} className="truncate text-xs">
                {item.qty}× {item.name} · {item.colorName} / {item.size}
              </div>
            ))}
            {order.items.length > 2 && <div className="text-xs text-charcoal/45">+{order.items.length - 2} more</div>}
          </div>
        </div>
        <div className="px-4 py-4">
          <div className="text-xs font-semibold uppercase tracking-[0.12em] text-charcoal/60">{order.payment.method}</div>
          <div className={`mt-1 text-xs font-bold ${order.payment.isPaid ? "text-emerald-700" : "text-amber-800"}`}>
            {order.payment.isPaid ? "Paid" : "Unpaid"}
          </div>
        </div>
        <div className="px-4 py-4">
          <span className={`inline-flex border px-2 py-1 text-[10px] font-bold uppercase tracking-[0.12em] ${statusTone(order.fulfillment.status)}`}>
            {STATUS_LABELS[order.fulfillment.status]}
          </span>
        </div>
        <div className="px-4 py-4 text-xs text-charcoal/65">
          <div>{order.fulfillment.courier || "—"}</div>
          <div className="mt-1 font-mono text-[11px] text-charcoal/45">{order.fulfillment.trackingNumber || "No tracking"}</div>
        </div>
        <div className="px-4 py-4 font-semibold text-charcoal">{money(order.payment.totalPkr)}</div>
        <div className="px-4 py-4 text-right">
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => data.onOpenDetails(order._id)}
              aria-label={`View details for ${order.orderNumber}`}
              title="Order details"
              className="inline-flex items-center justify-center border border-brass/50 p-2 text-charcoal transition hover:border-bottle hover:text-bottle"
            >
              <Eye className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => data.onToggleExpand(order._id)}
              className="inline-flex items-center gap-1 border border-brass/50 px-3 py-2 text-xs font-bold uppercase tracking-[0.12em] text-charcoal transition hover:border-bottle hover:text-bottle"
            >
              {expanded ? "Close" : "Manage"}
              <ChevronDown className={`h-4 w-4 transition ${expanded ? "rotate-180" : ""}`} />
            </button>
          </div>
        </div>
      </div>
      {expanded && <OrderEditor order={order} onSaved={data.onSaved} onError={data.onError} />}
    </div>
  );
}

function VirtualOrdersTable({
  resetKey,
  onToggleAll,
  ...rowData
}: OrderRowData & { resetKey: string; onToggleAll: () => void }) {
  const listRef = useListRef(null);
  const skipInitialScrollReset = useRef(true);
  const rowHeights = useDynamicRowHeight({
    defaultRowHeight: 112,
    initialRowHeights: rowData.orders.map((order) =>
      order._id === rowData.expandedOrderId ? 460 : 112
    ),
    key: resetKey,
  });

  useEffect(() => {
    if (skipInitialScrollReset.current) {
      skipInitialScrollReset.current = false;
      return;
    }
    listRef.current?.scrollToRow({ index: 0, align: "auto", behavior: "instant" });
  }, [resetKey, listRef]);

  const rowProps = useMemo<OrderRowData>(
    () => ({ ...rowData }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      rowData.orders,
      rowData.selectedIds,
      rowData.expandedOrderId,
      rowData.repeatOrderIds,
      rowData.onToggleSelect,
      rowData.onToggleExpand,
      rowData.onOpenDetails,
      rowData.onSaved,
      rowData.onError,
    ]
  );

  const rowKey = useCallback(
    (index: number, data: OrderRowData) => data.orders[index]?._id ?? index,
    []
  );

  return (
    <div className="border border-brass/40 bg-white/80">
      <div className="overflow-x-auto">
        <div className="min-w-[980px]">
          <div className={`grid ${ORDER_GRID_COLS} bg-sand/80 text-xs uppercase tracking-[0.14em] text-charcoal/55`}>
            <div className="px-4 py-3">
              <input
                type="checkbox"
                checked={rowData.orders.length > 0 && rowData.orders.every((order) => rowData.selectedIds.has(order._id))}
                onChange={onToggleAll}
                className="h-4 w-4 accent-[#1B3B2B]"
                aria-label="Select all visible orders"
              />
            </div>
            <div className="px-4 py-3">Order</div>
            <div className="px-4 py-3">Customer</div>
            <div className="px-4 py-3">Items</div>
            <div className="px-4 py-3">Payment</div>
            <div className="px-4 py-3">Status</div>
            <div className="px-4 py-3">Courier</div>
            <div className="px-4 py-3">Total</div>
            <div className="px-4 py-3" />
          </div>
          <List
            listRef={listRef}
            rowComponent={VirtualOrderRow}
            rowCount={rowData.orders.length}
            rowHeight={rowHeights}
            rowProps={rowProps}
            rowKey={rowKey}
            overscanCount={4}
            scrollElement="window"
            defaultHeight={800}
            aria-label="Orders"
          />
        </div>
      </div>
    </div>
  );
}

interface WaitlistRowData {
  entries: AdminWaitlistEntry[];
}

function VirtualWaitlistRow({
  index,
  style,
  ariaAttributes,
  entries,
}: RowComponentProps<WaitlistRowData>) {
  const entry = entries[index];
  if (!entry) return null;
  const { phone, email } = splitWaitlistContact(entry.contact);
  const waHref = waitlistWhatsappHref(entry.contact);
  return (
    <div {...ariaAttributes} style={style} className={`grid ${WAITLIST_GRID_COLS} border-b border-brass/20 bg-white/80 hover:bg-sand/45`}>
      <div className="px-4 py-3.5">
        {entry.name ? (
          <span className="font-medium text-charcoal">{entry.name}</span>
        ) : (
          <span className="text-charcoal/40">—</span>
        )}
      </div>
      <div className="px-4 py-3.5">
        {phone ? (
          <span className="font-medium tabular-nums text-charcoal">{formatWaitlistPhone(phone)}</span>
        ) : (
          <span className="text-charcoal/40">—</span>
        )}
      </div>
      <div className="min-w-0 truncate px-4 py-3.5 text-charcoal/75">
        {email || <span className="text-charcoal/40">—</span>}
      </div>
      <div className="px-4 py-3.5 text-charcoal/65">
        {new Date(entry.createdAt).toLocaleDateString("en-PK", {
          day: "numeric",
          month: "short",
          year: "numeric",
        })}
      </div>
      <div className="px-4 py-3.5 text-right">
        {waHref && (
          <a
            href={waHref}
            target="_blank"
            rel="noreferrer"
            aria-label={`Message ${entry.name || formatWaitlistPhone(phone)} on WhatsApp`}
            title="Message on WhatsApp"
            className="inline-flex items-center justify-center border border-brass/50 p-2 text-charcoal transition hover:border-whatsapp hover:text-whatsapp"
          >
            <MessageCircle className="h-4 w-4" />
          </a>
        )}
      </div>
    </div>
  );
}

function VirtualWaitlistTable({
  entries,
  resetKey,
}: {
  entries: AdminWaitlistEntry[];
  resetKey: string;
}) {
  const listRef = useListRef(null);
  const skipInitialScrollReset = useRef(true);
  const rowHeights = useDynamicRowHeight({
    defaultRowHeight: 58,
    key: resetKey,
  });

  useEffect(() => {
    if (skipInitialScrollReset.current) {
      skipInitialScrollReset.current = false;
      return;
    }
    listRef.current?.scrollToRow({ index: 0, align: "auto", behavior: "instant" });
  }, [resetKey, listRef]);

  const rowProps = useMemo<WaitlistRowData>(() => ({ entries }), [entries]);

  const rowKey = useCallback(
    (index: number, data: WaitlistRowData) => data.entries[index]?._id ?? index,
    []
  );

  return (
    <div className="border border-brass/40 bg-white/80">
      <div className="overflow-x-auto">
        <div className="min-w-[760px]">
          <div className={`grid ${WAITLIST_GRID_COLS} bg-sand/80 text-xs uppercase tracking-[0.14em] text-charcoal/55`}>
            <div className="px-4 py-3">Name</div>
            <div className="px-4 py-3">Phone</div>
            <div className="px-4 py-3">Email</div>
            <div className="px-4 py-3">Joined</div>
            <div className="px-4 py-3" />
          </div>
          <List
            listRef={listRef}
            rowComponent={VirtualWaitlistRow}
            rowCount={entries.length}
            rowHeight={rowHeights}
            rowProps={rowProps}
            rowKey={rowKey}
            overscanCount={6}
            scrollElement="window"
            defaultHeight={800}
            aria-label="Waitlist signups"
          />
        </div>
      </div>
    </div>
  );
}

interface ProductRowData {
  products: AdminProduct[];
  expandedProducts: Set<string>;
  deletingProductId: string | null;
  stockDrafts: Record<string, string>;
  onEdit: (product: AdminProduct) => void;
  onToggleExpanded: (id: string) => void;
  onToggleActive: (product: AdminProduct) => void;
  onDelete: (product: AdminProduct) => void;
  onStockDraft: (key: string, value: string) => void;
  onSaveStock: (product: AdminProduct, variant: AdminProductVariant) => void;
}

function VirtualProductRow({
  index,
  style,
  ariaAttributes,
  ...data
}: RowComponentProps<ProductRowData>) {
  const product = data.products[index];
  if (!product) return null;
  return (
    <div {...ariaAttributes} style={style} className="pb-4">
      <InventoryProductCard
        product={product}
        expanded={data.expandedProducts.has(product._id)}
        deleting={data.deletingProductId === product._id}
        stockDrafts={data.stockDrafts}
        onEdit={() => data.onEdit(product)}
        onToggleExpanded={() => data.onToggleExpanded(product._id)}
        onToggleActive={() => data.onToggleActive(product)}
        onDelete={() => data.onDelete(product)}
        onStockDraft={data.onStockDraft}
        onSaveStock={(variant) => data.onSaveStock(product, variant)}
      />
    </div>
  );
}

function VirtualProductsList({
  resetKey,
  ...rowData
}: ProductRowData & { resetKey: string }) {
  const listRef = useListRef(null);
  const skipInitialScrollReset = useRef(true);
  const rowHeights = useDynamicRowHeight({
    defaultRowHeight: 128,
    initialRowHeights: rowData.products.map((product) =>
      rowData.expandedProducts.has(product._id)
        ? 128 + 45 + Math.max(1, product.variants.length) * 49
        : 128
    ),
    key: resetKey,
  });

  useEffect(() => {
    if (skipInitialScrollReset.current) {
      skipInitialScrollReset.current = false;
      return;
    }
    listRef.current?.scrollToRow({ index: 0, align: "auto", behavior: "instant" });
  }, [resetKey, listRef]);

  const rowProps = useMemo<ProductRowData>(
    () => ({ ...rowData }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      rowData.products,
      rowData.expandedProducts,
      rowData.deletingProductId,
      rowData.stockDrafts,
      rowData.onEdit,
      rowData.onToggleExpanded,
      rowData.onToggleActive,
      rowData.onDelete,
      rowData.onStockDraft,
      rowData.onSaveStock,
    ]
  );

  const rowKey = useCallback(
    (index: number, data: ProductRowData) => data.products[index]?._id ?? index,
    []
  );

  return (
    <List
      listRef={listRef}
      rowComponent={VirtualProductRow}
      rowCount={rowData.products.length}
      rowHeight={rowHeights}
      rowProps={rowProps}
      rowKey={rowKey}
      overscanCount={4}
      scrollElement="window"
      defaultHeight={800}
      aria-label="Inventory products"
    />
  );
}
