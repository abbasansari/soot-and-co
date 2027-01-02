"use client";

import {
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
  startTransition,
} from "react";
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
  Inbox,
  Loader2,
  MessageCircle,
  PackageCheck,
  Printer,
  Search,
  X,
} from "lucide-react";
import { FULFILLMENT_STATUSES } from "@/lib/validation";
import {
  ALLOWED_TRANSITIONS,
  COD_OUTSTANDING_EXCLUDED,
  ORDER_NEXT_STEP,
  STATUS_LABELS,
  type OrderStatus,
} from "@/lib/fulfillment";
import {
  CHIP_BASE,
  ConfirmDialog,
  formatPkDateTime,
  ICON_BUTTON,
  karachiTodayStartMs,
  money,
  OverflowMenu,
  statusTone,
  type OverflowMenuItem,
} from "@/components/admin/shared";
import {
  normalizePhone,
  readApi,
  whatsappConfirmHref,
  type AdminOrder,
} from "@/components/admin/types";
import { OrderDrawer, OrderEditor } from "@/components/admin/OrderDrawer";

type QuickFilter = "today" | "cod" | "prepaid";

const STATUS_FILTERS = ["ALL", ...FULFILLMENT_STATUSES] as const;

/**
 * Lists shorter than this render with the original markup — virtualization
 * only pays off (and changes DOM semantics) once rows get long.
 */
const ADMIN_VIRTUALIZE_THRESHOLD = 30;

/**
 * Column tracks shared by the virtualized orders header and rows; mirrors the
 * proportions of the fallback table (min-w-[1080px]).
 */
const ORDER_GRID_COLS =
  "grid-cols-[2.75rem_minmax(6.5rem,1fr)_minmax(7.5rem,1.05fr)_minmax(9rem,1.4fr)_minmax(4.5rem,0.65fr)_minmax(5.5rem,0.85fr)_minmax(5.5rem,0.9fr)_minmax(5rem,0.75fr)_minmax(11rem,1.15fr)]";

const DAY_MS = 24 * 60 * 60 * 1000;

const PRIMARY_BUTTON =
  "inline-flex items-center justify-center gap-1.5 bg-bottle px-3 py-2 text-xs font-bold uppercase tracking-[0.12em] text-kora transition hover:bg-charcoal disabled:opacity-60 touch-manipulation";

const MANAGE_TRIGGER =
  "inline-flex h-9 items-center gap-1 border border-brass/50 bg-kora px-3 text-xs font-bold uppercase tracking-[0.12em] text-charcoal transition hover:border-bottle hover:text-bottle touch-manipulation";

function isCodOutstanding(order: AdminOrder): boolean {
  return (
    order.payment.method === "COD" &&
    !order.payment.isPaid &&
    !COD_OUTSTANDING_EXCLUDED.has(order.fulfillment.status)
  );
}

function isUnverifiedPrepaid(order: AdminOrder): boolean {
  return (
    order.payment.method !== "COD" &&
    !order.payment.isPaid &&
    !COD_OUTSTANDING_EXCLUDED.has(order.fulfillment.status)
  );
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char] ?? char
  );
}

function packingSlipsHtml(orders: AdminOrder[]): string {
  const slips = orders
    .map((order) => {
      const items = order.items
        .map(
          (item) => `<tr>
            <td>${escapeHtml(item.name)}</td>
            <td>${escapeHtml(item.colorName)} / ${escapeHtml(item.size)}</td>
            <td style="text-align:center">${item.qty}</td>
            <td style="text-align:right">${escapeHtml(item.sku)}</td>
          </tr>`
        )
        .join("");
      return `<section class="slip">
        <header>
          <div>
            <h1>Soot &amp; Co. — Packing Slip</h1>
            <p>${formatPkDateTime(order.createdAt)}</p>
          </div>
          <h2>${escapeHtml(order.orderNumber)}</h2>
        </header>
        <div class="ship">
          <h3>Ship to</h3>
          <p><strong>${escapeHtml(order.customer.name)}</strong><br/>
          ${escapeHtml(order.customer.address)}<br/>
          ${escapeHtml(order.customer.city)}<br/>
          ${escapeHtml(order.customer.phone)}</p>
        </div>
        <table><thead><tr><th>Item</th><th>Variant</th><th>Qty</th><th>SKU</th></tr></thead><tbody>${items}</tbody></table>
        <footer>${order.payment.method === "COD" ? `COD — collect PKR ${order.payment.totalPkr.toLocaleString("en-PK")}` : `${escapeHtml(order.payment.method.replace(/_/g, " "))} — ${order.payment.isPaid ? "paid" : "payment pending"}`}</footer>
      </section>`;
    })
    .join("\n");
  return `<!doctype html><html><head><meta charset="utf-8"/><title>Packing slips</title>
    <style>
      body{font-family:system-ui,-apple-system,sans-serif;color:#1E2421;margin:0;padding:24px}
      .slip{max-width:640px;margin:0 auto 32px;page-break-after:always}
      header{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #1B3B2B;padding-bottom:12px;margin-bottom:16px}
      h1{font-size:18px;margin:0} h2{font-size:16px;margin:0;color:#1B3B2B} h3{font-size:11px;text-transform:uppercase;letter-spacing:.12em;color:#6b6b6b;margin:0 0 4px}
      header p,.ship p{margin:4px 0 0;font-size:13px}
      .ship{margin-bottom:16px}
      table{width:100%;border-collapse:collapse;font-size:13px}
      th{text-align:left;border-bottom:1px solid #999;padding:6px 4px;font-size:11px;text-transform:uppercase;letter-spacing:.08em}
      td{border-bottom:1px solid #ddd;padding:6px 4px}
      footer{margin-top:14px;font-size:13px;font-weight:600}
      @media print{body{padding:0}.slip{margin:0}}
    </style></head><body>${slips}<script>window.addEventListener("load",function(){window.print()})<\/script></body></html>`;
}

