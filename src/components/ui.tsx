"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BatteryCharging,
  ChevronLeft,
  Columns3,
  Fuel,
  Heart,
  Layers,
  Leaf,
  Minus,
  Plus,
  PlugZap,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Sun,
  Video,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { useCart } from "./cart-provider";
import { useSaved } from "./saved-provider";
import { useTelegram } from "./telegram-provider";
import { goBack, useTelegramBack } from "./telegram-buttons";

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2.5">
      <span className="grid size-9 place-items-center rounded-xl bg-accent text-accent-fg">
        <Zap className="size-5" fill="currentColor" strokeWidth={1.5} />
      </span>
      <span className="leading-tight">
        <span className="block text-[15px] font-bold tracking-tight">RevUp Motors</span>
        <span className="block text-[11px] text-hint">New &amp; used Chinese cars</span>
      </span>
    </Link>
  );
}

function IconLink({ href, label, count, children }: { href: string; label: string; count?: number; children: React.ReactNode }) {
  return (
    <Link href={href} aria-label={label} className="pressable relative grid size-10 place-items-center rounded-full bg-bg2">
      {children}
      {!!count && (
        <span className="absolute -top-0.5 -right-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-accent px-1 text-[10px] font-bold text-accent-fg ring-2 ring-bg">
          {count}
        </span>
      )}
    </Link>
  );
}

/** Sticky top bar. On sub-pages it shows a back arrow (Telegram's native one inside Telegram). */
export function Header({ title, back = false }: { title?: string; back?: boolean }) {
  const router = useRouter();
  const { inTG } = useTelegram();
  const { count } = useCart();
  const { favorites, compare } = useSaved();
  useTelegramBack(back);

  return (
    <header className="sticky top-0 z-30 border-b border-sep bg-bg/85 backdrop-blur-xl">
      <div className="mx-auto flex h-14 max-w-xl items-center gap-2 px-4">
        {back && !inTG && (
          <button type="button" onClick={() => goBack(router)} aria-label="Back" className="pressable -ml-2 grid size-9 place-items-center rounded-full">
            <ChevronLeft className="size-6" />
          </button>
        )}
        <div className="min-w-0 flex-1">{title ? <h1 className="truncate text-[17px] font-semibold">{title}</h1> : <Logo />}</div>
        {compare.length > 0 && (
          <IconLink href="/compare" label={`Compare ${compare.length} cars`} count={compare.length}>
            <Columns3 className="size-[18px]" />
          </IconLink>
        )}
        <IconLink href="/saved" label="Saved cars" count={favorites.length}>
          <Heart className="size-[18px]" />
        </IconLink>
        <IconLink href="/cart" label={`Cart, ${count} items`} count={count}>
          <ShoppingBag className="size-[18px]" />
        </IconLink>
      </div>
    </header>
  );
}

export function Stepper({ qty, onChange, max }: { qty: number; onChange: (q: number) => void; max: number }) {
  return (
    <div className="flex items-center rounded-full bg-bg ring-1 ring-sep">
      <button type="button" aria-label="Decrease" onClick={() => onChange(qty - 1)} className="pressable grid size-8 place-items-center">
        <Minus className="size-4" />
      </button>
      <span className="w-6 text-center text-sm font-semibold tabular-nums">{qty}</span>
      <button type="button" aria-label="Increase" disabled={qty >= max} onClick={() => onChange(qty + 1)} className="pressable grid size-8 place-items-center disabled:opacity-30">
        <Plus className="size-4" />
      </button>
    </div>
  );
}

const ACCESSORY_ICONS: Record<string, LucideIcon> = {
  plug: PlugZap,
  battery: BatteryCharging,
  camera: Video,
  sun: Sun,
  shield: ShieldCheck,
  sparkles: Sparkles,
  layers: Layers,
};

export function AccessoryIcon({ icon, className = "size-12" }: { icon: string; className?: string }) {
  const Icon = ACCESSORY_ICONS[icon] ?? Sparkles;
  return (
    <span className={`grid shrink-0 place-items-center rounded-2xl bg-accent/10 text-accent ${className}`}>
      <Icon className="size-1/2" strokeWidth={1.75} />
    </span>
  );
}

export function PowertrainIcon({ powertrain, className = "size-3.5" }: { powertrain: string; className?: string }) {
  const Icon = powertrain === "Electric" ? Zap : powertrain === "Petrol" || powertrain === "Diesel" ? Fuel : Leaf;
  return <Icon className={className} />;
}

export function Stars({ value, className = "size-3.5" }: { value: number; className?: string }) {
  return (
    <span className="inline-flex" aria-label={`${value.toFixed(1)} out of 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} className={`${className} ${i <= Math.round(value) ? "fill-amber-400 text-amber-400" : "text-sep"}`} strokeWidth={1.5} />
      ))}
    </span>
  );
}

export function Section({ title, children, aside }: { title: string; children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <section className="mt-7">
      <div className="mb-2.5 flex items-baseline justify-between px-1">
        <h2 className="text-[13px] font-semibold tracking-wide text-hint uppercase">{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

/** Real car photo, cropped to fill its box. next/image serves a resized copy. */
export function StudioImage({ src, alt, priority, className = "" }: { src: string; alt: string; priority?: boolean; className?: string }) {
  return (
    <div className={`relative overflow-hidden bg-bg2 ${className}`}>
      {src && <Image src={src} alt={alt} fill priority={priority} sizes="(max-width: 640px) 100vw, 400px" className="object-cover" />}
    </div>
  );
}
