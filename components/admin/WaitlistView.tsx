"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  List,
  useDynamicRowHeight,
  useListRef,
  type RowComponentProps,
} from "react-window";
import { Download, Inbox, MessageCircle, Search } from "lucide-react";
import { formatPkDate } from "@/components/admin/shared";
import type { AdminWaitlistEntry } from "@/components/admin/types";

const ADMIN_VIRTUALIZE_THRESHOLD = 30;

const WAITLIST_GRID_COLS =
  "grid-cols-[minmax(8rem,1.2fr)_minmax(8rem,1fr)_minmax(10rem,1.6fr)_minmax(6.5rem,0.8fr)_4rem]";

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
      <div className="px-4 py-3">
        {entry.name ? (
          <span className="font-medium text-charcoal">{entry.name}</span>
        ) : (
          <span className="text-charcoal/50">—</span>
        )}
      </div>
      <div className="px-4 py-3">
        {phone ? (
          <span className="font-medium tabular-nums text-charcoal">{formatWaitlistPhone(phone)}</span>
        ) : (
          <span className="text-charcoal/50">—</span>
        )}
      </div>
      <div className="min-w-0 truncate px-4 py-3 text-charcoal/80">
        {email || <span className="text-charcoal/50">—</span>}
      </div>
      <div className="px-4 py-3 whitespace-nowrap text-charcoal/70">
        {formatPkDate(entry.createdAt)}
      </div>
      <div className="px-4 py-3 text-right">
        {waHref && (
          <a
            href={waHref}
            target="_blank"
            rel="noreferrer"
            aria-label={`Message ${entry.name || formatWaitlistPhone(phone)} on WhatsApp`}
            title="Message on WhatsApp"
            className="inline-flex h-9 w-9 items-center justify-center border border-brass/50 text-charcoal transition hover:border-whatsapp hover:text-whatsapp touch-manipulation"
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
    defaultRowHeight: 56,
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
          <div className={`grid ${WAITLIST_GRID_COLS} bg-sand/80 text-xs uppercase tracking-[0.14em] text-charcoal/60`}>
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

export function WaitlistView({
  waitlist,
  waitlistTotal,
  showToast,
}: {
  waitlist: AdminWaitlistEntry[];
  waitlistTotal: number;
  showToast: (message: string) => void;
}) {
  const [waitlistSearch, setWaitlistSearch] = useState("");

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

  async function exportWaitlistCsv() {
    try {
      const params = new URLSearchParams();
      if (waitlistSearch.trim()) params.set("search", waitlistSearch.trim());
      const res = await fetch(`/api/admin/waitlist/export?${params.toString()}`);
      if (!res.ok) {
        const json = (await res.json().catch(() => null)) as { error?: string } | null;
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

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 border border-brass/40 bg-white/70 p-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="font-serif text-2xl text-bottle">Early Access Waitlist</h2>
          <p className="mt-1 text-sm text-charcoal/70">
            {waitlistTotal} signup{waitlistTotal === 1 ? "" : "s"} · {waitlistWhatsappCount} reachable on WhatsApp
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <label className="relative block">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-charcoal/50" />
            <input
              value={waitlistSearch}
              onChange={(event) => setWaitlistSearch(event.target.value)}
              placeholder="Search name, phone, or email"
              className="w-full border border-brass/60 bg-kora py-2 pl-9 pr-3 text-sm text-charcoal outline-none placeholder:text-charcoal/45 focus:border-bottle sm:w-80"
            />
          </label>
          <button
            type="button"
            onClick={exportWaitlistCsv}
            className="inline-flex items-center justify-center gap-2 border border-bottle/30 bg-kora px-3 py-2 text-xs font-bold uppercase tracking-[0.14em] text-bottle transition hover:bg-bottle hover:text-kora touch-manipulation"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
        </div>
      </div>

      {filteredWaitlist.length === 0 ? (
        <div className="border border-brass/40 bg-white/80 px-4 py-14 text-center">
          <Inbox className="mx-auto mb-3 h-8 w-8 text-brass" />
          <p className="font-serif text-xl text-bottle">
            {waitlist.length === 0 ? "The early access list is empty" : "No signups match this search"}
          </p>
        </div>
      ) : filteredWaitlist.length >= ADMIN_VIRTUALIZE_THRESHOLD ? (
        <VirtualWaitlistTable entries={filteredWaitlist} resetKey={waitlistSearch} />
      ) : (
        <div className="overflow-x-auto border border-brass/40 bg-white/80">
          <table className="min-w-[760px] w-full text-left text-sm">
            <thead className="bg-sand/80 text-xs uppercase tracking-[0.14em] text-charcoal/60">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Joined</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-brass/20">
              {filteredWaitlist.map((entry) => {
                const { phone, email } = splitWaitlistContact(entry.contact);
                const waHref = waitlistWhatsappHref(entry.contact);
                return (
                  <tr key={entry._id} className="hover:bg-sand/45">
                    <td className="px-4 py-3">
                      {entry.name ? (
                        <span className="font-medium text-charcoal">{entry.name}</span>
                      ) : (
                        <span className="text-charcoal/50">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {phone ? (
                        <span className="font-medium tabular-nums text-charcoal">
                          {formatWaitlistPhone(phone)}
                        </span>
                      ) : (
                        <span className="text-charcoal/50">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-charcoal/80">
                      {email || <span className="text-charcoal/50">—</span>}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-charcoal/70">
                      {formatPkDate(entry.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {waHref && (
                        <a
                          href={waHref}
                          target="_blank"
                          rel="noreferrer"
                          aria-label={`Message ${entry.name || formatWaitlistPhone(phone)} on WhatsApp`}
                          title="Message on WhatsApp"
                          className="inline-flex h-9 w-9 items-center justify-center border border-brass/50 text-charcoal transition hover:border-whatsapp hover:text-whatsapp touch-manipulation"
                        >
                          <MessageCircle className="h-4 w-4" />
                        </a>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
