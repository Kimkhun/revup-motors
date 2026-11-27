import crypto from "node:crypto";
import { FULFILMENT, PAYMENTS, SHOP, STATUSES, money } from "./catalog";
import type { Order } from "./types";

export const BOT_TOKEN = process.env.BOT_TOKEN?.trim() ?? "";
export const ADMIN_CHAT_ID = process.env.ADMIN_CHAT_ID?.trim() ?? "";

export interface TgUser {
  id: number;
  first_name?: string;
  last_name?: string;
  username?: string;
}

/**
 * Check that initData really came from Telegram for *our* bot
 * (https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app).
 * Returns the user on success; null if forged, tampered with, or older than 24 h.
 */
export function verifyInitData(initData: string): TgUser | null {
  if (!BOT_TOKEN || !initData) return null;
  const params = new URLSearchParams(initData);
  const hash = params.get("hash");
  if (!hash) return null;
  params.delete("hash");
  const dataCheckString = [...params.entries()]
    .map(([k, v]) => `${k}=${v}`)
    .sort()
    .join("\n");
  const secret = crypto.createHmac("sha256", "WebAppData").update(BOT_TOKEN).digest();
  const expected = crypto.createHmac("sha256", secret).update(dataCheckString).digest("hex");
  if (expected.length !== hash.length || !crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(hash))) {
    return null;
  }
  const authDate = Number(params.get("auth_date"));
  if (!authDate || Date.now() / 1000 - authDate > 86400) return null;
  try {
    return JSON.parse(params.get("user") ?? "null");
  } catch {
    return null;
  }
}

export async function tgApi<T = unknown>(method: string, payload: object = {}): Promise<T> {
  const res = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/${method}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
  });
  const json = (await res.json()) as { ok: boolean; result: T; description?: string };
  if (!json.ok) throw new Error(`Telegram ${method}: ${json.description}`);
  return json.result;
}

export const esc = (s = "") => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const plain = (s = "") => s;

function linesText(o: Order, e: (s?: string) => string) {
  return o.lines
    .map((l) => `• ${e(l.name)}${l.qty > 1 ? ` × ${l.qty}` : ""}, ${money(l.price * l.qty)}${l.detail ? `\n   ${e(l.detail)}` : ""}`)
    .join("\n");
}

function detailsText(o: Order, e: (s?: string) => string) {
  const c = o.customer;
  return [
    `Name: ${e(c.name)}`,
    `Phone: ${e(c.phone)}`,
    `${FULFILMENT[c.fulfilment]}${c.address ? `: ${e(c.address)}` : ""}`,
    `Payment: ${PAYMENTS[c.payment]}`,
    c.note ? `Note: ${e(c.note)}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

/** Message the customer gets in their Telegram chat. */
export function customerMessage(o: Order) {
  return [
    `🧾 <b>Order ${o.id} received</b>`,
    "",
    linesText(o, esc),
    "",
    `<b>Total: ${money(o.total)}</b>`,
    "",
    detailsText(o, esc),
    "",
    `Our sales team will call you shortly to confirm. Thank you for choosing ${SHOP.name}! 🚗`,
  ].join("\n");
}

/** Alert the shop gets for every new order, from any channel. */
export function adminMessage(o: Order) {
  const who = o.telegram?.username ? ` (@${esc(o.telegram.username)})` : "";
  return [
    `🔔 <b>New order ${o.id}</b> via ${o.channel === "telegram" ? "Telegram" : "Web / WhatsApp"}${who}`,
    "",
    linesText(o, esc),
    `<b>Total: ${money(o.total)}</b>`,
    "",
    detailsText(o, esc),
  ].join("\n");
}

export function statusMessage(o: Order) {
  const s = STATUSES[o.status];
  return `${s.emoji} Your order <b>${o.id}</b> is now: <b>${s.label}</b>`;
}

/** Pre-filled WhatsApp text for customers ordering from the plain website. */
export function whatsappText(o: Order) {
  return [
    `Hello ${SHOP.name}! I'd like to place order ${o.id}:`,
    linesText(o, plain),
    `Total: ${money(o.total)}`,
    "",
    detailsText(o, plain),
  ].join("\n");
}

/** Fire-and-forget: Telegram being slow or down must never break checkout. */
export function notify(chatId: string | number, text: string, extra: object = {}) {
  if (!BOT_TOKEN || !chatId) return;
  tgApi("sendMessage", { chat_id: chatId, text, parse_mode: "HTML", ...extra }).catch((e) =>
    console.error("[telegram]", e.message),
  );
}

/** Inline buttons under the shop's new-order alert: one tap updates the order. */
export function adminButtons(orderId: string) {
  return {
    reply_markup: {
      inline_keyboard: [
        [
          { text: "✅ Confirm", callback_data: `st:${orderId}:confirmed` },
          { text: "🚗 Ready", callback_data: `st:${orderId}:ready` },
        ],
        [
          { text: "🎉 Completed", callback_data: `st:${orderId}:completed` },
          { text: "❌ Cancel", callback_data: `st:${orderId}:cancelled` },
        ],
      ],
    },
  };
}
