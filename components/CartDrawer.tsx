"use client";

import { useEffect, useMemo, useState } from "react";
import { Minus, Plus, ShoppingBag, Trash2, Truck, X } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { FREE_DELIVERY_THRESHOLD, formatPKR } from "@/lib/mockProducts";

export default function CartDrawer() {
  const { items, isCartOpen, closeCart, updateQuantity, removeItem, clearCart, subtotal } =
    useCart();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  const remaining = Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal);
  const progress = Math.min(100, (subtotal / FREE_DELIVERY_THRESHOLD) * 100);

  const whatsappHref = useMemo(() => {
    const lines = items.map(
      (i) => `• ${i.name} — ${i.variantColor} / ${i.size} × ${i.quantity} (${formatPKR(i.unitPrice * i.quantity)})`
    );
    const msg = encodeURIComponent(
      `Assalam-o-Alaikum Soot & Co., I would like to place an order:\n\n${lines.join("\n")}\n\nSubtotal: ${formatPKR(subtotal)}\n\nPlease confirm availability & delivery.`
    );
    return `https://wa.me/923334137679?text=${msg}`;
  }, [items, subtotal]);

  if (!mounted) return null;

  return (
    <div
      className={`fixed inset-0 z-50 ${isCartOpen ? "" : "pointer-events-none"}`}
      aria-hidden={!isCartOpen}
    >
      {/* Overlay */}
      <div
        onClick={closeCart}
        className={`absolute inset-0 bg-charcoal/40 backdrop-blur-sm transition-opacity duration-300 ${
          isCartOpen ? "opacity-100" : "opacity-0"
        }`}
      />

      {/* Panel */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Shopping cart"
        className={`absolute right-0 top-0 h-full w-full max-w-md bg-kora shadow-2xl flex flex-col transform transition-transform duration-300 ease-out ${
          isCartOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <header className="flex items-center justify-between px-6 py-5 border-b border-brass/30">
          <h2 className="font-serif text-2xl text-charcoal">Your Bag</h2>
          <button
            onClick={closeCart}
            aria-label="Close cart"
            className="p-2 text-charcoal/60 hover:text-charcoal transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        {/* Free delivery progress */}
        <div className="px-6 py-4 border-b border-brass/20 bg-sand/50">
          <p className="flex items-center gap-2 text-xs text-charcoal/70 mb-2">
            <Truck className="h-4 w-4 text-bottle" aria-hidden="true" />
            {remaining > 0 ? (
              <>
                Add <span className="font-semibold text-bottle">{formatPKR(remaining)}</span> for
                free nationwide delivery
              </>
            ) : (
              <span className="font-semibold text-bottle">Free delivery unlocked!</span>
            )}
          </p>
          <div className="h-1.5 rounded-full bg-brass/20 overflow-hidden">
            <div
              className="h-full bg-bottle transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Items */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center gap-3">
              <ShoppingBag className="h-10 w-10 text-brass" strokeWidth={1.25} aria-hidden="true" />
              <p className="font-serif text-xl text-charcoal">Your bag is empty</p>
              <p className="text-sm text-charcoal/60">
                Browse the summer collection to get started.
              </p>
            </div>
          ) : (
            <ul className="space-y-4">
              {items.map((item) => (
                <li
                  key={item.key}
                  className="flex gap-4 p-3 rounded-lg bg-sand/60 border border-brass/20"
                >
                  <div
                    className="h-20 w-16 shrink-0 rounded-md border border-brass/30 flex items-center justify-center text-[10px] text-charcoal/50 text-center px-1"
                    style={{ backgroundColor: item.variantHex }}
                    aria-hidden="true"
                  >
                    {item.image ? "" : item.variantColor}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-serif text-base text-charcoal leading-tight truncate">
                      {item.name}
                    </p>
                    <p className="text-xs text-charcoal/60 mt-1">
                      {item.variantColor} · {item.size} · {item.sku}
                    </p>
                    <p className="text-sm font-semibold text-bottle mt-1">
                      {formatPKR(item.unitPrice * item.quantity)}
                    </p>
                    <div className="flex items-center gap-3 mt-2">
                      <div className="flex items-center border border-brass/40 rounded-md">
                        <button
                          onClick={() => updateQuantity(item.key, item.quantity - 1)}
                          aria-label="Decrease quantity"
                          className="p-1.5 text-charcoal/60 hover:text-charcoal"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-8 text-center text-sm text-charcoal">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => updateQuantity(item.key, item.quantity + 1)}
                          aria-label="Increase quantity"
                          className="p-1.5 text-charcoal/60 hover:text-charcoal"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <button
                        onClick={() => removeItem(item.key)}
                        aria-label={`Remove ${item.name}`}
                        className="p-1.5 text-charcoal/40 hover:text-red-700 transition-colors"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <footer className="border-t border-brass/30 px-6 py-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-charcoal/70">Subtotal</span>
              <span className="font-serif text-xl text-charcoal">{formatPKR(subtotal)}</span>
            </div>
            <p className="text-[11px] text-charcoal/50">
              Shipping & any bank-transfer discount calculated at checkout.
            </p>
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={closeCart}
              className="block w-full text-center bg-bottle text-kora py-3.5 rounded-md font-medium tracking-wide hover:bg-bottle/90 transition-colors"
            >
              Checkout via WhatsApp
            </a>
            <button
              onClick={clearCart}
              className="w-full text-center text-xs text-charcoal/50 hover:text-charcoal transition-colors"
            >
              Clear bag
            </button>
          </footer>
        )}
      </aside>
    </div>
  );
}
