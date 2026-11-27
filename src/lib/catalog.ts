import modelsData from "@/data/models.json";
import photosData from "@/data/photos.json";
import reviewsData from "@/data/reviews.json";
import accessoriesData from "@/data/accessories.json";
import type { Accessory, Fulfilment, Listing, ListingView, Model, OrderStatus, Payment, Photo, Review } from "./types";

export const models = modelsData as Model[];
export const photos = photosData as Record<string, Photo[]>;
export const reviews = reviewsData as Record<string, Review[]>;
export const accessories = accessoriesData as Accessory[];

export const getModel = (id: string) => models.find((m) => m.id === id);
export const getAccessory = (id: string) => accessories.find((a) => a.id === id);
export const exteriors = (modelId: string) => (photos[modelId] ?? []).filter((p) => p.kind === "exterior");

export function enrich(l: Listing): ListingView | null {
  const m = getModel(l.modelId);
  const trim = m?.trims.find((t) => t.id === l.trimId) ?? m?.trims[0];
  if (!m || !trim) return null;
  const ext = exteriors(m.id);
  const photo = ext[l.photo] ?? ext[0];
  return {
    ...l,
    title: `${m.brand} ${m.model}`,
    brand: m.brand,
    model: m.model,
    trim,
    body: m.body,
    powertrain: m.powertrain,
    seats: m.seats,
    luxury: Boolean(m.luxury),
    offroad: Boolean(m.offroad),
    image: photo?.src ?? "",
    photoSrc: photo?.src ?? "",
  };
}

/** Photos for a listing's gallery: its own car first, then the rest of the model's shots. */
export function gallery(l: ListingView) {
  const all = photos[l.modelId] ?? [];
  const own = all.find((p) => p.src === l.photoSrc);
  return [...(own ? [own] : []), ...all.filter((p) => p !== own)];
}

export function rating(modelId: string) {
  const r = reviews[modelId] ?? [];
  if (!r.length) return null;
  return { avg: r.reduce((s, x) => s + x.rating, 0) / r.length, count: r.length };
}

export const brands = [...new Set(models.map((m) => m.brand))].sort();
export const bodies = ["SUV", "Sedan", "Hatchback", "Wagon", "Pickup"] as const;
export const powertrains = ["Electric", "Plug-in Hybrid", "Range Extender", "Hybrid", "Petrol", "Diesel"] as const;
export const isElectrified = (p: string) => p === "Electric" || p === "Plug-in Hybrid" || p === "Range Extender";

export const MAX_QTY = { listing: 1, accessory: 10 } as const;

export const PAYMENTS: Record<Payment, string> = {
  cash: "Cash at showroom",
  bank: "Bank transfer / KHQR",
  installment: "Installment plan",
};

export const FULFILMENT: Record<Fulfilment, string> = {
  pickup: "Pick up at showroom",
  delivery: "Home delivery",
};

export const STATUSES: Record<OrderStatus, { label: string; emoji: string }> = {
  new: { label: "New", emoji: "🆕" },
  confirmed: { label: "Confirmed", emoji: "✅" },
  ready: { label: "Ready for handover", emoji: "🚗" },
  completed: { label: "Completed", emoji: "🎉" },
  cancelled: { label: "Cancelled", emoji: "❌" },
};

export const SHOP = {
  name: "RevUp Motors",
  address: "Street 271, Phnom Penh",
  hours: "Mon–Sat · 8:00–18:00",
};

export const money = (n: number) => "$" + n.toLocaleString("en-US");
export const km = (n: number) => n.toLocaleString("en-US") + " km";

/** "Premium RWD · 2026 · New" or "Premium RWD · 2023 · 38,000 km" */
export const listingSubtitle = (l: ListingView) =>
  [l.trim.name, l.year, l.condition === "new" ? "New" : km(l.mileage)].join(" · ");

/** The one stat buyers compare first for this kind of car. */
export function keyStat(l: Pick<ListingView, "powertrain" | "trim">) {
  if (l.powertrain === "Electric") return `${l.trim.rangeKm} km range`;
  if (l.trim.rangeKm) return `${l.trim.rangeKm} km EV · ${l.trim.economy ?? ""}`.trim();
  return l.trim.economy ?? `${l.trim.hp} hp`;
}
