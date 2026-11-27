import type { NextRequest } from "next/server";
import { isAdmin } from "@/lib/admin";
import { getModel } from "@/lib/catalog";
import { allListings, createListing } from "@/lib/inventory";
import type { Listing } from "@/lib/types";

export async function GET(req: NextRequest) {
  if (!isAdmin(req)) return Response.json({ error: "Wrong admin key" }, { status: 401 });
  return Response.json(await allListings());
}

export async function POST(req: NextRequest) {
  if (!isAdmin(req)) return Response.json({ error: "Wrong admin key" }, { status: 401 });
  const b = (await req.json().catch(() => ({}))) as Partial<Listing>;
  const model = getModel(String(b.modelId));
  const trim = model?.trims.find((t) => t.id === b.trimId);
  if (!model || !trim) return Response.json({ error: "Pick a model and trim" }, { status: 400 });
  const price = Math.round(Number(b.price));
  if (!(price > 0)) return Response.json({ error: "Enter a price" }, { status: 400 });

  const used = b.condition === "used";
  const listing = await createListing({
    modelId: model.id,
    trimId: trim.id,
    condition: used ? "used" : "new",
    year: Number(b.year) || new Date().getFullYear(),
    mileage: used ? Math.max(0, Math.round(Number(b.mileage) || 0)) : 0,
    color: String(b.color ?? ""),
    photo: Math.max(0, Number(b.photo) || 0),
    price,
    status: b.status === "incoming" ? "incoming" : "available",
    location: b.location === "Siem Reap" ? "Siem Reap" : "Phnom Penh",
    notes: Array.isArray(b.notes) ? b.notes.map(String).slice(0, 6) : undefined,
  });
  return Response.json(listing);
}
