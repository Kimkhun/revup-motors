// Generates demo inventory (new + used listings) and sample owner reviews.
// Deterministic (seeded), so re-running gives the same data.
//   node scripts/generate-inventory.mjs
import fs from "node:fs";

const models = JSON.parse(fs.readFileSync("src/data/models.json", "utf8"));
const photos = JSON.parse(fs.readFileSync("src/data/photos.json", "utf8"));

// mulberry32 PRNG
let seed = 20261126;
const rand = () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const int = (a, b) => a + Math.floor(rand() * (b - a + 1));
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const chance = (p) => rand() < p;
const round100 = (n) => Math.round(n / 100) * 100;
const shuffle = (arr) => arr.map((v) => [rand(), v]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);

const NOW = new Date("2026-11-26T09:00:00+07:00");
const CURRENT_YEAR = 2026;
const daysAgo = (d) => new Date(NOW.getTime() - d * 86400000).toISOString();

// First model year on sale, so used cars never predate the model.
const LAUNCH = {
  "xiaomi-su7": 2024, "zeekr-x": 2023, "byd-sealion7": 2024, "byd-shark6": 2024, "geely-ex5": 2024,
  "deepal-s07": 2023, "leapmotor-c10": 2024, "jaecoo-j7": 2023, "tank-500": 2023, "byd-seagull": 2023,
  "omoda-5": 2022, "jetour-t2": 2023, "aion-y": 2022, "nio-et5": 2022, "xpeng-g6": 2023, "li-l9": 2022,
  "haval-h9": 2024, "geely-monjaro": 2022, "mg-4": 2022, "byd-dolphin": 2022, "byd-seal": 2022,
  "zeekr-001": 2021, "wuling-air": 2022, "hongqi-ehs9": 2021,
};

const USED_NOTES = ["One owner", "Full service history", "Accident-free", "New tyres", "Ceramic coated", "150-point inspection passed", "Two keys", "Tinted windows"];

const inventory = [];
let stock = 2001;
for (const m of models) {
  const exteriors = (photos[m.id] ?? []).filter((p) => p.kind === "exterior");
  if (!exteriors.length || !m.trims.length) throw new Error(`No photos/trims for ${m.id}`);
  const count = int(3, 5);
  const launch = LAUNCH[m.id] ?? 2021;
  const order = shuffle(exteriors.map((_, i) => i));
  for (let k = 0; k < count; k++) {
    const photo = order[k % order.length];
    const trim = pick(m.trims);
    const used = k > 0 && launch < CURRENT_YEAR - 1 && chance(0.42);
    const listing = {
      id: `${m.id}-${stock}`,
      stock: stock++,
      modelId: m.id,
      trimId: trim.id,
      condition: used ? "used" : "new",
      year: used ? int(launch, CURRENT_YEAR - 1) : chance(0.75) ? CURRENT_YEAR : CURRENT_YEAR - 1,
      mileage: 0,
      color: exteriors[photo].color,
      photo,
      price: trim.price,
      status: "available",
      location: chance(0.75) ? "Phnom Penh" : "Siem Reap",
      listedAt: daysAgo(int(0, 50)),
    };
    if (used) {
      const age = CURRENT_YEAR - listing.year + 0.5;
      listing.mileage = Math.round((age * int(9000, 19000)) / 100) * 100;
      const value = trim.price * Math.pow(0.86, age) * (1 - listing.mileage / 700000) * (0.97 + rand() * 0.06);
      listing.price = round100(value);
      listing.owners = chance(0.75) ? 1 : 2;
      const notes = shuffle(USED_NOTES).slice(0, 2);
      if (m.powertrain === "Electric" || m.powertrain === "Plug-in Hybrid" || m.powertrain === "Range Extender") {
        notes.unshift(`Battery health ${int(91, 99)}%`);
      }
      const warrantyEnd = listing.year + (m.powertrain === "Electric" ? 8 : 5);
      if (warrantyEnd > CURRENT_YEAR) notes.push(`Warranty until ${warrantyEnd}`);
      listing.notes = notes;
    } else {
      if (chance(0.22)) {
        listing.was = listing.price;
        listing.price = listing.price - int(5, 25) * 100;
      }
      if (chance(0.1)) listing.status = "incoming";
    }
    if (chance(0.06)) listing.status = "reserved";
    inventory.push(listing);
  }
}

