"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Clock, Heart } from "lucide-react";
import type { ListingView } from "@/lib/types";
import { useSaved } from "./saved-provider";
import { ListingCard } from "./listing-card";
import { Header } from "./ui";

export function SavedView({ listings }: { listings: ListingView[] }) {
  const router = useRouter();
  const tab = useSearchParams().get("tab") === "recent" ? "recent" : "favorites";
  const { favorites, recent, hydrated } = useSaved();
  const ids = tab === "favorites" ? favorites : recent;
  const cars = ids.map((id) => listings.find((l) => l.id === id)).filter((l): l is ListingView => !!l);

  return (
    <>
      <Header title="Saved" back />
      <main className="mx-auto max-w-xl px-4 pt-4 pb-6">
        <div className="grid grid-cols-2 rounded-xl bg-bg2 p-1">
          {(["favorites", "recent"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => router.replace(t === "recent" ? "/saved?tab=recent" : "/saved")}
              className={`flex h-9 items-center justify-center gap-1.5 rounded-lg text-sm font-medium transition ${tab === t ? "bg-bg shadow-sm" : "text-hint"}`}
            >
              {t === "favorites" ? <Heart className="size-4" /> : <Clock className="size-4" />}
              {t === "favorites" ? `Favourites (${favorites.length})` : "Recently viewed"}
            </button>
          ))}
        </div>

        {hydrated && cars.length === 0 ? (
          <div className="py-20 text-center">
            <p className="font-semibold">{tab === "favorites" ? "No saved cars yet" : "Nothing viewed yet"}</p>
            <p className="mt-1 text-sm text-hint">{tab === "favorites" ? "Tap the ♡ on any car to keep it here." : "Cars you open will show up here."}</p>
            <Link href="/" className="mt-4 inline-block text-sm font-semibold text-link">
              Browse cars
            </Link>
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-2 gap-3">
            {cars.map((l) => (
              <ListingCard key={l.id} l={l} />
            ))}
          </div>
        )}
      </main>
    </>
  );
}
