"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useToast } from "@/components/Toaster";
import type { CartItem, Product, ProductVariant, SizeOption } from "@/lib/types";
import { skuForSize } from "@/lib/types";

const STORAGE_KEY = "sootco-cart-v2";

export function cartItemKey(
  productId: string,
  variantColor: string,
  size: string
): string {
  return `${productId}:${variantColor}:${size}`;
}

interface AddItemInput {
  product: Product;
  variant: ProductVariant;
  size: SizeOption;
  quantity?: number;
  /** Exact SKU of the chosen color × size row — bypasses suffix reconstruction. */
  sku?: string;
  /** Live stock for the chosen color × size row; caps the line quantity. */
  maxStock?: number;
}

interface CartContextValue {
  items: CartItem[];
  isCartOpen: boolean;
  itemCount: number;
  subtotal: number;
  openCart: () => void;
  closeCart: () => void;
  toggleCart: () => void;
  addItem: (input: AddItemInput) => void;
  removeItem: (key: string) => void;
  removeBySku: (sku: string) => void;
  updateQuantity: (key: string, quantity: number) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { toast } = useToast();
  const [items, setItems] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const storageWarned = useRef(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) setItems(JSON.parse(raw) as CartItem[]);
    } catch {
      // ignore corrupt storage
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Rollback-safe surface: storage is full/unavailable — warn once so the
      // shopper knows their bag won't survive a reload.
      if (!storageWarned.current) {
        storageWarned.current = true;
        toast("Couldn't save your bag on this device — it may reset on reload.", {
          kind: "error",
        });
      }
    }
  }, [items, hydrated, toast]);

  const openCart = useCallback(() => setIsCartOpen(true), []);
  const closeCart = useCallback(() => setIsCartOpen(false), []);
  const toggleCart = useCallback(() => setIsCartOpen((v) => !v), []);

  const addItem = useCallback(({ product, variant, size, quantity = 1, sku, maxStock }: AddItemInput) => {
    const key = cartItemKey(product.id, variant.colorName, size.value);
    const clamp = (q: number) =>
      typeof maxStock === "number" ? Math.min(q, Math.max(0, maxStock)) : q;
    setItems((prev) => {
      const existing = prev.find((i) => i.key === key);
      if (existing) {
        return prev.map((i) =>
          i.key === key
            ? { ...i, quantity: clamp(i.quantity + quantity), maxStock: maxStock ?? i.maxStock }
            : i
        );
      }
      const item: CartItem = {
        key,
        productId: product.id,
        slug: product.slug,
        name: product.name,
        image: variant.images?.[0] ?? product.images[0],
        variantColor: variant.colorName,
        variantHex: variant.hex,
        sku: sku ?? skuForSize(variant.sku, size.value),
        size: size.label,
        quantity: clamp(quantity),
        unitPrice: product.price,
        maxStock,
      };
      return [...prev, item];
    });
    setIsCartOpen(true);
  }, []);

  const removeItem = useCallback(
    (key: string) => {
      const index = items.findIndex((i) => i.key === key);
      if (index === -1) return;
      const item = items[index];
      setItems((prev) => prev.filter((i) => i.key !== key));
      toast(`Removed ${item.name} from your bag`, {
        action: {
          label: "Undo",
          onClick: () =>
            setItems((prev) => {
              if (prev.some((i) => i.key === item.key)) return prev;
              const next = [...prev];
              next.splice(Math.min(index, next.length), 0, item);
              return next;
            }),
        },
      });
    },
    [items, toast]
  );

  // Removes every line matching a SKU — used when the API flags a stale
  // (renamed/discontinued) item at checkout. No undo: re-adding would just
  // fail again on the next attempt.
  const removeBySku = useCallback(
    (sku: string) => {
      const removed = items.filter((i) => i.sku === sku);
      if (removed.length === 0) return;
      setItems((prev) => prev.filter((i) => i.sku !== sku));
      const label = removed.length === 1 ? removed[0].name : `${removed.length} items`;
      toast(`Removed ${label} — no longer available`, { kind: "error" });
    },
    [items, toast]
  );

  const updateQuantity = useCallback((key: string, quantity: number) => {
    setItems((prev) =>
      quantity <= 0
        ? prev.filter((i) => i.key !== key)
        : prev.map((i) =>
            i.key === key
              ? {
                  ...i,
                  quantity:
                    typeof i.maxStock === "number"
                      ? Math.min(quantity, Math.max(1, i.maxStock))
                      : quantity,
                }
              : i
          )
    );
  }, []);

  const clearCart = useCallback(() => setItems([]), []);

  const itemCount = useMemo(() => items.reduce((sum, i) => sum + i.quantity, 0), [items]);
  const subtotal = useMemo(
    () => items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0),
    [items]
  );

  const value = useMemo(
    () => ({
      items,
      isCartOpen,
      itemCount,
      subtotal,
      openCart,
      closeCart,
      toggleCart,
      addItem,
      removeItem,
      removeBySku,
      updateQuantity,
      clearCart,
    }),
    [
      items,
      isCartOpen,
      itemCount,
      subtotal,
      openCart,
      closeCart,
      toggleCart,
      addItem,
      removeItem,
      removeBySku,
      updateQuantity,
      clearCart,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
