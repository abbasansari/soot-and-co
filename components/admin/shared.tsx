"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, MoreVertical, X } from "lucide-react";
import type { OrderStatus } from "@/lib/fulfillment";

export function money(value: number): string {
  return `PKR ${value.toLocaleString("en-PK")}`;
}

const PK_DATE_TIME = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Karachi",
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

const PK_DATE = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Karachi",
  day: "numeric",
  month: "short",
  year: "numeric",
});

function partsOf(formatter: Intl.DateTimeFormat, date: Date) {
  const parts = formatter.formatToParts(date);
  return (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "";
}

/** "2 Jan 2027, 5:53 PM" in Pakistan time regardless of the viewer's timezone. */
export function formatPkDateTime(value: string | Date): string {
  const date = value instanceof Date ? value : new Date(value);
  const get = partsOf(PK_DATE_TIME, date);
  return `${get("day")} ${get("month")} ${get("year")}, ${get("hour")}:${get("minute")} ${get("dayPeriod").toUpperCase()}`;
}

/** "2 Jan 2027" in Pakistan time. */
export function formatPkDate(value: string | Date): string {
  const date = value instanceof Date ? value : new Date(value);
  return PK_DATE.format(date);
}

/** Start of today in Asia/Karachi, as a UTC instant (for "today's orders"). */
export function karachiTodayStartMs(now = new Date()): number {
  const get = partsOf(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Karachi",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }),
    now
  );
  // Midnight PKT = 19:00 UTC the previous day (PKT is UTC+5, no DST).
  return Date.UTC(Number(get("year")), Number(get("month")) - 1, Number(get("day"))) - 5 * 60 * 60 * 1000;
}

export function statusTone(status: OrderStatus): string {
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
      return "border-charcoal/15 bg-charcoal/5 text-charcoal/80";
  }
}

export function stockBadge(stock: number): { label: string; className: string } {
  if (stock === 0) {
    return { label: "Out of Stock", className: "border-red-800/20 bg-red-50 text-red-800" };
  }
  if (stock <= 3) {
    return { label: "Low Stock", className: "border-amber-700/25 bg-amber-50 text-amber-900" };
  }
  return { label: "In Stock", className: "border-emerald-700/20 bg-emerald-50 text-emerald-800" };
}

/** Square bordered icon button used across rows/cards — touch-tuned. */
export const ICON_BUTTON =
  "inline-flex h-9 w-9 items-center justify-center border border-brass/50 bg-kora text-charcoal transition hover:border-bottle hover:text-bottle touch-manipulation";

export const CHIP_BASE =
  "shrink-0 whitespace-nowrap border px-3 py-1.5 text-xs font-bold uppercase tracking-[0.12em] transition touch-manipulation";

export function StatusChip({ status, label }: { status: OrderStatus; label: string }) {
  return (
    <span className={`inline-flex border px-2 py-1 text-[10px] font-bold uppercase tracking-[0.12em] ${statusTone(status)}`}>
      {label}
    </span>
  );
}

export function ConfirmDialog({
  open,
  title,
  body,
  confirmLabel,
  busy = false,
  danger = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  body: string;
  confirmLabel: string;
  busy?: boolean;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onCancel();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onCancel]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 bg-charcoal/50 backdrop-blur-[2px]" onClick={busy ? undefined : onCancel} />
      <div className="absolute left-1/2 top-1/2 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 border border-brass/40 bg-kora p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <h2 className="font-serif text-2xl text-bottle">{title}</h2>
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            aria-label="Cancel"
            className={`${ICON_BUTTON} h-8 w-8`}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="mt-2 text-sm leading-6 text-charcoal/75">{body}</p>
        <div className="mt-5 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="border border-charcoal/20 bg-white/70 px-4 py-2 text-xs font-bold uppercase tracking-[0.14em] text-charcoal transition hover:border-bottle hover:text-bottle disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            autoFocus
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-bold uppercase tracking-[0.14em] text-kora transition disabled:opacity-60 ${
              danger ? "bg-red-800 hover:bg-red-900" : "bg-bottle hover:bg-charcoal"
            }`}
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export interface OverflowMenuItem {
  label: string;
  icon?: React.ComponentType<{ className?: string }>;
  onSelect: () => void;
  disabled?: boolean;
  danger?: boolean;
}

/** Compact "⋯" overflow menu for secondary actions (cache refresh, logout…). */
export function OverflowMenu({
  items,
  label = "More actions",
  trigger,
  triggerClassName,
}: {
  items: OverflowMenuItem[];
  label?: string;
  /** Custom trigger content; defaults to a "⋯" icon button. */
  trigger?: React.ReactNode;
  triggerClassName?: string;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={label}
        className={triggerClassName ?? `${ICON_BUTTON} bg-white/70`}
      >
        {trigger ?? <MoreVertical className="h-4 w-4" />}
      </button>
      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-50 mt-1 w-56 border border-brass/40 bg-kora py-1 shadow-xl"
        >
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              role="menuitem"
              disabled={item.disabled}
              onClick={() => {
                setOpen(false);
                item.onSelect();
              }}
              className={`flex w-full items-center gap-2 px-4 py-2.5 text-left text-xs font-bold uppercase tracking-[0.14em] transition disabled:opacity-50 ${
                item.danger ? "text-red-800 hover:bg-red-50" : "text-charcoal/80 hover:bg-sand hover:text-bottle"
              }`}
            >
              {item.icon && <item.icon className="h-4 w-4" />}
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
