# RevUp Motors: Chinese car dealership on Telegram & WhatsApp

A mobile-first dealership for new and certified used Chinese cars (BYD, Xiaomi, Zeekr, Geely, Haval, Tank,
Chery, Omoda, Jaecoo, Jetour, Changan, Deepal, MG, Leapmotor, NIO, XPeng, Li Auto, GAC Aion, Wuling, Hongqi).
Customers use it **inside Telegram as a Mini App** or **in any browser, ordering through WhatsApp**, so there's
no native mobile app to build.

**Stack:** Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · JSON file storage · Telegram Bot API

## Features

**Shop**
- 35 models, 140+ individual listings (new and used): each with its own trim, colour, mileage, price and stock number
- Real photos per car with a swipeable gallery
- Filters: brand, body type, powertrain, condition, price range, model year, seats, EV range, deals, luxury, off-road.
  Live result counts, removable filter chips, 6 sort orders. Filters live in the URL so a search can be shared
- Car page: vehicle history for used cars, trim highlights, specs, trim-level comparison, owner reviews,
  "more of this model" and "similar cars"
- Favourites, recently viewed, side-by-side compare (up to 3 cars, best value highlighted)
- Cart and checkout. Ordering **reserves** the car so nobody else can buy it

**Telegram**
- Mini App with Telegram's theme colours, native MainButton/BackButton, haptics, "use my Telegram phone number"
- Server verifies Telegram's signed `initData` (HMAC-SHA256), so orders can't be forged
- Bot (long polling, no webhook needed):
  - `/start` welcome + Showroom button · `/deals` current offers · `/myorders` order tracking · `/whoami`
  - Type any text (e.g. `used suv`, `seal`) to search stock
  - **Inline mode:** type `@RevEVHi_bot seal` in *any* chat to share a car card with photo and price
  - Shared cards deep-link back into the bot (`?start=car_<id>`) and open that exact car
  - Shop admin gets new-order alerts with **Confirm / Ready / Completed / Cancel** buttons
  - Customers get a message every time their order status changes

**WhatsApp:** in a normal browser, checkout saves the order and opens WhatsApp (`wa.me`) with the order pre-typed.

**Admin (`/admin`)**
- Orders: status pipeline (cancel → car back on sale, completed → car marked sold), customer contact, channel
- Inventory: search, edit prices inline, change status, delete, **add new cars** (model → trim → colour/photo)

## Run it on your laptop with Telegram

The whole shop (website + Telegram bot) runs on your own laptop. Telegram needs a public `https://` address to
open the Mini App, so **ngrok** makes a tunnel from the internet to `localhost:3000`. No server or hosting is needed.

```
Telegram app ──► ngrok (public https URL) ──► your laptop: Next.js on :3000 ──► bot talks to Telegram API
```

### What you need
- **Node.js 20 or newer**: check with `node -v`
- **A Telegram account** (phone or desktop app)
- **ngrok**: free account at [ngrok.com](https://ngrok.com). Install it (Windows: `winget install ngrok.ngrok`,
  macOS: `brew install ngrok`), then connect your account once:
  ```bash
  ngrok config add-authtoken <your-ngrok-authtoken>   # copy it from the ngrok dashboard
  ```

### Step 1: Create the Telegram bot (one time)
1. In Telegram, open **@BotFather** and send `/newbot`.
2. Pick a display name (e.g. `RevUp Motors`) and a username ending in `bot` (e.g. `RevUpShop_bot`).
3. BotFather replies with a **token** like `1234567890:AAH...`. Copy it. Treat it like a password.
4. Turn on inline mode (lets people share cars in any chat): send `/setinline`, choose your bot, then
   **send a placeholder text** such as `Search cars…`. Both messages are needed.
5. Optional: `/setuserpic` and `/setdescription` to give the bot a logo and description.

### Step 2: Install and configure
```bash
git clone https://github.com/Kimkhun/revup-motors.git
cd revup-motors
npm install
cp .env.example .env.local        # Windows (cmd): copy .env.example .env.local
```
Open `.env.local` and paste your token:
```env
BOT_TOKEN=1234567890:AAH...
ADMIN_KEY=pick-a-password          # password for the /admin page
```
Leave `WEBAPP_URL` empty. The server finds the ngrok address by itself.

### Step 3: Start the app and the tunnel (two terminals)
```bash
npm run dev       # terminal 1: website + bot on http://localhost:3000
```
```bash
npm run tunnel    # terminal 2: ngrok prints a public https URL
```
After a few seconds terminal 1 should show:
```
[bot] @YourBot_bot is online
[bot] Mini App URL → https://xxxx.ngrok-free.dev
```
The server reads the tunnel address from ngrok and sets it as the bot's **menu button**, so you never copy URLs by hand.
If you restart ngrok and the address changes, the bot picks up the new one automatically.

### Step 4: Open the shop in Telegram
1. Open your bot in Telegram and press **Start**.
2. Tap **Open showroom** (in the message or the menu button next to the text box).
3. Free ngrok shows a "You are about to visit…" page the first time: tap **Visit Site** once.