interface RowHandlers {
  onToggleSelect: (id: string) => void;
  onToggleExpand: (id: string) => void;
  onOpenDetails: (id: string) => void;
  onAdvance: (order: AdminOrder) => void;
  onMenuItems: (order: AdminOrder, expanded: boolean) => OverflowMenuItem[];
  onSaved: (order: AdminOrder) => void;
  onError: (message: string) => void;
}

interface OrderRowData extends RowHandlers {
  orders: AdminOrder[];
  selectedIds: Set<string>;
  expandedOrderId: string | null;
  repeatOrderIds: Set<string>;
  advancingId: string | null;
}

/* ---- Shared row cells ---------------------------------------------------- */

function CustomerMeta({ order }: { order: AdminOrder }) {
  return (
    <>
      <div className="truncate font-medium text-charcoal">{order.customer.name}</div>
      <div className="mt-0.5 flex items-center gap-1.5 text-xs text-charcoal/65">
        <span className="whitespace-nowrap">{order.customer.phone}</span>
        <a
          href={whatsappConfirmHref(order)}
          target="_blank"
          rel="noreferrer"
          aria-label={`WhatsApp ${order.customer.name}`}
          title="Message on WhatsApp"
          className="inline-flex items-center justify-center text-charcoal/55 transition hover:text-whatsapp touch-manipulation"
          onClick={(event) => event.stopPropagation()}
        >
          <MessageCircle className="h-3.5 w-3.5" />
        </a>
      </div>
      <div className="mt-0.5 text-xs text-charcoal/60">{order.customer.city}</div>
    </>
  );
}

function ItemsMeta({ order }: { order: AdminOrder }) {
  return (
    <div className="space-y-0.5">
      {order.items.slice(0, 2).map((item) => (
        <div key={`${item.sku}-${item.size}`} className="truncate text-xs" title={`${item.qty}× ${item.name} · ${item.colorName} / ${item.size}`}>
          {item.qty}× {item.name} · {item.colorName} / {item.size}
        </div>
      ))}
      {order.items.length > 2 && (
        <div className="text-xs font-semibold text-charcoal/60">+{order.items.length - 2} more</div>
      )}
    </div>
  );
}

function PaymentMeta({ order }: { order: AdminOrder }) {
  return (
    <>
      <div className="text-xs font-semibold uppercase tracking-[0.12em] text-charcoal/70">{order.payment.method}</div>
      <div className={`mt-0.5 text-xs font-bold ${order.payment.isPaid ? "text-emerald-700" : "text-amber-800"}`}>
        {order.payment.isPaid ? "Paid" : "Unpaid"}
      </div>
    </>
  );
}

function CourierMeta({ order }: { order: AdminOrder }) {
  return (
    <>
      <div className="text-xs text-charcoal/75">{order.fulfillment.courier || "—"}</div>
      <div className="mt-0.5 font-mono text-[11px] text-charcoal/55">{order.fulfillment.trackingNumber || "No tracking"}</div>
    </>
  );
}

