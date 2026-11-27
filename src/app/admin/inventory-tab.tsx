"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Plus, Search, Trash2, X } from "lucide-react";
import { exteriors, km, models, money } from "@/lib/catalog";
import type { ListingStatus, ListingView } from "@/lib/types";
import { StudioImage } from "@/components/ui";
import type { Api } from "./orders-tab";

const STATUS_LABEL: Record<ListingStatus, string> = {
  available: "Available",
  incoming: "Arriving",
  reserved: "Reserved",
  sold: "Sold",
};

export function InventoryTab({ api }: { api: Api }) {
  const [items, setItems] = useState<ListingView[] | null>(null);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState<ListingStatus | "all">("all");
  const [adding, setAdding] = useState(false);

  const load = useCallback(async () => {
    const res = await api("/api/inventory").catch(() => null);
    if (res?.ok) setItems(await res.json());
  }, [api]);

  useEffect(() => {
    const t = setTimeout(load, 0);
    return () => clearTimeout(t);
  }, [load]);

  async function patch(id: string, body: Partial<ListingView>) {
    setItems(
      (prev) => prev?.map((l) => (l.id === id ? { ...l, ...body } : l)) ?? null,
    );
    const res = await api(`/api/inventory/${id}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    });
    if (!res.ok) load();
  }

  async function remove(l: ListingView) {
    if (!window.confirm(`Delete ${l.year} ${l.title} (stock #${l.stock})?`))
      return;
    setItems((prev) => prev?.filter((x) => x.id !== l.id) ?? null);
    await api(`/api/inventory/${l.id}`, { method: "DELETE" });
  }

  const list = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    return (items ?? []).filter(
      (l) =>
        (status === "all" || l.status === status) &&
        words.every((w) =>
          `${l.title} ${l.trim.name} ${l.stock} ${l.color} ${l.year}`
            .toLowerCase()
            .includes(w),
        ),
    );
  }, [items, q, status]);

  const counts = (s: ListingStatus) =>
    (items ?? []).filter((l) => l.status === s).length;
  const stockValue = (items ?? [])
    .filter((l) => l.status === "available")
    .reduce((s, l) => s + l.price, 0);

  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Available", value: counts("available") },
          { label: "Reserved", value: counts("reserved") },
          { label: "Sold", value: counts("sold") },
          { label: "Stock value", value: money(stockValue) },
        ].map((s) => (
          <div key={s.label} className="rounded-2xl bg-bg2 p-4">
            <p className="text-xs text-hint">{s.label}</p>
            <p className="mt-1 text-xl font-bold tabular-nums">{s.value}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        <label className="flex h-10 min-w-48 flex-1 items-center gap-2 rounded-xl bg-bg2 px-3">
          <Search className="size-4 text-hint" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search model, stock #, colour…"
            className="flex-1 bg-transparent text-sm outline-none"
          />
        </label>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value as ListingStatus | "all")}
          className="h-10 rounded-xl bg-bg2 px-3 text-sm outline-none"
        >
          <option value="all">All statuses</option>
          {(Object.keys(STATUS_LABEL) as ListingStatus[]).map((s) => (
            <option key={s} value={s}>
              {STATUS_LABEL[s]}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => setAdding(true)}
          className="pressable flex h-10 items-center gap-1.5 rounded-xl bg-accent px-4 text-sm font-semibold text-accent-fg"
        >
          <Plus className="size-4" /> Add car
        </button>
      </div>

      {adding && (
        <AddListing
          api={api}
          onClose={() => setAdding(false)}
          onAdded={(l) => {
            setItems((prev) => [l, ...(prev ?? [])]);
            setAdding(false);
          }}
        />
      )}

      <p className="mt-4 mb-2 text-xs text-hint">{list.length} listings</p>
      <div className="divide-y divide-sep overflow-hidden rounded-2xl bg-bg2">
        {list.map((l) => (
          <div
            key={l.id}
            className="flex flex-wrap items-center gap-x-3 gap-y-2 p-3"
          >
            <Link
              href={`/cars/${l.id}`}
              target="_blank"
              className="w-20 shrink-0 overflow-hidden rounded-lg"
            >
              <StudioImage src={l.image} alt="" className="aspect-[4/3]" />
            </Link>
            <div className="min-w-0 flex-1 basis-40">
              <p className="truncate text-sm font-semibold">
                {l.year} {l.title}{" "}
                <span className="font-normal text-hint">{l.trim.name}</span>
              </p>
              <p className="truncate text-xs text-hint">
                #{l.stock} ·{" "}
                {l.condition === "new" ? "New" : `Used · ${km(l.mileage)}`} ·{" "}
                {l.color} · {l.location}
              </p>
            </div>
            <div className="ml-auto flex items-center gap-2">
              <label className="flex h-9 w-28 items-center rounded-lg bg-bg px-2 ring-1 ring-sep">
                <span className="text-sm text-hint">$</span>
                <input
                  type="number"
                  defaultValue={l.price}
                  key={l.price}
                  aria-label="Price"
                  onBlur={(e) =>
                    Number(e.target.value) !== l.price &&
                    Number(e.target.value) > 0 &&
                    patch(l.id, { price: Number(e.target.value) })
                  }
                  className="w-full bg-transparent pl-1 text-sm tabular-nums outline-none"
                />
              </label>
              <select
                value={l.status}
                aria-label="Status"
                onChange={(e) =>
                  patch(l.id, { status: e.target.value as ListingStatus })
                }
                className="h-9 rounded-lg bg-bg px-2 text-sm ring-1 ring-sep outline-none"
              >
                {(Object.keys(STATUS_LABEL) as ListingStatus[]).map((s) => (
                  <option key={s} value={s}>
                    {STATUS_LABEL[s]}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => remove(l)}
                aria-label="Delete listing"
                className="grid size-9 place-items-center rounded-lg text-hint hover:text-danger"
              >
                <Trash2 className="size-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

function AddListing({
  api,
  onClose,
  onAdded,
}: {
  api: Api;
  onClose: () => void;
  onAdded: (l: ListingView) => void;
}) {
  const [modelId, setModelId] = useState(models[0].id);
  const model = models.find((m) => m.id === modelId)!;
  const colors = exteriors(modelId);
  const [form, setForm] = useState({
    trimId: model.trims[0].id,
    condition: "new",
    year: 2026,
    mileage: 0,
    photo: 0,
    price: model.trims[0].price,
    location: "Phnom Penh",
    status: "available",
  });
  const [error, setError] = useState("");
  const set = (patch: Partial<typeof form>) =>
    setForm((f) => ({ ...f, ...patch }));
  const field =
    "h-10 w-full rounded-lg bg-bg px-2.5 text-sm ring-1 ring-sep outline-none";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const res = await api("/api/inventory", {
      method: "POST",
      body: JSON.stringify({
        ...form,
        modelId,
        color: colors[form.photo]?.color,
      }),
    });
    const data = await res.json();
    if (!res.ok) return setError(data.error ?? "Could not add");
    onAdded(data);
  }

  return (
    <form
      onSubmit={submit}
      className="animate-pop-in mt-4 rounded-2xl bg-bg2 p-4"
    >
      <div className="mb-3 flex items-center justify-between">
        <h3 className="font-semibold">Add a car to inventory</h3>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="grid size-8 place-items-center rounded-full bg-bg"
        >
          <X className="size-4" />
        </button>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Model">
          <select
            className={field}
            value={modelId}
            onChange={(e) => {
              const m = models.find((x) => x.id === e.target.value)!;
              setModelId(m.id);
              set({ trimId: m.trims[0].id, price: m.trims[0].price, photo: 0 });
            }}
          >
            {models.map((m) => (
              <option key={m.id} value={m.id}>
                {m.brand} {m.model}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Trim">
          <select
            className={field}
            value={form.trimId}
            onChange={(e) =>
              set({
                trimId: e.target.value,
                price: model.trims.find((t) => t.id === e.target.value)!.price,
              })
            }
          >
            {model.trims.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} ({money(t.price)})
              </option>
            ))}
          </select>
        </Field>
        <Field label="Colour / photo">
          <select
            className={field}
            value={form.photo}
            onChange={(e) => set({ photo: Number(e.target.value) })}
          >
            {colors.map((c, i) => (
              <option key={c.src} value={i}>
                {c.color}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Condition">
          <select
            className={field}
            value={form.condition}
            onChange={(e) =>
              set({
                condition: e.target.value,
                mileage: e.target.value === "new" ? 0 : form.mileage,
              })
            }
          >
            <option value="new">New</option>
            <option value="used">Used</option>
          </select>
        </Field>
        <Field label="Year">
          <input
            type="number"
            className={field}
            value={form.year}
            onChange={(e) => set({ year: Number(e.target.value) })}
          />
        </Field>
        <Field label="Mileage (km)">
          <input
            type="number"
            className={field}
            disabled={form.condition === "new"}
            value={form.mileage}
            onChange={(e) => set({ mileage: Number(e.target.value) })}
          />
        </Field>
        <Field label="Price (USD)">
          <input
            type="number"
            className={field}
            value={form.price}
            onChange={(e) => set({ price: Number(e.target.value) })}
          />
        </Field>
        <Field label="Location">
          <select
            className={field}
            value={form.location}
            onChange={(e) => set({ location: e.target.value })}
          >
            <option>Phnom Penh</option>
            <option>Siem Reap</option>
          </select>
        </Field>
        <Field label="Status">
          <select
            className={field}
            value={form.status}
            onChange={(e) => set({ status: e.target.value })}
          >
            <option value="available">Available</option>
            <option value="incoming">Arriving</option>
          </select>
        </Field>
      </div>
      <div className="mt-4 flex items-center gap-3">
        <div className="w-28 overflow-hidden rounded-lg">
          {colors[form.photo] && (
            <StudioImage
              src={colors[form.photo].src}
              alt=""
              className="aspect-[4/3]"
            />
          )}
        </div>
        <div className="flex-1 text-sm text-danger">{error}</div>
        <button className="pressable h-10 rounded-xl bg-accent px-5 text-sm font-semibold text-accent-fg">
          Add listing
        </button>
      </div>
    </form>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-hint">{label}</span>
      {children}
    </label>
  );
}
