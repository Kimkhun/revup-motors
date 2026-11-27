import seed from "@/data/inventory.seed.json";
import { enrich, getModel } from "./catalog";
import { jsonStore } from "./store";
import type { Listing, ListingStatus, ListingView } from "./types";

// Starts from the generated seed; admin edits are saved to data/inventory.json.
const store = jsonStore<Listing[]>("inventory.json", () => structuredClone(seed) as Listing[]);

const views = (ls: Listing[]) => ls.map(enrich).filter((v): v is ListingView => v !== null);

/** Everything a shopper can see (sold cars are hidden), newest first. */
export async function publicListings() {
  const all = await store.read();
  return views(all.filter((l) => l.status !== "sold")).sort((a, b) => b.listedAt.localeCompare(a.listedAt));
}

export async function allListings() {
  return views(await store.read()).sort((a, b) => b.stock - a.stock);
}

export async function getListing(id: string) {
  const l = (await store.read()).find((x) => x.id === id);
  return l ? enrich(l) : null;
}

export function setStatus(ids: string[], status: ListingStatus) {
  return store.mutate((all) => {
    for (const l of all) if (ids.includes(l.id)) l.status = status;
  });
}

const EDITABLE = ["price", "was", "status", "mileage", "year", "color", "location", "trimId", "condition", "photo", "notes"] as const;

export function updateListing(id: string, patch: Partial<Listing>) {
  return store.mutate((all) => {
    const l = all.find((x) => x.id === id);
    if (!l) return null;
    for (const k of EDITABLE) if (k in patch) (l as unknown as Record<string, unknown>)[k] = patch[k];
    if (l.was && l.was <= l.price) delete l.was;
    return enrich(l);
  });
}

export function createListing(input: Omit<Listing, "id" | "stock" | "listedAt">) {
  return store.mutate((all) => {
    if (!getModel(input.modelId)) return null;
    const stock = Math.max(2000, ...all.map((l) => l.stock)) + 1;
    const listing: Listing = { ...input, id: `${input.modelId}-${stock}`, stock, listedAt: new Date().toISOString() };
    all.push(listing);
    return enrich(listing);
  });
}

export function deleteListing(id: string) {
  return store.mutate((all) => {
    const i = all.findIndex((l) => l.id === id);
    if (i >= 0) all.splice(i, 1);
    return i >= 0;
  });
}
