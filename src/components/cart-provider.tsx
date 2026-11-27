"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { MAX_QTY } from "@/lib/catalog";

/** Cart lines keep a display snapshot; the server re-checks price and availability at checkout. */
export interface CartItem {
  id: string;
  kind: "listing" | "accessory";
  qty: number;
  name: string;
  detail: string;
  price: number;
  image?: string;
  icon?: string;
}

interface CartState {
  items: CartItem[];
  count: number;
  total: number;
  hydrated: boolean;
  has: (id: string) => boolean;
  add: (item: Omit<CartItem, "qty">) => void;
  setQty: (id: string, qty: number) => void;
  remove: (ids: string[]) => void;
  clear: () => void;
}

const Ctx = createContext<CartState | null>(null);
const KEY = "revup-cart-v2";

export function useCart() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      try {
        setItems(JSON.parse(localStorage.getItem(KEY) ?? "[]"));
      } catch {}
      setHydrated(true);
    }, 0);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(items));
    } catch {}
  }, [items, hydrated]);

  const add = useCallback((item: Omit<CartItem, "qty">) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.id === item.id);
      if (!existing) return [...prev, { ...item, qty: 1 }];
      return prev.map((i) => (i.id === item.id ? { ...i, qty: Math.min(i.qty + 1, MAX_QTY[i.kind]) } : i));
    });
  }, []);

  const setQty = useCallback((id: string, qty: number) => {
    setItems((prev) =>
      qty <= 0 ? prev.filter((i) => i.id !== id) : prev.map((i) => (i.id === id ? { ...i, qty: Math.min(qty, MAX_QTY[i.kind]) } : i)),
    );
  }, []);

  const remove = useCallback((ids: string[]) => setItems((prev) => prev.filter((i) => !ids.includes(i.id))), []);
  const clear = useCallback(() => setItems([]), []);

  const value = useMemo(
    () => ({
      items,
      count: items.reduce((n, i) => n + i.qty, 0),
      total: items.reduce((s, i) => s + i.price * i.qty, 0),
      hydrated,
      has: (id: string) => items.some((i) => i.id === id),
      add,
      setQty,
      remove,
      clear,
    }),
    [items, hydrated, add, setQty, remove, clear],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
