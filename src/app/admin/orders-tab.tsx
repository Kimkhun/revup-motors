"use client";

import { useCallback, useEffect, useState } from "react";
import { Globe, RefreshCw, Send } from "lucide-react";
import { FULFILMENT, PAYMENTS, STATUSES, money } from "@/lib/catalog";
import type { Order, OrderStatus } from "@/lib/types";

export type Api = (url: string, init?: RequestInit) => Promise<Response>;

const STATUS_STYLE: Record<OrderStatus, string> = {
  new: "bg-blue-500/15 text-blue-600 dark:text-blue-400",
  confirmed: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
  ready: "bg-amber-500/15 text-amber-600 dark:text-amber-400",
  completed: "bg-zinc-500/15 text-zinc-600 dark:text-zinc-300",
  cancelled: "bg-red-500/15 text-red-600 dark:text-red-400",
};

export function OrdersTab({ api }: { api: Api }) {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await api("/api/orders").catch(() => null);
    if (res?.ok) setOrders(await res.json());
    setLoading(false);
  }, [api]);

  // Poll for new orders every 10 seconds while the tab is open.
  useEffect(() => {
    const first = setTimeout(load, 0);
    const timer = setInterval(load, 10_000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [load]);

  async function changeStatus(id: string, status: OrderStatus) {
    setOrders((prev) => prev?.map((o) => (o.id === id ? { ...o, status } : o)) ?? null);
    const res = await api(`/api/orders/${id}`, { method: "PATCH", body: JSON.stringify({ status }) });
    if (!res.ok) load();
  }

  const list = orders ?? [];
  const active = list.filter((o) => o.status !== "cancelled");
  const stats = [
    { label: "Orders", value: list.length },
    { label: "Awaiting confirmation", value: list.filter((o) => o.status === "new").length },
    { label: "Pipeline value", value: money(active.filter((o) => o.status !== "completed").reduce((s, o) => s + o.total, 0)) },
    { label: "Sold", value: money(list.filter((o) => o.status === "completed").reduce((s, o) => s + o.total, 0)) },
  ];

  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-2xl bg-bg2 p-4">
            <p className="text-xs text-hint">{s.label}</p>
            <p className="mt-1 text-xl font-bold tabular-nums">{s.value}</p>
          </div>
        ))}
      </div>

      <div className="mt-8 mb-3 flex items-center justify-between">
        <h2 className="text-[13px] font-semibold tracking-wide text-hint uppercase">Orders</h2>
        <button type="button" onClick={load} className="flex items-center gap-1.5 text-sm font-medium text-hint">
          <RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`} /> Refresh
        </button>
      </div>
      {orders && list.length === 0 && <p className="rounded-2xl bg-bg2 p-6 text-center text-hint">No orders yet. Place one from the shop!</p>}

      <div className="space-y-3">
        {list.map((o) => (
          <article key={o.id} className="rounded-2xl bg-bg2 p-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold">{o.id}</span>
              <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${STATUS_STYLE[o.status]}`}>{STATUSES[o.status].label}</span>
              <span className="flex items-center gap-1 rounded-full bg-bg px-2 py-0.5 text-xs text-hint">
                {o.channel === "telegram" ? <Send className="size-3" /> : <Globe className="size-3" />}
                {o.channel === "telegram" ? `Telegram${o.telegram?.username ? ` @${o.telegram.username}` : ""}` : "Web / WhatsApp"}
              </span>
              <span className="ml-auto text-xs text-hint">{new Date(o.createdAt).toLocaleString()}</span>
            </div>
            <div className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
              <div className="space-y-1.5">
                {o.lines.map((l, i) => (
                  <div key={i}>
                    <p>
                      {l.name}
                      {l.qty > 1 && ` × ${l.qty}`} · <span className="tabular-nums">{money(l.price * l.qty)}</span>
                    </p>
                    {l.detail && <p className="text-xs text-hint">{l.detail}</p>}
                  </div>
                ))}
                <p className="pt-1 font-bold tabular-nums">{money(o.total)}</p>
              </div>
              <div className="space-y-0.5 text-hint">
                <p className="font-medium text-fg">{o.customer.name}</p>
                <p>
                  <a href={`tel:${o.customer.phone}`} className="text-link">
                    {o.customer.phone}
                  </a>
                </p>
                <p>
                  {FULFILMENT[o.customer.fulfilment]}
                  {o.customer.address ? `: ${o.customer.address}` : ""}
                </p>
                <p>{PAYMENTS[o.customer.payment]}</p>
                {o.customer.note && <p className="italic">“{o.customer.note}”</p>}
              </div>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-sep pt-3">
              <label htmlFor={`s-${o.id}`} className="text-sm text-hint">
                Status
              </label>
              <select
                id={`s-${o.id}`}
                value={o.status}
                onChange={(e) => changeStatus(o.id, e.target.value as OrderStatus)}
                className="h-9 rounded-lg bg-bg px-2 text-sm ring-1 ring-sep outline-none"
              >
                {(Object.keys(STATUSES) as OrderStatus[]).map((s) => (
                  <option key={s} value={s}>
                    {STATUSES[s].emoji} {STATUSES[s].label}
                  </option>
                ))}
              </select>
              <span className="text-xs text-hint">
                Cancel puts cars back on sale, Completed marks them sold{o.telegram ? ". The customer is notified on Telegram" : ""}.
              </span>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
