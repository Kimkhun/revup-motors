import type { NextRequest } from "next/server";
import { STATUSES } from "@/lib/catalog";
import { changeOrderStatus } from "@/lib/order-actions";
import { isAdmin } from "@/lib/admin";
import type { OrderStatus } from "@/lib/types";

export async function PATCH(req: NextRequest, ctx: RouteContext<"/api/orders/[id]">) {
  if (!isAdmin(req)) return Response.json({ error: "Wrong admin key" }, { status: 401 });
  const { id } = await ctx.params;
  const { status } = (await req.json().catch(() => ({}))) as { status?: OrderStatus };
  if (!status || !(status in STATUSES)) return Response.json({ error: "Unknown status" }, { status: 400 });

  const order = await changeOrderStatus(id, status);
  if (!order) return Response.json({ error: "Order not found" }, { status: 404 });
  return Response.json(order);
}
