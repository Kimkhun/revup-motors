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

## Run it

```bash
npm install
cp .env.example .env.local     # then fill in BOT_TOKEN etc.
npm run dev                    # terminal 1: website + bot on http://localhost:3000
npm run tunnel                 # terminal 2: ngrok gives a public https URL
```

The server spots the ngrok URL automatically and sets it as the bot's menu button.
Open your bot in Telegram, press **Start**, then **Open showroom**.

> Free ngrok shows a "You are about to visit…" page the first time; tap **Visit Site** once.
> The URL changes each time ngrok restarts (the bot follows it automatically).

### One-time BotFather setup
1. **@BotFather** → `/newbot` → copy the token into `.env.local` as `BOT_TOKEN`.
2. `/setinline` → pick your bot → placeholder text e.g. `Search cars…` (enables sharing cars in any chat).
3. Send `/whoami` to your bot and put the number in `ADMIN_CHAT_ID` (new-order alerts + one-tap status buttons).
4. Optional: `/setuserpic`, `/setdescription` to brand the bot.

> Keep the token secret. If it leaks, send `/revoke` to BotFather and update `.env.local`.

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
