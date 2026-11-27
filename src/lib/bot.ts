import { listOrders } from "./orders";
import { publicListings, getListing } from "./inventory";
import { changeOrderStatus } from "./order-actions";
import { SHOP, STATUSES, keyStat, km, money } from "./catalog";
import { ADMIN_CHAT_ID, BOT_TOKEN, adminButtons, adminMessage, esc, tgApi } from "./telegram";
import type { ListingView, OrderStatus } from "./types";

/**
 * Telegram bot using long polling (getUpdates): Telegram never has to reach this machine
 * for bot messages; only the Mini App pages (and photo URLs) go through the HTTPS tunnel.
 */

interface TgUser {
  id: number;
  first_name?: string;
  username?: string;
}
interface TgMessage {
  message_id: number;
  chat: { id: number; type: string };
  from?: TgUser;
  text?: string;
  contact?: unknown;
}
interface Update {
  update_id: number;
  message?: TgMessage;
  callback_query?: { id: string; from: TgUser; data?: string; message?: TgMessage };
  inline_query?: { id: string; from: TgUser; query: string };
}

const g = globalThis as unknown as { __botStarted?: boolean; __webAppUrl?: string; __botUsername?: string };
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const webAppUrl = () => g.__webAppUrl ?? "";

async function detectNgrok(): Promise<string | null> {
  try {
    const res = await fetch("http://127.0.0.1:4040/api/tunnels");
    const json = (await res.json()) as { tunnels?: { public_url: string }[] };
    return json.tunnels?.find((t) => t.public_url.startsWith("https://"))?.public_url ?? null;
  } catch {
    return null;
  }
}

async function setMenuButton(url: string) {
  await tgApi("setChatMenuButton", { menu_button: { type: "web_app", text: "Showroom", web_app: { url } } });
}

/** Keep the Mini App URL current: from WEBAPP_URL, or follow ngrok as it (re)starts. */
async function trackWebAppUrl() {
  const fixed = process.env.WEBAPP_URL?.trim().replace(/\/$/, "");
  if (fixed) {
    g.__webAppUrl = fixed;
    if (fixed.startsWith("https://")) await setMenuButton(fixed).catch((e) => console.error("[bot]", e.message));
    else console.warn("[bot] WEBAPP_URL must be https:// for Telegram");
    return;
  }
  let warned = false;
  for (;;) {
    const url = await detectNgrok();
    if (url && url !== g.__webAppUrl) {
      g.__webAppUrl = url;
      console.log(`[bot] Mini App URL → ${url}`);
      await setMenuButton(url).catch((e) => console.error("[bot]", e.message));
    } else if (!url && !g.__webAppUrl && !warned) {
      console.log("[bot] No tunnel yet. Run `npm run tunnel` in another terminal.");
      warned = true;
    }
    await sleep(10_000);
  }
}

const send = (chatId: number, text: string, extra: object = {}) =>
  tgApi("sendMessage", { chat_id: chatId, text, parse_mode: "HTML", ...extra });

const openApp = (path = "/", text = "🚗 Open showroom") => ({ text, web_app: { url: `${webAppUrl()}${path}` } });

function caption(l: ListingView) {
  const price = l.was ? `<b>${money(l.price)}</b> <s>${money(l.was)}</s>` : `<b>${money(l.price)}</b>`;
  return [
    `<b>${l.year} ${esc(l.title)}</b> · ${esc(l.trim.name)}`,
    l.condition === "new" ? "✨ New" : `🔁 Used · ${km(l.mileage)}${l.owners ? ` · ${l.owners} owner${l.owners > 1 ? "s" : ""}` : ""}`,
    `💰 ${price}`,
    `⚡ ${esc(keyStat(l))} · ${l.trim.hp} hp · ${l.seats} seats`,
    `🎨 ${esc(l.color)} · 📍 ${l.location} · Stock #${l.stock}`,
  ].join("\n");
}

// Words people type around the actual query ("search byd", "show me used suvs").
const FILLER = new Set(["/search", "search", "find", "show", "me", "i", "want", "a", "an", "the", "any", "some", "for", "car", "cars", "please", "pls"]);

