"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { bodies, brands, money, powertrains } from "@/lib/catalog";
import { EMPTY, SORTS, applyFilters, facetCounts, type Filters, type Sort } from "@/lib/filters";
import type { ListingView } from "@/lib/types";
import { haptic } from "./telegram-provider";

const YEARS = [undefined, 2022, 2024, 2026] as const;
const SEATS = [undefined, 5, 6, 7] as const;
const RANGES = [undefined, 300, 400, 500, 600] as const;

export function FilterSheet({
  open,
  onClose,
  value,
  onApply,
  listings,
}: {
  open: boolean;
  onClose: () => void;
  value: Filters;
  onApply: (f: Filters) => void;
  listings: ListingView[];
}) {
  const [draft, setDraft] = useState(value);
  // Reset the draft to the live filters each time the sheet opens.
  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => setDraft(value), 0);
    document.body.style.overflow = "hidden";
    return () => {
      clearTimeout(t);
      document.body.style.overflow = "";
    };
  }, [open, value]);

  if (!open) return null;

  const prices = listings.map((l) => l.price);
  const floor = Math.floor(Math.min(...prices) / 1000) * 1000;
  const ceil = Math.ceil(Math.max(...prices) / 1000) * 1000;
  const lo = draft.min ?? floor;
  const hi = draft.max ?? ceil;
  const resultCount = applyFilters(listings, draft).length;
  const brandCounts = facetCounts(listings, draft, "brands", "brand");
  const bodyCounts = facetCounts(listings, draft, "bodies", "body");
  const powerCounts = facetCounts(listings, draft, "powertrains", "powertrain");

  const set = (patch: Partial<Filters>) => {
    haptic.select();
    setDraft((d) => ({ ...d, ...patch }));
  };
  const toggle = (key: "brands" | "bodies" | "powertrains", v: string) =>
    set({ [key]: draft[key].includes(v) ? draft[key].filter((x) => x !== v) : [...draft[key], v] });

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Filters">
      <button type="button" aria-label="Close filters" onClick={onClose} className="absolute inset-0 bg-black/50 backdrop-blur-[2px]" />
      <div className="animate-sheet-up absolute inset-x-0 bottom-0 mx-auto flex max-h-[92dvh] max-w-xl flex-col rounded-t-3xl bg-bg shadow-2xl">
        <div className="flex items-center justify-between px-5 pt-3 pb-2">
          <button type="button" onClick={() => setDraft({ ...EMPTY, q: draft.q })} className="text-sm font-medium text-link">
            Reset
          </button>
          <div className="absolute left-1/2 top-2 h-1 w-10 -translate-x-1/2 rounded-full bg-sep" aria-hidden />
          <h2 className="font-semibold">Filters</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="grid size-8 place-items-center rounded-full bg-bg2">
            <X className="size-4" />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto overscroll-contain px-5 pt-2 pb-6">
          <Group title="Sort by">
            <div className="flex flex-wrap gap-2">
              {(Object.keys(SORTS) as Sort[]).map((s) => (
                <Chip key={s} on={draft.sort === s} onClick={() => set({ sort: s })}>
                  {SORTS[s]}
                </Chip>
              ))}
            </div>
          </Group>

          <Group title="Condition">
            <div className="grid grid-cols-3 rounded-xl bg-bg2 p-1">
              {(["all", "new", "used"] as const).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => set({ cond: c })}
                  className={`h-9 rounded-lg text-sm font-medium capitalize transition ${draft.cond === c ? "bg-bg shadow-sm" : "text-hint"}`}
                >
                  {c === "all" ? "All" : c}
                </button>
              ))}
            </div>
          </Group>

          <Group title="Price" aside={<span className="text-sm font-medium tabular-nums">{money(lo)} – {money(hi)}{hi === ceil ? "+" : ""}</span>}>
            <div className="range-dual">
              <div className="absolute top-1/2 h-1.5 w-full -translate-y-1/2 rounded-full bg-bg2" />
              <div
                className="absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-accent"
                style={{ left: `${((lo - floor) / (ceil - floor)) * 100}%`, right: `${100 - ((hi - floor) / (ceil - floor)) * 100}%` }}
              />
              <input
                type="range"
                aria-label="Minimum price"
                min={floor}
                max={ceil}
                step={500}
                value={lo}
                onChange={(e) => setDraft((d) => ({ ...d, min: Math.min(Number(e.target.value), hi - 1000) === floor ? undefined : Math.min(Number(e.target.value), hi - 1000) }))}
              />
              <input
                type="range"
                aria-label="Maximum price"
                min={floor}
                max={ceil}
                step={500}
                value={hi}
                onChange={(e) => setDraft((d) => ({ ...d, max: Math.max(Number(e.target.value), lo + 1000) === ceil ? undefined : Math.max(Number(e.target.value), lo + 1000) }))}
              />
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {[15000, 25000, 35000, 50000].map((p) => (
                <Chip key={p} on={draft.max === p && draft.min === undefined} onClick={() => set({ min: undefined, max: p })}>
                  Under {money(p)}
                </Chip>
              ))}
            </div>
          </Group>

          <Group title="Brand">
            <div className="grid grid-cols-3 gap-2">
              {brands.map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => toggle("brands", b)}
                  disabled={!brandCounts[b] && !draft.brands.includes(b)}
                  className={`pressable flex h-14 flex-col items-center justify-center rounded-xl text-sm font-semibold ring-1 transition disabled:opacity-35 ${
                    draft.brands.includes(b) ? "bg-accent/10 text-accent ring-accent" : "bg-bg2 ring-transparent"
                  }`}
                >
                  <span className="truncate px-1">{b}</span>
                  <span className="text-[11px] font-normal text-hint">{brandCounts[b] ?? 0}</span>
                </button>
              ))}
            </div>
          </Group>

          <Group title="Body type">
            <div className="flex flex-wrap gap-2">
              {bodies.map((b) => (
                <Chip key={b} on={draft.bodies.includes(b)} onClick={() => toggle("bodies", b)} count={bodyCounts[b] ?? 0}>
                  {b}
                </Chip>
              ))}
            </div>
          </Group>

          <Group title="Powertrain">
            <div className="flex flex-wrap gap-2">
              {powertrains.map((p) => (
                <Chip key={p} on={draft.powertrains.includes(p)} onClick={() => toggle("powertrains", p)} count={powerCounts[p] ?? 0}>
                  {p}
                </Chip>
              ))}
            </div>
          </Group>

          <Group title="Electric range">
            <div className="flex flex-wrap gap-2">
              {RANGES.map((r) => (
                <Chip key={r ?? "any"} on={draft.range === r} onClick={() => set({ range: r })}>
                  {r ? `${r}+ km` : "Any"}
                </Chip>
              ))}
            </div>
          </Group>

          <div className="grid grid-cols-2 gap-6">
            <Group title="Model year">
              <div className="flex flex-wrap gap-2">
                {YEARS.map((y) => (
                  <Chip key={y ?? "any"} on={draft.year === y} onClick={() => set({ year: y })}>
                    {y ? `${y}+` : "Any"}
                  </Chip>
                ))}
              </div>
            </Group>
            <Group title="Seats">
              <div className="flex flex-wrap gap-2">
                {SEATS.map((s) => (
                  <Chip key={s ?? "any"} on={draft.seats === s} onClick={() => set({ seats: s })}>
                    {s ? `${s}+` : "Any"}
                  </Chip>
                ))}
              </div>
            </Group>
          </div>
        </div>

        <div className="border-t border-sep px-5 pt-3 pb-[max(16px,env(safe-area-inset-bottom))]">
          <button
            type="button"
            disabled={resultCount === 0}
            onClick={() => {
              haptic.tap();
              onApply(draft);
            }}
            className="pressable h-12 w-full rounded-2xl bg-accent font-semibold text-accent-fg disabled:opacity-50"
          >
            {resultCount === 0 ? "No cars match" : `Show ${resultCount} ${resultCount === 1 ? "car" : "cars"}`}
          </button>
        </div>
      </div>
    </div>
  );
}

function Group({ title, aside, children }: { title: string; aside?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section>
      <div className="mb-2.5 flex items-baseline justify-between">
        <h3 className="text-sm font-semibold">{title}</h3>
        {aside}
      </div>
      {children}
    </section>
  );
}

export function Chip({ on, onClick, count, children }: { on: boolean; onClick: () => void; count?: number; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={`pressable flex h-9 items-center gap-1.5 rounded-full px-3.5 text-sm font-medium ring-1 transition ${
        on ? "bg-fg text-bg ring-fg" : "bg-bg ring-sep"
      }`}
    >
      {children}
      {count !== undefined && <span className={`text-xs ${on ? "opacity-70" : "text-hint"}`}>{count}</span>}
    </button>
  );
}
