"use client";

import { useCallback, useEffect, useState } from "react";
import { Lock, LogOut } from "lucide-react";
import { Logo } from "@/components/ui";
import { OrdersTab } from "./orders-tab";
import { InventoryTab } from "./inventory-tab";

const KEY_STORAGE = "revup-admin-key";

export default function AdminPage() {
  const [key, setKey] = useState("");
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [tab, setTab] = useState<"orders" | "inventory">("orders");

  useEffect(() => {
    const t = setTimeout(() => {
      try {
        const saved = localStorage.getItem(KEY_STORAGE);
        if (saved) setKey(saved);
      } catch {}
    }, 0);
    return () => clearTimeout(t);
  }, []);

  const logout = useCallback((message = "") => {
    setKey("");
    setError(message);
    try {
      localStorage.removeItem(KEY_STORAGE);
    } catch {}
  }, []);

  /** fetch() with the admin key; signs out on 401. */
  const api = useCallback(
    async (url: string, init: RequestInit = {}) => {
      const res = await fetch(url, { ...init, cache: "no-store", headers: { "content-type": "application/json", "x-admin-key": key, ...init.headers } });
      if (res.status === 401) logout("Wrong admin key");
      return res;
    },
    [key, logout],
  );

  if (!key) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-6">
        <Logo />
        <form
          className="mt-8 space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            try {
              localStorage.setItem(KEY_STORAGE, draft);
            } catch {}
            setError("");
            setKey(draft);
          }}
        >
          <label htmlFor="key" className="block text-sm font-medium">
            Admin key
          </label>
          <div className="flex h-12 items-center gap-2 rounded-xl bg-bg2 px-3.5">
            <Lock className="size-4 text-hint" />
            <input id="key" type="password" value={draft} onChange={(e) => setDraft(e.target.value)} className="flex-1 bg-transparent text-base outline-none" autoFocus />
          </div>
          {error && <p className="text-sm text-danger">{error}</p>}
          <button className="pressable h-12 w-full rounded-xl bg-accent font-semibold text-accent-fg">Open dashboard</button>
        </form>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-4xl px-4 pb-10">
      <header className="flex items-center justify-between py-4">
        <Logo />
        <button type="button" onClick={() => logout()} className="pressable flex items-center gap-1.5 rounded-full bg-bg2 px-3 py-2 text-sm font-medium">
          <LogOut className="size-4" /> Sign out
        </button>
      </header>
      <div className="mb-5 grid w-full max-w-xs grid-cols-2 rounded-xl bg-bg2 p-1">
        {(["orders", "inventory"] as const).map((t) => (
          <button key={t} type="button" onClick={() => setTab(t)} className={`h-9 rounded-lg text-sm font-medium capitalize transition ${tab === t ? "bg-bg shadow-sm" : "text-hint"}`}>
            {t}
          </button>
        ))}
      </div>
      {tab === "orders" ? <OrdersTab api={api} /> : <InventoryTab api={api} />}
    </main>
  );
}
