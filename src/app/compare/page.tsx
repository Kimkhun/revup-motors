import { connection } from "next/server";
import { publicListings } from "@/lib/inventory";
import { rating } from "@/lib/catalog";
import { CompareView } from "@/components/compare-view";

export const metadata = { title: "Compare cars · RevUp Motors" };

export default async function ComparePage() {
  await connection();
  const listings = await publicListings();
  const ratings = Object.fromEntries(listings.map((l) => [l.modelId, rating(l.modelId)?.avg ?? null]));
  return <CompareView listings={listings} ratings={ratings} />;
}
