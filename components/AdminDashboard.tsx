"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Boxes,
  CheckCircle2,
  Loader2,
  LogOut,
  Menu,
  Package,
  RefreshCw,
  UserPlus,
  X,
} from "lucide-react";
import { AdminSidebar, type AdminNavItem } from "@/components/admin/AdminSidebar";
import { OrdersView } from "@/components/admin/OrdersView";
import { InventoryView } from "@/components/admin/InventoryView";
import { WaitlistView } from "@/components/admin/WaitlistView";
import {
  ProductEditor,
  duplicateForm,
  type AdminProductInput,
} from "@/components/admin/ProductEditor";
import { ConfirmDialog, OverflowMenu } from "@/components/admin/shared";
import {
  readApi,
  type AdminOrder,
  type AdminProduct,
  type AdminWaitlistEntry,
} from "@/components/admin/types";

type Tab = "orders" | "inventory" | "waitlist";

type EditorState =
  | { mode: "closed" }
  | { mode: "create"; prefill: AdminProductInput | null }
  | { mode: "edit"; product: AdminProduct };

/** Pending "leave the editor" action awaiting the discard-changes dialog. */
type PendingExit =
  | { type: "tab"; tab: Tab }
  | { type: "close" }
  | { type: "duplicate"; product: AdminProduct };

const SECTION_TITLES: Record<Tab, { title: string; subtitle: string }> = {
  orders: { title: "Orders", subtitle: "Confirm, pack, and dispatch storefront orders." },
  inventory: { title: "Inventory", subtitle: "Catalogue, variants, and stock levels." },
  waitlist: { title: "Waitlist", subtitle: "Early access signups and WhatsApp reach." },
};