function search(listings: ListingView[], q: string) {
  const words = q
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w && !FILLER.has(w))
    .map((w) => (w.length > 3 && w.endsWith("s") ? w.slice(0, -1) : w)); // "suvs" → "suv"
  return listings.filter((l) => {
    const hay = `${l.title} ${l.trim.name} ${l.body} ${l.powertrain} ${l.condition} ${l.year} ${l.color}`.toLowerCase();
    return words.every((w) => hay.includes(w));
  });
}

async function sendCar(chatId: number, l: ListingView) {
  const url = webAppUrl();
  await tgApi("sendPhoto", {
    chat_id: chatId,
    photo: `${url}${l.photoSrc}`,
    caption: caption(l),
    parse_mode: "HTML",
    reply_markup: { inline_keyboard: [[openApp(`/cars/${l.id}`, "View details & order")]] },
  }).catch(() => send(chatId, caption(l), { reply_markup: { inline_keyboard: [[openApp(`/cars/${l.id}`, "View details & order")]] } }));
}

async function onMessage(msg: TgMessage) {
  if (msg.contact || !msg.text || msg.chat.type !== "private") return;
  const chatId = msg.chat.id;
  const text = msg.text.trim();
  const [cmd, arg] = text.split(/\s+/, 2);
  const command = cmd.split("@")[0].toLowerCase();

  if (command === "/whoami") {
    return send(chatId, `Your chat id is <code>${chatId}</code>\nPut it in <code>.env.local</code> as ADMIN_CHAT_ID to get new-order alerts.`);
  }

  if (command === "/myorders") {
    const mine = (await listOrders()).filter((o) => o.telegram?.id === msg.from?.id).slice(0, 5);
    if (!mine.length) return send(chatId, "You have no orders yet. Tap <b>Showroom</b> to browse.");
    const list = mine
      .map((o) => `${STATUSES[o.status].emoji} <b>${o.id}</b> · ${money(o.total)} · ${STATUSES[o.status].label}\n<i>${esc(o.lines.map((l) => l.name).join(", "))}</i>`)
      .join("\n\n");
    return send(chatId, `<b>Your recent orders</b>\n\n${list}`);
  }

  if (!webAppUrl()) return send(chatId, "The showroom is starting up. Try again in a minute 🙏");

  // Deep link from a shared car card: t.me/<bot>?start=car_<listingId>
  if (command === "/start" && arg?.startsWith("car_")) {
    const l = await getListing(arg.slice(4));
    if (l && l.status !== "sold") return sendCar(chatId, l);
  }

  if (command === "/deals") {
    const deals = (await publicListings()).filter((l) => l.was && l.status === "available").sort((a, b) => b.was! - b.price - (a.was! - a.price));
    if (!deals.length) return send(chatId, "No special offers right now. Check back soon!");
    return send(chatId, `🔥 <b>Current offers</b>\n\n${deals.slice(0, 8).map((l) => `• ${l.year} ${esc(l.title)} ${esc(l.trim.name)}\n   <b>${money(l.price)}</b> <s>${money(l.was!)}</s> · save ${money(l.was! - l.price)}`).join("\n")}`, {
      reply_markup: { inline_keyboard: [[openApp("/?sort=price-asc", "See all cars")]] },
    });
  }

  if (command === "/start" || command === "/help") {
    const name = esc(msg.from?.first_name ?? "there");
    const count = (await publicListings()).length;
    return send(
      chatId,
      `Hi ${name}! Welcome to <b>${SHOP.name}</b> 🚗\n\n${count} new and used Chinese cars in stock: BYD, Xiaomi, Zeekr, Geely, Haval, Tank and more.\n\n🔎 Type a car name (e.g. <i>seal</i> or <i>used suv</i>) to search\n🔥 /deals for current offers\n📦 /myorders to track your orders\n💬 Share a car in any chat: type <code>@${g.__botUsername} seal</code>\n\n📍 ${SHOP.address} · ${SHOP.hours}`,
      { reply_markup: { inline_keyboard: [[openApp()]] } },
    );
  }

  // Anything else: treat it as a search.
  const hits = search(await publicListings(), text).slice(0, 6);
  if (!hits.length) {
    return send(chatId, `No cars match “${esc(text)}”. Try a brand like <i>BYD</i>, a body like <i>SUV</i>, or open the showroom.`, {
      reply_markup: { inline_keyboard: [[openApp()]] },
    });
  }
  if (hits.length === 1) return sendCar(chatId, hits[0]);
  return send(chatId, `Found these for “${esc(text)}”:`, {
    reply_markup: {
      inline_keyboard: hits.map((l) => [openApp(`/cars/${l.id}`, `${l.year} ${l.title} · ${l.condition === "new" ? "New" : km(l.mileage)} · ${money(l.price)}`)]),
    },
  });
}

