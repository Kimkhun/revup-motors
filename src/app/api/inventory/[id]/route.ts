import type { NextRequest } from "next/server";
import { isAdmin } from "@/lib/admin";
import { deleteListing, updateListing } from "@/lib/inventory";
import type { Listing } from "@/lib/types";

export async function PATCH(req: NextRequest, ctx: RouteContext<"/api/inventory/[id]">) {
  if (!isAdmin(req)) return Response.json({ error: "Wrong admin key" }, { status: 401 });
  const { id } = await ctx.params;
  const patch = (await req.json().catch(() => ({}))) as Partial<Listing>;
  if ("price" in patch && !(Number(patch.price) > 0)) return Response.json({ error: "Invalid price" }, { status: 400 });
  const updated = await updateListing(id, patch);
  return updated ? Response.json(updated) : Response.json({ error: "Not found" }, { status: 404 });
}

export async function DELETE(req: NextRequest, ctx: RouteContext<"/api/inventory/[id]">) {
  if (!isAdmin(req)) return Response.json({ error: "Wrong admin key" }, { status: 401 });
  const { id } = await ctx.params;
  return (await deleteListing(id)) ? Response.json({ ok: true }) : Response.json({ error: "Not found" }, { status: 404 });
}
