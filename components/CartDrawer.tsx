"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Minus, Plus, ShoppingBag, Trash2, Truck, X } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useFocusTrap, useScrollLock } from "@/lib/a11y";
import { FREE_DELIVERY_THRESHOLD, formatPKR } from "@/lib/mockProducts";

function ItemThumb({
  image,
  colorName,
  hex,
}: {
  image?: string;
  colorName: string;
  hex: string;
}) {
  const [failed, setFailed] = useState(false);
  return (
    <div className="relative h-20 w-16 shrink-0 overflow-hidden rounded-md border border-brass/30 bg-sand">
      {image && !failed ? (
        <Image
          src={image}
          alt=""
          fill
          sizes="64px"
          className="object-cover"
          onError={() => setFailed(true)}
        />
      ) : (
        <span
          className="absolute inset-0 flex items-center justify-center px-1 text-center text-[10px] text-charcoal/50"
          style={{ backgroundColor: hex }}
          aria-hidden="true"
        >
          {colorName}
        </span>
      )}
    </div>
  );
}

export default function CartDrawer() {
  const { items, isCartOpen, closeCart, updateQuantity, removeItem, clearCart, subtotal } =
    useCart();
  const [mounted, setMounted] = useState(false);
  const panelRef = useRef<HTMLElement>(null);

  useEffect(() => setMounted(true), []);

  useScrollLock(mounted && isCartOpen);
  useFocusTrap(isCartOpen, panelRef, closeCart);

  const remaining = Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal);
  const progress = Math.min(100, (subtotal / FREE_DELIVERY_THRESHOLD) * 100);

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

      {/* Panel — `inert` keeps its controls out of the tab order while closed */}
      <aside
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Shopping cart"
        inert={!isCartOpen}
        className={`absolute right-0 top-0 h-full w-full max-w-md bg-kora shadow-2xl flex flex-col transform transition-transform duration-300 ease-out ${
          isCartOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <header className="flex items-center justify-between px-6 py-4 border-b border-brass/30">
          <h2 className="font-serif text-2xl text-charcoal">Your Bag</h2>
          <button
            onClick={closeCart}
            aria-label="Close cart"
            className="flex h-11 w-11 items-center justify-center text-charcoal/60 hover:text-charcoal transition-colors touch-manipulation"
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
          <div
            className="h-1.5 rounded-full bg-brass/20 overflow-hidden"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={FREE_DELIVERY_THRESHOLD}
            aria-valuenow={subtotal}
            aria-label="Progress toward free delivery"
          >
            <div
              className="h-full w-full origin-left bg-bottle transition-transform duration-500"
              style={{ transform: `scaleX(${progress / 100})` }}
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
              <Link
                href="/shop"
                onClick={closeCart}
                className="mt-2 inline-flex min-h-11 items-center rounded-md bg-bottle px-6 text-sm font-medium text-kora transition-colors touch-manipulation hover:bg-bottle/90"
              >
                Shop the Collection
              </Link>
            </div>
          ) : (
            <ul className="space-y-4">
              {items.map((item) => (
                <li
                  key={item.key}
                  className="flex gap-4 p-3 rounded-lg bg-sand/60 border border-brass/20"
                >
                  <ItemThumb
                    image={item.image}
                    colorName={item.variantColor}
                    hex={item.variantHex}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-serif text-base text-charcoal leading-tight truncate">
                      {item.name}
                    </p>
                    <p className="text-xs text-charcoal/60 mt-1">
                      {item.variantColor} · {item.size} · {item.sku}
                    </p>
                    <p className="mt-1 text-sm font-semibold tabular-nums text-bottle">
                      {formatPKR(item.unitPrice * item.quantity)}
                    </p>
                    <div className="flex items-center gap-3 mt-1">
                      <div className="flex items-center border border-brass/40 rounded-md">
                        <button
                          onClick={() => updateQuantity(item.key, item.quantity - 1)}
                          aria-label={`Decrease quantity of ${item.name}`}
                          className="flex h-10 w-10 items-center justify-center text-charcoal/60 hover:text-charcoal touch-manipulation"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-8 text-center text-sm tabular-nums text-charcoal">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => updateQuantity(item.key, item.quantity + 1)}
                          disabled={
                            typeof item.maxStock === "number" &&
                            item.quantity >= item.maxStock
                          }
                          aria-label={`Increase quantity of ${item.name}`}
                          className="flex h-10 w-10 items-center justify-center text-charcoal/60 hover:text-charcoal disabled:opacity-30 disabled:cursor-not-allowed touch-manipulation"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <button
                        onClick={() => removeItem(item.key)}
                        aria-label={`Remove ${item.name} from bag`}
                        className="flex h-10 w-10 items-center justify-center text-charcoal/40 hover:text-red-700 transition-colors touch-manipulation"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    {typeof item.maxStock === "number" &&
                      item.quantity >= item.maxStock && (
                        <p className="mt-1 text-[11px] text-brass">
                          Only {item.maxStock} in stock — that&apos;s all we have.
                        </p>
                      )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <footer className="border-t border-brass/30 px-6 py-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-charcoal/70">Subtotal</span>
              <span className="font-serif text-xl tabular-nums text-charcoal">{formatPKR(subtotal)}</span>
            </div>
            <p className="text-[11px] text-charcoal/50">
              Shipping &amp; any prepaid discount calculated at checkout.
            </p>
            <Link
              href="/checkout"
              onClick={closeCart}
              className="block w-full min-h-12 text-center bg-bottle text-kora py-3.5 rounded-md font-medium tracking-wide hover:bg-bottle/90 transition-colors touch-manipulation"
            >
              Proceed to Checkout
            </Link>
            <button
              onClick={clearCart}
              className="flex min-h-11 w-full items-center justify-center text-xs text-charcoal/50 hover:text-charcoal transition-colors touch-manipulation"
            >
              Clear bag
            </button>
          </footer>
        )}
      </aside>
    </div>
  );
}