You're in the Mini App. Browse, filter, reserve a car and place an order.

### Step 5: Become the shop admin (one time)
1. Send `/whoami` to your bot. It replies with your chat id (a number).
2. Put it in `.env.local`:
   ```env
   ADMIN_CHAT_ID=123456789
   ```
3. Stop terminal 1 (`Ctrl + C`) and run `npm run dev` again. `.env.local` is only read at start-up.

Now every new order sends you a Telegram alert with **Confirm / Ready / Completed / Cancel** buttons.
The full dashboard is at `http://localhost:3000/admin` (log in with your `ADMIN_KEY`).

### Try the whole flow
1. In the Mini App: open a car → **Reserve this car** → cart → checkout → **Place order**.
2. You (as customer) get an order confirmation from the bot; you (as admin) get the alert with buttons.
3. Tap **Confirm**: the customer gets "Your order RV-1001 is now: Confirmed", and `/admin` shows the new status.
4. Tap **Completed**: the car is marked sold and disappears from the shop. **Cancel** puts it back on sale.
5. In the bot chat, try `byd`, `used suv`, `/deals`, `/myorders`, and in any other chat type `@YourBot_bot seal`.

### Bot commands
| Command | What it does |
|---|---|
| `/start` | Welcome message and **Open showroom** button |
| any text, e.g. `seal`, `used suv` | Search the stock |
| `/deals` | Cars currently on discount |
| `/myorders` | Your recent orders and their status |
| `/whoami` | Shows your chat id (for `ADMIN_CHAT_ID`) |
| `@YourBot_bot seal` in any chat | Share a car card with photo and price (inline mode) |

### Without Telegram
Just run `npm run dev` and open `http://localhost:3000` in a browser: it works as a normal web shop.
Set `NEXT_PUBLIC_WHATSAPP_NUMBER` to have checkout open WhatsApp with the order pre-typed.

### Troubleshooting
| Problem | Fix |
|---|---|
| Bot doesn't answer | Check terminal 1 is running and shows `[bot] ... is online`. Check `BOT_TOKEN` in `.env.local`. |
| `409 Conflict` in the log | The same bot token is running somewhere else (another terminal or laptop). Stop the other one. |
| "The showroom is starting up" | ngrok isn't running. Start `npm run tunnel`. |
| Mini App is blank or shows an ngrok error | Tunnel stopped or the URL changed. Restart `npm run tunnel` and wait a few seconds. |
| No order alerts | `ADMIN_CHAT_ID` is empty or the server wasn't restarted after setting it. |
| Log says "inline mode off" | Finish `/setinline` in @BotFather: choose the bot **and** send the placeholder text. |
| Reset all orders and stock | Stop the server and delete the `data/` folder. |

> Keep the token secret. If it leaks, send `/revoke` to BotFather and put the new token in `.env.local`.
> The laptop has to stay on with both terminals running for the bot to work.

### Environment variables (`.env.local`)
| Name | Purpose |
|---|---|
| `BOT_TOKEN` | From BotFather. Without it the site still runs as a web shop. |
| `WEBAPP_URL` | Fixed public https URL. Leave empty to auto-detect ngrok. |
| `ADMIN_CHAT_ID` | Your chat id for new-order alerts (`/whoami`). |
| `ADMIN_KEY` | Password for `/admin` (default `changeme`). |
| `NEXT_PUBLIC_WHATSAPP_NUMBER` | Shop number, digits only, e.g. `85512345678`. Enables WhatsApp checkout. |

## Data

| File | What |
|---|---|
| `src/data/models.json` | 35 models: trims, prices, specs, descriptions |
| `src/data/photos.json` | Photos per model (exterior colour + cut-out, interiors) |
| `src/data/inventory.seed.json` | Generated starting stock |
| `src/data/reviews.json` | Generated sample owner reviews (labelled as samples in the UI) |
| `data/inventory.json`, `data/orders.json` | Live data, created at runtime (git-ignored). Delete them to reset |

Regenerate stock and reviews (deterministic): `node scripts/generate-inventory.mjs`

## Project layout
```
src/
  app/                    pages + API (orders, inventory), admin dashboard
  components/             showroom, filter sheet, listing card, car detail, compare, providers
  lib/
    catalog.ts            models, photos, reviews, helpers
    inventory.ts          listings store (reserve / sell / edit)
    orders.ts, store.ts   JSON-file storage with serialised writes
    order-actions.ts      status changes shared by admin + bot buttons
    filters.ts            URL <-> filter state, matching, facet counts
    telegram.ts           initData verification, Bot API, message templates
    bot.ts                commands, search, inline mode, deep links, admin buttons
  instrumentation.ts      starts the bot when the server boots
public/cars/<model>/      photos (N.jpg)
scripts/                  inventory + review generator
```

## Photo credits
83 photos from Wikimedia Commons under CC0 / CC BY / CC BY-SA, credited on `/credits` (data in
`src/data/credits.json`). Prices, stock, specs and
reviews are illustrative for this class project.