// ---------- sample owner reviews ----------
const NAMES = [
  "Sokha P.", "Dara K.", "Sreyneang L.", "Vannak T.", "Bopha S.", "Chenda M.", "Rithy H.", "Malis C.", "Piseth N.",
  "Sophea R.", "Kosal V.", "Leakena O.", "Visal Y.", "Chantha B.", "Ratanak E.", "Sreymom D.", "Panha J.", "Kimly U.",
  "Mony A.", "Sothea G.", "James W.", "Mei L.", "Daniel R.", "Hiroshi T.",
];
const POOL = {
  any: [
    ["Great value", "Honestly feels like a car that should cost $10k more. The build quality surprised me and my family."],
    ["Smooth handover", "Paperwork and plates were sorted in a week. The {model} has been trouble-free so far."],
    ["Loaded with features", "Every feature I wanted came standard. 360° camera is a lifesaver in tight parking."],
    ["Comfortable daily", "Quiet cabin, soft ride over Phnom Penh potholes, and the air-con is strong even at noon."],
    ["Happy so far", "Three months in and no complaints. Infotainment took a week to learn but now I love it."],
    ["Looks premium", "Friends keep asking if it's a European brand. The {model} looks much more expensive than it is."],
    ["Minor gripes", "Love the car, but the voice assistant struggles with my accent and some menus are buried."],
  ],
  ev: [
    ["Saving on fuel", "I charge at home overnight and spend a fraction of what I used to on petrol. Never going back."],
    ["Range is real", "Phnom Penh to Sihanoukville and back on one charge with AC on. Range estimate is honest."],
    ["Silent and quick", "Instant torque makes overtaking on National Road 4 effortless. So quiet in traffic."],
    ["Charging improving", "Public chargers are still limited outside PP, so plan trips. At home it's perfect."],
  ],
  hybrid: [
    ["Barely visit the pump", "The hybrid system is seamless. In city traffic it runs on electric most of the time."],
    ["Best of both", "No range anxiety and still very low fuel use. Ideal while charging stations are growing."],
  ],
  petrol: [
    ["Punchy engine", "The turbo pulls strongly once moving. Fuel use is reasonable for the size."],
    ["Reliable workhorse", "Simple, strong and easy to service. Parts were available when I needed a filter."],
  ],
  family: [
    ["Perfect for family", "Kids have tons of room in the back and the boot swallows a week of shopping."],
    ["Road-trip ready", "Took the whole family to Kep. Comfortable seats, everyone arrived happy."],
  ],
  offroad: [
    ["Goes anywhere", "Took it on red-dirt roads in Mondulkiri during rainy season. Didn't break a sweat."],
    ["Tough and refined", "Feels unstoppable off-road but still comfortable enough for the daily commute."],
  ],
  luxury: [
    ["Business class", "My clients are always impressed. The rear seats are better than my office chair."],
    ["Pure refinement", "Whisper quiet at highway speed and the materials feel genuinely premium."],
  ],
  small: [
    ["City champion", "Parks anywhere, squeezes through traffic and costs almost nothing to run."],
    ["Great first car", "Bought it for my daughter's first car. Easy to drive and full of safety features."],
  ],
};

const reviews = {};
for (const m of models) {
  const pools = [...POOL.any];
  if (m.powertrain === "Electric") pools.push(...POOL.ev);
  else if (m.powertrain === "Petrol" || m.powertrain === "Diesel") pools.push(...POOL.petrol);
  else pools.push(...POOL.hybrid, ...(m.powertrain !== "Hybrid" ? POOL.ev.slice(0, 2) : []));
  if (m.seats >= 6 || m.body === "SUV") pools.push(...POOL.family);
  if (m.offroad) pools.push(...POOL.offroad, ...POOL.offroad);
  if (m.luxury) pools.push(...POOL.luxury, ...POOL.luxury);
  if (m.body === "Hatchback") pools.push(...POOL.small, ...POOL.small);
  const n = int(3, 6);
  const chosen = shuffle(pools).slice(0, n);
  const names = shuffle(NAMES);
  reviews[m.id] = chosen.map(([title, text], i) => {
    const gripe = title === "Minor gripes" || title === "Charging improving";
    const rating = gripe ? int(3, 4) : chance(0.7) ? 5 : 4;
    const clamp = (v) => Math.max(3, Math.min(5, v));
    return {
      name: names[i],
      rating,
      date: daysAgo(int(10, 520)).slice(0, 10),
      title,
      text: text.replace("{model}", m.model),
      scores: { comfort: clamp(rating + int(-1, 0)), value: clamp(rating + int(-1, 1)), performance: clamp(rating + int(-1, 0)) },
    };
  });
}

fs.writeFileSync("src/data/inventory.seed.json", JSON.stringify(inventory, null, 2));
fs.writeFileSync("src/data/reviews.json", JSON.stringify(reviews, null, 2));
const used = inventory.filter((l) => l.condition === "used").length;
console.log(`${inventory.length} listings (${inventory.length - used} new, ${used} used), reviews for ${Object.keys(reviews).length} models`);
