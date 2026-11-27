"use client";

import Link from "next/link";
import { X } from "lucide-react";
import { km, money } from "@/lib/catalog";
import type { ListingView } from "@/lib/types";
import { useSaved } from "./saved-provider";
import { Header, StudioImage } from "./ui";

type Row = { label: string; get: (l: ListingView) => string | number | undefined; best?: "min" | "max" };

const ROWS: Row[] = [
  { label: "Price", get: (l) => l.price, best: "min" },
  { label: "Condition", get: (l) => (l.condition === "new" ? "New" : `Used · ${km(l.mileage)}`) },
  { label: "Year", get: (l) => l.year, best: "max" },
  { label: "Trim", get: (l) => l.trim.name },
  { label: "Powertrain", get: (l) => l.powertrain },
  { label: "Power (hp)", get: (l) => l.trim.hp, best: "max" },
  { label: "0–100 km/h (s)", get: (l) => l.trim.accel, best: "min" },
  { label: "Electric range (km)", get: (l) => l.trim.rangeKm, best: "max" },
  { label: "Fuel economy", get: (l) => l.trim.economy },
  { label: "Drive", get: (l) => l.trim.drive },
  { label: "Body", get: (l) => l.body },
  { label: "Seats", get: (l) => l.seats, best: "max" },
  { label: "Colour", get: (l) => l.color },
  { label: "Location", get: (l) => l.location },
];

export function CompareView({ listings, ratings }: { listings: ListingView[]; ratings: Record<string, number | null> }) {
  const { compare, toggleCompare, clearCompare, hydrated } = useSaved();
  const cars = compare.map((id) => listings.find((l) => l.id === id)).filter((l): l is ListingView => !!l);
  const rows: Row[] = [...ROWS, { label: "Owner rating", get: (l) => ratings[l.modelId]?.toFixed(1), best: "max" }];

  return (
    <>
      <Header title="Compare" back />
      <main className="mx-auto max-w-xl px-4 pt-4 pb-10">
        {hydrated && cars.length < 2 ? (
          <div className="py-16 text-center">
            <p className="font-semibold">{cars.length === 0 ? "Nothing to compare yet" : "Add one more car"}</p>
            <p className="mt-1 text-sm text-hint">Open any car and tap “Add to compare”. You can compare up to 3.</p>
            <Link href="/" className="mt-4 inline-block text-sm font-semibold text-link">
              Browse cars
            </Link>
          </div>
        ) : (
          <>
            <div className="mb-2 flex justify-end">
              <button type="button" onClick={clearCompare} className="text-sm font-medium text-hint">
                Clear all
              </button>
            </div>
            <div className="overflow-hidden rounded-2xl bg-bg2">
              <div className="grid" style={{ gridTemplateColumns: `88px repeat(${cars.length}, minmax(0, 1fr))` }}>
                <div />
                {cars.map((l) => (
                  <div key={l.id} className="relative border-l border-sep p-2">
                    <button
                      type="button"
                      onClick={() => toggleCompare(l.id)}
                      aria-label={`Remove ${l.title}`}
                      className="absolute top-1.5 right-1.5 z-10 grid size-6 place-items-center rounded-full bg-bg/90"
                    >
                      <X className="size-3.5" />
                    </button>
                    <Link href={`/cars/${l.id}`} className="block">
                      <StudioImage src={l.image} alt={l.title} className="aspect-[4/3] rounded-lg" />
                      <p className="mt-1.5 text-[11px] text-hint uppercase">{l.brand}</p>
                      <p className="text-sm leading-tight font-semibold">{l.model}</p>
                    </Link>
                  </div>
                ))}
                {rows.map((r) => {
                  const values = cars.map(r.get);
                  const nums = values.filter((v): v is number => typeof v === "number" || (typeof v === "string" && !isNaN(Number(v))));
                  const numeric = nums.map(Number);
                  const best = r.best && numeric.length > 1 ? (r.best === "min" ? Math.min(...numeric) : Math.max(...numeric)) : null;
                  return (
                    <div key={r.label} className="contents">
                      <div className="border-t border-sep px-3 py-2.5 text-xs text-hint">{r.label}</div>
                      {values.map((v, i) => {
                        const isBest = best !== null && v !== undefined && Number(v) === best && new Set(numeric).size > 1;
                        return (
                          <div key={i} className={`border-t border-l border-sep px-2 py-2.5 text-[13px] font-medium ${isBest ? "text-emerald-600 dark:text-emerald-400" : ""}`}>
                            {v === undefined ? <span className="text-hint">–</span> : r.label === "Price" ? money(Number(v)) : String(v)}
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>
            <p className="mt-3 px-1 text-xs text-hint">Best value in each row is highlighted in green.</p>
          </>
        )}
      </main>
    </>
  );
}
