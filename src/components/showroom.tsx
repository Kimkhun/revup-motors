"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ChevronRight, MapPin, MessageCircle, PlugZap, Search, SlidersHorizontal, X } from "lucide-react";
import { brands, money, SHOP } from "@/lib/catalog";
import { EMPTY, SORTS, activeCount, applyFilters, parseFilters, toQuery, type Filters, type Sort } from "@/lib/filters";
import type { ListingView } from "@/lib/types";
import { useCart } from "./cart-provider";
import { useSaved } from "./saved-provider";
import { haptic, useTelegram } from "./telegram-provider";
import { BottomAction } from "./telegram-buttons";
import { FilterSheet } from "./filter-sheet";
import { ListingCard } from "./listing-card";
import { Header, StudioImage } from "./ui";

/** One-tap shortcuts above the results. Each is just a preset on the full filter set. */
const QUICK: { label: string; on: (f: Filters) => boolean; toggle: (f: Filters) => Filters }[] = [
  { label: "New", on: (f) => f.cond === "new", toggle: (f) => ({ ...f, cond: f.cond === "new" ? "all" : "new" }) },
  { label: "Used", on: (f) => f.cond === "used", toggle: (f) => ({ ...f, cond: f.cond === "used" ? "all" : "used" }) },
  { label: "Deals", on: (f) => f.cat === "deals", toggle: (f) => ({ ...f, cat: f.cat === "deals" ? undefined : "deals" }) },
  ...(["Electric", "Hybrid"] as const).map((p) => ({
    label: p,
    on: (f: Filters) => f.powertrains.includes(p),
    toggle: (f: Filters) => ({ ...f, powertrains: f.powertrains.includes(p) ? f.powertrains.filter((x) => x !== p) : [...f.powertrains, p] }),
  })),
  ...(["SUV", "Sedan", "Hatchback", "Pickup"] as const).map((b) => ({
    label: b,
    on: (f: Filters) => f.bodies.includes(b),
    toggle: (f: Filters) => ({ ...f, bodies: f.bodies.includes(b) ? f.bodies.filter((x) => x !== b) : [...f.bodies, b] }),
  })),
  { label: "Luxury", on: (f) => f.cat === "luxury", toggle: (f) => ({ ...f, cat: f.cat === "luxury" ? undefined : "luxury" }) },
  { label: "Off-road", on: (f) => f.cat === "offroad", toggle: (f) => ({ ...f, cat: f.cat === "offroad" ? undefined : "offroad" }) },
];

const PAGE = 24;

