import { setStatus } from "./inventory";
import { updateOrder } from "./orders";
import { notify, statusMessage } from "./telegram";
import type { ListingStatus, OrderStatus } from "./types";

// What happens to the ordered cars when an order moves to each status.
const LISTING_FOR: Record<OrderStatus, ListingStatus> = {
  new: "reserved",
  confirmed: "reserved",
  ready: "reserved",
  completed: "sold",
  cancelled: "available",
};

/** Used by both the admin dashboard and the bot's inline buttons. */
export async function changeOrderStatus(id: string, status: OrderStatus) {
  const order = await updateOrder(id, { status });
  if (!order) return null;
  const cars = order.lines.filter((l) => l.kind === "listing").map((l) => l.id);
  if (cars.length) await setStatus(cars, LISTING_FOR[status]);
  if (order.telegram) notify(order.telegram.id, statusMessage(order));
  return order;
}