export function AdminDashboard({ authenticated = false }: { authenticated?: boolean }) {
  const [activeTab, setActiveTab] = useState<Tab>("orders");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [loading, setLoading] = useState(authenticated);
  const [error, setError] = useState("");
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [waitlist, setWaitlist] = useState<AdminWaitlistEntry[]>([]);
  const [waitlistTotal, setWaitlistTotal] = useState(0);
  const [toast, setToast] = useState("");
  const [revalidating, setRevalidating] = useState(false);
  const [editor, setEditor] = useState<EditorState>({ mode: "closed" });
  const [editorDirty, setEditorDirty] = useState(false);
  const [pendingExit, setPendingExit] = useState<PendingExit | null>(null);

  const editorOpen = editor.mode !== "closed";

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

  const lowStockCount = useMemo(
    () =>
      products.reduce(
        (sum, product) => sum + product.variants.filter((variant) => variant.stock <= 3).length,
        0
      ),
    [products]
  );

  const pendingOrderCount = useMemo(
    () => orders.filter((order) => order.fulfillment.status === "PENDING").length,
    [orders]
  );

  const navItems: AdminNavItem[] = useMemo(
    () => [
      { key: "orders", label: "Orders", icon: Package, badge: pendingOrderCount, badgeTone: "neutral" },
      { key: "inventory", label: "Inventory", icon: Boxes, badge: lowStockCount, badgeTone: "amber" },
      { key: "waitlist", label: "Waitlist", icon: UserPlus, badge: waitlistTotal, badgeTone: "neutral" },
    ],
    [pendingOrderCount, lowStockCount, waitlistTotal]
  );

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

  // ---- product editor routing + unsaved-changes guard ----

  function requestTab(tab: Tab) {
    if (editorOpen && editorDirty) {
      setPendingExit({ type: "tab", tab });
      return;
    }
    setEditor({ mode: "closed" });
    setActiveTab(tab);
  }

  function requestCloseEditor() {
    if (editorDirty) {
      setPendingExit({ type: "close" });
      return;
    }
    setEditor({ mode: "closed" });
  }

  function requestDuplicate(product: AdminProduct) {
    if (editorOpen && editorDirty) {
      setPendingExit({ type: "duplicate", product });
      return;
    }
    setEditor({ mode: "create", prefill: duplicateForm(product) });
  }

  function resolvePendingExit() {
    const pending = pendingExit;
    setPendingExit(null);
    if (!pending) return;
    setEditorDirty(false);
    if (pending.type === "tab") {
      setEditor({ mode: "closed" });
      setActiveTab(pending.tab);
    } else if (pending.type === "close") {
      setEditor({ mode: "closed" });
    } else {
      setEditor({ mode: "create", prefill: duplicateForm(pending.product) });
    }
  }

  const handleProductSaved = useCallback(
    async (saved: AdminProduct) => {
      setProducts((current) => {
        const index = current.findIndex((item) => item._id === saved._id);
        if (index === -1) return [...current, saved];
        const next = [...current];
        next[index] = saved;
        return next;
      });
      setEditorDirty(false);
      setEditor({ mode: "closed" });
      showToast(
        `${saved.name} ${
          saved.status === "draft" ? "saved as a draft." : saved.isActive ? "is live." : "saved."
        }`
      );
      try {
        const data = await readApi<{ products: AdminProduct[] }>(
          await fetch("/api/admin/products")
        );
        setProducts(data.products);
      } catch {
        // The saved product is already upserted; a failed refresh is non-fatal.
      }
    },
    [showToast]
  );

  const overflowItems = [
    {
      label: revalidating ? "Refreshing…" : "Refresh storefront cache",
      icon: revalidating ? Loader2 : RefreshCw,
      disabled: revalidating || loading,
      onSelect: () => void revalidateStorefront(),
    },
    { label: "Logout", icon: LogOut, danger: true, onSelect: () => void logout() },
  ];

  if (!authenticated) {
    return (
      <div className="flex-1 bg-kora px-4 py-16 sm:py-24">
        <section className="mx-auto max-w-lg border border-brass/50 bg-white/60 p-8 text-center shadow-[0_18px_50px_rgba(27,59,43,0.08)]">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-bottle/10 text-bottle">
            <Package className="h-6 w-6" />
          </div>
          <h1 className="mt-5 font-serif text-3xl text-bottle">Admin sign-in required</h1>
          <p className="mt-3 text-sm leading-6 text-charcoal/70">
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

  const section = SECTION_TITLES[activeTab];

  return (
    <div className="min-h-screen bg-kora">
      {/* Mobile top bar */}
      {!editorOpen && (
      <div className="sticky top-0 z-40 flex items-center justify-between gap-3 border-b border-brass/40 bg-kora/95 px-4 py-3 backdrop-blur md:hidden">
        <button
          type="button"
          onClick={() => setMobileNavOpen(true)}
          aria-label="Open navigation"
          className="inline-flex h-9 w-9 items-center justify-center border border-brass/50 bg-white/70 text-charcoal transition hover:border-bottle hover:text-bottle touch-manipulation"
        >
          <Menu className="h-4 w-4" />
        </button>
        <div className="min-w-0 flex-1 text-center">
          <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-brass">Soot &amp; Co.</p>
          <p className="truncate font-serif text-lg leading-6 text-bottle">{section.title}</p>
        </div>
        <OverflowMenu items={overflowItems} />
      </div>
      )}

      <div className="md:flex">
        <AdminSidebar
          items={navItems}
          active={activeTab}
          collapsed={sidebarCollapsed}
          mobileOpen={mobileNavOpen}
          onSelect={(key) => requestTab(key as Tab)}
          onToggleCollapsed={() => setSidebarCollapsed((value) => !value)}
          onCloseMobile={() => setMobileNavOpen(false)}
        />

        <main className="min-w-0 flex-1">
          {!editorOpen && (
          <header className="hidden items-start justify-between gap-4 border-b border-brass/40 px-6 py-5 md:flex lg:px-8">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-brass">Soot &amp; Co. — Operations</p>
              <h1 className="mt-1 font-serif text-3xl text-bottle">{section.title}</h1>
              <p className="mt-1 text-sm text-charcoal/70">{section.subtitle}</p>
            </div>
            <OverflowMenu items={overflowItems} />
          </header>
          )}

          <section className={editorOpen ? "" : "px-4 py-5 sm:px-6 lg:px-8"}>
            {error && (
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border border-red-800/25 bg-red-50 px-4 py-3 text-sm text-red-800">
                <span>{error}</span>
                <button
                  type="button"
                  onClick={() => void loadData()}
                  className="border border-red-800/30 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.12em] transition hover:bg-red-100 touch-manipulation"
                >
                  Retry
                </button>
              </div>
            )}
            {loading ? (
              <div className="flex min-h-[320px] items-center justify-center border border-brass/40 bg-white/60">
                <Loader2 className="h-8 w-8 animate-spin text-bottle" />
              </div>
            ) : editorOpen ? (
              <ProductEditor
                product={editor.mode === "edit" ? editor.product : null}
                prefill={editor.mode === "create" ? editor.prefill : null}
                onRequestClose={requestCloseEditor}
                onSaved={(saved) => void handleProductSaved(saved)}
                onError={showToast}
                onDirtyChange={setEditorDirty}
                onDuplicate={requestDuplicate}
              />
            ) : activeTab === "orders" ? (
              <OrdersView
                orders={orders}
                setOrders={setOrders}
                lowStockCount={lowStockCount}
                onNavigateInventory={() => setActiveTab("inventory")}
                showToast={showToast}
              />
            ) : activeTab === "waitlist" ? (
              <WaitlistView waitlist={waitlist} waitlistTotal={waitlistTotal} showToast={showToast} />
            ) : (
              <InventoryView
                products={products}
                setProducts={setProducts}
                lowStockCount={lowStockCount}
                showToast={showToast}
                onCreateProduct={() => setEditor({ mode: "create", prefill: null })}
                onEditProduct={(product) => setEditor({ mode: "edit", product })}
                onDuplicateProduct={requestDuplicate}
              />
            )}
          </section>
        </main>
      </div>

      <ConfirmDialog
        open={pendingExit !== null}
        title="Discard unsaved changes?"
        body="You have unsaved changes in the product editor. Leaving now will discard them."
        confirmLabel="Discard changes"
        danger
        onConfirm={resolvePendingExit}
        onCancel={() => setPendingExit(null)}
      />

      {toast && (
        <div className="fixed right-4 top-4 z-50 flex max-w-sm items-start gap-3 border border-bottle/30 bg-bottle px-4 py-3 text-sm text-kora shadow-xl">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brass" />
          <span>{toast}</span>
          <button type="button" onClick={() => setToast("")} aria-label="Dismiss notification" className="touch-manipulation">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
