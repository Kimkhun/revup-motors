import type { ListingView } from "./types";

export type Sort = "newest" | "price-asc" | "price-desc" | "range" | "mileage" | "year";

export interface Filters {
  q: string;
  brands: string[];
  bodies: string[];
  powertrains: string[];
  cond: "all" | "new" | "used";
  min?: number;
  max?: number;
  year?: number;
  seats?: number;
  range?: number;
  cat?: "luxury" | "offroad" | "deals";
  sort: Sort;
}

export const SORTS: Record<Sort, string> = {
  newest: "Newest listings",
  "price-asc": "Price: low to high",
  "price-desc": "Price: high to low",
  range: "Longest EV range",
  mileage: "Lowest mileage",
  year: "Newest model year",
};

export const EMPTY: Filters = { q: "", brands: [], bodies: [], powertrains: [], cond: "all", sort: "newest" };

const list = (v: string | null) => (v ? v.split(",").filter(Boolean) : []);
const num = (v: string | null) => (v && !Number.isNaN(Number(v)) ? Number(v) : undefined);

export function parseFilters(p: URLSearchParams): Filters {
  const cond = p.get("cond");
  const cat = p.get("cat");
  const sort = p.get("sort") as Sort | null;
  return {
    q: p.get("q") ?? "",
    brands: list(p.get("brand")),
    bodies: list(p.get("body")),
    powertrains: list(p.get("power")),
    cond: cond === "new" || cond === "used" ? cond : "all",
    min: num(p.get("min")),
    max: num(p.get("max")),
    year: num(p.get("year")),
    seats: num(p.get("seats")),
    range: num(p.get("range")),
    cat: cat === "luxury" || cat === "offroad" || cat === "deals" ? cat : undefined,
    sort: sort && sort in SORTS ? sort : "newest",
  };
}

export function toQuery(f: Filters) {
  const p = new URLSearchParams();
  if (f.q) p.set("q", f.q);
  if (f.brands.length) p.set("brand", f.brands.join(","));
  if (f.bodies.length) p.set("body", f.bodies.join(","));
  if (f.powertrains.length) p.set("power", f.powertrains.join(","));
  if (f.cond !== "all") p.set("cond", f.cond);
  for (const k of ["min", "max", "year", "seats", "range"] as const) if (f[k] !== undefined) p.set(k, String(f[k]));
  if (f.cat) p.set("cat", f.cat);
  if (f.sort !== "newest") p.set("sort", f.sort);
  return p.toString();
}

/** Number of "real" filters applied (search and sort don't count). */
export function activeCount(f: Filters) {
  return (
    f.brands.length +
    f.bodies.length +
    f.powertrains.length +
    (f.cond !== "all" ? 1 : 0) +
    (f.min !== undefined || f.max !== undefined ? 1 : 0) +
    (f.year ? 1 : 0) +
    (f.seats ? 1 : 0) +
    (f.range ? 1 : 0) +
    (f.cat ? 1 : 0)
  );
}

export function matches(l: ListingView, f: Filters, skip?: keyof Filters) {
  if (f.q) {
    const hay = `${l.title} ${l.trim.name} ${l.body} ${l.powertrain} ${l.color} ${l.year} ${l.condition}`.toLowerCase();
    if (!f.q.toLowerCase().split(/\s+/).every((w) => hay.includes(w))) return false;
  }
  if (skip !== "brands" && f.brands.length && !f.brands.includes(l.brand)) return false;
  if (skip !== "bodies" && f.bodies.length && !f.bodies.includes(l.body)) return false;
  if (skip !== "powertrains" && f.powertrains.length && !f.powertrains.includes(l.powertrain)) return false;
  if (skip !== "cond" && f.cond !== "all" && l.condition !== f.cond) return false;
  if (f.min !== undefined && l.price < f.min) return false;
  if (f.max !== undefined && l.price > f.max) return false;
  if (f.year && l.year < f.year) return false;
  if (f.seats && l.seats < f.seats) return false;
  if (f.range && (l.trim.rangeKm ?? 0) < f.range) return false;
  if (f.cat === "luxury" && !l.luxury) return false;
  if (f.cat === "offroad" && !l.offroad) return false;
  if (f.cat === "deals" && !l.was) return false;
  return true;
}

export function applyFilters(listings: ListingView[], f: Filters) {
  const out = listings.filter((l) => matches(l, f));
  const by: Record<Sort, (a: ListingView, b: ListingView) => number> = {
    newest: (a, b) => b.listedAt.localeCompare(a.listedAt),
    "price-asc": (a, b) => a.price - b.price,
    "price-desc": (a, b) => b.price - a.price,
    range: (a, b) => (b.trim.rangeKm ?? 0) - (a.trim.rangeKm ?? 0),
    mileage: (a, b) => a.mileage - b.mileage,
    year: (a, b) => b.year - a.year || a.price - b.price,
  };
  // Reserved cars sink to the bottom so shoppers see what they can actually buy first.
  return out.sort((a, b) => Number(a.status === "reserved") - Number(b.status === "reserved") || by[f.sort](a, b));
}

/** How many results each option would give, keeping the other filters (for counts in the sheet). */
export function facetCounts(listings: ListingView[], f: Filters, key: "brands" | "bodies" | "powertrains", field: "brand" | "body" | "powertrain") {
  const counts: Record<string, number> = {};
  for (const l of listings) if (matches(l, f, key)) counts[l[field]] = (counts[l[field]] ?? 0) + 1;
  return counts;
}
