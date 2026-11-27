"use client";

import Link from "next/link";
import { Heart } from "lucide-react";
import { keyStat, km, money, rating } from "@/lib/catalog";
import type { ListingView } from "@/lib/types";
import { useSaved } from "./saved-provider";
import { haptic } from "./telegram-provider";
import { PowertrainIcon, StudioImage } from "./ui";

export function ListingCard({ l, priority }: { l: ListingView; priority?: boolean }) {
  const { isFavorite, toggleFavorite } = useSaved();
  const fav = isFavorite(l.id);
  const r = rating(l.modelId);

  return (
    <article className={`relative overflow-hidden rounded-2xl bg-bg2 ${l.status === "reserved" ? "opacity-70" : ""}`}>
      <Link href={`/cars/${l.id}`} className="pressable block">
        <div className="relative">
          <StudioImage src={l.image} alt={`${l.color} ${l.title}`} priority={priority} className="aspect-[4/3]" />
          <div className="absolute top-2 left-2 flex flex-wrap gap-1">
            {l.condition === "used" ? <Badge tone="neutral">Used</Badge> : <Badge tone="new">New</Badge>}
            {l.status === "incoming" && <Badge tone="info">Arriving soon</Badge>}
            {l.status === "reserved" && <Badge tone="neutral">Reserved</Badge>}
          </div>
        </div>
        <div className="p-3 pt-2">
          <p className="flex items-center justify-between text-[11px] font-medium text-hint">
            <span className="tracking-wide uppercase">{l.brand}</span>
            {r && (
              <span className="flex items-center gap-0.5">
                <span className="text-amber-500">★</span>
                {r.avg.toFixed(1)}
              </span>
            )}
          </p>
          <p className="truncate leading-tight font-semibold">{l.model}</p>
          <p className="mt-0.5 truncate text-xs text-hint">
            {l.year} · {l.condition === "new" ? l.trim.name : km(l.mileage)}
          </p>
          <p className="mt-1 flex items-center gap-1 truncate text-xs text-hint">
            <PowertrainIcon powertrain={l.powertrain} className="size-3 shrink-0" />
            {keyStat(l)}
          </p>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="font-semibold tabular-nums">{money(l.price)}</span>
            {l.was && <span className="text-xs text-hint tabular-nums line-through">{money(l.was)}</span>}
          </div>
        </div>
      </Link>
      <button
        type="button"
        aria-label={fav ? "Remove from saved" : "Save car"}
        aria-pressed={fav}
        onClick={() => {
          haptic.tap();
          toggleFavorite(l.id);
        }}
        className="pressable absolute top-1.5 right-1.5 grid size-9 place-items-center rounded-full bg-bg/80 backdrop-blur"
      >
        <Heart className={`size-[18px] ${fav ? "fill-accent text-accent" : "text-fg"}`} />
      </button>
    </article>
  );
}

export function Badge({ tone, children }: { tone: "new" | "neutral" | "info" | "deal"; children: React.ReactNode }) {
  const styles = {
    new: "bg-bg/85 text-fg",
    neutral: "bg-fg/80 text-bg",
    info: "bg-sky-600 text-white",
    deal: "bg-accent text-accent-fg",
  }[tone];
  return <span className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold tracking-wide uppercase backdrop-blur ${styles}`}>{children}</span>;
}