export function Showroom({ listings }: { listings: ListingView[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const { user, inTG } = useTelegram();
  const { count, total } = useCart();
  const { recent, hydrated } = useSaved();
  const [sheet, setSheet] = useState(false);
  const [limit, setLimit] = useState(PAGE);

  const filters = useMemo(() => parseFilters(new URLSearchParams(params.toString())), [params]);
  const [query, setQuery] = useState(filters.q);

  const setFilters = (f: Filters) => {
    const q = toQuery(f);
    setLimit(PAGE);
    router.replace(q ? `${pathname}?${q}` : pathname, { scroll: false });
  };

  // Debounce typing into the URL.
  useEffect(() => {
    if (query === filters.q) return;
    const t = setTimeout(() => setFilters({ ...filters, q: query.trim() }), 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  const results = useMemo(() => applyFilters(listings, filters), [listings, filters]);
  const filtered = activeCount(filters) > 0 || Boolean(filters.q);
  const brandCount = (b: string) => listings.filter((l) => l.brand === b).length;
  const deals = listings.filter((l) => l.was && l.status === "available").slice(0, 8);
  const recentCars = hydrated ? recent.map((id) => listings.find((l) => l.id === id)).filter((l): l is ListingView => !!l).slice(0, 8) : [];
  const newCount = listings.filter((l) => l.condition === "new").length;

  const chips = activeChips(filters);
  const wa = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER;

  return (
    <>
      <Header />
      <main className="mx-auto max-w-xl px-4 pb-6">
        {!filtered && (
          <div className="animate-pop-in pt-5">
            <p className="text-sm text-hint">{user ? `Hi ${user.first_name} 👋` : "Welcome to RevUp Motors"}</p>
            <h1 className="mt-1 text-[26px] leading-[1.15] font-bold tracking-tight">
              {listings.length} cars ready to drive,
              <br />
              <span className="text-hint">from {brands.length} Chinese brands.</span>
            </h1>
            <p className="mt-2 text-sm text-hint">
              {newCount} new · {listings.length - newCount} certified used · inspected &amp; warrantied
            </p>
          </div>
        )}

        <div className="mt-4 flex gap-2">
          <label className="flex h-11 flex-1 items-center gap-2 rounded-2xl bg-bg2 px-3.5">
            <Search className="size-[18px] shrink-0 text-hint" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search model, colour, year…"
              className="h-full min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-hint"
              type="search"
              enterKeyHint="search"
            />
            {query && (
              <button type="button" onClick={() => setQuery("")} aria-label="Clear search" className="text-hint">
                <X className="size-4" />
              </button>
            )}
          </label>
          <button
            type="button"
            onClick={() => setSheet(true)}
            className="pressable relative flex h-11 items-center gap-1.5 rounded-2xl bg-bg2 px-3.5 text-sm font-medium"
          >
            <SlidersHorizontal className="size-[18px]" />
            Filters
            {activeCount(filters) > 0 && (
              <span className="grid size-5 place-items-center rounded-full bg-accent text-[11px] font-bold text-accent-fg">{activeCount(filters)}</span>
            )}
          </button>
        </div>

        {/* Brand rail */}
        <div className="no-scrollbar -mx-4 mt-4 flex gap-2 overflow-x-auto px-4">
          {[...filters.brands, ...brands.filter((b) => !filters.brands.includes(b))].map((b) => {
            const on = filters.brands.includes(b);
            return (
              <button
                key={b}
                type="button"
                onClick={() => {
                  haptic.select();
                  setFilters({ ...filters, brands: on ? filters.brands.filter((x) => x !== b) : [...filters.brands, b] });
                }}
                className={`pressable flex h-[52px] min-w-[76px] shrink-0 flex-col items-center justify-center rounded-2xl px-3 ring-1 transition ${
                  on ? "bg-fg text-bg ring-fg" : "bg-bg ring-sep"
                }`}
              >
                <span className="text-[13px] leading-tight font-bold tracking-tight whitespace-nowrap">{b}</span>
                <span className={`text-[10px] ${on ? "opacity-70" : "text-hint"}`}>{brandCount(b)} cars</span>
              </button>
            );
          })}
        </div>

        {/* Quick filters */}
        <nav className="no-scrollbar sticky top-14 z-20 -mx-4 mt-3 flex gap-2 overflow-x-auto bg-bg/90 px-4 py-2.5 backdrop-blur-xl">
          {QUICK.map((c) => {
            const on = c.on(filters);
            return (
              <button
                key={c.label}
                type="button"
                onClick={() => {
                  haptic.select();
                  setFilters(c.toggle(filters));
                }}
                className={`pressable h-8 shrink-0 rounded-full px-3.5 text-[13px] font-medium transition ${on ? "bg-accent text-accent-fg" : "bg-bg2"}`}
              >
                {c.label}
              </button>
            );
          })}
        </nav>

        {!filtered && deals.length > 0 && (
          <Rail title="This week's offers" href="/?cat=deals">
            {deals.map((l) => (
              <DealCard key={l.id} l={l} />
            ))}
          </Rail>
        )}

        {!filtered && recentCars.length > 0 && (
          <Rail title="Recently viewed" href="/saved?tab=recent">
            {recentCars.map((l) => (
              <MiniCard key={l.id} l={l} />
            ))}
          </Rail>
        )}

        {/* Results */}
        <div className="mt-6 flex items-center justify-between gap-3 px-1">
          <p className="text-sm">
            <span className="font-semibold">{results.length}</span> <span className="text-hint">{results.length === 1 ? "car" : "cars"}</span>
          </p>
          <label className="flex items-center gap-1 text-sm text-hint">
            <span className="sr-only">Sort</span>
            <select
              value={filters.sort}
              onChange={(e) => setFilters({ ...filters, sort: e.target.value as Sort })}
              className="bg-transparent text-right font-medium text-fg outline-none"
            >
              {(Object.keys(SORTS) as Sort[]).map((s) => (
                <option key={s} value={s}>
                  {SORTS[s]}
                </option>
              ))}
            </select>
          </label>
        </div>

        {chips.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {chips.map((c) => (
              <button
                key={c.label}
                type="button"
                onClick={() => setFilters(c.remove(filters))}
                className="pressable flex h-7 items-center gap-1 rounded-full bg-accent/10 pr-2 pl-3 text-xs font-medium text-accent"
              >
                {c.label}
                <X className="size-3.5" />
              </button>
            ))}
            <button type="button" onClick={() => setFilters({ ...EMPTY, sort: filters.sort })} className="h-7 px-2 text-xs font-medium text-hint">
              Clear all
            </button>
          </div>
        )}

        {results.length > 0 ? (
          <>
            <div className="mt-3 grid grid-cols-2 gap-3">
              {results.slice(0, limit).map((l, i) => (
                <ListingCard key={l.id} l={l} priority={i < 4} />
              ))}
            </div>
            {results.length > limit && (
              <button
                type="button"
                onClick={() => setLimit((n) => n + PAGE)}
                className="pressable mt-4 h-11 w-full rounded-2xl bg-bg2 text-sm font-semibold"
              >
                Show {Math.min(PAGE, results.length - limit)} more of {results.length - limit}
              </button>
            )}
          </>
        ) : (
          <div className="mt-3 rounded-2xl bg-bg2 px-6 py-12 text-center">
            <p className="font-semibold">No cars match these filters</p>
            <p className="mt-1 text-sm text-hint">Try widening the price range or removing a brand.</p>
            <button type="button" onClick={() => setFilters(EMPTY)} className="mt-4 text-sm font-semibold text-link">
              Reset filters
            </button>
          </div>
        )}

        <Link href="/accessories" className="pressable mt-8 flex items-center gap-3 rounded-2xl bg-bg2 p-4">
          <span className="grid size-11 place-items-center rounded-xl bg-accent/10 text-accent">
            <PlugZap className="size-5" />
          </span>
          <span className="flex-1">
            <span className="block font-semibold">Chargers &amp; accessories</span>
            <span className="block text-xs text-hint">Wall chargers, tint, dash cams, PPF from $89</span>
          </span>
          <ChevronRight className="size-5 text-hint" />
        </Link>

        <footer className="mt-4 space-y-3 rounded-2xl bg-bg2 p-4 text-sm">
          <p className="flex items-start gap-2">
            <MapPin className="mt-0.5 size-4 shrink-0 text-accent" />
            <span>
              <span className="font-medium">{SHOP.name}</span> · {SHOP.address} · Siem Reap branch
              <br />
              <span className="text-hint">{SHOP.hours}</span>
            </span>
          </p>
          {!inTG && wa && (
            <a href={`https://wa.me/${wa.replace(/\D/g, "")}`} target="_blank" rel="noopener" className="flex items-center gap-2 font-medium text-[#1fa855]">
              <MessageCircle className="size-4" /> Chat with us on WhatsApp
            </a>
          )}
          <p className="text-xs text-hint">
            Class project demo. Prices, stock and reviews are illustrative.{" "}
            <Link href="/credits" className="text-link">
              Photo credits
            </Link>
          </p>
        </footer>
      </main>

      <FilterSheet
        open={sheet}
        onClose={() => setSheet(false)}
        value={filters}
        listings={listings}
        onApply={(f) => {
          setSheet(false);
          setFilters(f);
        }}
      />

      <BottomAction
        hidden={count === 0 || sheet}
        text={`View cart · ${count} ${count === 1 ? "item" : "items"} · ${money(total)}`}
        onClick={() => router.push("/cart")}
      />
    </>
  );
}

function activeChips(f: Filters) {
  const chips: { label: string; remove: (f: Filters) => Filters }[] = [];
  f.brands.forEach((b) => chips.push({ label: b, remove: (x) => ({ ...x, brands: x.brands.filter((v) => v !== b) }) }));
  f.bodies.forEach((b) => chips.push({ label: b, remove: (x) => ({ ...x, bodies: x.bodies.filter((v) => v !== b) }) }));
  f.powertrains.forEach((p) => chips.push({ label: p, remove: (x) => ({ ...x, powertrains: x.powertrains.filter((v) => v !== p) }) }));
  if (f.cond !== "all") chips.push({ label: f.cond === "new" ? "New" : "Used", remove: (x) => ({ ...x, cond: "all" }) });
  if (f.min !== undefined || f.max !== undefined) {
    const label = f.min && f.max ? `${money(f.min)}–${money(f.max)}` : f.max ? `Under ${money(f.max)}` : `From ${money(f.min!)}`;
    chips.push({ label, remove: (x) => ({ ...x, min: undefined, max: undefined }) });
  }
  if (f.year) chips.push({ label: `${f.year}+`, remove: (x) => ({ ...x, year: undefined }) });
  if (f.seats) chips.push({ label: `${f.seats}+ seats`, remove: (x) => ({ ...x, seats: undefined }) });
  if (f.range) chips.push({ label: `${f.range}+ km range`, remove: (x) => ({ ...x, range: undefined }) });
  if (f.cat) chips.push({ label: { luxury: "Luxury", offroad: "Off-road", deals: "Deals" }[f.cat], remove: (x) => ({ ...x, cat: undefined }) });
  return chips;
}

function Rail({ title, href, children }: { title: string; href: string; children: React.ReactNode }) {
  return (
    <section className="mt-6">
      <div className="mb-2.5 flex items-center justify-between px-1">
        <h2 className="text-[15px] font-semibold">{title}</h2>
        <Link href={href} className="flex items-center text-sm font-medium text-link">
          See all <ChevronRight className="size-4" />
        </Link>
      </div>
      <div className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1">{children}</div>
    </section>
  );
}

function DealCard({ l }: { l: ListingView }) {
  return (
    <Link href={`/cars/${l.id}`} className="pressable w-[72%] shrink-0 snap-start overflow-hidden rounded-2xl bg-bg2">
      <div className="relative">
        <StudioImage src={l.image} alt={l.title} className="aspect-[16/9]" />
        <span className="absolute top-2 left-2 rounded-md bg-accent px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-accent-fg uppercase">
          Save {money(l.was! - l.price)}
        </span>
      </div>
      <div className="flex items-end justify-between gap-2 p-3 pt-2">
        <div className="min-w-0">
          <p className="truncate font-semibold">
            {l.year} {l.title}
          </p>
          <p className="truncate text-xs text-hint">{l.trim.name}</p>
        </div>
        <div className="shrink-0 text-right">
          <p className="font-semibold tabular-nums">{money(l.price)}</p>
          <p className="text-xs text-hint tabular-nums line-through">{money(l.was!)}</p>
        </div>
      </div>
    </Link>
  );
}

function MiniCard({ l }: { l: ListingView }) {
  return (
    <Link href={`/cars/${l.id}`} className="pressable w-36 shrink-0 snap-start overflow-hidden rounded-2xl bg-bg2">
      <StudioImage src={l.image} alt={l.title} className="aspect-[4/3]" />
      <div className="p-2.5 pt-1.5">
        <p className="truncate text-sm font-semibold">{l.model}</p>
        <p className="text-xs text-hint tabular-nums">{money(l.price)}</p>
      </div>
    </Link>
  );
}
