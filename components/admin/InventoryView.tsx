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
  Copy,
  Eye,
  Inbox,
  Loader2,
  Pencil,
  Plus,
  Power,
  Search,
  Trash2,
} from "lucide-react";
import {
  ConfirmDialog,
  OverflowMenu,
  money,
  stockBadge,
} from "@/components/admin/shared";
import {
  productDisplayStatus,
  readApi,
  totalStock,
  variantCountLabel,
  type AdminProduct,
  type AdminProductVariant,
} from "@/components/admin/types";
import { PRODUCT_CATEGORIES } from "@/lib/validation";

const ADMIN_VIRTUALIZE_THRESHOLD = 30;

type SortKey = "newest" | "name" | "price-asc" | "price-desc" | "stock-asc";
type StatusFilter = "all" | "published" | "draft" | "inactive";

const CATEGORY_LABELS: Record<string, string> = {
  "egyptian-cotton": "Egyptian Cotton",
  "wash-and-wear": "Summer Wash & Wear",
  "lawn-malmal": "Pure Lawn / Malmal",
  "festive-eid": "Festive & Eid",
};

const SORT_OPTIONS: Array<{ value: SortKey; label: string }> = [
  { value: "newest", label: "Newest first" },
  { value: "name", label: "Name A–Z" },
  { value: "price-asc", label: "Price: low → high" },
  { value: "price-desc", label: "Price: high → low" },
  { value: "stock-asc", label: "Stock: low → high" },
];

/** Shared grid template so <tr> rows and virtualized <div> rows stay aligned. */
const ROW_GRID =
  "grid grid-cols-[minmax(0,2.6fr)_minmax(0,0.95fr)_minmax(0,0.75fr)_minmax(0,0.7fr)_minmax(0,0.85fr)_minmax(0,1.1fr)] items-center gap-x-4";
const ROW_MIN_WIDTH = "min-w-[920px]";

function statusChipClass(status: "draft" | "published" | "inactive"): string {
  if (status === "published") return "border-emerald-700/20 bg-emerald-50 text-emerald-800";
  if (status === "draft") return "border-brass/40 bg-brass/15 text-[#6f5a35]";
  return "border-charcoal/15 bg-charcoal/5 text-charcoal/80";
}

const STATUS_LABELS: Record<"draft" | "published" | "inactive", string> = {
  draft: "Draft",
  published: "Published",
  inactive: "Inactive",
};

function HeaderCells({ asTable }: { asTable: boolean }) {
  const Cell = (asTable ? "th" : "div") as "th";
  const roleProps = asTable ? {} : { role: "columnheader" };
  return (
    <>
      <Cell {...roleProps}>Product</Cell>
      <Cell {...roleProps}>Category</Cell>
      <Cell {...roleProps}>Price</Cell>
      <Cell {...roleProps}>Stock</Cell>
      <Cell {...roleProps}>Status</Cell>
      <Cell {...roleProps} className="text-right">Actions</Cell>
    </>
  );
}

interface RowHandlers {
  expanded: boolean;
  deleting: boolean;
  stockDrafts: Record<string, string>;
  onEdit: () => void;
  onToggleExpanded: () => void;
  onToggleActive: () => void;
  onDelete: () => void;
  onDuplicate: () => void;
  onPreview: () => void;
  onStockDraft: (key: string, value: string) => void;
  onSaveStock: (variant: AdminProductVariant) => void;
}

