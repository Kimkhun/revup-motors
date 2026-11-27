import type { NextRequest } from "next/server";
import { MAX_QTY, PAYMENTS, getAccessory, km } from "@/lib/catalog";
import { getListing, setStatus } from "@/lib/inventory";
import { createOrder, listOrders } from "@/lib/orders";
import { isAdmin } from "@/lib/admin";
import {
  ADMIN_CHAT_ID,
  BOT_TOKEN,
  adminButtons,
  adminMessage,
  customerMessage,
  notify,
  verifyInitData,
  whatsappText,
} from "@/lib/telegram";
import type { OrderLine, Payment } from "@/lib/types";

const clean = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const bad = (error: string, status = 400) => Response.json({ error }, { status });

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (!body) return bad("Invalid request");

  // If the request claims to come from Telegram, it must prove it.
  const initData = clean(body.initData, 4096);
  const tgUser = initData && BOT_TOKEN ? verifyInitData(initData) : null;
  if (initData && BOT_TOKEN && !tgUser) {
    return bad("Your Telegram session expired. Close and reopen the showroom from the bot.", 401);
  }

  // Everything (prices, availability) is looked up on the server, never trusted from the browser.
  const items: { id?: unknown; kind?: unknown; qty?: unknown }[] = Array.isArray(body.items) ? body.items.slice(0, 20) : [];
  if (!items.length) return bad("Your cart is empty.");
  const lines: OrderLine[] = [];
  for (const item of items) {
    const id = String(item.id);
    if (item.kind === "listing") {
      const l = await getListing(id);
      if (!l || l.status === "sold" || l.status === "reserved") {
        return bad(`Sorry, ${l ? l.title : "one of the cars"} was just reserved by someone else. Please remove it from your cart.`, 409);
      }
      lines.push({
        id,
        kind: "listing",
        name: `${l.year} ${l.title} ${l.trim.name}`,
        detail: `${l.condition === "new" ? "New" : `Used, ${km(l.mileage)}`} · ${l.color} · Stock #${l.stock}`,
        price: l.price,
        qty: 1,
      });
    } else {
      const a = getAccessory(id);
      const qty = Math.floor(Number(item.qty));
      if (!a || !(qty >= 1 && qty <= MAX_QTY.accessory)) return bad("One of the items in your cart is no longer available.");
      lines.push({ id, kind: "accessory", name: a.name, price: a.price, qty });
    }
  }

  const c = body.customer ?? {};
  const name = clean(c.name, 80);
  const phone = clean(c.phone, 30);
  const fulfilment = c.fulfilment === "delivery" ? "delivery" : "pickup";
  const address = clean(c.address, 200);
  const payment: Payment = c.payment in PAYMENTS ? c.payment : "cash";
  const note = clean(c.note, 300);
  if (!name) return bad("Please enter your name.");
  if (!/^\+?[\d\s()-]{6,20}$/.test(phone)) return bad("Please enter a valid phone number.");
  if (fulfilment === "delivery" && !address) return bad("Please enter a delivery address.");

  const order = await createOrder({
    createdAt: new Date().toISOString(),
    status: "new",
    channel: tgUser ? "telegram" : "web",
    customer: { name, phone, fulfilment, address: address || undefined, payment, note: note || undefined },
    telegram: tgUser ? { id: tgUser.id, username: tgUser.username, firstName: tgUser.first_name } : undefined,
    lines,
    total: lines.reduce((sum, l) => sum + l.price * l.qty, 0),
  });

  // Hold the cars so nobody else can order them while we confirm.
  const cars = lines.filter((l) => l.kind === "listing").map((l) => l.id);
  if (cars.length) await setStatus(cars, "reserved");

  if (tgUser) notify(tgUser.id, customerMessage(order));
  notify(ADMIN_CHAT_ID, adminMessage(order), adminButtons(order.id));

  const wa = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER?.replace(/\D/g, "");
  return Response.json({
    id: order.id,
    total: order.total,
    channel: order.channel,
    whatsappUrl: !tgUser && wa ? `https://wa.me/${wa}?text=${encodeURIComponent(whatsappText(order))}` : null,
  });
}

export async function GET(req: NextRequest) {
  if (!isAdmin(req)) return bad("Wrong admin key", 401);
  return Response.json(await listOrders());
}