function RowActions({
  order,
  expanded,
  advancing,
  menuItems,
  onAdvance,
  onOpenDetails,
}: {
  order: AdminOrder;
  expanded: boolean;
  advancing: boolean;
  menuItems: OverflowMenuItem[];
  onAdvance: () => void;
  onOpenDetails: () => void;
}) {
  const nextStep = ORDER_NEXT_STEP[order.fulfillment.status];
  return (
    <div className="flex items-center justify-end gap-1.5">
      {nextStep && (
        <button
          type="button"
          onClick={onAdvance}
          disabled={advancing}
          className={PRIMARY_BUTTON}
        >
          {advancing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
          {nextStep.label}
        </button>
      )}
      <button
        type="button"
        onClick={onOpenDetails}
        aria-label={`View details for ${order.orderNumber}`}
        title="Order details"
        className={ICON_BUTTON}
      >
        <Eye className="h-4 w-4" />
      </button>
      <OverflowMenu
        label={`Manage ${order.orderNumber}`}
        trigger={
          <>
            {expanded ? "Close" : "Manage"}
            <ChevronDown className={`h-3.5 w-3.5 transition ${expanded ? "rotate-180" : ""}`} />
          </>
        }
        triggerClassName={MANAGE_TRIGGER}
        items={menuItems}
      />
    </div>
  );
}

/* ---- Virtualized row (desktop table grid) -------------------------------- */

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
        <div className="px-4 py-3">
          <input
            type="checkbox"
            checked={data.selectedIds.has(order._id)}
            onChange={() => data.onToggleSelect(order._id)}
            className="mt-0.5 h-4 w-4 accent-[#1B3B2B]"
            aria-label={`Select ${order.orderNumber}`}
          />
        </div>
        <div className="px-4 py-3">
          <button
            type="button"
            onClick={() => data.onOpenDetails(order._id)}
            className="text-left font-semibold text-bottle underline decoration-brass/50 underline-offset-4 transition hover:text-charcoal"
          >
            {order.orderNumber}
          </button>
          <div className="mt-0.5 whitespace-nowrap text-xs text-charcoal/60">{formatPkDateTime(order.createdAt)}</div>
          {data.repeatOrderIds.has(order._id) && (
            <span className="mt-1.5 inline-flex items-center gap-1 border border-amber-700/30 bg-amber-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-amber-900">
              <AlertTriangle className="h-3 w-3" />
              Repeat (24h)
            </span>
          )}
        </div>
        <div className="min-w-0 px-4 py-3"><CustomerMeta order={order} /></div>
        <div className="min-w-0 px-4 py-3 text-charcoal/80"><ItemsMeta order={order} /></div>
        <div className="px-4 py-3"><PaymentMeta order={order} /></div>
        <div className="px-4 py-3">
          <span className={`inline-flex border px-2 py-1 text-[10px] font-bold uppercase tracking-[0.12em] ${statusTone(order.fulfillment.status)}`}>
            {STATUS_LABELS[order.fulfillment.status]}
          </span>
        </div>
        <div className="px-4 py-3"><CourierMeta order={order} /></div>
        <div className="px-4 py-3 whitespace-nowrap font-semibold text-charcoal tabular-nums">{money(order.payment.totalPkr)}</div>
        <div className="px-4 py-3">
          <RowActions
            order={order}
            expanded={expanded}
            advancing={data.advancingId === order._id}
            menuItems={data.onMenuItems(order, expanded)}
            onAdvance={() => data.onAdvance(order)}
            onOpenDetails={() => data.onOpenDetails(order._id)}
          />
        </div>
      </div>
      {expanded && (
        <OrderEditor
          key={`${order._id}:${order.statusHistory?.length ?? 0}:${order.payment.isPaid}`}
          order={order}
          onSaved={data.onSaved}
          onError={data.onError}
        />
      )}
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
    defaultRowHeight: 92,
    initialRowHeights: rowData.orders.map((order) =>
      order._id === rowData.expandedOrderId ? 460 : 92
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
      rowData.advancingId,
      rowData.onToggleSelect,
      rowData.onToggleExpand,
      rowData.onOpenDetails,
      rowData.onAdvance,
      rowData.onMenuItems,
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
        <div className="min-w-[1080px]">
          <div className={`grid ${ORDER_GRID_COLS} bg-sand/80 text-xs uppercase tracking-[0.14em] text-charcoal/60`}>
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

/* ---- Mobile card (< md) --------------------------------------------------- */

function OrderCard({
  order,
  selected,
  expanded,
  isRepeat,
  advancing,
  menuItems,
  onToggleSelect,
  onOpenDetails,
  onAdvance,
  onSaved,
  onError,
}: {
  order: AdminOrder;
  selected: boolean;
  expanded: boolean;
  isRepeat: boolean;
  advancing: boolean;
  menuItems: OverflowMenuItem[];
  onToggleSelect: () => void;
  onOpenDetails: () => void;
  onAdvance: () => void;
  onSaved: (order: AdminOrder) => void;
  onError: (message: string) => void;
}) {
  const nextStep = ORDER_NEXT_STEP[order.fulfillment.status];
  return (
    <article className="border border-brass/40 bg-white/85">
      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <input
              type="checkbox"
              checked={selected}
              onChange={onToggleSelect}
              className="mt-1 h-4 w-4 shrink-0 accent-[#1B3B2B]"
              aria-label={`Select ${order.orderNumber}`}
            />
            <div className="min-w-0">
              <button
                type="button"
                onClick={onOpenDetails}
                className="font-semibold text-bottle underline decoration-brass/50 underline-offset-4 transition hover:text-charcoal"
              >
                {order.orderNumber}
              </button>
              <div className="mt-0.5 text-xs text-charcoal/60">{formatPkDateTime(order.createdAt)}</div>
              {isRepeat && (
                <span className="mt-1.5 inline-flex items-center gap-1 border border-amber-700/30 bg-amber-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-amber-900">
                  <AlertTriangle className="h-3 w-3" />
                  Repeat (24h)
                </span>
              )}
            </div>
          </div>
          <span className={`shrink-0 border px-2 py-1 text-[10px] font-bold uppercase tracking-[0.12em] ${statusTone(order.fulfillment.status)}`}>
            {STATUS_LABELS[order.fulfillment.status]}
          </span>
        </div>

        <div className="mt-3 space-y-1.5 border-t border-brass/20 pt-3 text-sm">
          <CustomerMeta order={order} />
          <div className="pt-1 text-charcoal/80"><ItemsMeta order={order} /></div>
        </div>

        <div className="mt-3 flex items-center justify-between gap-3 text-sm">
          <PaymentMeta order={order} />
          <div className="whitespace-nowrap font-semibold text-charcoal tabular-nums">{money(order.payment.totalPkr)}</div>
        </div>

        <div className="mt-3 flex items-center gap-1.5">
          {nextStep && (
            <button type="button" onClick={onAdvance} disabled={advancing} className={`${PRIMARY_BUTTON} flex-1`}>
              {advancing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
              {nextStep.label}
            </button>
          )}
          <button
            type="button"
            onClick={onOpenDetails}
            aria-label={`View details for ${order.orderNumber}`}
            title="Order details"
            className={ICON_BUTTON}
          >
            <Eye className="h-4 w-4" />
          </button>
          <OverflowMenu
            label={`Manage ${order.orderNumber}`}
            trigger={
              <>
                {expanded ? "Close" : "Manage"}
                <ChevronDown className={`h-3.5 w-3.5 transition ${expanded ? "rotate-180" : ""}`} />
              </>
            }
            triggerClassName={MANAGE_TRIGGER}
            items={menuItems}
          />
        </div>
      </div>
      {expanded && (
        <OrderEditor
          key={`${order._id}:${order.statusHistory?.length ?? 0}:${order.payment.isPaid}`}
          order={order}
          onSaved={onSaved}
          onError={onError}
        />
      )}
    </article>
  );
}

function VirtualOrderCard({ index, style, ariaAttributes, ...data }: RowComponentProps<OrderRowData>) {
  const order = data.orders[index];
  if (!order) return null;
  const expanded = data.expandedOrderId === order._id;
  return (
    <div {...ariaAttributes} style={style} className="pb-3">
      <OrderCard
        order={order}
        selected={data.selectedIds.has(order._id)}
        expanded={expanded}
        isRepeat={data.repeatOrderIds.has(order._id)}
        advancing={data.advancingId === order._id}
        menuItems={data.onMenuItems(order, expanded)}
        onToggleSelect={() => data.onToggleSelect(order._id)}
        onOpenDetails={() => data.onOpenDetails(order._id)}
        onAdvance={() => data.onAdvance(order)}
        onSaved={data.onSaved}
        onError={data.onError}
      />
    </div>
  );
}

function VirtualOrderCards({ resetKey, ...rowData }: OrderRowData & { resetKey: string }) {
  const listRef = useListRef(null);
  const rowHeights = useDynamicRowHeight({ defaultRowHeight: 230, key: resetKey });
  const rowProps = useMemo<OrderRowData>(
    () => ({ ...rowData }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      rowData.orders,
      rowData.selectedIds,
      rowData.expandedOrderId,
      rowData.repeatOrderIds,
      rowData.advancingId,
      rowData.onToggleSelect,
      rowData.onToggleExpand,
      rowData.onOpenDetails,
      rowData.onAdvance,
      rowData.onMenuItems,
      rowData.onSaved,
      rowData.onError,
    ]
  );
  const rowKey = useCallback(
    (index: number, data: OrderRowData) => data.orders[index]?._id ?? index,
    []
  );
  return (
    <List
      listRef={listRef}
      rowComponent={VirtualOrderCard}
      rowCount={rowData.orders.length}
      rowHeight={rowHeights}
      rowProps={rowProps}
      rowKey={rowKey}
      overscanCount={4}
      scrollElement="window"
      defaultHeight={800}
      aria-label="Orders"
    />
  );
}

/* ---- Static table row (< threshold, desktop) ------------------------------ */

function OrderTableRow({
  order,
  selected,
  expanded,
  isRepeat,
  advancing,
  menuItems,
  onToggleSelect,
  onOpenDetails,
  onAdvance,
  onSaved,
  onError,
}: {
  order: AdminOrder;
  selected: boolean;
  expanded: boolean;
  isRepeat: boolean;
  advancing: boolean;
  menuItems: OverflowMenuItem[];
  onToggleSelect: () => void;
  onOpenDetails: () => void;
  onAdvance: () => void;
  onSaved: (order: AdminOrder) => void;
  onError: (message: string) => void;
}) {
  return (
    <>
      <tr className="align-top hover:bg-sand/45">
        <td className="px-4 py-3">
          <input type="checkbox" checked={selected} onChange={onToggleSelect} className="mt-0.5 h-4 w-4 accent-[#1B3B2B]" aria-label={`Select ${order.orderNumber}`} />
        </td>
        <td className="px-4 py-3">
          <button
            type="button"
            onClick={onOpenDetails}
            className="font-semibold text-bottle underline decoration-brass/50 underline-offset-4 transition hover:text-charcoal"
          >
            {order.orderNumber}
          </button>
          <div className="mt-0.5 whitespace-nowrap text-xs text-charcoal/60">{formatPkDateTime(order.createdAt)}</div>
          {isRepeat && (
            <span className="mt-1.5 inline-flex items-center gap-1 border border-amber-700/30 bg-amber-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-amber-900">
              <AlertTriangle className="h-3 w-3" />
              Repeat (24h)
            </span>
          )}
        </td>
        <td className="min-w-0 px-4 py-3"><CustomerMeta order={order} /></td>
        <td className="max-w-[280px] px-4 py-3 text-charcoal/80"><ItemsMeta order={order} /></td>
        <td className="px-4 py-3"><PaymentMeta order={order} /></td>
        <td className="px-4 py-3">
          <span className={`inline-flex border px-2 py-1 text-[10px] font-bold uppercase tracking-[0.12em] ${statusTone(order.fulfillment.status)}`}>
            {STATUS_LABELS[order.fulfillment.status]}
          </span>
        </td>
        <td className="px-4 py-3"><CourierMeta order={order} /></td>
        <td className="px-4 py-3 whitespace-nowrap font-semibold text-charcoal tabular-nums">{money(order.payment.totalPkr)}</td>
        <td className="px-4 py-3 text-right">
          <RowActions
            order={order}
            expanded={expanded}
            advancing={advancing}
            menuItems={menuItems}
            onAdvance={onAdvance}
            onOpenDetails={onOpenDetails}
          />
        </td>
      </tr>
      {expanded && (
        <tr>
          <td colSpan={9} className="p-0">
            <OrderEditor
              key={`${order._id}:${order.statusHistory?.length ?? 0}:${order.payment.isPaid}`}
              order={order}
              onSaved={onSaved}
              onError={onError}
            />
          </td>
        </tr>
      )}
    </>
  );
}

/* ---- KPI card -------------------------------------------------------------- */

function KpiCard({
  label,
  value,
  hint,
  accent,
  active = false,
  onClick,
}: {
  label: string;
  value: string;
  hint: string;
  accent: "bottle" | "brass" | "amber";
  active?: boolean;
  onClick?: () => void;
}) {
  const accentBar =
    accent === "amber" ? "bg-amber-600" : accent === "brass" ? "bg-brass" : "bg-bottle";
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`relative overflow-hidden border bg-white/80 p-4 pl-5 text-left transition touch-manipulation ${
        active ? "border-bottle ring-1 ring-bottle" : "border-brass/40 hover:border-bottle/60"
      }`}
    >
      <span className={`absolute inset-y-0 left-0 w-1 ${accentBar}`} aria-hidden="true" />
      <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-charcoal/60">{label}</div>
      <div className="mt-1 whitespace-nowrap font-serif text-2xl text-bottle tabular-nums sm:text-3xl">{value}</div>
      <div className="mt-1 text-xs text-charcoal/65">{hint}</div>
    </button>
  );
}

/* ---- Main view -------------------------------------------------------------- */

export function OrdersView({
  orders,
  setOrders,
  lowStockCount,
  onNavigateInventory,
  showToast,
}: {
  orders: AdminOrder[];
  setOrders: React.Dispatch<React.SetStateAction<AdminOrder[]>>;
  lowStockCount: number;
  onNavigateInventory: () => void;
  showToast: (message: string) => void;
}) {
  const [statusFilter, setStatusFilter] = useState<(typeof STATUS_FILTERS)[number]>("ALL");
  const [quickFilter, setQuickFilter] = useState<QuickFilter | null>(null);
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  const [drawerOrderId, setDrawerOrderId] = useState<string | null>(null);
  const [advancingId, setAdvancingId] = useState<string | null>(null);
  const [pendingBulk, setPendingBulk] = useState<OrderStatus | null>(null);
  const [pendingCancel, setPendingCancel] = useState<AdminOrder | null>(null);
  const [bulkLoading, setBulkLoading] = useState(false);

  const filteredOrders = useMemo(() => {
    const query = deferredSearch.trim().toLowerCase();
    const todayStart = karachiTodayStartMs();
    return orders.filter((order) => {
      if (statusFilter !== "ALL" && order.fulfillment.status !== statusFilter) return false;
      if (quickFilter === "today" && new Date(order.createdAt).getTime() < todayStart) return false;
      if (quickFilter === "cod" && !isCodOutstanding(order)) return false;
      if (quickFilter === "prepaid" && !isUnverifiedPrepaid(order)) return false;
      if (!query) return true;
      return (
        order.orderNumber.toLowerCase().includes(query) ||
        order.customer.phone.toLowerCase().includes(query) ||
        order.customer.name.toLowerCase().includes(query)
      );
    });
  }, [orders, deferredSearch, statusFilter, quickFilter]);

  const counts = useMemo(() => {
    const result: Record<string, number> = { ALL: orders.length };
    for (const status of FULFILLMENT_STATUSES) result[status] = 0;
    for (const order of orders) result[order.fulfillment.status] += 1;
    return result;
  }, [orders]);

  const orderKpis = useMemo(() => {
    const todayMs = karachiTodayStartMs();
    let todaysOrders = 0;
    let codOutstandingPkr = 0;
    let codOutstandingCount = 0;
    let unverifiedPrepaid = 0;
    for (const order of orders) {
      if (new Date(order.createdAt).getTime() >= todayMs) todaysOrders += 1;
      if (isCodOutstanding(order)) {
        codOutstandingPkr += order.payment.totalPkr;
        codOutstandingCount += 1;
      }
      if (isUnverifiedPrepaid(order)) unverifiedPrepaid += 1;
    }
    return { todaysOrders, codOutstandingPkr, codOutstandingCount, unverifiedPrepaid };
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
    [setOrders, showToast]
  );

  const toggleAllVisible = useCallback(() => {
    setSelectedIds((current) => {
      const visibleIds = filteredOrders.map((order) => order._id);
      const allSelected = visibleIds.every((id) => current.has(id));
      const next = new Set(current);
      if (allSelected) visibleIds.forEach((id) => next.delete(id));
      else visibleIds.forEach((id) => next.add(id));
      return next;
    });
  }, [filteredOrders]);

  const advanceOrder = useCallback(
    async (order: AdminOrder) => {
      const nextStep = ORDER_NEXT_STEP[order.fulfillment.status];
      if (!nextStep || advancingId) return;
      setAdvancingId(order._id);
      try {
        const res = await fetch(`/api/admin/orders/${order._id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: nextStep.status }),
        });
        const data = await readApi<{ order: AdminOrder }>(res);
        setOrders((current) =>
          current.map((item) => (item._id === data.order._id ? data.order : item))
        );
        showToast(`${data.order.orderNumber} → ${STATUS_LABELS[nextStep.status]}.`);
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Unable to update order.");
      } finally {
        setAdvancingId(null);
      }
    },
    [advancingId, setOrders, showToast]
  );

  const togglePaid = useCallback(
    async (order: AdminOrder) => {
      try {
        const res = await fetch(`/api/admin/orders/${order._id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ isPaid: !order.payment.isPaid }),
        });
        const data = await readApi<{ order: AdminOrder }>(res);
        setOrders((current) =>
          current.map((item) => (item._id === data.order._id ? data.order : item))
        );
        showToast(`${data.order.orderNumber} marked ${data.order.payment.isPaid ? "paid" : "unpaid"}.`);
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Unable to update payment.");
      }
    },
    [setOrders, showToast]
  );

  const cancelOrder = useCallback(
    async (order: AdminOrder) => {
      setBulkLoading(true);
      try {
        const res = await fetch(`/api/admin/orders/${order._id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: "CANCELLED", note: "Cancelled from admin" }),
        });
        const data = await readApi<{ order: AdminOrder }>(res);
        setOrders((current) =>
          current.map((item) => (item._id === data.order._id ? data.order : item))
        );
        showToast(`${data.order.orderNumber} cancelled.`);
      } catch (err) {
        showToast(err instanceof Error ? err.message : "Unable to cancel order.");
      } finally {
        setBulkLoading(false);
        setPendingCancel(null);
      }
    },
    [setOrders, showToast]
  );

  const buildMenuItems = useCallback(
    (order: AdminOrder, expanded: boolean): OverflowMenuItem[] => {
      const items: OverflowMenuItem[] = [
        { label: "View details", icon: Eye, onSelect: () => setDrawerOrderId(order._id) },
        {
          label: expanded ? "Close editor" : "Manage order",
          icon: ChevronDown,
          onSelect: () => toggleOrderExpanded(order._id),
        },
        {
          label: "WhatsApp customer",
          icon: MessageCircle,
          onSelect: () => window.open(whatsappConfirmHref(order), "_blank", "noopener"),
        },
        {
          label: order.payment.isPaid ? "Mark as unpaid" : "Mark as paid",
          icon: CheckCircle2,
          onSelect: () => void togglePaid(order),
        },
      ];
      if (ALLOWED_TRANSITIONS[order.fulfillment.status].includes("CANCELLED")) {
        items.push({
          label: "Cancel order",
          icon: X,
          danger: true,
          onSelect: () => setPendingCancel(order),
        });
      }
      return items;
    },
    [toggleOrderExpanded, togglePaid]
  );

  async function exportCsv() {
    try {
      const params = new URLSearchParams();
      if (selectedIds.size > 0) params.set("ids", Array.from(selectedIds).join(","));
      if (statusFilter !== "ALL") params.set("status", statusFilter);
      if (deferredSearch.trim()) params.set("search", deferredSearch.trim());
      const res = await fetch(`/api/admin/orders/export?${params.toString()}`);
      if (!res.ok) {
        const json = (await res.json().catch(() => null)) as { error?: string } | null;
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

  async function runBulkUpdate(status: OrderStatus) {
    setBulkLoading(true);
    try {
      const res = await fetch("/api/admin/orders/bulk", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderIds: Array.from(selectedIds), status }),
      });
      const data = await readApi<{
        matched: number;
        modified: number;
        skipped: Array<{ orderId: string; orderNumber: string; status: string }>;
      }>(res);
      const skippedIds = new Set(data.skipped.map((entry) => entry.orderId));
      setOrders((current) =>
        current.map((order) =>
          selectedIds.has(order._id) && !skippedIds.has(order._id)
            ? { ...order, fulfillment: { ...order.fulfillment, status } }
            : order
        )
      );
      setSelectedIds(new Set());
      const skippedNote =
        data.skipped.length > 0
          ? ` ${data.skipped.length} skipped (${data.skipped
              .slice(0, 3)
              .map((entry) => entry.orderNumber)
              .join(", ")}${data.skipped.length > 3 ? "…" : ""} — already ${STATUS_LABELS[status]} or past that stage).`
          : "";
      showToast(`${data.modified} order${data.modified === 1 ? "" : "s"} → ${STATUS_LABELS[status]}.${skippedNote}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Bulk update failed.");
    } finally {
      setBulkLoading(false);
      setPendingBulk(null);
    }
  }

  function printPackingSlips() {
    const selected = orders.filter((order) => selectedIds.has(order._id));
    if (selected.length === 0) return;
    const win = window.open("", "_blank", "noopener");
    if (!win) {
      showToast("Pop-up blocked — allow pop-ups to print packing slips.");
      return;
    }
    win.document.write(packingSlipsHtml(selected));
    win.document.close();
  }

  const handleAdvance = useCallback(
    (order: AdminOrder) => {
      void advanceOrder(order);
    },
    [advanceOrder]
  );

  const resetKey = `${statusFilter}:${deferredSearch}:${quickFilter ?? ""}`;
  const useVirtual = filteredOrders.length >= ADMIN_VIRTUALIZE_THRESHOLD;

  const rowData: OrderRowData = {
    orders: filteredOrders,
    selectedIds,
    expandedOrderId,
    repeatOrderIds,
    advancingId,
    onToggleSelect: toggleOrder,
    onToggleExpand: toggleOrderExpanded,
    onOpenDetails: setDrawerOrderId,
    onAdvance: handleAdvance,
    onMenuItems: buildMenuItems,
    onSaved: handleOrderSaved,
    onError: showToast,
  };

  const bulkPendingCount = useMemo(
    () =>
      orders.filter(
        (order) => selectedIds.has(order._id) && order.fulfillment.status === "PENDING"
      ).length,
    [orders, selectedIds]
  );
  const bulkConfirmedCount = useMemo(
    () =>
      orders.filter(
        (order) => selectedIds.has(order._id) && order.fulfillment.status === "CONFIRMED"
      ).length,
    [orders, selectedIds]
  );

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Today's Orders"
          value={String(orderKpis.todaysOrders)}
          hint="Placed since midnight (PKT)"
          accent="bottle"
          active={quickFilter === "today"}
          onClick={() => startTransition(() => setQuickFilter((f) => (f === "today" ? null : "today")))}
        />
        <KpiCard
          label="COD Outstanding"
          value={money(orderKpis.codOutstandingPkr)}
          hint={`${orderKpis.codOutstandingCount} unpaid COD order${orderKpis.codOutstandingCount === 1 ? "" : "s"}`}
          accent="brass"
          active={quickFilter === "cod"}
          onClick={() => startTransition(() => setQuickFilter((f) => (f === "cod" ? null : "cod")))}
        />
        <KpiCard
          label="Unverified Prepaid"
          value={String(orderKpis.unverifiedPrepaid)}
          hint="Bank / wallet payments awaiting check"
          accent={orderKpis.unverifiedPrepaid > 0 ? "amber" : "bottle"}
          active={quickFilter === "prepaid"}
          onClick={() => startTransition(() => setQuickFilter((f) => (f === "prepaid" ? null : "prepaid")))}
        />
        <KpiCard
          label="Low Stock SKUs"
          value={String(lowStockCount)}
          hint="Variants at 3 units or fewer → Inventory"
          accent={lowStockCount > 0 ? "amber" : "bottle"}
          onClick={onNavigateInventory}
        />
      </div>

      <div className="flex flex-col gap-4 border border-brass/40 bg-white/70 p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 lg:flex-wrap lg:overflow-visible">
          {STATUS_FILTERS.map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => startTransition(() => setStatusFilter(status))}
              className={`${CHIP_BASE} ${
                statusFilter === status
                  ? "border-bottle bg-bottle text-kora"
                  : "border-brass/50 bg-kora text-charcoal/80 hover:border-bottle hover:text-bottle"
              }`}
            >
              {status === "ALL" ? "All" : STATUS_LABELS[status]}
              <span className="ml-2 text-[10px] opacity-75 tabular-nums">{counts[status] ?? 0}</span>
            </button>
          ))}
          {quickFilter && (
            <button
              type="button"
              onClick={() => startTransition(() => setQuickFilter(null))}
              className={`${CHIP_BASE} border-amber-700/30 bg-amber-50 text-amber-900 hover:border-amber-700`}
            >
              Clear card filter ×
            </button>
          )}
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <label className="relative block">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal/50" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search order, customer, or phone"
              className="w-full border border-brass/60 bg-kora py-2 pl-9 pr-3 text-sm text-charcoal outline-none placeholder:text-charcoal/45 focus:border-bottle sm:w-72"
            />
          </label>
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center justify-center gap-2 border border-bottle/30 bg-kora px-3 py-2 text-xs font-bold uppercase tracking-[0.14em] text-bottle transition hover:bg-bottle hover:text-kora touch-manipulation"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
        </div>
      </div>

      {selectedIds.size > 0 && (
        <div className="flex flex-col gap-3 border border-bottle bg-bottle px-4 py-3 text-kora sm:flex-row sm:items-center sm:justify-between">
          <div className="text-sm font-semibold tabular-nums">
            {selectedIds.size} order{selectedIds.size === 1 ? "" : "s"} selected
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setPendingBulk("CONFIRMED")}
              disabled={bulkLoading || bulkPendingCount === 0}
              title={bulkPendingCount === 0 ? "No pending orders selected" : undefined}
              className="inline-flex items-center gap-1.5 bg-kora px-3 py-2 text-xs font-bold uppercase tracking-[0.12em] text-bottle transition hover:bg-sand disabled:opacity-50 touch-manipulation"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Confirm{bulkPendingCount > 0 && ` (${bulkPendingCount})`}
            </button>
            <button
              type="button"
              onClick={() => setPendingBulk("PACKED")}
              disabled={bulkLoading || bulkConfirmedCount === 0}
              title={bulkConfirmedCount === 0 ? "No confirmed orders selected" : undefined}
              className="inline-flex items-center gap-1.5 bg-kora px-3 py-2 text-xs font-bold uppercase tracking-[0.12em] text-bottle transition hover:bg-sand disabled:opacity-50 touch-manipulation"
            >
              <PackageCheck className="h-3.5 w-3.5" />
              Mark Packed{bulkConfirmedCount > 0 && ` (${bulkConfirmedCount})`}
            </button>
            <button
              type="button"
              onClick={printPackingSlips}
              className="inline-flex items-center gap-1.5 border border-kora/40 px-3 py-2 text-xs font-bold uppercase tracking-[0.12em] text-kora transition hover:bg-kora/10 touch-manipulation"
            >
              <Printer className="h-3.5 w-3.5" />
              Print Packing Slips
            </button>
            <button
              type="button"
              onClick={() => setSelectedIds(new Set())}
              className="px-2 py-2 text-xs font-bold uppercase tracking-[0.12em] text-kora/80 transition hover:text-kora touch-manipulation"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {filteredOrders.length === 0 ? (
        <div className="border border-brass/40 bg-white/80 px-4 py-14 text-center">
          <Inbox className="mx-auto mb-3 h-8 w-8 text-brass" />
          <p className="font-serif text-xl text-bottle">No orders match this view</p>
          <p className="mt-1 text-sm text-charcoal/65">
            {orders.length === 0
              ? "Orders placed on the storefront will appear here."
              : "Try a different status, card filter, or search."}
          </p>
        </div>
      ) : (
        <>
          {/* Mobile: stacked cards */}
          <div className="md:hidden">
            {useVirtual ? (
              <VirtualOrderCards resetKey={resetKey} {...rowData} />
            ) : (
              <div className="space-y-3">
                {filteredOrders.map((order) => {
                  const expanded = expandedOrderId === order._id;
                  return (
                    <OrderCard
                      key={order._id}
                      order={order}
                      selected={selectedIds.has(order._id)}
                      expanded={expanded}
                      isRepeat={repeatOrderIds.has(order._id)}
                      advancing={advancingId === order._id}
                      menuItems={buildMenuItems(order, expanded)}
                      onToggleSelect={() => toggleOrder(order._id)}
                      onOpenDetails={() => setDrawerOrderId(order._id)}
                      onAdvance={() => void advanceOrder(order)}
                      onSaved={handleOrderSaved}
                      onError={showToast}
                    />
                  );
                })}
              </div>
            )}
          </div>

          {/* Desktop: table (< threshold) or virtualized grid */}
          <div className="hidden md:block">
            {useVirtual ? (
              <VirtualOrdersTable resetKey={resetKey} onToggleAll={toggleAllVisible} {...rowData} />
            ) : (
              <div className="overflow-x-auto border border-brass/40 bg-white/80">
                <table className="min-w-[1080px] w-full text-left text-sm">
                  <thead className="bg-sand/80 text-xs uppercase tracking-[0.14em] text-charcoal/60">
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
                    {filteredOrders.map((order) => {
                      const expanded = expandedOrderId === order._id;
                      return (
                        <OrderTableRow
                          key={order._id}
                          order={order}
                          selected={selectedIds.has(order._id)}
                          expanded={expanded}
                          isRepeat={repeatOrderIds.has(order._id)}
                          advancing={advancingId === order._id}
                          menuItems={buildMenuItems(order, expanded)}
                          onToggleSelect={() => toggleOrder(order._id)}
                          onOpenDetails={() => setDrawerOrderId(order._id)}
                          onAdvance={() => void advanceOrder(order)}
                          onSaved={handleOrderSaved}
                          onError={showToast}
                        />
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {drawerOrder && (
        <OrderDrawer
          order={drawerOrder}
          onClose={() => setDrawerOrderId(null)}
          onAdvance={(order) => void advanceOrder(order)}
          advancing={advancingId === drawerOrder._id}
        />
      )}

      <ConfirmDialog
        open={pendingBulk !== null}
        title={pendingBulk === "CONFIRMED" ? "Confirm selected orders?" : "Mark selected orders packed?"}
        body={
          pendingBulk === "CONFIRMED"
            ? `${bulkPendingCount} pending order${bulkPendingCount === 1 ? "" : "s"} will move to Confirmed. Selected orders already past this stage are skipped.`
            : `${bulkConfirmedCount} confirmed order${bulkConfirmedCount === 1 ? "" : "s"} will move to Packed. Selected orders that can't move are skipped.`
        }
        confirmLabel={pendingBulk === "CONFIRMED" ? "Confirm orders" : "Mark packed"}
        busy={bulkLoading}
        onConfirm={() => pendingBulk && void runBulkUpdate(pendingBulk)}
        onCancel={() => setPendingBulk(null)}
      />

      <ConfirmDialog
        open={pendingCancel !== null}
        title={`Cancel ${pendingCancel?.orderNumber ?? "order"}?`}
        body="The order will be marked Cancelled and moved out of the fulfillment queue. This can't be undone from the dashboard."
        confirmLabel="Cancel order"
        busy={bulkLoading}
        danger
        onConfirm={() => pendingCancel && void cancelOrder(pendingCancel)}
        onCancel={() => setPendingCancel(null)}
      />
    </div>
  );
}
