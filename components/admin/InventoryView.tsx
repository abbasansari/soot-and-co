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
  ChevronDown,
  Inbox,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { ConfirmDialog, money, stockBadge } from "@/components/admin/shared";
import {
  readApi,
  type AdminProduct,
  type AdminProductVariant,
} from "@/components/admin/types";
import {
  ProductFormModal,
  type AdminProductRecord,
} from "@/components/ProductFormModal";

const ADMIN_VIRTUALIZE_THRESHOLD = 30;

type ProductFormState =
  | { mode: "closed" }
  | { mode: "create" }
  | { mode: "edit"; product: AdminProduct };

export function InventoryProductCard({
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
              <span className="border border-charcoal/20 bg-charcoal/5 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-charcoal/70">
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
          <p className="mt-1 text-xs uppercase tracking-[0.14em] text-charcoal/60">
            {product.category.replace(/-/g, " ")} · {product.variants.length} variants · {money(product.pricePkr)}
            {typeof product.compareAtPricePkr === "number" && product.compareAtPricePkr > product.pricePkr && (
              <span className="ml-2 text-charcoal/50 line-through">{money(product.compareAtPricePkr)}</span>
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onEdit}
            className="inline-flex items-center gap-2 border border-bottle/30 bg-kora px-3 py-2 text-xs font-bold uppercase tracking-[0.14em] text-bottle transition hover:bg-bottle hover:text-kora touch-manipulation"
          >
            <Pencil className="h-3.5 w-3.5" />
            Edit
          </button>
          <button
            type="button"
            onClick={onToggleExpanded}
            className="inline-flex items-center justify-center gap-2 border border-brass/60 bg-kora px-3 py-2 text-xs font-bold uppercase tracking-[0.14em] text-charcoal transition hover:border-bottle hover:text-bottle touch-manipulation"
          >
            {expanded ? "Hide Variants" : "Edit Stock"}
            <ChevronDown className={`h-4 w-4 transition ${expanded ? "rotate-180" : ""}`} />
          </button>
          <button
            type="button"
            onClick={onToggleActive}
            className={`inline-flex items-center justify-center border px-3 py-2 text-xs font-bold uppercase tracking-[0.14em] transition touch-manipulation ${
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
            className="inline-flex h-9 w-9 items-center justify-center border border-red-800/25 bg-kora text-red-800 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40 touch-manipulation"
          >
            {deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
          </button>
        </div>
      </div>
      {expanded && (
        <div className="overflow-x-auto border-t border-brass/30">
          <table className="min-w-[760px] w-full text-left text-sm">
            <thead className="bg-sand/80 text-xs uppercase tracking-[0.14em] text-charcoal/60">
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
                    <td className="px-4 py-3 font-mono text-xs text-charcoal/70">{variant.sku}</td>
                    <td className="px-4 py-3 text-charcoal/80">{variant.size}</td>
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
                        className="border border-bottle/30 bg-kora px-3 py-2 text-xs font-bold uppercase tracking-[0.12em] text-bottle transition hover:bg-bottle hover:text-kora touch-manipulation"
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

export function InventoryView({
  products,
  setProducts,
  lowStockCount,
  showToast,
}: {
  products: AdminProduct[];
  setProducts: React.Dispatch<React.SetStateAction<AdminProduct[]>>;
  lowStockCount: number;
  showToast: (message: string) => void;
}) {
  const [productSearch, setProductSearch] = useState("");
  const [expandedProducts, setExpandedProducts] = useState<Set<string>>(new Set());
  const [stockDrafts, setStockDrafts] = useState<Record<string, string>>({});
  const [productForm, setProductForm] = useState<ProductFormState>({ mode: "closed" });
  const [pendingDelete, setPendingDelete] = useState<AdminProduct | null>(null);
  const [deletingProductId, setDeletingProductId] = useState<string | null>(null);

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

  const editProduct = useCallback((product: AdminProduct) => {
    setProductForm({ mode: "edit", product });
  }, []);

  const updateStockDraft = useCallback((key: string, value: string) => {
    setStockDrafts((current) => ({ ...current, [key]: value }));
  }, []);

  const toggleProductExpanded = useCallback((id: string) => {
    setExpandedProducts((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const saveStock = useCallback(
    async (product: AdminProduct, variant: AdminProductVariant) => {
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
    },
    [setProducts, showToast, stockDrafts]
  );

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

  const toggleProductActive = useCallback(
    async (product: AdminProduct) => {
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
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [showToast]
  );

  const deleteProduct = useCallback(
    async (product: AdminProduct) => {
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
        setPendingDelete(null);
      }
    },
    [setProducts, showToast]
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 border border-brass/40 bg-white/70 p-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="font-serif text-2xl text-bottle">Inventory &amp; Stock Alerts</h2>
          <p className="mt-1 text-sm text-charcoal/70">
            {products.length} products · {lowStockCount} variants need attention
          </p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <button
            type="button"
            onClick={() => setProductForm({ mode: "create" })}
            className="inline-flex items-center justify-center gap-2 bg-bottle px-4 py-2 text-xs font-bold uppercase tracking-[0.14em] text-kora transition hover:bg-charcoal touch-manipulation"
          >
            <Plus className="h-4 w-4" />
            Add Product
          </button>
          <label className="relative block">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal/50" />
            <input
              value={productSearch}
              onChange={(event) => setProductSearch(event.target.value)}
              placeholder="Search product, SKU, color, size"
              className="w-full border border-brass/60 bg-kora py-2 pl-9 pr-3 text-sm text-charcoal outline-none placeholder:text-charcoal/45 focus:border-bottle lg:w-96"
            />
          </label>
        </div>
      </div>

      {filteredProducts.length === 0 ? (
        <div className="border border-brass/40 bg-white/80 px-4 py-14 text-center">
          <Inbox className="mx-auto mb-3 h-8 w-8 text-brass" />
          <p className="font-serif text-xl text-bottle">No products match this search</p>
        </div>
      ) : filteredProducts.length >= ADMIN_VIRTUALIZE_THRESHOLD ? (
        <VirtualProductsList
          products={filteredProducts}
          expandedProducts={expandedProducts}
          deletingProductId={deletingProductId}
          stockDrafts={stockDrafts}
          resetKey={productSearch}
          onEdit={editProduct}
          onToggleExpanded={toggleProductExpanded}
          onToggleActive={toggleProductActive}
          onDelete={setPendingDelete}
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
              onToggleActive={() => void toggleProductActive(product)}
              onDelete={() => setPendingDelete(product)}
              onStockDraft={updateStockDraft}
              onSaveStock={(variant) => void saveStock(product, variant)}
            />
          ))}
        </div>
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

      <ConfirmDialog
        open={pendingDelete !== null}
        title={`Deactivate "${pendingDelete?.name ?? ""}"?`}
        body="The product will be hidden from the storefront, but past orders keep their records. You can reactivate it later from Edit."
        confirmLabel="Deactivate"
        busy={deletingProductId !== null}
        danger
        onConfirm={() => pendingDelete && void deleteProduct(pendingDelete)}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
