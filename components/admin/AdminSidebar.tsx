"use client";

import { ChevronsLeft, ChevronsRight, X } from "lucide-react";

export interface AdminNavItem {
  key: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
  badgeTone?: "amber" | "neutral";
}

function NavList({
  items,
  active,
  collapsed,
  onSelect,
}: {
  items: AdminNavItem[];
  active: string;
  collapsed: boolean;
  onSelect: (key: string) => void;
}) {
  return (
    <nav aria-label="Admin sections" className="flex flex-col gap-1 px-3">
      {items.map((item) => {
        const isActive = active === item.key;
        return (
          <button
            key={item.key}
            type="button"
            onClick={() => onSelect(item.key)}
            title={collapsed ? item.label : undefined}
            aria-current={isActive ? "page" : undefined}
            className={`flex items-center gap-3 border px-3 py-2.5 text-left text-xs font-bold uppercase tracking-[0.14em] transition touch-manipulation ${
              collapsed ? "justify-center" : ""
            } ${
              isActive
                ? "border-bottle bg-bottle text-kora"
                : "border-transparent text-charcoal/70 hover:border-brass/50 hover:bg-sand hover:text-bottle"
            }`}
          >
            <item.icon className="h-4 w-4 shrink-0" />
            {!collapsed && <span className="min-w-0 flex-1 truncate">{item.label}</span>}
            {!collapsed && item.badge !== undefined && item.badge > 0 && (
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] tabular-nums ${
                  item.badgeTone === "amber"
                    ? "bg-amber-200 text-amber-950"
                    : isActive
                      ? "bg-kora/20 text-kora"
                      : "bg-sand text-bottle"
                }`}
              >
                {item.badge}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
}

function Brand({ collapsed }: { collapsed: boolean }) {
  return (
    <div className={`px-3 pb-5 pt-5 ${collapsed ? "text-center" : "px-5"}`}>
      <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-brass">Soot &amp; Co.</p>
      {!collapsed && <p className="mt-1 font-serif text-xl leading-6 text-bottle">Operations</p>}
    </div>
  );
}

export function AdminSidebar({
  items,
  active,
  collapsed,
  mobileOpen,
  onSelect,
  onToggleCollapsed,
  onCloseMobile,
}: {
  items: AdminNavItem[];
  active: string;
  collapsed: boolean;
  mobileOpen: boolean;
  onSelect: (key: string) => void;
  onToggleCollapsed: () => void;
  onCloseMobile: () => void;
}) {
  return (
    <>
      {/* Desktop rail — same canvas surface, separated by a whisper border. */}
      <aside
        className={`sticky top-0 hidden h-screen shrink-0 flex-col justify-between border-r border-brass/40 bg-kora transition-[width] duration-200 md:flex ${
          collapsed ? "w-16" : "w-60"
        }`}
      >
        <div>
          <Brand collapsed={collapsed} />
          <NavList items={items} active={active} collapsed={collapsed} onSelect={onSelect} />
        </div>
        <div className="border-t border-brass/30 p-3">
          <button
            type="button"
            onClick={onToggleCollapsed}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className={`flex w-full items-center gap-2 px-3 py-2 text-xs font-bold uppercase tracking-[0.14em] text-charcoal/60 transition hover:text-bottle touch-manipulation ${
              collapsed ? "justify-center" : ""
            }`}
          >
            {collapsed ? <ChevronsRight className="h-4 w-4" /> : <ChevronsLeft className="h-4 w-4" />}
            {!collapsed && "Collapse"}
          </button>
        </div>
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Admin navigation">
          <div className="absolute inset-0 bg-charcoal/50 backdrop-blur-[2px]" onClick={onCloseMobile} />
          <aside className="absolute left-0 top-0 flex h-full w-72 max-w-[85vw] flex-col bg-kora shadow-2xl">
            <div className="flex items-start justify-between pr-3">
              <Brand collapsed={false} />
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Close navigation"
                className="mt-5 inline-flex h-9 w-9 items-center justify-center border border-brass/50 text-charcoal transition hover:border-bottle hover:text-bottle touch-manipulation"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <NavList
              items={items}
              active={active}
              collapsed={false}
              onSelect={(key) => {
                onSelect(key);
                onCloseMobile();
              }}
            />
          </aside>
        </div>
      )}
    </>
  );
}
