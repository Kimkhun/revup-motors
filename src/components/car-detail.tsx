"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BatteryFull, Check, Columns3, Fuel, Gauge, Heart, MapPin, Share2, ShieldCheck, Users, Zap } from "lucide-react";
import { isElectrified, km, money } from "@/lib/catalog";
import type { ListingView, Model, Photo, Review } from "@/lib/types";
import { useCart } from "./cart-provider";
import { MAX_COMPARE, useSaved } from "./saved-provider";
import { haptic, showAlert, useTelegram } from "./telegram-provider";
import { BottomAction } from "./telegram-buttons";
import { Badge } from "./listing-card";
import { Header, Section, Stars, StudioImage } from "./ui";

const daysAgo = (iso: string) => {
  const d = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
  return d <= 0 ? "today" : d === 1 ? "yesterday" : `${d} days ago`;
};

export function CarDetail({
  listing: l,
  model,
  photos,
  reviews,
  siblings,
  similar,
}: {
  listing: ListingView;
  model: Model;
  photos: Photo[];
  reviews: Review[];
  siblings: ListingView[];
  similar: ListingView[];
}) {
  const router = useRouter();
  const { tg } = useTelegram();
  const { has, add } = useCart();
  const { isFavorite, toggleFavorite, inCompare, toggleCompare, markViewed } = useSaved();
  const inCart = has(l.id);
  const fav = isFavorite(l.id);
  const comparing = inCompare(l.id);

  useEffect(() => {
    markViewed(l.id);
  }, [l.id, markViewed]);

  const stats = [
    l.powertrain === "Electric"
      ? { icon: BatteryFull, label: "Range", value: `${l.trim.rangeKm} km` }
      : l.trim.rangeKm
        ? { icon: BatteryFull, label: "EV range", value: `${l.trim.rangeKm} km` }
        : { icon: Fuel, label: "Economy", value: l.trim.economy?.replace(" L/100 km", " L") ?? "–" },
    { icon: Gauge, label: "0–100 km/h", value: `${l.trim.accel} s` },
    { icon: Zap, label: "Power", value: `${l.trim.hp} hp` },
    { icon: Users, label: "Seats", value: String(l.seats) },
  ];

  const specs: [string, string][] = [
    ["Powertrain", l.powertrain],
    ["Drive", l.trim.drive],
    ["Body", l.body],
    ...(l.trim.economy && isElectrified(l.powertrain) ? [["Fuel economy", l.trim.economy] as [string, string]] : []),
    ...model.specs,
  ];

  const share = async () => {
    const url = window.location.href;
    const text = `${l.year} ${l.title} ${l.trim.name}, ${money(l.price)} at RevUp Motors`;
    if (tg) return tg.openTelegramLink(`https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`);
    if (navigator.share) return navigator.share({ title: text, url }).catch(() => {});
    await navigator.clipboard?.writeText(url);
    showAlert("Link copied");
  };

  const cta =
    l.status === "reserved"
      ? { text: "Reserved by another buyer", disabled: true, onClick: () => {} }
      : inCart
        ? { text: "In your cart · View cart", onClick: () => router.push("/cart") }
        : {
            text: `${l.status === "incoming" ? "Pre-order" : "Reserve this car"} · ${money(l.price)}`,
            onClick: () => {
              add({ id: l.id, kind: "listing", name: `${l.year} ${l.title}`, detail: `${l.trim.name} · ${l.condition === "new" ? "New" : km(l.mileage)} · ${l.color}`, price: l.price, image: l.image });
              haptic.success();
            },
          };

  return (
    <>
      <Header title={`${l.year} ${l.title}`} back />
      <main className="mx-auto max-w-xl pb-6">
        <Gallery listing={l} photos={photos}>
          <button
            type="button"
            aria-label={fav ? "Remove from saved" : "Save car"}
            onClick={() => {
              haptic.tap();
              toggleFavorite(l.id);
            }}
            className="pressable grid size-10 place-items-center rounded-full bg-bg/85 backdrop-blur"
          >
            <Heart className={`size-5 ${fav ? "fill-accent text-accent" : ""}`} />
          </button>
          <button type="button" aria-label="Share" onClick={share} className="pressable grid size-10 place-items-center rounded-full bg-bg/85 backdrop-blur">
            <Share2 className="size-5" />
          </button>
        </Gallery>

        <div className="animate-pop-in px-4">
          <div className="mt-4 flex flex-wrap items-center gap-1.5">
            {l.condition === "used" ? <Badge tone="neutral">Certified used</Badge> : <Badge tone="new">New</Badge>}
            {l.status === "incoming" && <Badge tone="info">Arriving soon</Badge>}
            {l.status === "reserved" && <Badge tone="neutral">Reserved</Badge>}
            {l.was && <Badge tone="deal">Save {money(l.was - l.price)}</Badge>}
          </div>
          <h1 className="mt-2 text-[26px] leading-tight font-bold tracking-tight">
            {l.year} {l.title}
          </h1>
          <p className="mt-0.5 text-[15px] text-hint">
            {l.trim.name} · {l.color}
          </p>
          <p className="mt-2 flex items-center gap-1 text-xs text-hint">
            <MapPin className="size-3.5" /> {l.location} · Stock #{l.stock} · Listed {daysAgo(l.listedAt)}
          </p>

          <div className="mt-4 rounded-2xl bg-bg2 p-4">
            <div className="flex items-baseline gap-2">
              <span className="text-[28px] font-bold tracking-tight tabular-nums">{money(l.price)}</span>
              {l.was && <span className="text-hint tabular-nums line-through">{money(l.was)}</span>}
            </div>
            <p className="mt-1 text-xs text-hint">
              {l.condition === "new" ? "Drive-away price incl. 3-year service plan" : "Includes 150-point inspection and 12-month dealer warranty"}
            </p>
          </div>

          <div className="mt-3 grid grid-cols-4 gap-2">
            {stats.map(({ icon: Icon, label, value }) => (
              <div key={label} className="rounded-2xl bg-bg2 px-1.5 py-3 text-center">
                <Icon className="mx-auto size-[18px] text-accent" />
                <p className="mt-1.5 text-sm leading-none font-semibold whitespace-nowrap">{value}</p>
                <p className="mt-1 text-[10px] text-hint">{label}</p>
              </div>
            ))}
          </div>

          {l.condition === "used" && (
            <Section title="Vehicle history">
              <div className="rounded-2xl bg-bg2 p-4">
                <div className="grid grid-cols-3 gap-2 text-center">
                  <Fact label="Mileage" value={km(l.mileage)} />
                  <Fact label="Owners" value={String(l.owners ?? 1)} />
                  <Fact label="First reg." value={String(l.year)} />
                </div>
                {l.notes && (
                  <ul className="mt-4 flex flex-wrap gap-1.5 border-t border-sep pt-3">
                    {l.notes.map((n) => (
                      <li key={n} className="flex items-center gap-1 rounded-full bg-bg px-2.5 py-1 text-xs font-medium">
                        <ShieldCheck className="size-3.5 text-emerald-500" /> {n}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </Section>
          )}

          <Section title="About this model">
            <p className="px-1 text-[15px] leading-relaxed">{model.description}</p>
          </Section>

          <Section title={`${l.trim.name} highlights`}>
            <ul className="grid grid-cols-2 gap-x-3 gap-y-2 rounded-2xl bg-bg2 p-4 text-sm">
              {l.trim.features.map((f) => (
                <li key={f} className="flex items-start gap-2">
                  <Check className="mt-0.5 size-4 shrink-0 text-accent" strokeWidth={2.5} />
                  {f}
                </li>
              ))}
            </ul>
          </Section>

          <Section title="Specifications">
            <dl className="divide-y divide-sep rounded-2xl bg-bg2 px-4">
              {specs.map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4 py-3 text-sm">
                  <dt className="text-hint">{k}</dt>
                  <dd className="text-right font-medium">{v}</dd>
                </div>
              ))}
            </dl>
          </Section>

          {model.trims.length > 1 && (
            <Section title="Trim levels">
              <div className="overflow-hidden rounded-2xl bg-bg2">
                {model.trims.map((t) => (
                  <div key={t.id} className={`flex items-center gap-3 px-4 py-3 text-sm ${t.id === l.trim.id ? "bg-accent/8" : ""} border-b border-sep last:border-0`}>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">
                        {t.name} {t.id === l.trim.id && <span className="ml-1 text-xs text-accent">This car</span>}
                      </p>
                      <p className="text-xs text-hint">
                        {t.hp} hp · {t.accel} s{t.rangeKm ? ` · ${t.rangeKm} km` : ""} · {t.drive}
                      </p>
                    </div>
                    <span className="font-semibold tabular-nums">{money(t.price)}</span>
                  </div>
                ))}
              </div>
              <p className="mt-2 px-1 text-xs text-hint">New-car list prices. Used cars are priced individually.</p>
            </Section>
          )}

          <button
            type="button"
            onClick={() => {
              if (!toggleCompare(l.id)) showAlert(`You can compare up to ${MAX_COMPARE} cars. Remove one first.`);
              else haptic.select();
            }}
            className={`pressable mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-2xl text-sm font-semibold ring-1 transition ${
              comparing ? "bg-fg text-bg ring-fg" : "ring-sep"
            }`}
          >
            <Columns3 className="size-4" />
            {comparing ? "Added to compare" : "Add to compare"}
          </button>

          {reviews.length > 0 && <Reviews model={model} reviews={reviews} />}

          {siblings.length > 0 && <Rail title={`More ${model.model} in stock`} items={siblings} />}
          {similar.length > 0 && <Rail title="You might also like" items={similar} />}
        </div>
      </main>

      <BottomAction text={cta.text} disabled={cta.disabled} onClick={cta.onClick} />
    </>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="font-semibold tabular-nums">{value}</p>
      <p className="text-[11px] text-hint">{label}</p>
    </div>
  );
}

function Gallery({ listing: l, photos, children }: { listing: ListingView; photos: Photo[]; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const slides = photos.length;

  return (
    <div className="relative sm:mt-4 sm:overflow-hidden sm:rounded-3xl">
      <div
        ref={ref}
        onScroll={(e) => setIndex(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        className="no-scrollbar flex aspect-[4/3] snap-x snap-mandatory overflow-x-auto"
      >
        {photos.map((p, i) => (
          <div key={p.src} className="relative w-full shrink-0 snap-center bg-bg2">
            <Image src={p.src} alt={`${l.title} photo ${i + 1}`} fill priority={i === 0} sizes="(max-width: 640px) 100vw, 576px" className="object-cover" />
          </div>
        ))}
      </div>
      <div className="absolute top-3 right-3 flex gap-2">{children}</div>
      <div className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5">
        {Array.from({ length: slides }, (_, i) => (
          <button
            key={i}
            type="button"
            aria-label={`Photo ${i + 1}`}
            onClick={() => ref.current?.scrollTo({ left: i * ref.current.clientWidth, behavior: "smooth" })}
            className={`h-1.5 rounded-full transition-all ${i === index ? "w-5 bg-white" : "w-1.5 bg-white/55"} shadow`}
          />
        ))}
      </div>
      <span className="absolute bottom-2.5 left-3 rounded-full bg-black/45 px-2 py-0.5 text-[11px] font-medium text-white backdrop-blur">
        {`${index + 1} / ${photos.length}`}
      </span>
    </div>
  );
}

function Reviews({ model, reviews }: { model: Model; reviews: Review[] }) {
  const [all, setAll] = useState(false);
  const avg = reviews.reduce((s, r) => s + r.rating, 0) / reviews.length;
  const dist = [5, 4, 3, 2, 1].map((s) => ({ s, n: reviews.filter((r) => r.rating === s).length }));
  const sub = (k: keyof Review["scores"]) => reviews.reduce((s, r) => s + r.scores[k], 0) / reviews.length;

  return (
    <Section title="Owner reviews" aside={<span className="text-[11px] text-hint">Sample reviews for demo</span>}>
      <div className="rounded-2xl bg-bg2 p-4">
        <div className="flex items-center gap-5">
          <div className="text-center">
            <p className="text-4xl font-bold tracking-tight">{avg.toFixed(1)}</p>
            <Stars value={avg} />
            <p className="mt-1 text-xs text-hint">{reviews.length} reviews</p>
          </div>
          <div className="flex-1 space-y-1">
            {dist.map(({ s, n }) => (
              <div key={s} className="flex items-center gap-2 text-xs">
                <span className="w-2 text-hint">{s}</span>
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-bg">
                  <div className="h-full rounded-full bg-amber-400" style={{ width: `${(n / reviews.length) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2 border-t border-sep pt-3 text-center text-xs">
          {(["comfort", "value", "performance"] as const).map((k) => (
            <div key={k}>
              <p className="font-semibold">{sub(k).toFixed(1)}</p>
              <p className="text-hint capitalize">{k}</p>
            </div>
          ))}
        </div>
      </div>
      <ul className="mt-3 space-y-3">
        {(all ? reviews : reviews.slice(0, 3)).map((r) => (
          <li key={r.name + r.date} className="rounded-2xl bg-bg2 p-4">
            <div className="flex items-center gap-2.5">
              <span className="grid size-9 place-items-center rounded-full bg-accent/10 text-sm font-semibold text-accent">{r.name[0]}</span>
              <div className="flex-1">
                <p className="text-sm font-medium">{r.name}</p>
                <p className="text-[11px] text-hint">
                  {model.model} owner · {new Date(r.date).toLocaleDateString("en-GB", { month: "short", year: "numeric" })}
                </p>
              </div>
              <Stars value={r.rating} className="size-3" />
            </div>
            <p className="mt-2.5 text-sm font-semibold">{r.title}</p>
            <p className="mt-0.5 text-sm leading-relaxed text-fg/85">{r.text}</p>
          </li>
        ))}
      </ul>
      {reviews.length > 3 && !all && (
        <button type="button" onClick={() => setAll(true)} className="mt-3 w-full text-sm font-semibold text-link">
          Show all {reviews.length} reviews
        </button>
      )}
    </Section>
  );
}

function Rail({ title, items }: { title: string; items: ListingView[] }) {
  return (
    <Section title={title}>
      <div className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1">
        {items.map((s) => (
          <Link key={s.id} href={`/cars/${s.id}`} className="pressable w-40 shrink-0 snap-start overflow-hidden rounded-2xl bg-bg2">
            <StudioImage src={s.image} alt={s.title} className="aspect-[4/3]" />
            <div className="p-2.5 pt-1.5">
              <p className="truncate text-sm font-semibold">
                {s.year} {s.model}
              </p>
              <p className="truncate text-[11px] text-hint">
                {s.condition === "new" ? s.trim.name : km(s.mileage)} · {s.color}
              </p>
              <p className="mt-1 text-sm font-semibold tabular-nums">{money(s.price)}</p>
            </div>
          </Link>
        ))}
      </div>
    </Section>
  );
}