/** Inline mode: type @bot <query> in any chat to share a car card. */
async function onInline(q: NonNullable<Update["inline_query"]>) {
  const url = webAppUrl();
  const all = await publicListings();
  const hits = (q.query.trim() ? search(all, q.query) : all).filter((l) => l.status !== "reserved").slice(0, 20);
  await tgApi("answerInlineQuery", {
    inline_query_id: q.id,
    cache_time: 30,
    results: url
      ? hits.map((l) => ({
          type: "photo",
          id: l.id,
          photo_url: `${url}${l.photoSrc}`,
          thumbnail_url: `${url}${l.photoSrc}`,
          title: `${l.year} ${l.title}`,
          description: `${l.trim.name} · ${money(l.price)}`,
          caption: caption(l),
          parse_mode: "HTML",
          reply_markup: { inline_keyboard: [[{ text: "View in showroom", url: `https://t.me/${g.__botUsername}?start=car_${l.id}` }]] },
        }))
      : [],
  });
}

/** Buttons under the admin's new-order alert. */
async function onCallback(cb: NonNullable<Update["callback_query"]>) {
  const [kind, orderId, status] = (cb.data ?? "").split(":");
  if (kind !== "st" || String(cb.from.id) !== ADMIN_CHAT_ID) {
    return tgApi("answerCallbackQuery", { callback_query_id: cb.id, text: "Only the shop admin can do that." });
  }
  const order = await changeOrderStatus(orderId, status as OrderStatus);
  if (!order) return tgApi("answerCallbackQuery", { callback_query_id: cb.id, text: "Order not found" });
  await tgApi("answerCallbackQuery", { callback_query_id: cb.id, text: `${order.id} → ${STATUSES[order.status].label}` });
  if (cb.message) {
    await tgApi("editMessageText", {
      chat_id: cb.message.chat.id,
      message_id: cb.message.message_id,
      text: `${adminMessage(order)}\n\n<b>Status:</b> ${STATUSES[order.status].emoji} ${STATUSES[order.status].label}`,
      parse_mode: "HTML",
      ...(order.status === "completed" || order.status === "cancelled" ? {} : adminButtons(order.id)),
    }).catch(() => {});
  }
}

async function poll() {
  let offset = 0;
  for (;;) {
    try {
      const updates = await tgApi<Update[]>("getUpdates", {
        offset,
        timeout: 30,
        allowed_updates: ["message", "callback_query", "inline_query"],
      });
      for (const u of updates) {
        offset = u.update_id + 1;
        const job = u.message ? onMessage(u.message) : u.callback_query ? onCallback(u.callback_query) : u.inline_query ? onInline(u.inline_query) : null;
        await job?.catch((e) => console.error("[bot]", (e as Error).message));
      }
    } catch (e) {
      console.error("[bot] polling:", (e as Error).message);
      await sleep(5000);
    }
  }
}

export async function startBot() {
  if (g.__botStarted) return;
  g.__botStarted = true;
  if (!BOT_TOKEN) {
    console.log("[bot] BOT_TOKEN not set. Running as a website only.");
    return;
  }
  try {
    const me = await tgApi<{ username: string; supports_inline_queries?: boolean }>("getMe");
    g.__botUsername = me.username;
    await tgApi("deleteWebhook");
    await tgApi("setMyCommands", {
      commands: [
        { command: "start", description: "Open the showroom" },
        { command: "deals", description: "Current offers" },
        { command: "myorders", description: "Track your orders" },
        { command: "whoami", description: "Show your chat id" },
      ],
    });
    console.log(`[bot] @${me.username} is online${me.supports_inline_queries ? "" : " (inline mode off: enable with /setinline in @BotFather)"}`);
  } catch (e) {
    console.error("[bot] could not start:", (e as Error).message);
    g.__botStarted = false;
    return;
  }
  void trackWebAppUrl();
  void poll();
}