function VariantStockPanel({
  product,
  stockDrafts,
  onStockDraft,
  onSaveStock,
}: {
  product: AdminProduct;
  stockDrafts: Record<string, string>;
  onStockDraft: (key: string, value: string) => void;
  onSaveStock: (variant: AdminProductVariant) => void;
}) {
  return (
    <div className="overflow-x-auto border-t border-brass/30 bg-sand/40">
      <table className="min-w-[720px] w-full text-left text-sm">
        <thead className="text-[10px] uppercase tracking-[0.14em] text-charcoal/70">
          <tr>
            <th className="px-4 py-2.5">Variant</th>
            <th className="px-4 py-2.5">SKU</th>
            <th className="px-4 py-2.5">Size</th>
            <th className="px-4 py-2.5">Stock</th>
            <th className="px-4 py-2.5">Status</th>
            <th className="px-4 py-2.5" />
          </tr>
        </thead>
        <tbody className="divide-y divide-brass/20">
          {product.variants.map((variant) => {
            const key = `${product._id}:${variant.sku}`;
            const badge = stockBadge(variant.stock);
            return (
              <tr
                key={variant.sku}
                className={
                  variant.stock === 0 ? "bg-red-50/60" : variant.stock <= 3 ? "bg-amber-50/50" : ""
                }
              >
                <td className="px-4 py-2">
                  <div className="flex items-center gap-3">
                    <span
                      className="h-5 w-5 shrink-0 border border-charcoal/20"
                      style={{ backgroundColor: variant.colorHex }}
                    />
                    <span className="font-medium text-charcoal">{variant.colorName}</span>
                  </div>
                </td>
                <td className="px-4 py-2 font-mono text-xs text-charcoal/70">{variant.sku}</td>
                <td className="px-4 py-2 text-charcoal/80">{variant.size}</td>
                <td className="px-4 py-2">
                  <input
                    type="number"
                    min={0}
                    step={1}
                    value={stockDrafts[key] ?? String(variant.stock)}
                    onChange={(event) => onStockDraft(key, event.target.value)}
                    className="w-24 border border-brass/60 bg-kora px-3 py-1.5 text-sm text-charcoal outline-none focus:border-bottle"
                    aria-label={`Stock for ${variant.colorName} ${variant.size}`}
                  />
                </td>
                <td className="px-4 py-2">
                  <span
                    className={`inline-flex border px-2 py-1 text-[10px] font-bold uppercase tracking-[0.12em] ${badge.className}`}
                  >
                    {badge.label}
                  </span>
                </td>
                <td className="px-4 py-2 text-right">
                  <button
                    type="button"
                    onClick={() => onSaveStock(variant)}
                    className="border border-bottle/30 bg-kora px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-bottle transition hover:bg-bottle hover:text-kora touch-manipulation"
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
  );
}

function ProductRow({
  asTable,
  product,
  expanded,
  deleting,
  stockDrafts,
  onEdit,
  onToggleExpanded,
  onToggleActive,
  onDelete,
  onDuplicate,
  onPreview,
  onStockDraft,
  onSaveStock,
}: {
  asTable: boolean;
  product: AdminProduct;
} & RowHandlers) {
  const Row = (asTable ? "tr" : "div") as "tr";
  const Cell = (asTable ? "td" : "div") as "td";
  const rowRoleProps = asTable ? {} : { role: "row" };
  const cellRoleProps = asTable ? {} : { role: "cell" };
  const lowVariants = product.variants.filter((variant) => variant.stock <= 3).length;
  const status = productDisplayStatus(product);
  const cover = product.images?.[0];

  const main = (
    <Row
      {...rowRoleProps}
      className={`${ROW_GRID} border-b border-brass/25 bg-white/85 px-4 py-2.5 transition hover:bg-sand/50`}
    >
      <Cell {...cellRoleProps} className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onToggleExpanded}
          aria-expanded={expanded}
          aria-label={`${expanded ? "Hide" : "Show"} variants for ${product.name}`}
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center border border-brass/50 bg-kora text-charcoal transition hover:border-bottle hover:text-bottle touch-manipulation"
        >
          <ChevronDown className={`h-4 w-4 transition ${expanded ? "rotate-180" : ""}`} />
        </button>
        <span className="h-11 w-9 shrink-0 overflow-hidden border border-brass/40 bg-sand">
          {cover ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img src={cover} alt="" className="h-full w-full object-cover" />
          ) : (
            <span
              className="block h-full w-full"
              style={{ backgroundColor: product.variants[0]?.colorHex ?? "#F1ECE3" }}
            />
          )}
        </span>
        <span className="min-w-0">
          <button
            type="button"
            onClick={onToggleExpanded}
            className="block max-w-full truncate text-left font-serif text-lg leading-6 text-bottle transition hover:underline"
          >
            {product.name}
          </button>
          <span className="block truncate text-[11px] text-charcoal/65">
            {variantCountLabel(product.variants.length)} · /{product.slug}
            {product.isFeatured && " · featured"}
          </span>
        </span>
      </Cell>
      <Cell {...cellRoleProps} className="truncate text-xs uppercase tracking-[0.1em] text-charcoal/70">
        {CATEGORY_LABELS[product.category] ?? product.category.replace(/-/g, " ")}
      </Cell>
      <Cell {...cellRoleProps} className="text-sm tabular-nums text-charcoal">
        {money(product.pricePkr)}
        {typeof product.compareAtPricePkr === "number" && product.compareAtPricePkr > product.pricePkr && (
          <span className="ml-1.5 text-xs text-charcoal/55 line-through">
            {money(product.compareAtPricePkr)}
          </span>
        )}
      </Cell>
      <Cell {...cellRoleProps} className="text-sm tabular-nums text-charcoal">
        <span className="inline-flex items-center gap-1.5">
          {totalStock(product)}
          {lowVariants > 0 && (
            <span
              className="inline-flex items-center gap-1 text-amber-800"
              title={`${lowVariants} variant${lowVariants === 1 ? "" : "s"} low on stock`}
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              <span className="text-[10px] font-bold">{lowVariants}</span>
            </span>
          )}
        </span>
      </Cell>
      <Cell {...cellRoleProps}>
        <span
          className={`inline-flex border px-2 py-1 text-[10px] font-bold uppercase tracking-[0.12em] ${statusChipClass(status)}`}
        >
          {STATUS_LABELS[status]}
        </span>
      </Cell>
      <Cell {...cellRoleProps} className="flex items-center justify-end gap-1.5">
        <button
          type="button"
          onClick={onEdit}
          aria-label={`Edit ${product.name}`}
          title="Edit product"
          className="inline-flex h-8 w-8 items-center justify-center border border-bottle/30 bg-kora text-bottle transition hover:bg-bottle hover:text-kora touch-manipulation"
        >
          <Pencil className="h-3.5 w-3.5" />
        </button>
        <OverflowMenu
          label={`Actions for ${product.name}`}
          triggerClassName="inline-flex h-8 w-8 items-center justify-center border border-brass/50 bg-kora text-charcoal transition hover:border-bottle hover:text-bottle touch-manipulation"
          items={[
            { label: "Preview", icon: Eye, onSelect: onPreview },
            { label: "Duplicate", icon: Copy, onSelect: onDuplicate },
            {
              label: product.isActive ? "Deactivate" : "Activate",
              icon: Power,
              onSelect: onToggleActive,
            },
            { label: "Delete", icon: Trash2, danger: true, onSelect: onDelete },
          ]}
        />
        {deleting && <Loader2 className="h-4 w-4 animate-spin text-charcoal/50" />}
      </Cell>
    </Row>
  );

  const expandedPanel = expanded && (
    <VariantStockPanel
      product={product}
      stockDrafts={stockDrafts}
      onStockDraft={onStockDraft}
      onSaveStock={onSaveStock}
    />
  );

  if (asTable) {
    return (
      <>
        {main}
        {expanded && (
          <tr>
            <td colSpan={6} className="p-0">
              {expandedPanel}
            </td>
          </tr>
        )}
      </>
    );
  }
  return (
    <div className="border-b border-brass/25 last:border-b-0">
      {main}
      {expandedPanel}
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
  onDuplicate: (product: AdminProduct) => void;
  onPreview: (product: AdminProduct) => void;
  onStockDraft: (key: string, value: string) => void;
  onSaveStock: (product: AdminProduct, variant: AdminProductVariant) => void;
}

const COLLAPSED_ROW_HEIGHT = 64;
const EXPANDED_BASE_HEIGHT = 64 + 44;

function VirtualProductRow({
  index,
  style,
  ariaAttributes,
  ...data
}: RowComponentProps<ProductRowData>) {
  const product = data.products[index];
  if (!product) return null;
  return (
    <div {...ariaAttributes} style={style}>
      <ProductRow
        asTable={false}
        product={product}
        expanded={data.expandedProducts.has(product._id)}
        deleting={data.deletingProductId === product._id}
        stockDrafts={data.stockDrafts}
        onEdit={() => data.onEdit(product)}
        onToggleExpanded={() => data.onToggleExpanded(product._id)}
        onToggleActive={() => data.onToggleActive(product)}
        onDelete={() => data.onDelete(product)}
        onDuplicate={() => data.onDuplicate(product)}
        onPreview={() => data.onPreview(product)}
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
    defaultRowHeight: COLLAPSED_ROW_HEIGHT,
    initialRowHeights: rowData.products.map((product) =>
      rowData.expandedProducts.has(product._id)
        ? EXPANDED_BASE_HEIGHT + Math.max(1, product.variants.length) * 53
        : COLLAPSED_ROW_HEIGHT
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
      rowData.onDuplicate,
      rowData.onPreview,
      rowData.onStockDraft,
      rowData.onSaveStock,
    ]
  );

  const rowKey = useCallback(
    (index: number, data: ProductRowData) => data.products[index]?._id ?? index,
    []
  );

  return (
    <div className="overflow-x-auto border border-brass/40 bg-white/85">
      <div className={ROW_MIN_WIDTH} role="table" aria-label="Inventory products">
        <div role="rowgroup">
          <div
            role="row"
            className={`${ROW_GRID} border-b border-brass/40 bg-sand/80 px-4 py-3 text-[10px] font-bold uppercase tracking-[0.14em] text-charcoal/70`}
          >
            <HeaderCells asTable={false} />
          </div>
        </div>
        <div role="rowgroup">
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
        </div>
      </div>
    </div>
  );
}

export function InventoryView({
  products,
  setProducts,
  lowStockCount,
  showToast,
  onCreateProduct,
  onEditProduct,
  onDuplicateProduct,
}: {
  products: AdminProduct[];
  setProducts: React.Dispatch<React.SetStateAction<AdminProduct[]>>;
  lowStockCount: number;
  showToast: (message: string) => void;
  onCreateProduct: () => void;
  onEditProduct: (product: AdminProduct) => void;
  onDuplicateProduct: (product: AdminProduct) => void;
}) {
  const [productSearch, setProductSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [sortKey, setSortKey] = useState<SortKey>("newest");
  const [expandedProducts, setExpandedProducts] = useState<Set<string>>(new Set());
  const [stockDrafts, setStockDrafts] = useState<Record<string, string>>({});
  const [pendingDelete, setPendingDelete] = useState<AdminProduct | null>(null);
  const [deletingProductId, setDeletingProductId] = useState<string | null>(null);

  const visibleProducts = useMemo(() => {
    let list = products;
    if (categoryFilter !== "all") {
      list = list.filter((product) => product.category === categoryFilter);
    }
    if (statusFilter !== "all") {
      list = list.filter((product) => productDisplayStatus(product) === statusFilter);
    }
    if (lowStockOnly) {
      list = list.filter((product) => product.variants.some((variant) => variant.stock <= 3));
    }
    const query = productSearch.trim().toLowerCase();
    if (query) {
      list = list.filter((product) =>
        [
          product.name,
          product.slug,
          product.category,
          ...product.variants.flatMap((variant) => [variant.sku, variant.colorName, variant.size]),
        ]
          .join(" ")
          .toLowerCase()
          .includes(query)
      );
    }
    const sorted = [...list];
    switch (sortKey) {
      case "name":
        sorted.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case "price-asc":
        sorted.sort((a, b) => a.pricePkr - b.pricePkr);
        break;
      case "price-desc":
        sorted.sort((a, b) => b.pricePkr - a.pricePkr);
        break;
      case "stock-asc":
        sorted.sort((a, b) => totalStock(a) - totalStock(b));
        break;
      default:
        sorted.sort(
          (a, b) =>
            new Date(b.createdAt ?? 0).getTime() - new Date(a.createdAt ?? 0).getTime()
        );
    }
    return sorted;
  }, [products, productSearch, categoryFilter, statusFilter, lowStockOnly, sortKey]);

  const filtersKey = `${productSearch}|${categoryFilter}|${statusFilter}|${lowStockOnly}|${sortKey}`;

  const editProduct = useCallback(
    (product: AdminProduct) => onEditProduct(product),
    [onEditProduct]
  );

  const previewProduct = useCallback((product: AdminProduct) => {
    window.open(`/admin/preview/${product.slug}`, "_blank", "noopener,noreferrer");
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

  function upsertProduct(saved: AdminProduct) {
    setProducts((current) => {
      const index = current.findIndex((item) => item._id === saved._id);
      if (index === -1) return [...current, saved];
      const next = [...current];
      next[index] = saved;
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

  const rowHandlers = (product: AdminProduct): RowHandlers => ({
    expanded: expandedProducts.has(product._id),
    deleting: deletingProductId === product._id,
    stockDrafts,
    onEdit: () => editProduct(product),
    onToggleExpanded: () => toggleProductExpanded(product._id),
    onToggleActive: () => void toggleProductActive(product),
    onDelete: () => setPendingDelete(product),
    onDuplicate: () => onDuplicateProduct(product),
    onPreview: () => previewProduct(product),
    onStockDraft: updateStockDraft,
    onSaveStock: (variant) => void saveStock(product, variant),
  });

  const isFiltered =
    productSearch.trim() !== "" ||
    categoryFilter !== "all" ||
    statusFilter !== "all" ||
    lowStockOnly;

  return (
    <div className="space-y-5">
      <div className="border border-brass/40 bg-white/70 p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="font-serif text-2xl text-bottle">Inventory &amp; Stock Alerts</h2>
            <p className="mt-1 text-sm text-charcoal/70">
              {products.length} products · {lowStockCount} variants need attention
              {isFiltered && ` · showing ${visibleProducts.length}`}
            </p>
          </div>
          <button
            type="button"
            onClick={onCreateProduct}
            className="inline-flex items-center justify-center gap-2 bg-bottle px-4 py-2 text-xs font-bold uppercase tracking-[0.14em] text-kora transition hover:bg-charcoal touch-manipulation"
          >
            <Plus className="h-4 w-4" />
            Add Product
          </button>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <label className="relative block min-w-[200px] flex-1 sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal/50" />
            <input
              value={productSearch}
              onChange={(event) => setProductSearch(event.target.value)}
              placeholder="Search name or SKU"
              aria-label="Search products by name or SKU"
              className="w-full border border-brass/60 bg-kora py-2 pl-9 pr-3 text-sm text-charcoal outline-none placeholder:text-charcoal/45 focus:border-bottle"
            />
          </label>
          <select
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value)}
            aria-label="Filter by category"
            className="border border-brass/60 bg-kora px-3 py-2 text-sm text-charcoal outline-none focus:border-bottle"
          >
            <option value="all">All categories</option>
            {PRODUCT_CATEGORIES.map((category) => (
              <option key={category} value={category}>{CATEGORY_LABELS[category]}</option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value as StatusFilter)}
            aria-label="Filter by status"
            className="border border-brass/60 bg-kora px-3 py-2 text-sm text-charcoal outline-none focus:border-bottle"
          >
            <option value="all">All statuses</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
            <option value="inactive">Inactive</option>
          </select>
          <label className="inline-flex cursor-pointer items-center gap-2 border border-brass/60 bg-kora px-3 py-2 text-sm text-charcoal/80">
            <input
              type="checkbox"
              checked={lowStockOnly}
              onChange={(event) => setLowStockOnly(event.target.checked)}
              className="h-3.5 w-3.5 accent-[#1B3B2B]"
            />
            Low stock only
          </label>
          <select
            value={sortKey}
            onChange={(event) => setSortKey(event.target.value as SortKey)}
            aria-label="Sort products"
            className="border border-brass/60 bg-kora px-3 py-2 text-sm text-charcoal outline-none focus:border-bottle"
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
        </div>
      </div>

      {visibleProducts.length === 0 ? (
        <div className="border border-brass/40 bg-white/80 px-4 py-14 text-center">
          <Inbox className="mx-auto mb-3 h-8 w-8 text-brass" />
          <p className="font-serif text-xl text-bottle">
            {isFiltered ? "No products match the current filters" : "No products yet"}
          </p>
        </div>
      ) : visibleProducts.length >= ADMIN_VIRTUALIZE_THRESHOLD ? (
        <VirtualProductsList
          products={visibleProducts}
          expandedProducts={expandedProducts}
          deletingProductId={deletingProductId}
          stockDrafts={stockDrafts}
          resetKey={filtersKey}
          onEdit={editProduct}
          onToggleExpanded={toggleProductExpanded}
          onToggleActive={toggleProductActive}
          onDelete={setPendingDelete}
          onDuplicate={onDuplicateProduct}
          onPreview={previewProduct}
          onStockDraft={updateStockDraft}
          onSaveStock={saveStock}
        />
      ) : (
        <div className="overflow-x-auto border border-brass/40 bg-white/85">
          <table className={`${ROW_MIN_WIDTH} w-full text-left text-sm`}>
            <thead>
              <tr
                className={`${ROW_GRID} border-b border-brass/40 bg-sand/80 px-4 py-3 text-[10px] font-bold uppercase tracking-[0.14em] text-charcoal/70`}
              >
                <HeaderCells asTable />
              </tr>
            </thead>
            <tbody>
              {visibleProducts.map((product) => (
                <ProductRow key={product._id} asTable product={product} {...rowHandlers(product)} />
              ))}
            </tbody>
          </table>
        </div>
      )}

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
