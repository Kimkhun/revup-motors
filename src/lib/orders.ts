import { jsonStore } from "./store";
import type { Order } from "./types";

const store = jsonStore<Order[]>("orders.json", () => []);

export async function listOrders() {
  return (await store.read()).reverse();
}

export async function getOrder(id: string) {
  return (await store.read()).find((o) => o.id === id) ?? null;
}

export function createOrder(order: Omit<Order, "id">) {
  return store.mutate((orders) => {
    const full: Order = { id: `RV-${1001 + orders.length}`, ...order };
    orders.push(full);
    return full;
  });
}

export function updateOrder(id: string, patch: Partial<Pick<Order, "status">>) {
  return store.mutate((orders) => {
    const o = orders.find((x) => x.id === id);
    if (!o) return null;
    Object.assign(o, patch, { updatedAt: new Date().toISOString() });
    return o;
  });
}
